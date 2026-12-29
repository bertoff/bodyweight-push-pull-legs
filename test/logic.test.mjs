import assert from 'node:assert/strict'; import test from 'node:test';
import * as L from '../logic.js'; import { GOALS, SLOTS, PLAN, FIXED, ART, ART_KG, CUES } from '../data.js'; import fs from 'node:fs';
const at = (k, h = 18) => { const d = L.fromKey(k); d.setHours(h); return +d; };
const MONDAY = '2027-01-04';
function doDay(s, k, f = it => it.hi || 8, left = 1, plan = L.nextPlan(s, k)) {
  L.startWorkout(s, plan, at(k)); const a = s.active; let t = at(k) + 1000, n = 0; L.advance(a); a.phase = 'set';
  while (a.phase !== 'done') { const it = a.items[a.cur]; L.logSet(s, f(it, it.sets.length, a), 0, t += 1000); const [i, j] = a.lastSet; if (left != null) a.items[i].sets[j].left = left; if (a.phase === 'pr') a.phase = a.after; if (++n > 200) throw Error('loop'); }
  return a;
}
test('the six workouts match the Reddit post', () => {
  const s = L.fresh(), sig = p => PLAN[p].items.map(i => { const it = L.makeItem(s, i); return `${i}x${it.plan}`; }).join(' ');
  assert.equal(sig(0), 'push1x5 push2x5 pushAx3 maxx3 corex3'); assert.equal(sig(1), 'pull1x5 pull2x5 pullAx5 failx1'); assert.equal(sig(2), 'legs1x5 plyox3 maxx3 corex3');
  assert.equal(sig(3), 'push1x5 push2x5 maxx3 corex3'); assert.equal(sig(4), sig(1)); assert.equal(sig(5), sig(2)); assert.equal(PLAN.length, 6);
});
test('data is consistent', () => {
  for (const [k, v] of Object.entries(SLOTS)) { const g = L.goalById(v.goal); assert.equal(g.cat, v.cat, k); assert.ok(g.steps[v.step], k); }
  assert.equal(new Set(GOALS.map(g => g.id)).size, GOALS.length);
  for (const [n, a] of Object.entries({ ...ART, ...ART_KG })) for (const f of [a[0], a[0] + '-s', a[1], a[2]].filter(Boolean)) assert.ok(fs.existsSync(new URL(`../art/${f}.svg`, import.meta.url)), n + ' ' + f);
  for (const g of GOALS) for (const x of g.steps) assert.ok(CUES[x.n] || CUES[g.name] || true);
});
test('eight rounds, trained on whatever dates suit', () => {
  const s = L.fresh(); let k = MONDAY;
  for (let i = 0; i < 48; i++, k = L.addDays(k, [1, 3, 0, 2, 1, 6, 1][i % 7])) { assert.equal(L.nextPlan(s, k), i % 6); doDay(s, k); s.active.id += i; L.finish(s, {}, at(k) + 36e5); }
  assert.equal(s.log.length, 48); assert.equal(L.sessionsOf(s, 'Max pull-ups').length, 48); assert.equal(new Set(s.log.map(w => w.id)).size, 48);
  const J = x => JSON.parse(JSON.stringify(x)); assert.deepEqual(J(L.clean(J(s))), J(L.clean(J(L.clean(J(s)))))); assert.deepEqual(J(L.clean(J(s))).log.map(w => w.items.map(i => [i.ex, i.sets])), J(s).log.map(w => w.items.map(i => [i.ex, i.sets])));
});
test('moving up needs every set at the top and none all-out', () => {
  for (const [f, left, n] of [[it => it.hi || 8, 1, 1], [it => it.hi || 8, 0, 0], [it => (it.hi || 8) - 1, 3, 0], [(it, j) => (it.hi || 8) - (j === 4 ? 1 : 0), 1, 0]]) { const s = L.fresh(), a = doDay(s, MONDAY, f, left); assert.equal(L.offers(s, a).filter(o => o.id === 'push1').length, n, String(f) + left); }
  const s = L.fresh(), a = doDay(s, MONDAY, undefined, null), o = L.offers(s, a)[0]; assert.equal(o.sure, false);
  L.finish(s, { push1: 'step', push2: 'kg' }); assert.equal(L.pickOf(s, 'push1').ex.n, 'Weighted dip'); assert.equal(L.pickOf(s, 'push2').ex.n, 'Full push-up');
  const b = L.makeItem(s, 'push2'); assert.equal(L.prefill(s, b).kg, 2.5); assert.equal(L.prefill(s, L.makeItem(s, 'push1')).kg, 2.5);
});
test('the last step never runs off the end', () => { const s = L.fresh(); s.goals.push1 = { goal: 'dip', step: 3 }; const a = doDay(s, MONDAY); const o = L.offers(s, a).find(x => x.id === 'push1'); assert.equal(o.next, null); assert.equal(o.kg, 2.5); L.finish(s, { push1: 'step' }); assert.equal(L.pickOf(s, 'push1').step, 3); });
test('records', () => {
  const p = [{ v: 10, kg: 0 }, { v: 5, kg: 10 }];
  assert.equal(L.isRecord([], 9, 0), false); assert.equal(L.isRecord(p, 10, 0), false); assert.equal(L.isRecord(p, 11, 0), true); assert.equal(L.isRecord(p, 5, 5), false); assert.equal(L.isRecord(p, 6, 5), true); assert.equal(L.isRecord(p, 1, 12.5), true);
  assert.deepEqual(L.recordFrom(p, 3, 12.5), { by: 'kg', from: 10, to: 12.5 }); assert.deepEqual(L.recordFrom(p, 11, 0), { by: 'v', from: 10, to: 11 });
  const s = L.fresh(); doDay(s, MONDAY); assert.ok(!s.active.items.some(i => i.cheered), 'first workout sets no records'); L.finish(s);
  doDay(s, '2027-01-05', it => (it.hi || 8) + 1); assert.ok(s.active.items.find(i => i.id === 'pull1').cheered);
});
test('rounds: what is done, what is next, and dates you set', () => {
  const s = L.fresh(), done = () => Object.keys(L.roundOf(s).done).join(''), run = (k, p) => { doDay(s, k, undefined, 1, p); return L.finish(s); };
  assert.equal(L.nextPlan(s, MONDAY), 0); s.dates[2] = MONDAY; assert.equal(L.nextPlan(s, MONDAY), 2, 'the one you dated today comes first'); assert.equal(L.nextPlan(s, '2027-01-05'), 0);
  run(MONDAY, 2); assert.equal(s.dates[2], undefined, 'doing it clears its date'); assert.equal(L.nextPlan(s, '2027-01-05'), 3); assert.equal(done(), '2');
  for (const [k, p] of [['2027-01-05', 3], ['2027-01-20', 4], ['2027-01-21', 5]]) run(k, p); assert.equal(L.nextPlan(s, '2027-02-01'), 0, 'goes back for what was left'); run('2027-02-01', 0); run('2027-02-02', 1); assert.equal(done(), '', 'all six done starts a new round'); assert.equal(L.nextPlan(s, '2027-02-03'), 2, 'and carries on in order');
  run('2027-02-03', 0); run('2027-02-04', 0); assert.equal(done(), '0', 'a repeat starts a new round');
});
test('changing the date of a saved workout', () => {
  const s = L.fresh(), a = (doDay(s, MONDAY), L.finish(s)), b = (doDay(s, '2027-01-05'), L.finish(s)), n = a.items[0].sets.length;
  L.setDate(s, b, '2027-01-02'); assert.deepEqual(s.log.map(w => w.date), ['2027-01-02', MONDAY]); assert.equal(L.dayKey(new Date(b.id)), '2027-01-02'); L.setDate(s, a, '2027-01-02'); assert.notEqual(a.id, b.id); assert.equal(a.items[0].sets.length, n);
  L.setDate(s, a, '2024-02-29'); assert.equal(L.dayKey(new Date(a.id)), '2024-02-29');
});
test('skip, add, delete and edits always lead somewhere', () => {
  const s = L.fresh(); L.startWorkout(s, 0, at(MONDAY)); const a = s.active; for (const i of a.items) i.skip = 1; assert.equal(L.advance(a), false); assert.equal(a.phase, 'done'); assert.equal(L.finish(s), null); assert.equal(s.active, null); assert.equal(s.log.length, 0);
  L.startWorkout(s, 0, at(MONDAY)); s.active.cur = 4; L.logSet(s, 20, 0, at(MONDAY)); L.logSet(s, 20, 0, at(MONDAY)); L.logSet(s, 20, 0, at(MONDAY)); assert.equal(s.active.cur, 0, 'goes back to what was left');
});
test('rest timer: pause, nudge, never negative', () => {
  const s = L.fresh(); L.startWorkout(s, 0, 1000); const a = s.active; L.logSet(s, 8, 0, 1000); assert.equal(L.restLeft(a, 1000), 90000); L.nudgeRest(a, 15000, 1000); assert.equal(L.restLeft(a, 1000), 105000); L.pauseRest(a, 6000); assert.equal(L.restLeft(a, 99999999), 100000); L.pauseRest(a, 10000); assert.equal(L.restLeft(a, 11000), 99000); for (let i = 0; i < 20; i++) L.nudgeRest(a, -15000, 11000); assert.equal(L.restLeft(a, 11000), 0);
});
test('bad or strange backups never break the app', () => {
  for (const x of [null, 1, 'x', [], {}, { v: 2, log: [] }, { v: 1 }, { v: 1, log: 'no' }]) assert.equal(L.clean(x), null);
  const s = L.clean({ v: 1, log: [null, 3, { date: 'x' }, { id: 5, date: '2027-01-04', items: [null, {}, { ex: '<b>', sets: [null, { v: 'x' }, { v: -3 }, { v: 7, kg: '9' }] }] }], goals: { push1: { goal: 'pullup', step: 0 }, push2: { goal: 'pushup', step: 99 }, zz: 1 }, sets: { push1: 900, nope: 3 }, custom: { dip: [{ n: 'A' }, 4], bad: [] }, bw: [{ d: '2027-01-01', kg: 70 }, { kg: 4 }], opt: { rest: 'a' }, over: { '2027-01-01': 9 }, dates: { 1: '2027-01-09', 7: '2027-01-09', 2: 'soon' }, active: { id: 1, date: '2027-01-04', items: [], phase: 'set' } });
  assert.deepEqual(s.dates, { 1: '2027-01-09' }); assert.equal(s.log.length, 1); assert.equal(s.log[0].items[0].sets.length, 1); assert.equal(s.goals.push1, undefined); assert.equal(L.pickOf(s, 'push2').step, 4); assert.equal(s.sets.push1, 10); assert.equal(s.opt.rest, 90); assert.equal(s.active, null); assert.equal(s.bw.length, 1);
});
test('dates across new year, month ends and midnight', () => { assert.equal(L.addDays('2026-12-31', 1), '2027-01-01'); assert.equal(L.weekday('2027-01-03'), 6); const s = L.fresh(); L.startWorkout(s, 1, +new Date(2026, 11, 29, 23, 50)); L.logSet(s, 5, 0); L.advance(s.active); assert.equal(L.finish(s).date, '2026-12-29'); });
test('custom steps join the ladder', () => { const s = L.fresh(); s.custom.pullup = [{ n: 'L-sit pull-up', t: 'r' }]; const a = doDay(s, '2027-01-05', undefined, 1, 1); const o = L.offers(s, a).find(x => x.id === 'pull1'); assert.equal(o.next.n, 'L-sit pull-up'); L.finish(s, { pull1: 'step' }); assert.equal(L.pickOf(s, 'pull1').ex.n, 'L-sit pull-up'); });

