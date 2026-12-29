import { GOALS, SLOTS, FIXED, PLAN, WARM, ART, ART_KG, CUES, GENERIC, CATS } from './data.js';
import * as L from './logic.js';

/* ---------- state ---------- */
const APP = "SM's Bodyweight Push/Pull/Legs";
let S = load(), saveFailed = false;
const ui = { stack: [{ v: 'home' }], sel: null, past: null, inp: null, hold: null, picks: {} };
const $ = q => document.querySelector(q), root = $('#app');
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function load() {
  try { const t = localStorage.getItem(L.KEY); if (!t) return L.fresh(); const s = L.clean(JSON.parse(t)); if (s) return s; localStorage.setItem(L.KEY + '-broken', t); } catch { /* fall through */ }
  return L.fresh();
}
const AWAY = 5 * 60e3, isAway = () => !!S.active && Date.now() - S.active.seen > AWAY;
function save() {
  if (S.active && !isAway()) S.active.seen = Date.now(); // a long absence is only cleared by choosing what to do about it
  try { localStorage.setItem(L.KEY, JSON.stringify(S)); saveFailed = false; }
  catch { if (!saveFailed) toast('This phone would not save. Export a backup now.'); saveFailed = true; }
}

/* ---------- words ---------- */
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const mins = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 100 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const mmss = ms => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const dateOf = k => { const d = L.fromKey(k); return `${DAYS[L.weekday(k)]} ${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()}`; };
const short = k => dateOf(k).split(' ').slice(0, 3).join(' ');
const setTxt = (x, t) => x.v + (t === 'h' ? ' s' : '');
const setsTxt = it => { const kg = [...new Set(it.sets.map(x => x.kg))]; return kg.length === 1 ? it.sets.map(x => setTxt(x, it.t)).join(', ') + (kg[0] ? ` at +${kg[0]} kg` : '') : it.sets.map(x => setTxt(x, it.t) + (x.kg ? ` (+${x.kg})` : '')).join(', '); };
const LEFT = { r: [[3, '3 or more'], [1, '1 to 2'], [0, 'None']], h: [[3, '5 or more'], [1, '1 to 4'], [0, 'None']] };
const leftTxt = (x, t) => (x.left == null ? '' : LEFT[t].find(q => q[0] === x.left)[1] + ' left');
const unit = it => (it.t === 'h' ? 'seconds' : it.side ? 'reps each side' : 'reps');
const goalTxt = it => (it.mode === 'goal' ? `${it.lo} to ${it.hi} ${unit(it)}` : it.mode === 'max' ? 'max reps, stop before failure' : it.mode === 'fail' ? 'go to failure' : 'keep every rep sharp');
const roleOf = it => (SLOTS[it.id] ? (SLOTS[it.id].role === 'Core' ? 'Core' : `${SLOTS[it.id].role} ${CATS[SLOTS[it.id].cat].toLowerCase()}`) : FIXED[it.id]?.role || '');

/* ---------- pieces ---------- */
const url = f => `--a:url(art/${f}.svg)`;
const artFor = (ex, kg) => (kg > 0 && ART_KG[ex]) || ART[ex];
function tile(ex, tone, { kg = 0, lg = 0, alt = '' } = {}) {
  const a = artFor(ex, kg);
  return `<span class="tile ${tone}${lg ? ' lg' : ''}" aria-hidden="true">${a ? `<i class="art" style="${url(a[0] + (lg ? '' : '-s'))}"></i>` : esc(alt || ex.split(/[\s-]+/).filter(w => /^[a-z]/i.test(w)).slice(0, 3).map(w => w[0].toUpperCase()).join(''))}</span>`;
}
const btn = (a, t, { c = '', x = '', dis = 0 } = {}) => `<button class="btn ${c}" data-a="${a}" data-x="${esc(x)}"${dis ? ' disabled' : ''}>${t}</button>`;
const link = (a, t, x = '') => `<button class="link" data-a="${a}" data-x="${esc(x)}">${t}</button>`;
const top = (t = 'Back', right = '') => `<div class="bar">${link('back', t)}${right}</div>`;
const seg = (a, opts, on, label) => `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v, t]) => `<button data-a="${a}" data-x="${esc(v)}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
const stepper = (key, val, { xl = 0, min = 0, less = 'Less', more = 'More', cls = 'num', size = '' } = {}) => `<button class="step ${xl ? 'xl' : ''}" data-a="dec" data-x="${key}" aria-label="${less}"${val <= min ? ' disabled' : ''}>−</button><span class="${cls} c" data-v="${key}" data-min="${min}" style="${size}">${val}</span><button class="step ${xl ? 'xl' : ''}" data-a="inc" data-x="${key}" aria-label="${more}">+</button>`;
const CHECK = '<svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9.5 7 13.5 15 5"/></svg>';
function bars(list, show = v => v) {
  const hi = Math.max(1, ...list.map(x => x.v));
  return `<div class="bars" role="img" aria-label="${esc(list.map(x => `${x.l}: ${show(x.v)}`).join(', '))}">${list.map(x => `<div><span class="b">${show(x.v)}</span><i style="height:${Math.round((x.v / hi) * 78)}%"></i></div>`).join('')}</div><p class="small dim" style="margin-top:8px">${esc(list[0].l)}${list.length > 1 ? ` to ${esc(list[list.length - 1].l)}` : ''}</p>`;
}
/** The phone's own date picker, under a label that always reads the same way. */
const dateTxt = k => (!k ? 'Set date' : k === L.dayKey() ? 'Today, ' + short(k) : dateOf(k));
const dateBox = (id, k, label, { min = '', max = '' } = {}) => `<label class="date"><span>${dateTxt(k)}</span><svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h13v11.5h-13zM2.5 8h13M6 2v3.500M12 2v3.500"/></svg><input type="date" data-d="${id}" value="${k || ''}" min="${min}" max="${max}" aria-label="${esc(label)}"></label>`;
const homeDate = k => ui.past || (S.dates[k] >= L.dayKey() ? S.dates[k] : L.dayKey());
const page = (body, cls = '') => `<div class="page ${cls}">${body}</div>`;
const foot = b => `<div class="foot">${b}</div>`;

/* ---------- the Home Screen hint: Safari and the installed app keep separate data ---------- */
const HINT = L.KEY + '-hint', embedded = !!window.claude || window.top !== window;
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function hint() {
  let off = embedded || installed() || !matchMedia('(pointer:coarse)').matches; try { off ||= !!localStorage.getItem(HINT); } catch { /* show it */ }
  return off ? '' : `<div class="card" style="border:2px solid var(--sage)"><p class="b">Add this to your Home Screen first</p><p class="dim" style="margin-top:4px">${/iP(hone|ad|od)/.test(navigator.userAgent) ? 'Tap Share, then Add to Home Screen.' : 'Open the browser menu, then Add to Home screen.'} Workouts you log in the browser may not carry over to the app.</p>${link('hintoff', 'Got it')}</div>`;
}

