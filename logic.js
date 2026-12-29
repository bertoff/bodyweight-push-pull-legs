// All the rules, with no screen code, so they can be tested on their own.
import { GOALS, SLOTS, FIXED, PLAN } from './data.js';

export const KEY = 'sm-ppl-v1';
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const round = x => Math.round(x * 100) / 100;

export const fresh = () => ({ v: 1, goals: {}, sets: {}, targets: {}, kg: {}, custom: {}, bw: [], opt: { rest: 90, beep: true, awake: true }, log: [], active: null, dates: {}, backup: 0 });

/* ---------- dates: always the phone's own calendar ---------- */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const weekday = k => (fromKey(k).getDay() + 6) % 7; // Monday is 0

/* ---------- where you are in the six workouts ---------- */
/** The workouts done in this round. A round ends when all six are done, or when one comes up again. */
export function roundOf(s) {
  let done = {}, last = -1;
  for (const w of s.log) { if (done[w.plan]) done = {}; done[w.plan] = w; last = w.plan; if (Object.keys(done).length === PLAN.length) done = {}; }
  return { done, last };
}
/** What to do next: anything dated today, else the next one in order. */
export function nextPlan(s, today = dayKey()) {
  const { done, last } = roundOf(s), order = PLAN.map((_, i) => (last + 1 + i) % PLAN.length).filter(i => !done[i]);
  return order.find(i => s.dates[i] === today) ?? order[0];
}
/** Moves a workout to another date and keeps the history in order. */
export function setDate(s, w, k) {
  const d = new Date(w.id), [y, m, dd] = k.split('-').map(Number); d.setFullYear(y, m - 1, dd);
  let id = +d; while (s.log.some(x => x !== w && x.id === id)) id++;
  w.id = id; w.date = k; s.log.sort((a, b) => a.id - b.id);
}

/* ---------- goals and steps ---------- */
export const goalById = id => GOALS.find(g => g.id === id);
export function stepsOf(s, id) {
  const g = goalById(id);
  return g ? [...g.steps, ...(s.custom[id] || [])] : [];
}
export function pickOf(s, slot) {
  const d = SLOTS[slot], p = s.goals[slot] || { goal: d.goal, step: d.step };
  const steps = stepsOf(s, p.goal);
  if (!steps.length) return { goal: d.goal, step: d.step, ex: stepsOf(s, d.goal)[d.step] };
  const step = clamp(p.step, 0, steps.length - 1);
  return { goal: p.goal, step, ex: steps[step] };
}
export function findEx(s, name) {
  for (const g of GOALS) { const i = stepsOf(s, g.id).findIndex(x => x.n === name); if (i >= 0) return { goal: g, step: i, ex: stepsOf(s, g.id)[i] }; }
  return null;
}
export function rangeOf(s, ex) {
  const hi = s.targets[ex.n] || ex.hi || (ex.t === 'h' ? 20 : 8);
  return { hi, lo: ex.t === 'h' ? Math.max(1, Math.round(hi / 2)) : Math.max(1, hi - 3) };
}
export const setsFor = (s, id) => s.sets[id] || (SLOTS[id] || FIXED[id]).sets;

/* ---------- building a workout ---------- */
export function makeItem(s, id) {
  if (FIXED[id]) { const f = FIXED[id]; return { id, ex: f.ex, label: f.label, t: 'r', mode: f.mode, plan: setsFor(s, id), sets: [] }; }
  const p = pickOf(s, id), r = rangeOf(s, p.ex);
  return { id, ex: p.ex.n, label: p.ex.n, t: p.ex.t, side: p.ex.side || 0, mode: 'goal', goal: p.goal, step: p.step, lo: r.lo, hi: r.hi, plan: setsFor(s, id), sets: [] };
}
/** `past` logs a workout you already did on an earlier day: no clock and no rest timer. */
export function startWorkout(s, plan, now = Date.now(), past = null) {
  const w = PLAN[plan], noon = past ? +fromKey(past) + (now % 36e5) : now;
  s.active = { id: noon, date: past || dayKey(new Date(now)), ...(past ? { past: 1 } : {}), plan, kind: w.kind, start: now, seen: now, gap: 0, warm: [0, 0, 0, 0], phase: 'warm', cur: 0, items: w.items.map(i => makeItem(s, i)) };
  return s.active;
}
export const elapsed = (a, now = Date.now()) => Math.max(0, (a.end || now) - a.start - a.gap);
export const leftIn = it => (it.skip ? 0 : Math.max(0, it.plan - it.sets.length));
export const totals = a => a.items.reduce((t, i) => ({ done: t.done + i.sets.length, all: t.all + (i.skip ? i.sets.length : Math.max(i.plan, i.sets.length)) }), { done: 0, all: 0 });
export function nextItem(a) {
  const n = a.items.length;
  for (let k = 0; k < n; k++) { const i = (a.cur + k) % n; if (leftIn(a.items[i])) return i; }
  return -1;
}
/** After anything changes, point at the next set or finish. */
export function advance(a) {
  const i = nextItem(a);
  if (i < 0) { a.phase = 'done'; a.end = a.end || Date.now(); a.rest = null; return false; }
  a.cur = i; delete a.end; return true;
}