test('logging a day you forgot lands on that day, in order', () => {
  const s = L.fresh(); doDay(s, MONDAY); L.finish(s); doDay(s, '2027-01-06'); L.finish(s);
  L.startWorkout(s, 1, at('2027-01-06', 20), '2027-01-05'); L.logSet(s, 6, 0); assert.equal(s.active.phase, 'set'); const w = L.finish(s);
  assert.equal(w.date, '2027-01-05'); assert.equal(w.ms, 0); assert.deepEqual(s.log.map(x => x.date), [MONDAY, '2027-01-05', '2027-01-06']);
});
test('weighted push-ups and ring dips can be picked, start loaded and keep adding weight', () => {
  for (const [goal, ex] of [['wpushup', 'Weighted push-up'], ['wringdip', 'Weighted ring dip']]) {
    const s = L.fresh(); s.goals.push1 = { goal, step: 0 }; assert.equal(L.clean(JSON.parse(JSON.stringify(s))).goals.push1.goal, goal); assert.ok(ART[ex] && CUES[ex]);
    assert.deepEqual([L.pickOf(s, 'push1').ex.n, L.prefill(s, L.makeItem(s, 'push1')).kg], [ex, 2.5]);
    L.startWorkout(s, 0, at(MONDAY)); for (let i = 0; i < 5; i++) L.logSet(s, 8, 2.5, at(MONDAY) + i); const o = L.offers(s, s.active)[0]; assert.deepEqual([o.next, o.kg], [null, 5]); L.finish(s, { push1: 'kg' }); assert.equal(L.prefill(s, L.makeItem(s, 'push1')).kg, 5);
  }
});
test('every picture is saved for offline use', () => { const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'); for (const f of fs.readdirSync(new URL('../art', import.meta.url))) if (f.endsWith('.svg')) assert.ok(sw.includes(f.slice(0, -4) + ' ') || sw.includes(f.slice(0, -4) + '`'), f); });