/* ---------- screens ---------- */
const V = {
  home() {
    const today = L.dayKey(), { done } = L.roundOf(S), k = ui.sel ?? L.nextPlan(S), next = L.nextPlan(S), w = PLAN[k], a = S.active, was = done[k], date = homeDate(k);
    const last = S.log.filter(x => x.plan === k).at(-1), late = !was && S.dates[k] < today && !ui.past;
    const items = w.items.map(id => {
      const it = L.makeItem(S, id), sl = SLOTS[id], old = L.lastItem(S, it.ex), kg = old ? old.it.sets[0].kg : 0;
      const note = sl ? `${sl.role}, ${!S.sets[id] && sl.range ? sl.range : plural(it.plan, 'set')}` : S.sets[id] ? `${plural(it.plan, 'set')}, ${it.mode === 'max' ? 'stop before failure' : it.mode === 'fail' ? 'to failure' : 'optional'}` : FIXED[id].note;
      return `<div class="item">${tile(it.ex, w.kind, { kg, alt: sl ? stepNo(it.goal, it.step) : '' })}<div class="x"><div class="b">${esc(it.label)}</div><div class="small dim">${note}</div></div><button class="chip" data-a="pick" data-x="${id}" aria-label="Change ${esc(it.label)}">Change</button></div>`;
    }).join('');
    const cta = a ? btn('resume', `Carry on with ${PLAN[a.plan].full}`) : was ? btn('start', `Do ${w.full} again`, { x: k, c: 'line' }) : date < today ? btn('startpast', `Log it for ${dateOf(date)}`, { x: k }) : date > today ? btn('start', 'Start it today instead', { x: k, c: 'line' }) : btn('start', 'Start workout', { x: k });
    const sub = i => (done[i] ? CHECK + short(done[i].date) : S.dates[i] >= today ? (S.dates[i] === today ? 'Today' : short(S.dates[i])) : i === next ? 'Next' : '');
    return page(`<div class="b c">${esc(APP)}</div>
${hint()}<div class="bar">${link('go', 'My goals', 'plan')}${link('go', 'History', 'history')}${link('go', 'Settings', 'settings')}</div>
<div class="six">${PLAN.map((p, i) => `<button data-a="sel" data-x="${i}" aria-pressed="${i === k}"><span class="b">${p.full}</span>${sub(i) ? `<span class="small">${done[i] ? '<span class="hide">Done </span>' : ''}${sub(i)}</span>` : ''}</button>`).join('')}</div>
<div class="day ${w.kind}"><h1 tabindex="-1">${w.full}</h1><p style="margin-top:5px">${was ? `Done ${dateOf(was.date)}${was.ms ? `, ${mins(was.ms)}` : ''}` : late ? `Was planned for ${dateOf(S.dates[k])}` : last ? `Last done ${dateOf(last.date)}` : `${plural(w.items.length, 'exercise')} after the warm-up`}</p></div>
<div class="card when">${was ? `<div class="row"><span class="b">Saved in your history</span>${link('session', 'See or edit', was.id)}</div>` : `<div class="row"><span class="b">Date</span>${dateBox('home', date, 'Date of this workout')}</div>`}<div class="row"><span class="small dim">${k === 0 && L.roundOf(S).last === 5 && !was ? 'The post rests a day before this one.' : 'Plan ahead, or log an earlier day.'}</span>${link('go', 'All dates', 'dates')}</div></div>
<div class="list">${items}</div>${foot(cta)}`);
  },

  dates() {
    const today = L.dayKey(), { done } = L.roundOf(S);
    return page(`${top()}<div><h1 tabindex="-1">Dates</h1><p class="dim" style="margin-top:6px">Pick any date for each workout. You can still do them in any order, on any day.</p></div><div class="list">${PLAN.map((p, i) => `<div class="item" style="min-height:68px"><span class="x b">${p.full}</span>${done[i] ? link('session', `Done ${dateOf(done[i].date)}`, done[i].id) : dateBox('plan:' + i, S.dates[i] >= today ? S.dates[i] : '', `Date for ${p.full}`, { min: today })}</div>`).join('')}</div><p class="small dim">The post goes push, pull, legs twice, then rests a day. Dates are only for you: nothing is skipped or marked as missed.</p>${Object.keys(S.dates).length ? btn('nodates', 'Clear these dates', { c: 'line' }) : ''}<div style="height:20px"></div>`);
  },

  plan() {
    const group = (name, tone, ids) => `<div><div class="row ${tone}" style="padding:10px 16px;border-radius:16px 16px 0 0"><span class="num" style="font-size:24px">${name}</span></div><div class="list" style="border-radius:0 0 16px 16px">${ids.map(id => {
      const sl = SLOTS[id];
      if (!sl) return `<button class="item" data-a="pick" data-x="${id}"><span class="x"><span class="b">${FIXED[id].label}</span><br><span class="small dim">${id === 'max' ? 'Every push and legs workout' : id === 'fail' ? 'Pull 1 and 2, to failure' : 'Legs 1 and 2, optional'}</span></span><span class="small b">${plural(L.setsFor(S, id), 'set')}</span></button>`;
      const p = L.pickOf(S, id), g = L.goalById(p.goal);
      return `<button class="item" data-a="pick" data-x="${id}"><span class="x"><span class="b">${esc(p.ex.n)}</span><br><span class="small dim">${sl.role}, ${sl.days[0] === 'E' ? 'e' + sl.days.slice(1) : sl.days}</span></span><span class="small b">${g.loose || L.stepsOf(S, p.goal).length < 2 ? plural(L.setsFor(S, id), 'set') : 'Step ' + stepNo(p.goal, p.step).replace('/', ' of ')}</span></button>`;
    }).join('')}</div></div>`;
    return page(`${top()}<h1 tabindex="-1">My goals</h1><p class="dim">Tap one to change the exercise, sets or target. Changes apply everywhere it appears.</p>${group('Push', 'push', ['push1', 'push2', 'pushA'])}${group('Pull', 'pull', ['pull1', 'pull2', 'pullA', 'fail'])}${group('Legs and core', 'legs', ['legs1', 'plyo', 'core'])}${group('Extra pull-ups', 'rest', ['max'])}<div style="height:20px"></div>`);
  },

  pick(p) {
    const id = p.x, sl = SLOTS[id], d = p.d;
    if (!sl) return page(`${top('Cancel')}<h1 tabindex="-1">${FIXED[id].label}</h1><p class="dim">${id === 'max' ? 'In every push and legs workout. The post says 2 to 3 sets, stopping before failure.' : id === 'fail' ? 'Ends every pull workout. The post says 1 set to failure.' : 'Optional in legs workouts. Skip it whenever you like.'}</p><div class="card row"><span class="b">Sets</span><span class="row">${stepper('dsets', d.sets, { min: 1, size: 'font-size:36px;width:48px', less: 'Fewer sets', more: 'More sets' })}</span></div>${foot(btn('savepick', 'Save'))}`);
    const steps = L.stepsOf(S, d.goal), g = L.goalById(d.goal), ex = steps[d.step], tone = sl.cat;
    return page(`${top('Cancel')}<div><h1 tabindex="-1">${sl.role === 'Core' ? 'Core' : `${sl.role} ${CATS[sl.cat].toLowerCase()}`}</h1><p class="small dim" style="margin-top:4px">${sl.days}</p></div>
<h2>Goal</h2><div class="chips">${GOALS.filter(q => q.cat === sl.cat).map(q => `<button class="chip" data-a="pgoal" data-x="${q.id}" aria-pressed="${q.id === d.goal}">${q.name}</button>`).join('')}</div>
<div><h2>${g.loose ? 'Pick one' : steps.length < 2 ? 'Exercise' : 'Your step, easiest first'}</h2><p class="small dim">${g.src}</p></div>
<div style="display:grid;gap:7px">${steps.map((q, i) => `<button class="item ${i === d.step ? tone : ''}" data-a="pstep" data-x="${i}" aria-pressed="${i === d.step}" style="min-height:52px;padding:4px 14px;border-radius:13px;${i === d.step ? '' : 'background:var(--card)'}">${g.loose ? '' : `<span class="num" style="font-size:22px;width:20px">${i + 1}</span>`}<span class="x b">${esc(q.n)}</span></button>`).join('')}</div>
${p.add ? `<form class="card" data-f="addstep" style="display:grid;gap:12px"><label class="b" for="own">Name of the step</label><input class="in" id="own" maxlength="40" autocomplete="off" value="${esc(p.own || '')}" placeholder="From the wiki, or your own">${seg('ownt', [['r', 'Reps'], ['h', 'Timed hold']], p.ot || 'r', 'How to count it')}<div class="seg"><button type="button" data-a="addoff">Cancel</button><button type="submit" class="push">Add step</button></div></form>` : `<div class="links">${link('addon', 'Add your own step')}${ex.own ? link('delstep', `Remove ${esc(ex.n)}`) : ''}</div>`}
<div class="list"><div class="row" style="min-height:68px"><span class="b">Sets${sl.range ? `<br><span class="small dim" style="font-weight:400">Post says ${sl.range}</span>` : ''}</span><span class="row">${stepper('dsets', d.sets, { min: 1, size: 'font-size:32px;width:48px', less: 'Fewer sets', more: 'More sets' })}</span></div>
<div class="row" style="min-height:68px"><span class="b">Move up at<br><span class="small dim" style="font-weight:400">${ex.t === 'h' ? 'seconds in every set' : ex.side ? 'reps a side, every set' : 'reps in every set'}</span></span><span class="row">${stepper('dhi', d.hi, { min: ex.t === 'h' ? 5 : 3, size: 'font-size:32px;width:48px', less: 'Lower target', more: 'Higher target' })}</span></div></div>
${foot(btn('savepick', 'Use this'))}`);
  },

  work() {
    const a = S.active; if (!a) return V.home();
    return W[a.phase](a);
  },

  all() {
    const a = S.active; if (!a) return V.home();
    const t = L.totals(a);
    return page(`${top('Back', clock(a))}<div><h1 tabindex="-1">${PLAN[a.plan].full} so far</h1><p class="dim" style="margin-top:5px">${t.done} of ${t.all} sets done</p></div>
<div class="list">${a.items.map((it, i) => { const tone = toneOf(it, a.kind), n = Math.max(it.skip ? 0 : it.plan, it.sets.length); return `<div class="item ${it.skip && !it.sets.length ? 'off' : ''}" style="min-height:88px">${tile(it.ex, tone, { kg: it.sets.at(-1)?.kg })}<div class="x"><div class="b">${esc(it.label)}${it.skip && !it.sets.length ? ' (skipped)' : ''}</div><div class="boxes" aria-label="${it.sets.length} of ${n} sets done">${Array.from({ length: n }, (_, j) => (it.sets[j] ? `<span class="box on ${tone}">${it.sets[j].v}</span>` : '<span class="box"></span>')).join('')}</div></div><div style="display:grid;justify-items:end">${it.sets.length ? link('edit', 'Edit', i) : ''}${L.leftIn(it) ? (i === a.cur ? '' : link('jump', 'Start', i)) : link('more', 'Add set', i)}</div></div>`; }).join('')}</div>
${foot(btn('leave', 'End workout', { c: 'line' }) + btn('back', 'Continue'))}`);
  },

  edit(p) {
    const it = srcOf(p)?.items[p.x]; if (!it || !it.sets.length) return p.sid ? V.history({}) : V.all();
    const j = Math.min(p.j, it.sets.length - 1);
    return page(`${top('Cancel')}<div><h1 tabindex="-1">Edit ${esc(it.label.toLowerCase())}</h1><p class="dim" style="margin-top:5px">Pick a set, then fix it.</p></div>
<div class="chips">${it.sets.map((x, i) => `<button class="chip" data-a="eset" data-x="${i}" aria-pressed="${i === j}">Set ${i + 1}: ${setTxt(x, it.t)}</button>`).join('')}</div>
<div class="card"><h2>${it.t === 'h' ? 'Seconds' : 'Reps'}</h2><div class="row" style="margin-top:8px">${stepper('ev', p.v, { xl: 1, size: 'font-size:96px', less: 'Fewer', more: 'More' })}</div></div>
${kgRow(it, 'ekg', p.kg)}
${it.mode === 'goal' ? `<div class="card"><h2>${it.t === 'h' ? 'Seconds' : 'Reps'} you had left</h2><div style="margin-top:12px">${seg('eleft', LEFT[it.t], p.left, 'Left in the set')}</div></div>` : ''}
${btn('delset', `Delete set ${j + 1}`, { c: 'line' })}${foot(btn('saveset', 'Save changes'))}`);
  },

  leave() {
    const a = S.active; if (!a) return V.home();
    const t = L.totals(a);
    return page(`${top('Back to workout')}<div class="grow"><h1 tabindex="-1">${t.done ? 'End this workout?' : 'Leave this workout?'}</h1><p class="dim">${t.done ? `You have logged ${plural(t.done, 'set')}. Finishing keeps ${t.done === 1 ? 'it' : 'them'}.` : 'You have not logged any sets, so there is nothing to save.'}</p></div>${foot(t.done ? btn('discard', 'Throw it away', { c: 'line' }) + btn('wrap', 'Finish and save') : btn('discard2', 'Leave'))}`);
  },
  discard() {
    const t = L.totals(S.active || { items: [] });
    return page(`${top('Back')}<div class="grow"><h1 tabindex="-1">Throw away ${plural(t.done, 'set')}?</h1><p class="dim">This cannot be undone.</p></div>${foot(btn('discard2', 'Throw it away', { c: 'line' }) + btn('resume', 'Keep it'))}`);
  },

  resume() {
    const a = S.active; if (!a) return V.home();
    const t = L.totals(a), it = a.items[a.cur], away = Date.now() - ui.away;
    return page(`<div class="grow"><div class="${a.kind}" style="height:clamp(130px,26vh,190px);border-radius:16px;padding:14px"><i class="art" style="${url((ART[it.ex] || ART['Warm-up'])[0])}"></i></div><div><h1 tabindex="-1" style="font-size:46px">Carry on with ${PLAN[a.plan].full}?</h1><p class="dim" style="margin-top:8px">You left ${away > 36e5 * 20 ? 'on ' + dateOf(a.date) : mins(away) + ' ago'}. Everything you logged is saved.</p></div><div class="card"><div class="row b"><span>${t.done} of ${t.all} sets done</span><span>${mmss(L.elapsed(a, ui.away))}</span></div><div class="track" style="margin-top:12px"><i style="width:${Math.round((t.done / Math.max(1, t.all)) * 100)}%"></i></div>${a.phase === 'done' ? '' : `<p class="dim" style="margin-top:12px">Next: ${esc(it.label)}, set ${it.sets.length + 1} of ${Math.max(it.plan, it.sets.length + 1)}</p>`}</div></div>${foot(btn(t.done ? 'wrap' : 'discard2', t.done ? 'Finish here and save' : 'Leave it', { c: 'line', x: 'away' }) + btn('carry', 'Carry on'))}`);
  },

  history(p) {
    const names = L.exercisesDone(S), log = [...S.log].reverse(), pu = L.sessionsOf(S, 'Max pull-ups').slice(-6);
    if (!log.length) return page(`${top('Back', link('go', 'Body weight', 'weight'))}<h1 tabindex="-1">History</h1><div class="card"><p class="b">Nothing here yet</p><p class="dim" style="margin-top:4px">Your first saved workout will show up here, with a chart for every exercise.</p></div>`);
    const n = p.n || 5;
    return page(`${top('Back', link('go', 'Body weight', 'weight'))}<h1 tabindex="-1">History</h1>
${pu.length ? `<div class="card"><h2>Pull-ups, best set each session</h2>${bars(pu.map(x => ({ v: x.best, l: dateOf(x.date) })))}</div>` : ''}
<div class="card"><h2>By exercise</h2><div class="chips" style="margin-top:12px">${names.map(x => `<button class="chip" data-a="ex" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
<div class="list">${log.slice(0, n).map(w => `<button class="item" data-a="session" data-x="${w.id}"><span class="x"><span class="b">${dateOf(w.date)}, ${PLAN[w.plan].full}</span><br><span class="small dim">${esc(w.items[0].label)} ${esc(setsTxt(w.items[0]))}</span></span><span class="small dim">${w.ms ? mins(w.ms) : ''}</span></button>`).join('')}</div>${log.length > n ? btn('older', 'Show older', { c: 'line' }) : ''}<div style="height:20px"></div>`);
  },

  session(p) {
    const w = S.log.find(q => String(q.id) === p.x); if (!w) return V.history({});
    return page(`${top()}<div><h1 tabindex="-1">${PLAN[w.plan].full}</h1>${w.ms ? `<p class="dim" style="margin-top:5px">${mins(w.ms)}</p>` : ''}</div><div class="card row"><span class="b">Date</span>${dateBox('session', w.date, 'Date of this workout', { max: L.dayKey() })}</div><div class="list">${w.items.map((it, i) => `<div class="item"><span class="x"><span class="b">${esc(it.label)}</span><br><span class="dim">${esc(setsTxt(it))}</span></span>${link('sedit', 'Edit', w.id + ':' + i).replace('<button', `<button aria-label="Edit ${esc(it.label)}"`)}</div>`).join('')}</div>${foot(p.sure ? `<p class="c b">Delete this workout for good?</p>${btn('unsure', 'Keep it')}${btn('delwork', 'Delete it', { c: 'line', x: w.id })}` : btn('suredel', 'Delete workout', { c: 'line' }))}`);
  },

  exercise(p) {
    const list = L.sessionsOf(S, p.x), f = L.findEx(S, p.x), hold = (list.at(-1)?.it.t || f?.ex.t) === 'h', u = hold ? ' s' : '', tone = f?.goal.cat || 'pull';
    const name = p.x, head = `${top()}<div class="row"><div><h1 tabindex="-1">${esc(name)}</h1>${f && !f.goal.loose && L.stepsOf(S, f.goal.id).length > 1 ? `<p class="dim" style="margin-top:6px">${f.goal.name}, step ${f.step + 1} of ${L.stepsOf(S, f.goal.id).length}</p>` : ''}</div>${tile(name, tone, { lg: 1, kg: list.at(-1)?.kg })}</div>`;
    if (!list.length) return page(`${head}<div class="card"><p class="b">No sets yet</p><p class="dim" style="margin-top:4px">Log this once and its chart starts here.</p></div>`);
    const kg = Math.max(...list.map(x => x.kg)), c = list.slice(-6);
    return page(`${head}<div class="stats"><div class="card"><div class="num">${Math.max(...list.map(x => x.best))}${u}</div><div class="small dim" style="margin-top:6px">Best set</div></div><div class="card"><div class="num">${kg ? '+' + kg : Math.max(...list.map(x => x.sum)) + u}</div><div class="small dim" style="margin-top:6px">${kg ? 'Most kg' : 'Best total'}</div></div><div class="card"><div class="num">${list.length}</div><div class="small dim" style="margin-top:6px">Workouts</div></div></div>
<div class="card"><h2>Total ${hold ? 'seconds' : 'reps'} each workout</h2>${bars(c.map(x => ({ v: x.sum, l: dateOf(x.date) })))}</div>
<div class="list">${[...list].reverse().slice(0, 20).map(x => { const r = x.it.sets.filter(q => q.left != null); const w = r.length ? Math.min(...r.map(q => q.left)) : null; return `<div class="item"><span class="x"><span class="b">${esc(setsTxt(x.it))}</span><br><span class="small dim">${dateOf(x.date)}</span></span>${w == null ? '' : `<span class="small dim">${LEFT[x.it.t].find(q => q[0] === w)[1]} left</span>`}</div>`; }).join('')}</div><div style="height:20px"></div>`);
  },

  weight() {
    const b = S.bw, now = L.bodyNow(S), c = b.slice(-30);
    let svg = '';
    if (c.length > 1) {
      const lo = Math.min(...c.map(x => x.kg)), hi = Math.max(...c.map(x => x.kg)), pad = Math.max(.5, (hi - lo) * .15), t0 = L.fromKey(c[0].d) - 0, t1 = L.fromKey(c.at(-1).d) - 0;
      const pt = c.map(x => [8 + ((L.fromKey(x.d) - t0) / (t1 - t0)) * 304, 126 - ((x.kg - lo + pad) / (hi - lo + 2 * pad)) * 112]);
      svg = `<div class="card"><h2>Trend</h2><svg viewBox="0 0 320 136" role="img" aria-label="Body weight from ${c[0].kg} to ${c.at(-1).kg} kg" style="display:block;width:100%;margin-top:10px" fill="none"><path d="M0 14H320M0 70H320M0 126H320" stroke="#163832"/><path d="M${pt.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L')}" stroke="#8EB69B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pt.at(-1)[0]}" cy="${pt.at(-1)[1].toFixed(1)}" r="6" fill="#DAF1DE"/></svg><div class="row small dim" style="margin-top:6px"><span>${dateOf(c[0].d)}: ${c[0].kg} kg</span><span>${dateOf(c.at(-1).d)}: ${c.at(-1).kg} kg</span></div></div>`;
    }
    const load = ['Pull-up', 'Parallel bar dip', 'Weighted dip', 'Ring dip', 'Weighted ring dip'].map(ex => [ex, L.lastItem(S, ex)]).filter(x => x[1]);
    return page(`${top()}<h1 tabindex="-1">Body weight</h1><form class="card" data-f="weight" style="display:grid;gap:14px"><div class="row" style="justify-content:center;align-items:baseline"><label class="hide" for="bw">Body weight in kg</label><input class="kg" id="bw" inputmode="decimal" autocomplete="off" maxlength="5" value="${ui.bw ?? now ?? ''}" placeholder="0.0"><span class="dim" style="font-size:20px;flex:1">kg</span></div><div class="row"><span class="b">Date</span>${dateBox('bw', ui.bwd || L.dayKey(), 'Date of this weight', { max: L.dayKey() })}</div><button class="btn" type="submit">Save weight</button></form>${svg}
${now ? `<div class="card"><h2>What you really lift</h2>${(load.length ? load.map(([ex, l]) => [ex, l.it.sets[0].kg]) : [['Pull-up', 0], ['Dip', 0]]).map(([ex, kg]) => `<div class="row" style="margin-top:12px"><span>${ex}${kg ? ` with ${kg} kg` : ''}</span><span class="b">${L.round(now + kg)} kg</span></div>`).join('')}<p class="small dim" style="margin-top:12px">Body weight plus anything you add.</p></div>` : '<p class="dim">Weigh in now and then to see your real load on pull-ups and dips.</p>'}
${b.length ? `<div class="list">${[...b].reverse().slice(0, 8).map(x => `<div class="item" style="min-height:52px"><span class="x">${dateOf(x.d)}</span><span class="b">${x.kg} kg</span>${link('delbw', 'Delete', x.d)}</div>`).join('')}</div>` : ''}<div style="height:20px"></div>`);
  },

  settings() {
    const sw = (k, t, d) => `<div class="item"><span class="x"><span class="b">${t}</span><br><span class="small dim">${d}</span></span><button class="chip" data-a="opt" data-x="${k}" aria-pressed="${S.opt[k]}" aria-label="${t}" style="min-width:66px;${S.opt[k] ? 'background:var(--sage);color:var(--bg)' : ''}">${S.opt[k] ? 'On' : 'Off'}</button></div>`;
    const r = S.opt.rest * 1000;
    return page(`${top()}<h1 tabindex="-1">Settings</h1><div class="card"><h2>Rest between sets</h2><div style="margin:12px 0">${seg('rest', [[60, '1:00'], [90, '1:30'], [120, '2:00'], [180, '3:00']], S.opt.rest, 'Rest between sets')}</div><p class="small dim">The post says 1 to 2 minutes.</p></div>
<div class="list">${sw('beep', 'Beep', 'Mixes with your music. Turn off silent mode to hear it')}${sw('awake', 'Keep screen on', 'During a workout')}</div>
<div class="card" style="display:grid;gap:12px"><div><h2>Your data</h2><p class="dim" style="margin-top:4px">${plural(S.log.length, 'workout')}, saved on this phone only. ${S.backup ? 'Last backup ' + dateOf(L.dayKey(new Date(S.backup))) + '.' : S.log.length ? 'Not backed up yet.' : ''}</p></div>${btn('export', 'Export backup')}${ui.dump ? `<p class="small dim">This page cannot save files. Copy the text below and keep it somewhere safe.</p><textarea class="in" id="dump" readonly aria-label="Backup text">${esc(ui.dump)}</textarea>${btn('copy', 'Copy backup text', { c: 'line' })}` : ''}${btn('go', 'Restore from backup', { c: 'line', x: 'restore' })}</div>
<p class="small dim">Most exercise drawings are from <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noopener">Workout Guide</a> by Bryl Lim, with poses from Everkinetic, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Cropped and recolored, with line weight changed.</p><div style="height:20px"></div>`);
  },

  restore(p) {
    if (p.data) { const d = p.data; return page(`${top('Cancel')}<div class="grow"><h1 tabindex="-1">Replace everything here?</h1><p class="dim">The backup has ${plural(d.log.length, 'workout')}${d.log.length ? `, the latest from ${dateOf(d.log.at(-1).date)}` : ''}. This phone has ${plural(S.log.length, 'workout')}, which will be replaced.</p></div>${foot(btn('back', 'Cancel', { c: 'line' }) + btn('dorestore', 'Replace with backup'))}`); }
    return page(`${top()}<h1 tabindex="-1">Restore</h1><p class="dim">You will see what is in the backup before anything changes.</p><div class="card" style="display:grid;gap:12px"><label class="b" for="file">Choose your backup file</label><input class="in" id="file" type="file" accept=".json,application/json,text/plain" style="padding-top:11px"></div><form class="card" data-f="paste" style="display:grid;gap:12px"><label class="b" for="paste">Or paste backup text</label><textarea class="in" id="paste"></textarea><button class="btn line" type="submit">Read this text</button></form>${p.err ? `<p class="b" role="alert">${esc(p.err)}</p>` : ''}`);
  },

  guide(p) {
    const ex = p.x, f = L.findEx(S, ex), a = artFor(ex, p.kg), tone = f?.goal.cat || 'pull', cues = CUES[ex] || CUES[f?.goal.name] || GENERIC, next = f && !f.goal.loose && L.stepsOf(S, f.goal.id)[f.step + 1];
    const fig = (n, l) => `<figure><div class="${tone}"><i class="art" style="${url(n)}"></i></div>${l || ''}</figure>`;
    return page(`${top()}<div><h1 tabindex="-1">${ex === 'Max pull-ups' ? 'Max pull-ups' : esc(ex)}</h1>${next ? `<p class="dim" style="margin-top:6px">Next step: ${esc(next.n)}</p>` : ''}</div>${a ? `<div class="card pics" style="padding:14px">${fig(a[1], a[3])}${a[2] ? fig(a[2], a[4]) : ''}</div>` : ''}<ol class="list cues">${cues.map(c => `<li><span>${c}</span></li>`).join('')}</ol>${foot(btn('back', 'Got it'))}`);
  },
};

const stepNo = (g, i) => (L.goalById(g).loose || L.stepsOf(S, g).length < 2 ? '' : `${i + 1}/${L.stepsOf(S, g).length}`);
const toneOf = (it, kind) => (SLOTS[it.id] ? SLOTS[it.id].cat : it.id === 'plyo' ? 'legs' : 'pull');
const canKg = it => it.t === 'r' || it.ex === 'Weighted plank';
const kgRow = (it, key, v) => (canKg(it) ? `<div class="card row" style="padding:9px 12px 9px 18px"><span style="font-weight:500">Added weight</span><span class="row" style="gap:6px">${stepper(key, v, { cls: 'b', size: 'width:52px', less: 'Less weight', more: 'More weight' })}<span class="dim">kg</span></span></div>` : '');
const clock = a => (a.past ? `<span class="b">${dateOf(a.date)}</span>` : `<span class="b" data-clock>${mmss(L.elapsed(a))}</span>`);

/* ---------- the workout itself, one screen per phase ---------- */
const W = {
  warm(a) {
    const list = WARM[a.kind];
    return page(`${top('Back')}<div><h1 tabindex="-1">${PLAN[a.plan].name} warm-up</h1><p class="dim" style="margin-top:6px">Tick each one off, or skip if you are already warm.</p></div><div class="list">${list.map(([n, d], i) => `<button class="item" data-a="warm" data-x="${i}" aria-pressed="${!!a.warm[i]}" style="min-height:80px;gap:16px"><span class="tick">${CHECK}</span><span class="x"><span class="b" style="font-size:18px">${n}</span><br><span class="dim">${d}</span></span></button>`).join('')}</div>${foot(btn('begin', a.warm.some(Boolean) ? 'Start first exercise' : 'Skip to first exercise'))}`);
  },

  set(a) {
    const it = a.items[a.cur]; if (!it) return V.home();
    if (!ui.inp || ui.inp.key !== a.cur + ':' + it.sets.length) { const p = L.prefill(S, it); ui.inp = { key: a.cur + ':' + it.sets.length, v: p.v, kg: p.kg, last: p.last }; ui.hold = null; }
    const { v, kg, last } = ui.inp, j = it.sets.length, n = Math.max(it.plan, j + 1), tone = toneOf(it, a.kind);
    const head = `<div class="bar">${link('leave', 'End')}${clock(a)}</div>`;
    const tools = `<div class="links">${link('guide', 'How to', it.ex)}${link('go', 'All sets', 'all')}${link('ex', 'History', it.ex)}${SLOTS[it.id] && !it.sets.length ? link('pick', 'Change', it.id) : ''}${link('skip', it.sets.length ? 'Stop here' : 'Skip')}</div>`;
    const lastTxt = last ? `Last time ${setTxt(last, it.t)}${last.kg ? ` at +${last.kg} kg` : ''}` : '';
    if (it.t === 'h') {
      const H = ui.hold || { p: 'idle' }, go = H.p === 'pre' || H.p === 'run';
      return page(`${head}<div class="row"><div><h1 tabindex="-1">${esc(it.label)}</h1><p class="dim" style="margin-top:6px">${roleOf(it)}, set ${j + 1} of ${n}</p></div>${tile(it.ex, tone, { lg: 1, alt: stepNo(it.goal, it.step) })}</div>${go ? '' : tools}
<div class="grow c">${H.p === 'idle' ? `<div><div class="num huge">${it.hi}</div><p class="dim" style="font-size:18px">seconds to aim for${lastTxt ? `. ${lastTxt}` : ''}</p></div>` : H.p === 'done' ? `<div><div class="row">${stepper('v', v, { xl: 1, cls: 'num hero', less: 'One second fewer', more: 'One second more' })}</div><p class="dim" style="font-size:18px">seconds held. Fix it if you were slow to tap.</p></div>` : `<div><div class="num huge" data-hold>${H.p === 'pre' ? 3 : 0}</div><p class="dim" style="font-size:18px" data-hint>${H.p === 'pre' ? 'Get into position' : `Aim for ${it.hi}`}</p></div>`}<div class="track"><i data-holdbar></i></div></div>
${H.p === 'done' || H.p === 'idle' ? kgRow(it, 'kg', kg) : ''}
${foot(H.p === 'idle' ? link('holdskip', '<span style="margin:auto">Enter the time instead</span>').replace('class="link"', 'class="link" style="justify-content:center"') + btn('hold', 'Start hold', { c: 'light' }) : H.p === 'done' ? btn('hold', 'Hold again', { c: 'line' }) + btn('log', 'Save set', { c: 'light' }) : btn('hold', H.p === 'pre' ? 'Cancel' : 'Stop', { c: 'light' }))}`);
    }
    if (it.mode === 'max' || it.mode === 'fail') return page(`${head}<div><h1 tabindex="-1" style="font-size:46px">${it.mode === 'fail' ? 'Pull-ups to failure' : 'Max pull-ups'}</h1><p style="margin-top:6px;font-size:18px">Set ${j + 1} of ${n}. ${it.mode === 'fail' ? 'Go until a rep fails.' : 'Stop before you fail.'}</p></div>${tools}
<div class="grow"><div class="skipart" style="height:clamp(110px,25vh,220px)"><i class="art" style="${url(artFor(it.ex, kg)[0])}"></i></div><div><div class="row">${stepper('v', v, { xl: 1, cls: 'num hero', less: 'One rep fewer', more: 'One rep more' })}</div><p class="c" style="font-size:18px">reps${lastTxt ? `. ${lastTxt}` : ''}</p></div></div>
<div class="row"><span class="b">Added weight</span><span class="row" style="gap:6px">${stepper('kg', kg, { cls: 'b', size: 'width:52px', less: 'Less weight', more: 'More weight' })}<span>kg</span></span></div>${foot(btn('log', 'Save set'))}`, 'sage');
    const ls = L.lastItem(S, it.ex)?.it.sets || [], rest = Array.from({ length: Math.max(0, n - j - 1) }, (_, i) => ls[j + 1 + i]).filter(Boolean);
    const span = (p, q) => (p === q ? `Set ${p}` : `Sets ${p}${q - p === 1 ? ' and ' : ' to '}${q}`);
    return page(`${head}<div class="row"><div><h1 tabindex="-1">${esc(it.label)}</h1><p class="dim" style="margin-top:6px">${roleOf(it)}, set ${j + 1} of ${n}<br>${goalTxt(it)}</p></div>${tile(it.ex, tone, { lg: 1, kg, alt: it.goal ? stepNo(it.goal, it.step) : '' })}</div>${tools}
${j || rest.length ? `<div class="list">${j ? `<div class="row" style="padding:12px 0"><span>${span(1, j)}</span><span class="b">${esc(setsTxt(it))}</span></div>` : ''}${rest.length ? `<div class="row dim" style="padding:12px 0"><span>${span(j + 2, n)}</span><span>Last time ${rest.map(x => setTxt(x, it.t)).join(', ')}</span></div>` : ''}</div>` : ''}
<div class="grow" style="gap:4px"><div class="row">${stepper('v', v, { xl: 1, cls: 'num hero', less: 'One rep fewer', more: 'One rep more' })}</div><p class="c dim" style="font-size:18px">${unit(it)}${lastTxt ? `. ${lastTxt}` : ''}</p></div>
${kgRow(it, 'kg', kg)}${foot(btn('log', L.totals(a).all - L.totals(a).done <= 1 ? 'Finish last set' : a.past ? 'Save set' : 'Finish set and rest', { c: 'light' }))}`);
  },

  rest(a) {
    const [i, j] = a.lastSet || [], prev = a.items[i], x = prev?.sets[j], it = a.items[a.cur], p = L.prefill(S, it);
    return page(`<div class="bar"><h1 tabindex="-1">Rest</h1>${clock(a)}</div>
<div class="grow"><div class="num clock c" data-rest>${mmss(L.restLeft(a) + 999)}</div><div class="track"><i data-restbar style="width:100%"></i></div><div class="seg"><button data-a="nudge" data-x="-15">−15 s</button><button data-a="pause">${a.rest?.held != null ? 'Resume' : 'Pause'}</button><button data-a="nudge" data-x="15">+15 s</button></div>
${x && prev.mode === 'goal' ? `<div><h2 class="c">${prev.t === 'h' ? 'Seconds' : 'Reps'} you had left in that set</h2><div style="margin-top:12px">${seg('left', LEFT[prev.t], x.left, 'Left in that set')}</div></div>` : ''}</div>
<button class="card" data-a="go" data-x="all" style="background:var(--soft);text-align:left"><span class="dim">Next</span><br><span class="num" style="display:block;margin:5px 0;font-size:31px;font-weight:400;font-family:var(--big)">${esc(it.label)}, set ${it.sets.length + 1} of ${Math.max(it.plan, it.sets.length + 1)}</span><span class="dim">${p.last ? `Last time ${setTxt(p.last, it.t)}${p.last.kg ? ` at +${p.last.kg} kg` : ''}` : goalTxt(it)}</span></button>
${x ? `<div class="links" style="justify-content:center">${link('fix', `Fix last set: ${setTxt(x, prev.t)}`)}</div>` : ''}${foot(btn('ready', 'Skip rest', { c: 'light' }))}`);
  },

  go(a) {
    const it = a.items[a.cur], p = L.prefill(S, it), art = artFor(it.ex, p.kg);
    return page(`<div class="bar"><span class="b">Rest over</span>${clock(a)}</div><div class="grow c"><h1 tabindex="-1" style="font-size:clamp(130px,26vh,200px);line-height:.9">Go</h1>${art ? `<div style="height:clamp(120px,24vh,200px)"><i class="art" style="${url(art[0])}"></i></div>` : ''}<div><div class="num" style="font-size:38px">${esc(it.label)}, <span style="white-space:nowrap">set ${it.sets.length + 1} of ${Math.max(it.plan, it.sets.length + 1)}</span></div><p style="margin-top:8px;font-size:18px">${p.last ? `Beat ${p.last.v} ${it.t === 'h' ? 'seconds' : 'reps'}${p.last.kg ? ` at +${p.last.kg} kg` : ''}` : goalTxt(it)[0].toUpperCase() + goalTxt(it).slice(1)}</p></div></div>${foot(btn('ready', 'Start set'))}`, 'pale');
  },

  pr(a) {
    const r = a.pr, u = r.by === 'kg' ? ' kg' : r.t === 'h' ? ' s' : '', art = artFor(a.items.find(i => i.label === r.label)?.ex, 0);
    return page(`<div class="bar"><span class="b">${esc(r.label)}</span>${clock(a)}</div><div class="grow c">${art ? `<div style="height:clamp(130px,27vh,230px)"><i class="art" style="${url(art[0])}"></i></div>` : ''}<h1 tabindex="-1" style="font-size:72px">New best</h1><div class="row" style="justify-content:center;gap:20px"><span class="num" style="font-size:52px;color:#235347">${r.from}${u}</span><svg width="52" height="24" viewBox="0 0 56 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="up to"><path d="M3 12H52M43 3L52 12L43 21"/></svg><span class="num" style="font-size:96px">${r.to}${u}</span></div></div>${foot(btn('prok', 'Keep going'))}`, 'pale');
  },

  done(a) {
    const rows = L.summary(S, a), of = L.offers(S, a), [i, j] = a.lastSet || [], prev = a.items[i], x = prev?.sets[j], ask = x && prev.mode === 'goal';
    return page(`<div class="bar">${link('go', 'Fix or add sets', 'all')}</div><div><h1 tabindex="-1" style="font-size:48px">Workout done</h1><p class="dim" style="margin-top:6px;font-size:18px">${PLAN[a.plan].full}${a.past ? '' : ', ' + mins(L.elapsed(a))}</p></div><div class="card row"><span class="b">Date</span>${dateBox('done', a.date, 'Date of this workout', { max: L.dayKey() })}</div>
${ask ? `<div class="card"><h2>Last set: ${prev.t === 'h' ? 'seconds' : 'reps'} you had left</h2><div style="margin-top:12px">${seg('left', LEFT[prev.t], x.left, 'Left in that set')}</div></div>` : ''}
<div class="list">${rows.map(r => `<div class="item"><span class="x"><span class="b">${esc(r.it.label)}</span><br><span class="dim">${esc(setsTxt(r.it))}</span></span><span class="b ${r.up ? '' : 'dim'}">${r.diff}</span></div>`).join('')}</div>
${of.length ? `<div class="push" style="border-radius:16px;padding:16px 18px"><div class="num" style="font-size:30px">Ready to go harder?</div><p style="margin-top:6px">You reached the top of the range on every set. Nothing changes unless you choose it.</p>${of.map(o => `<div style="margin-top:14px;padding-top:14px;border-top:1px solid #8EB69B"><p class="b">${esc(o.ex)}: ${o.n} sets of ${o.hi}${o.t === 'h' ? ' s' : ''}</p><p class="small" style="margin:2px 0 10px">${o.sure ? '' : 'Only if every rep was clean. '}${o.next ? `Next step: ${esc(o.next.n)}` : 'Add a little weight next time'}</p><div class="onpale">${seg('offer', [...(o.next ? [[o.id + ':step', 'Move up']] : []), ...(o.kg != null ? [[o.id + ':kg', `Use +${o.kg} kg`]] : []), [o.id + ':stay', 'Stay']], o.id + ':' + (ui.picks[o.id] || 'stay'), `Next time for ${o.ex}`)}</div></div>`).join('')}</div>` : ''}
${foot(btn('finish', 'Save workout'))}`);
  },
};

/* ---------- drawing and moving around ---------- */
let lastView = '';
const cur = () => ui.stack[ui.stack.length - 1];
function draw(move = false) {
  const c = cur(), key = c.v + (c.x ?? '') + (c.v === 'work' && S.active ? S.active.phase + S.active.cur : '');
  const f = document.activeElement, keep = !move && f && f.dataset?.a ? [f.dataset.a, f.dataset.x] : null;
  root.innerHTML = V[c.v](c);
  if (move || key !== lastView) { scrollTo(0, 0); root.querySelector('h1')?.focus({ preventScroll: true }); }
  else if (keep) [...root.querySelectorAll('[data-a]')].find(e => e.dataset.a === keep[0] && e.dataset.x === keep[1])?.focus({ preventScroll: true });
  lastView = key;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(root.firstElementChild).backgroundColor;
  tick(); wake();
}
const go = (v, x = {}) => { ui.stack.push({ v, ...x }); draw(true); };
const back = () => { if (ui.stack.length > 1) ui.stack.pop(); draw(true); };
const home = () => { ui.stack = [{ v: 'home' }]; draw(true); };
const toWork = () => { ui.stack = [{ v: 'home' }, { v: 'work' }]; draw(true); };
let toastT;
function toast(t) {
  document.querySelector('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.append(e);
  $('#say').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 3500);
}

/* ---------- sound, screen and time ---------- */
let AC, lock = null;
function unlock() { try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (navigator.audioSession) navigator.audioSession.type = 'ambient'; if (AC.state !== 'running') AC.resume(); } catch { /* no sound here */ } }
function beep(list = [[880, 0, .16]]) {
  if (!S.opt.beep) return;
  try { navigator.vibrate?.(list.length > 1 ? [200, 90, 200] : 80); } catch { /* not on this phone */ }
  if (!AC) return;
  try { for (const [f, at, len] of list) { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + .05); } } catch { /* sound is a bonus */ }
}
const DONE_BEEP = [[880, 0, .18], [880, .25, .18], [1320, .5, .4]];
let asking = false;
async function wake() {
  const want = !!S.active && S.active.phase !== 'done' && S.opt.awake && document.visibilityState === 'visible' && cur().v !== 'home';
  if (!want) { lock?.release?.().catch(() => {}); lock = null; return; }
  if (lock || asking || !navigator.wakeLock) return;
  asking = true;
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
  asking = false;
}
function tick() {
  const a = S.active, now = Date.now(); if (!a) return;
  if (isAway()) { if (cur().v !== 'resume') arrive(); return; }
  const ck = root.querySelector('[data-clock]'); if (ck) ck.textContent = mmss(L.elapsed(a, now));
  if (a.phase === 'rest') {
    const left = L.restLeft(a, now), t = root.querySelector('[data-rest]');
    if (t) { t.textContent = mmss(left + 999); root.querySelector('[data-restbar]').style.width = (left / a.rest.total) * 100 + '%'; }
    if (left <= 0 && a.rest.held == null) { const late = now - a.rest.end > 5000; a.phase = 'go'; save(); if (!late) beep(DONE_BEEP); if (cur().v === 'work') draw(true); else if (!late) toast('Rest over'); }
  }
  const H = ui.hold;
  if (H && (H.p === 'pre' || H.p === 'run')) {
    const e = now - H.t0, n = root.querySelector('[data-hold]'), it = a.items[a.cur];
    if (H.p === 'pre') { const s = 3 - Math.floor(e / 1000); if (s <= 0) { H.p = 'run'; H.t0 += 3000; H.said = 0; beep([[1320, 0, .35]]); const hint = root.querySelector('[data-hint]'); if (hint) hint.textContent = `Aim for ${it.hi}`; const b = root.querySelector('.foot .btn'); if (b) b.textContent = 'Stop'; if (n) n.textContent = 0; } else { if (n) n.textContent = s; if (H.said !== s) { H.said = s; beep(); } } }
    else { const s = Math.floor(e / 1000); if (n) { n.textContent = s; root.querySelector('[data-holdbar]').style.width = Math.min(100, (e / 1000 / it.hi) * 100) + '%'; } if (s >= it.hi && !H.said) { H.said = 1; beep(DONE_BEEP); } }
  }
}