/* ---------- looking back ---------- */
export function lastItem(s, ex) {
  for (let i = s.log.length - 1; i >= 0; i--) for (const it of s.log[i].items) if (it.ex === ex && it.sets.length) return { it, date: s.log[i].date };
  return null;
}
// Pull-ups are one movement wherever they appear in the routine, so they share records.
export const family = ex => (ex === 'Max pull-ups' ? 'Pull-up' : ex);
export function pastSets(s, ex) {
  const f = family(ex), out = [];
  for (const w of s.log) for (const it of w.items) if (family(it.ex) === f) for (const x of it.sets) out.push(x);
  return out;
}
/** A record beats every earlier set done at this weight or heavier. The very first workout sets no records. */
export function isRecord(past, v, kg) { return v > 0 && past.length > 0 && !past.some(p => p.v >= v && p.kg >= kg); }
export function recordFrom(past, v, kg) {
  const top = Math.max(0, ...past.map(p => p.kg));
  if (kg > top) return { by: 'kg', from: top, to: kg };
  return { by: 'v', from: Math.max(0, ...past.filter(p => p.kg >= kg).map(p => p.v)), to: v };
}
/** What to show before a set: last time's numbers, else a sensible first try. */
export function prefill(s, it) {
  const j = it.sets.length, last = lastItem(s, it.ex), prev = it.sets[j - 1];
  const old = last && (last.it.sets[j] || last.it.sets[last.it.sets.length - 1]);
  const v = old ? old.v : prev ? prev.v : it.mode === 'goal' ? it.lo : it.mode === 'opt' ? 8 : 5;
  const kg = prev ? prev.kg : s.kg[it.ex] ?? (last ? last.it.sets[0].kg : /^Weighted /.test(it.ex) ? 2.5 : 0);
  return { v, kg, last: last && last.it.sets[j] ? last.it.sets[j] : null };
}

/* ---------- logging ---------- */
export function logSet(s, v, kg, now = Date.now()) {
  const a = s.active, it = a.items[a.cur], past = pastSets(s, it.ex);
  const mine = a.items.filter(x => family(x.ex) === family(it.ex)).flatMap(x => x.sets);
  const rec = isRecord(past, v, kg) && isRecord([...past, ...mine], v, kg) ? recordFrom([...past, ...mine], v, kg) : null;
  it.sets.push({ v, kg, t: now });
  delete s.kg[it.ex];
  a.lastSet = [a.cur, it.sets.length - 1];
  const show = rec && !it.cheered;
  if (show) it.cheered = 1;
  const more = advance(a);
  if (more && a.past) a.phase = 'set';
  else if (more) { a.phase = 'rest'; a.rest = { end: now + s.opt.rest * 1000, total: s.opt.rest * 1000 }; }
  if (show) { a.pr = { label: it.label, t: it.t, ...rec }; a.phase = 'pr'; a.after = more ? (a.past ? 'set' : 'rest') : 'done'; }
  return a;
}
export function restLeft(a, now = Date.now()) { const r = a.rest; return !r ? 0 : r.held != null ? r.held : Math.max(0, r.end - now); }
export function nudgeRest(a, ms, now = Date.now()) {
  const r = a.rest; if (!r) return;
  if (r.held != null) r.held = Math.max(0, r.held + ms); else r.end = Math.max(now, r.end + ms);
  r.total = Math.max(r.total, restLeft(a, now));
}
export function pauseRest(a, now = Date.now()) {
  const r = a.rest; if (!r) return;
  if (r.held != null) { r.end = now + r.held; delete r.held; } else r.held = Math.max(0, r.end - now);
}