/* ---------- actions ---------- */
const commit = (move = false) => { save(); draw(move); };
const nums = {
  v: d => { ui.inp.v = Math.max(0, ui.inp.v + d); return ui.inp.v; }, kg: d => { ui.inp.kg = L.round(Math.max(0, ui.inp.kg + d * 2.5)); return ui.inp.kg; },
  ev: d => (editState().v = Math.max(0, editState().v + d)), ekg: d => (editState().kg = L.round(Math.max(0, editState().kg + d * 2.5))),
  dsets: d => (cur().d.sets = Math.min(10, Math.max(1, cur().d.sets + d))),
  dhi: d => { const c = cur().d, h = L.stepsOf(S, c.goal)[c.step].t === 'h'; return (c.hi = Math.min(h ? 600 : 100, Math.max(h ? 5 : 3, c.hi + d * (h ? 5 : 1)))); },
};
const editState = () => cur().e, srcOf = c => (c.sid ? S.log.find(w => String(w.id) === c.sid) : S.active);
/** Changes the number in place. The button under your finger must survive, or a long press could never end. */
function bumpInPlace(key, d) {
  const v = nums[key](d), e = root.querySelector(`[data-v="${key}"]`); if (!e) return;
  e.textContent = v; const dec = root.querySelector(`.step[data-a="dec"][data-x="${key}"]`); if (dec) dec.disabled = v <= +e.dataset.min;
}
function bump(key, d) { bumpInPlace(key, d); if (/kg|^d/.test(key)) draw(); }
function openEdit(i, j, sid) { const it = srcOf({ sid }).items[i]; j ??= it.sets.length - 1; const x = it.sets[j]; ui.stack.push({ v: 'edit', x: i, j, sid, e: { v: x.v, kg: x.kg, left: x.left } }); draw(true); }
// The edit screen reads its working copy from `e`.
const editView = V.edit; V.edit = c => editView({ x: c.x, j: c.j, sid: c.sid, ...c.e });
function resync() { const a = S.active; ui.inp = null; if (a.phase === 'done' || L.nextItem(a) < 0) { L.advance(a); if (a.phase !== 'done') a.phase = 'set'; } else if (!L.leftIn(a.items[a.cur])) { L.advance(a); if (a.phase === 'go' || a.phase === 'set') a.phase = 'set'; } }

const A = {
  hintoff: () => { try { localStorage.setItem(HINT, '1'); } catch { /* fine */ } draw(); },
  back, go: x => go(x), home,
  sel: x => { ui.sel = +x; ui.past = null; draw(); }, nodates: () => { S.dates = {}; toast('Dates cleared'); commit(); },
  start: x => { unlock(); if (S.active) return toWork(); ui.picks = {}; ui.inp = null; L.startWorkout(S, +x); save(); toWork(); },
  startpast: x => { if (S.active) return toWork(); ui.picks = {}; ui.inp = null; L.startWorkout(S, +x, Date.now(), ui.past); S.active.phase = 'set'; save(); toWork(); },
  resume: () => { unlock(); toWork(); },
  carry: () => { unlock(); const a = S.active; if (!a.end) a.gap += Math.max(0, Date.now() - ui.away); a.seen = Date.now(); if (a.phase === 'rest' || a.phase === 'go') a.phase = 'set'; ui.inp = null; save(); toWork(); },
  warm: x => { const w = S.active.warm; w[x] = w[x] ? 0 : 1; commit(); },
  begin: () => { unlock(); const a = S.active; if (L.advance(a)) a.phase = 'set'; commit(true); },
  inc: x => bump(x, 1), dec: x => bump(x, -1),
  log: () => { unlock(); const a = S.active, { v, kg } = ui.inp; if (v < 1) return toast(a.items[a.cur].t === 'h' ? 'Enter at least 1 second, or skip.' : 'Enter at least 1 rep, or skip.'); L.logSet(S, v, canKg(a.items[a.cur]) ? kg : 0); ui.inp = null; ui.hold = null; if (a.phase === 'pr') beep([[660, 0, .15], [880, .16, .15], [1320, .32, .4]]); commit(true); },
  hold: () => { unlock(); const H = ui.hold; if (H?.p === 'pre') ui.hold = null; else if (H?.p === 'run') { ui.inp.v = Math.max(0, Math.floor((Date.now() - H.t0) / 1000)); ui.hold = { p: 'done' }; beep([[660, 0, .2]]); } else ui.hold = { p: 'pre', t0: Date.now() }; draw(); },
  holdskip: () => { ui.hold = { p: 'done' }; draw(); },
  skip: () => { const a = S.active, it = a.items[a.cur]; it.skip = 1; ui.hold = null; ui.inp = null; if (L.advance(a)) a.phase = 'set'; toast(it.sets.length ? 'Moving on. You can add sets under All sets.' : `Skipped ${it.label}. It stays under All sets.`); commit(true); },
  jump: x => { const a = S.active, it = a.items[x]; a.cur = +x; it.skip = 0; if (a.phase !== 'rest') a.phase = 'set'; ui.inp = null; ui.hold = null; save(); toWork(); },
  more: x => { const a = S.active, it = a.items[x]; if (it.skip) { it.skip = 0; it.plan = Math.max(it.plan, it.sets.length + 1); } else it.plan = it.sets.length + 1; a.cur = +x; delete a.end; if (a.phase !== 'rest') a.phase = 'set'; ui.inp = null; ui.hold = null; save(); toWork(); },
  edit: x => openEdit(+x), fix: () => { const [i, j] = S.active.lastSet; openEdit(i, j); },
  sedit: x => { const [sid, i] = x.split(':'); openEdit(+i, 0, sid); },
  eset: x => { const c = cur(), s = srcOf(c).items[c.x].sets[x]; c.j = +x; c.e = { v: s.v, kg: s.kg, left: s.left }; draw(); },
  eleft: x => { const e = editState(); e.left = e.left === +x ? undefined : +x; draw(); },
  saveset: () => { const c = cur(), s = srcOf(c).items[c.x].sets[c.j]; if (c.e.v < 1) return toast('Use Delete to remove a set.'); s.v = c.e.v; s.kg = c.e.kg; if (c.e.left == null) delete s.left; else s.left = c.e.left; toast('Set updated'); ui.stack.pop(); commit(true); },
  delset: () => {
    const c = cur(), a = srcOf(c), it = a.items[c.x]; it.sets.splice(c.j, 1);
    if (c.sid) { ui.stack.pop(); if (!it.sets.length) a.items.splice(c.x, 1); if (!a.items.length) { S.log = S.log.filter(w => w !== a); ui.stack.pop(); } toast('Set deleted'); return commit(true); }
    if (a.lastSet?.[0] === c.x) a.lastSet = it.sets.length ? [c.x, it.sets.length - 1] : null;
    ui.stack.pop(); resync(); toast('Set deleted'); commit(true); },
  left: x => { if (!S.active?.lastSet) return; const [i, j] = S.active.lastSet, s = S.active.items[i].sets[j]; if (s.left === +x) delete s.left; else s.left = +x; commit(); },
  nudge: x => { L.nudgeRest(S.active, +x * 1000); commit(); }, pause: () => { L.pauseRest(S.active); commit(); },
  ready: () => { unlock(); S.active.phase = 'set'; S.active.rest = null; ui.inp = null; commit(true); },
  prok: () => { const a = S.active; a.phase = a.after || 'rest'; if (a.phase === 'rest' && L.restLeft(a) <= 0) a.phase = 'go'; commit(true); },
  leave: () => go('leave'), discard: () => go('discard'), discard2: () => { S.active = null; save(); home(); },
  wrap: x => { const a = S.active; a.end = x === 'away' ? Math.max(ui.away, a.start) : Date.now(); a.phase = 'done'; a.rest = null; a.seen = Date.now(); save(); toWork(); },
  offer: x => { const [id, v] = x.split(':'); ui.picks[id] = v; draw(); },
  finish: () => { const n = Object.values(ui.picks).includes('step'); const w = L.finish(S, ui.picks, S.active.end || Date.now()); ui.picks = {}; save(); ui.sel = ui.past = null; home(); if (w) toast(L.backupDue(S) ? 'Saved. Time for a backup, under Settings.' : n ? 'Saved. Your new step is set.' : 'Workout saved'); try { navigator.storage?.persist?.().catch(() => {}); } catch { /* fine */ } },
  pick: x => { const d = SLOTS[x] ? (p => ({ goal: p.goal, step: p.step, sets: L.setsFor(S, x), hi: L.rangeOf(S, p.ex).hi }))(L.pickOf(S, x)) : { sets: L.setsFor(S, x) }; go('pick', { x, d }); },
  pgoal: x => { const c = cur(), d = c.d, mine = L.pickOf(S, c.x); if (d.goal === x) return; d.goal = x; d.step = mine.goal === x ? mine.step : 0; d.hi = L.rangeOf(S, L.stepsOf(S, x)[d.step]).hi; c.add = 0; draw(); },
  pstep: x => { const d = cur().d; d.step = +x; d.hi = L.rangeOf(S, L.stepsOf(S, d.goal)[d.step]).hi; draw(); },
  addon: () => { cur().add = 1; draw(); $('#own')?.focus(); }, addoff: () => { cur().add = 0; draw(); },
  ownt: x => { const c = cur(); c.own = $('#own').value; c.ot = x; draw(); },
  delstep: () => { const d = cur().d, base = L.goalById(d.goal).steps.length, i = d.step - base; if (i < 0) return; S.custom[d.goal].splice(i, 1); for (const [k, p] of Object.entries(S.goals)) if (p.goal === d.goal && p.step >= d.step) S.goals[k] = { goal: p.goal, step: Math.max(0, p.step - 1) }; d.step = Math.max(0, d.step - 1); d.hi = L.rangeOf(S, L.stepsOf(S, d.goal)[d.step]).hi; toast('Step removed'); commit(); },
  savepick: () => {
    const { x: id, d } = cur(), base = (SLOTS[id] || FIXED[id]).sets;
    if (d.sets === base) delete S.sets[id]; else S.sets[id] = d.sets;
    if (SLOTS[id]) { S.goals[id] = { goal: d.goal, step: d.step }; const ex = L.stepsOf(S, d.goal)[d.step]; delete S.targets[ex.n]; if (L.rangeOf(S, ex).hi !== d.hi) S.targets[ex.n] = d.hi; }
    // A workout already under way picks the change up, unless that exercise has started.
    const a = S.active, i = a ? a.items.findIndex(q => q.id === id) : -1;
    if (i >= 0) { if (!a.items[i].sets.length) a.items[i] = { ...L.makeItem(S, id), skip: a.items[i].skip }; else a.items[i].plan = Math.max(d.sets, a.items[i].sets.length); ui.inp = null; if (a.phase !== 'warm' && a.phase !== 'done' && L.nextItem(a) !== a.cur) resync(); }
    ui.stack.pop(); toast(i >= 0 && a.items[i].sets.length && a.items[i].ex !== L.makeItem(S, id).ex ? 'Saved for next time' : 'Saved'); commit(true); preload();
  },
  ex: x => go('exercise', { x }), guide: x => go('guide', { x, kg: ui.inp?.kg }), session: x => go('session', { x }),
  older: () => { cur().n = (cur().n || 5) + 20; draw(); },
  suredel: () => { cur().sure = 1; draw(); }, unsure: () => { cur().sure = 0; draw(); }, delwork: x => { S.log = S.log.filter(w => String(w.id) !== x); ui.stack.pop(); toast('Workout deleted'); commit(true); },
  delbw: x => { S.bw = S.bw.filter(b => b.d !== x); ui.bw = null; commit(); },
  rest: x => { S.opt.rest = +x; commit(); }, opt: x => { S.opt[x] = !S.opt[x]; unlock(); if (x === 'beep' && S.opt.beep) beep(); commit(); },
  async export() {
    const t = JSON.stringify({ ...S, active: null, app: APP, saved: new Date().toISOString() }), name = `push-pull-legs-${L.dayKey()}.json`, ok = () => { S.backup = Date.now(); ui.dump = null; toast('Backup exported'); commit(); };
    const file = new File([t], name, { type: 'application/json' }), phone = matchMedia('(pointer:coarse)').matches;
    if (phone && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return ok(); } catch (e) { if (e.name === 'AbortError') return; } }
    if (embedded) { ui.dump = t; return draw(); }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); ok(); } catch { ui.dump = t; draw(); }
  },
  async copy() { try { await navigator.clipboard.writeText(ui.dump); S.backup = Date.now(); toast('Copied. Paste it somewhere safe.'); save(); } catch { const d = $('#dump'); d.focus(); d.select(); toast('Select all of the text and copy it.'); } },
  dorestore: () => { const d = cur().data; try { localStorage.setItem(L.KEY + '-before-restore', JSON.stringify(S)); } catch { /* best effort */ } S = d; ui.inp = null; ui.picks = {}; ui.sel = ui.past = ui.bwd = null; save(); home(); toast('Backup restored'); },
};
function readBackup(t) {
  let d = null; try { d = L.clean(JSON.parse(t)); } catch { /* handled below */ }
  const c = cur(); if (c.v !== 'restore') return;
  if (d) { d.active = null; c.err = ''; go('restore', { data: d }); } else { c.err = 'That is not a backup from this app. Nothing was changed.'; draw(); }
}

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; e.preventDefault(); if (held && b.classList.contains('step')) return; // the long press already counted
  A[b.dataset.a]?.(b.dataset.x ?? ''); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f;
  if (f === 'weight') { const v = parseFloat($('#bw').value.replace(',', '.')); if (!(v >= 30 && v <= 300)) return toast('Enter a weight between 30 and 300 kg.'); L.setBody(S, v, ui.bwd || L.dayKey()); ui.bw = ui.bwd = null; $('#bw').blur(); toast('Weight saved'); commit(); }
  if (f === 'addstep') { const c = cur(), n = $('#own').value.trim().replace(/\s+/g, ' '); if (!n) return toast('Give the step a name first.'); if (L.stepsOf(S, c.d.goal).some(q => q.n.toLowerCase() === n.toLowerCase())) return toast('That step is already in the list.'); (S.custom[c.d.goal] ||= []).push({ n, t: c.ot || 'r', own: 1 }); c.d.step = L.stepsOf(S, c.d.goal).length - 1; c.d.hi = L.rangeOf(S, L.stepsOf(S, c.d.goal)[c.d.step]).hi; c.add = 0; c.own = ''; c.ot = 'r'; toast('Step added. Tap Use this to train it.'); commit(); }
  if (f === 'paste') readBackup($('#paste').value);
});
document.addEventListener('input', e => { if (e.target.id === 'bw') ui.bw = e.target.value; if (e.target.id === 'own') cur().own = e.target.value; });
/* ---------- dates ---------- */
/** Redraws only these parts. The date field must survive: iPhone sends a change for every turn of the wheel. */
function patch(...parts) { const t = document.createElement('template'); t.innerHTML = V[cur().v](cur()); for (const q of parts) { const o = root.querySelector(q), n = t.content.querySelector(q); if (o && n) o.replaceWith(n); } }
const D = {
  home: k => { const x = ui.sel ?? L.nextPlan(S), t = L.dayKey(); ui.sel = x; if (k && k < t) ui.past = k; else { ui.past = null; if (k) S.dates[x] = k; else delete S.dates[x]; } save(); patch('.six', '.day', '.foot'); return homeDate(x); },
  plan: (k, i) => { if (k) S.dates[i] = k; else delete S.dates[i]; ui.sel = ui.past = null; save(); return k; },
  session: k => { const c = cur(), w = S.log.find(q => String(q.id) === c.x); if (!w || !k) return w?.date; L.setDate(S, w, k); c.x = String(w.id); ui.sel = null; save(); patch('.list', '.foot'); return k; },
  done: k => { const a = S.active; if (!k) return a.date; L.setDate(S, a, k); save(); return k; },
  bw: k => (ui.bwd = k || L.dayKey()),
};
document.addEventListener('change', e => {
  const f = e.target; if (!f.dataset.d) return;
  const [id, x] = f.dataset.d.split(':'); let k = f.value;
  if (k && (k < '2000' || k > '2100')) return; // still typing the year
  if (k && f.max && k > f.max) { toast('Pick today or an earlier date.'); k = f.max; }
  if (k && f.min && k < f.min) { toast('Pick today or a later date.'); k = f.min; }
  k = D[id](k, x) || ''; if (f.value !== k) f.value = k;
  f.parentElement.querySelector('span').textContent = dateTxt(k);
});
document.addEventListener('click', e => { if (e.target.dataset?.d && matchMedia('(pointer:fine)').matches) try { e.target.showPicker(); } catch { /* the browser opens it itself */ } });
document.addEventListener('change', e => { if (e.target.id === 'file' && e.target.files[0]) e.target.files[0].text().then(readBackup); });
// Holding + or − keeps counting.
let rep, held = 0;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.step'); held = 0; clearTimeout(rep); if (!b || b.disabled) return;
  const d = b.dataset.a === 'inc' ? 1 : -1, run = () => { if (b.disabled || !b.isConnected || document.visibilityState !== 'visible') return; bumpInPlace(b.dataset.x, d); held++; rep = setTimeout(run, held > 8 ? 60 : 130); };
  rep = setTimeout(run, 450);
});
for (const t of ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'blur']) addEventListener(t, e => { if (t === 'blur' && e.target !== window) return; clearTimeout(rep); if (held) setTimeout(() => { held = 0; draw(); }, 60); }, true);
document.addEventListener('contextmenu', e => { if (e.target.closest('.step')) e.preventDefault(); });