/* ---------- the end of a workout ---------- */
export function summary(s, a) {
  return a.items.filter(i => i.sets.length).map(it => {
    const past = pastSets(s, it.ex), last = lastItem(s, it.ex);
    const best = it.sets.some(x => isRecord(past, x.v, x.kg));
    const sum = x => x.reduce((t, y) => t + y.v, 0), kgs = x => Math.max(...x.map(y => y.kg));
    let diff = 'First time';
    if (last) {
      // Compare like with like: only as many sets as both days had.
      const n = Math.min(last.it.sets.length, it.sets.length), d = sum(it.sets.slice(0, n)) - sum(last.it.sets.slice(0, n)), k = round(kgs(it.sets) - kgs(last.it.sets)), u = it.t === 'h' ? ' s' : Math.abs(d) === 1 ? ' rep' : ' reps';
      diff = best ? 'New best' : k ? (k > 0 ? '+' : '−') + Math.abs(k) + ' kg' : d ? (d > 0 ? '+' : '−') + Math.abs(d) + u : 'Same';
    } else if (best) diff = 'New best';
    return { it, diff, up: diff === 'New best' || diff[0] === '+' };
  });
}
/** Offer a harder step only when every planned set hit the top of the range and none was all-out. */
export function offers(s, a) {
  const out = [];
  for (const it of a.items) {
    if (it.mode !== 'goal') continue;
    const need = setsFor(s, it.id), sets = it.sets.slice(0, need);
    if (sets.length < need || sets.some(x => x.v < it.hi || x.left === 0)) continue;
    const p = pickOf(s, it.id); if (p.goal !== it.goal || p.ex.n !== it.ex) continue;
    const g = goalById(it.goal), next = g.loose ? null : stepsOf(s, it.goal)[it.step + 1] || null;
    const kg = Math.max(...sets.map(x => x.kg));
    out.push({ id: it.id, ex: it.ex, hi: it.hi, t: it.t, n: need, next, kg: it.t === 'r' || it.ex === 'Weighted plank' ? round(kg + 2.5) : null, sure: sets.every(x => x.left > 0) });
  }
  return out;
}
export function finish(s, picks = {}, now = Date.now()) {
  const a = s.active; if (!a) return null;
  const items = a.items.filter(i => i.sets.length);
  if (!items.length) { s.active = null; return null; }
  for (const o of offers(s, a)) {
    if (picks[o.id] === 'step' && o.next) { const it = a.items.find(i => i.id === o.id); s.goals[o.id] = { goal: it.goal, step: it.step + 1 }; }
    if (picks[o.id] === 'kg' && o.kg != null) s.kg[o.ex] = o.kg;
  }
  while (s.log.some(x => x.id === a.id)) a.id++;
  const w = { id: a.id, date: a.date, plan: a.plan, kind: a.kind, ms: a.past ? 0 : elapsed(a, now), items: items.map(({ id, ex, label, t, side, mode, goal, step, lo, hi, plan, sets }) => ({ id, ex, label, t, side, mode, goal, step, lo, hi, plan, sets })) };
  s.log.push(w); s.log.sort((x, y) => x.id - y.id);
  delete s.dates[a.plan];
  s.active = null;
  return w;
}

/* ---------- history ---------- */
export function sessionsOf(s, ex) {
  const out = [];
  for (const w of s.log) for (const it of w.items) if (it.ex === ex && it.sets.length) out.push({ date: w.date, id: w.id, it, sum: it.sets.reduce((t, x) => t + x.v, 0), best: Math.max(...it.sets.map(x => x.v)), kg: Math.max(...it.sets.map(x => x.kg)) });
  return out;
}
export const exercisesDone = s => [...new Set([...s.log].reverse().flatMap(w => w.items.filter(i => i.sets.length).map(i => i.ex)))];
export const bodyNow = s => (s.bw.length ? s.bw[s.bw.length - 1].kg : null);
export function setBody(s, kg, k = dayKey()) { s.bw = s.bw.filter(x => x.d !== k); s.bw.push({ d: k, kg: round(kg) }); s.bw.sort((a, b) => (a.d < b.d ? -1 : 1)); }