/* ---------- coming and going ---------- */
// Fetch the pictures you are about to need, so they never pop in late.
const seen = new Set();
function preload() { const l = Object.keys(SLOTS).map(k => L.pickOf(S, k).ex.n).concat('Max pull-ups', 'Plyometrics', 'Warm-up'); for (const n of l) for (const a of [ART[n], ART_KG[n]]) if (a) for (const f of [a[0] + '-s', a[0], a[1], a[2]]) if (f && !seen.has(f)) { seen.add(f); const m = new Image(); m.crossOrigin = 'anonymous'; m.src = `art/${f}.svg`; } }
let day = L.dayKey();
function arrive() {
  const a = S.active, t = L.dayKey();
  if (t !== day) { day = t; ui.sel = ui.past = ui.bwd = null; }
  if (a) { if (isAway() && cur().v !== 'resume') { ui.away = a.seen; ui.hold = null; ui.inp = null; ui.stack = [{ v: 'home' }, { v: 'resume' }]; return draw(true); } }
  draw();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (S.active) save(); } else { if (AC && AC.state !== 'running') AC.resume().catch(() => {}); arrive(); } });
addEventListener('pagehide', () => { if (S.active) save(); });
addEventListener('storage', e => { if (e.key === L.KEY && document.visibilityState === 'hidden') { S = load(); ui.inp = null; } });
setInterval(tick, 200);
setInterval(() => { if (S.active && document.visibilityState === 'visible') save(); }, 15e3);
// The phone's back gesture steps back through the app before leaving it.
try { history.replaceState({ n: 0 }, ''); history.pushState({ n: 1 }, ''); addEventListener('popstate', () => { if (ui.stack.length > 1) { back(); history.pushState({ n: 1 }, ''); } else history.back(); }); } catch { /* sandboxed */ }

if (S.active && !isAway()) ui.stack = [{ v: 'home' }, { v: 'work' }];
arrive(); preload();
if ('serviceWorker' in navigator && isSecureContext && !embedded) navigator.serviceWorker.register('sw.js').catch(() => {});
// Small handle for the automated tests.
window.__ppl = { get state() { return S; }, ui };