/* ---------- saving, loading and backups ---------- */
/** Accepts anything, returns a safe state or null. Unknown or broken parts fall back to defaults. */
export function clean(x) {
  if (!isObj(x) || x.v !== 1 || !Array.isArray(x.log)) return null;
  const s = fresh(), str = (v, n = 80) => String(v ?? '').slice(0, n), day = /^\d{4}-\d\d-\d\d$/;
  const setOk = q => isObj(q) && num(q.v, -1) >= 0;
  const cset = q => ({ v: clamp(Math.round(q.v), 0, 9999), kg: clamp(round(num(q.kg)), 0, 500), t: num(q.t), ...(q.left != null && [0, 1, 3].includes(q.left) ? { left: q.left } : {}) });
  const item = i => ({ id: SLOTS[i.id] || FIXED[i.id] ? i.id : 'plyo', ex: str(i.ex), label: str(i.label || i.ex), t: i.t === 'h' ? 'h' : 'r', side: i.side ? 1 : 0, mode: ['goal', 'max', 'fail', 'opt'].includes(i.mode) ? i.mode : 'opt', goal: goalById(i.goal) ? i.goal : undefined, step: Math.max(0, Math.floor(num(i.step))), lo: num(i.lo, 5), hi: num(i.hi, 8), plan: clamp(Math.floor(num(i.plan, 3)), 1, 30), ...(i.skip ? { skip: 1 } : {}), ...(i.cheered ? { cheered: 1 } : {}), sets: (Array.isArray(i.sets) ? i.sets : []).filter(setOk).map(cset) });
  const work = w => isObj(w) && day.test(w.date) && Array.isArray(w.items) && num(w.id) > 0;
  for (const [g, list] of Object.entries(isObj(x.custom) ? x.custom : {})) if (goalById(g) && Array.isArray(list)) s.custom[g] = list.filter(q => isObj(q) && q.n).map(q => ({ n: str(q.n, 40), t: q.t === 'h' ? 'h' : 'r', own: 1, ...(q.side ? { side: 1 } : {}) }));
  for (const [k, v] of Object.entries(isObj(x.goals) ? x.goals : {})) if (SLOTS[k] && isObj(v) && goalById(v.goal)?.cat === SLOTS[k].cat && num(v.step, -1) >= 0) s.goals[k] = { goal: v.goal, step: Math.floor(v.step) };
  for (const [k, v] of Object.entries(isObj(x.sets) ? x.sets : {})) if ((SLOTS[k] || FIXED[k]) && num(v) > 0) s.sets[k] = clamp(Math.round(v), 1, 10);
  for (const f of ['targets', 'kg']) for (const [k, v] of Object.entries(isObj(x[f]) ? x[f] : {})) if (num(v, -1) >= 0) s[f][str(k)] = v;
  s.bw = (Array.isArray(x.bw) ? x.bw : []).filter(b => isObj(b) && day.test(b.d) && num(b.kg) > 0).map(b => ({ d: b.d, kg: round(b.kg) })).sort((a, b) => (a.d < b.d ? -1 : 1));
  const o = isObj(x.opt) ? x.opt : {}; s.opt = { rest: clamp(num(o.rest, 90), 15, 600), beep: o.beep !== false, awake: o.awake !== false };
  s.log = x.log.filter(work).map(w => ({ id: w.id, date: w.date, plan: clamp(Math.floor(num(w.plan)), 0, 5), kind: ['push', 'pull', 'legs'].includes(w.kind) ? w.kind : 'push', ms: Math.max(0, num(w.ms)), items: w.items.filter(i => isObj(i) && i.ex).map(item) })).sort((a, b) => a.id - b.id);
  for (const [k, v] of Object.entries(isObj(x.dates) ? x.dates : {})) if (PLAN[k] && day.test(v)) s.dates[k] = v;
  s.backup = num(x.backup);
  const a = x.active;
  if (work(a) && a.items.length && ['warm', 'set', 'rest', 'go', 'pr', 'done'].includes(a.phase)) {
    s.active = { ...a, items: a.items.filter(i => isObj(i) && i.ex).map(item), cur: clamp(Math.floor(num(a.cur)), 0, a.items.length - 1), start: num(a.start, a.id), seen: num(a.seen, a.id), gap: Math.max(0, num(a.gap)), warm: Array.isArray(a.warm) ? a.warm : [0, 0, 0, 0] };
    if (!s.active.items.length || s.active.cur >= s.active.items.length || !PLAN[s.active.plan]) s.active = null;
    else if (s.active.phase === 'rest' && !isObj(a.rest)) s.active.phase = 'set';
    else if (s.active.lastSet && !s.active.items[s.active.lastSet[0]]?.sets[s.active.lastSet[1]]) s.active.lastSet = null;
    if (s.active && s.active.phase === 'pr' && !isObj(a.pr)) s.active.phase = 'set';
  }
  return s;
}
export const backupDue = s => s.log.filter(w => w.id > s.backup).length >= 12;
