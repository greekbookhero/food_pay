'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../game');
const CFG = require('../config');

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uid = 1000;
const mk = (kind, extra = {}) => ({ id: 'x' + uid++, kind, ...extra });
const dish = (type, price) => mk('tapas', { type, price, es: type + price, ru: type + price });

function setup(n = 3) {
  G.setRandom(seeded(42));
  const g = G.newGame();
  for (let k = 0; k < n; k++) G.addPlayer(g, 'p' + k, 'P' + k);
  G.startGame(g);
  for (const p of g.players) { g.discard.push(...p.hand); p.hand = []; }
  g.turn = 0;
  return g;
}

function give(g, i, cards) {
  g.players[i].hand.push(...cards);
  return cards;
}

const waiting = (g) => g.players.map((_, j) => j).filter((j) => G.needsDecision(g, j));

function closeBill(g) {
  if (g.phase !== 'bill') return;
  for (const j of waiting(g)) G.act(g, j, { type: 'ready' }, 0);
}

function allCards(g) {
  const out = [...g.deck, ...g.discard];
  for (const p of g.players) out.push(...p.hand);
  for (const t of G.TYPES) for (const e of g.table.stacks[t].entries) out.push(e.card, ...e.premiums);
  for (const e of g.table.wine) out.push(e.card);
  for (const e of g.table.others) out.push(e.card);
  if (g.bill) {
    for (const e of g.bill.tips) out.push(e.card);
    if (g.bill.split) out.push(g.bill.split.card);
  }
  return out;
}

test('deck has 100 cards with the rulebook composition', () => {
  const d = G.buildDeck();
  assert.equal(d.length, 100);
  const count = (k) => d.filter((c) => c.kind === k).length;
  assert.equal(count('tapas'), 48);
  assert.equal(count('wine'), 10);
  assert.equal(count('burnt'), 8);
  assert.equal(count('premium'), 4);
  assert.equal(count('reverse'), 4);
  assert.equal(count('toilet'), 5);
  assert.equal(count('coffee'), 10);
  assert.equal(count('cake'), 1);
  assert.equal(count('fifty'), 3);
  assert.equal(count('dutch'), 1);
  assert.equal(count('tip'), 6);
  for (const t of G.TYPES) assert.equal(d.filter((c) => c.type === t).length, 16);
  assert.equal(new Set(d.map((c) => c.id)).size, 100);
});

test('start gives savings by player count and 5 cards each', () => {
  for (let n = 3; n <= 8; n++) {
    G.setRandom(seeded(n));
    const g = G.newGame();
    for (let k = 0; k < n; k++) G.addPlayer(g, 'p' + k, 'P');
    G.startGame(g);
    assert.equal(g.phase, 'play');
    for (const p of g.players) {
      assert.equal(p.savings, CFG.savings[n]);
      assert.equal(p.hand.length, 5);
    }
    assert.equal(new Set(g.players.map((p) => p.name)).size, n);
  }
});

test('fewer than 3 players cannot start', () => {
  const g = G.newGame();
  G.addPlayer(g, 'a', 'A');
  G.addPlayer(g, 'b', 'B');
  assert.throws(() => G.act(g, 0, { type: 'start' }, 0), G.GameError);
});

test('tapas stack goes up, premium doubles and raises the bar', () => {
  const g = setup();
  const [m30] = give(g, 0, [dish('meat', 30)]);
  const [prem] = give(g, 0, [mk('premium')]);
  G.act(g, 0, { type: 'play', cardId: m30.id, premiumIds: [prem.id] }, 0);
  assert.equal(g.table.stacks.meat.entries.length, 1);
  assert.equal(g.table.count, 2);
  const [m50, m60] = give(g, 1, [dish('meat', 50), dish('meat', 60)]);
  assert.equal(G.playOptions(g, 1)[m50.id], undefined);
  assert.ok(G.playOptions(g, 1)[m60.id]);
  G.act(g, 1, { type: 'play', cardId: m60.id }, 0);
  assert.equal(G.billBreakdown(g).dishes, 120);
});

test('two premiums multiply', () => {
  const g = setup();
  const [m50, p1, p2] = give(g, 0, [dish('sea', 50), mk('premium'), mk('premium')]);
  G.act(g, 0, { type: 'play', cardId: m50.id, premiumIds: [p1.id, p2.id] }, 0);
  assert.equal(G.billBreakdown(g).dishes, 200);
  assert.equal(g.table.count, 3);
});

test('premium alone or on wine is refused', () => {
  const g = setup();
  const [prem, wine] = give(g, 0, [mk('premium'), mk('wine'), dish('veg', 10)]);
  assert.throws(() => G.act(g, 0, { type: 'play', cardId: prem.id }, 0), G.GameError);
  assert.throws(() => G.act(g, 0, { type: 'play', cardId: wine.id, premiumIds: [prem.id] }, 0), G.GameError);
});

test('burnt dish locks a stack, even empty, discount counts once per card', () => {
  const g = setup();
  const [b1, prem] = give(g, 0, [mk('burnt', { value: -20 }), mk('premium')]);
  G.act(g, 0, { type: 'play', cardId: b1.id, stack: 'veg', premiumIds: [prem.id] }, 0);
  assert.equal(g.table.stacks.veg.locked, true);
  assert.equal(G.billBreakdown(g).burnt, -40);
  const [v10, b2] = give(g, 1, [dish('veg', 10), mk('burnt', { value: -30 })]);
  assert.equal(G.playOptions(g, 1)[v10.id], undefined);
  assert.deepEqual(G.playOptions(g, 1)[b2.id].stacks, ['meat', 'sea']);
  assert.throws(() => G.act(g, 1, { type: 'play', cardId: b2.id, stack: 'veg' }, 0), G.GameError);
});

test('wine is priced by sets of up to five', () => {
  const g = setup();
  const expect = [0, 30, 60, 120, 180, 240, 270, 300];
  for (let w = 0; w < expect.length; w++) {
    g.table.wine = Array.from({ length: w }, () => ({ card: mk('wine'), by: 0 }));
    assert.equal(G.billBreakdown(g).wine, expect[w], `wine x${w}`);
  }
});

test('coffee needs all three dish types and then locks everything but coffee and toilet', () => {
  const g = setup();
  const [cof] = give(g, 0, [mk('coffee'), dish('meat', 10)]);
  assert.equal(G.playOptions(g, 0)[cof.id], undefined);
  for (const t of G.TYPES) g.table.stacks[t].entries.push({ card: dish(t, 10), premiums: [], by: 1 });
  assert.ok(G.playOptions(g, 0)[cof.id]);
  G.act(g, 0, { type: 'play', cardId: cof.id }, 0);
  const hand = give(g, 1, [dish('meat', 100), mk('wine'), mk('burnt', { value: -20 }), mk('reverse'), mk('cake'), mk('coffee'), mk('toilet')]);
  const opts = G.playOptions(g, 1);
  const playable = hand.filter((c) => opts[c.id]).map((c) => c.kind).sort();
  assert.deepEqual(playable, ['coffee', 'toilet']);
});

test('bill threshold: below player count only a stuck current player may ask', () => {
  const g = setup();
  give(g, 0, [dish('meat', 10)]);
  assert.equal(G.canAsk(g, 0), false);
  assert.equal(G.canAsk(g, 1), false);
  g.table.count = 3;
  assert.equal(G.canAsk(g, 1), true);
  g.table.count = 0;
  g.players[0].hand = [mk('tip')];
  assert.equal(G.canAsk(g, 0), true);
});

test('toilet and birthday players cannot ask, be targeted or pay a split', () => {
  const g = setup(4);
  g.players[1].toilet = true;
  g.players[2].birthday = true;
  g.table.count = 4;
  assert.equal(G.canAsk(g, 1), false);
  assert.equal(G.canAsk(g, 2), false);
  g.table.stacks.meat.entries.push({ card: dish('meat', 100), premiums: [], by: 0 });
  const [fifty] = give(g, 0, [mk('fifty'), mk('dutch')]);
  G.act(g, 0, { type: 'ask' }, 0);
  assert.deepEqual(G.billOptions(g, 0)[fifty.id].targets, [3]);
  assert.deepEqual(G.billOptions(g, 1), {});
});

test('toilet ends when the player turn comes around', () => {
  const g = setup();
  const [wc] = give(g, 0, [mk('toilet'), dish('meat', 10)]);
  G.act(g, 0, { type: 'play', cardId: wc.id }, 0);
  assert.equal(g.players[0].toilet, true);
  const [a] = give(g, 1, [mk('wine')]);
  G.act(g, 1, { type: 'play', cardId: a.id }, 0);
  const [b] = give(g, 2, [mk('wine')]);
  G.act(g, 2, { type: 'play', cardId: b.id }, 0);
  assert.equal(g.turn, 0);
  assert.equal(g.players[0].toilet, false);
});

test('reverse changes direction for the round', () => {
  const g = setup(4);
  const [r] = give(g, 0, [mk('reverse')]);
  G.act(g, 0, { type: 'play', cardId: r.id }, 0);
  assert.equal(g.turn, 3);
});

test('birthday player may pass', () => {
  const g = setup();
  const [cake] = give(g, 0, [mk('cake')]);
  G.act(g, 0, { type: 'play', cardId: cake.id }, 0);
  g.turn = 0;
  g.players[0].hand = [];
  assert.equal(G.canAsk(g, 0), false);
  G.act(g, 0, { type: 'pass' }, 0);
  assert.equal(g.turn, 1);
});

test('tip adds cheapest dish by printed price, doubled if premium, ignoring wine and burnt', () => {
  const g = setup();
  g.table.stacks.meat.entries.push({ card: dish('meat', 20), premiums: [mk('premium')], by: 0 });
  g.table.stacks.sea.entries.push({ card: dish('sea', 30), premiums: [], by: 0 });
  g.table.stacks.veg.entries.push({ card: mk('burnt', { value: -20 }), premiums: [], by: 0 });
  g.table.wine.push({ card: mk('wine'), by: 0 });
  g.table.count = 3;
  const [tip1, tip2] = give(g, 1, [mk('tip'), mk('tip')]);
  give(g, 0, [dish('sea', 100)]);
  G.act(g, 0, { type: 'ask' }, 1000);
  G.act(g, 1, { type: 'billPlay', cardId: tip1.id }, 2000);
  G.act(g, 1, { type: 'billPlay', cardId: tip2.id }, 3000);
  assert.notEqual(g.phase, 'bill');
  const b = g.lastBill.breakdown;
  assert.equal(b.tipEach, 40);
  assert.equal(b.tips, 80);
  assert.equal(b.total, 40 + 30 - 20 + 30 + 80);
});

test('fifty-fifty splits with the chosen player; only the asker gets the hand increase', () => {
  const g = setup();
  g.table.stacks.meat.entries.push({ card: dish('meat', 100), premiums: [], by: 0 });
  g.table.stacks.sea.entries.push({ card: dish('sea', 70), premiums: [], by: 1 });
  g.table.count = 3;
  const [fifty, keep] = give(g, 0, [mk('fifty'), dish('veg', 10)]);
  give(g, 1, [dish('veg', 20)]);
  give(g, 2, [dish('veg', 30)]);
  const s0 = g.players[0].savings, s1 = g.players[1].savings;
  G.act(g, 0, { type: 'ask' }, 0);
  assert.equal(g.phase, 'bill');
  G.act(g, 0, { type: 'billPlay', cardId: fifty.id, target: 1 }, 10);
  assert.equal(g.phase, 'discard');
  assert.equal(g.players[0].savings, s0 - 85);
  assert.equal(g.players[1].savings, s1 - 85);
  G.act(g, 0, { type: 'discard', cardIds: [] }, 20);
  assert.deepEqual(g.players[0].tokens, [1]);
  assert.deepEqual(g.players[1].tokens, []);
  assert.equal(g.players[0].hand.length, 6);
  assert.ok(g.players[0].hand.some((c) => c.id === keep.id));
  assert.equal(g.turn, 0);
  assert.equal(g.phase, 'play');
});

test('go dutch splits among everyone except toilet and birthday; asker pays the remainder', () => {
  const g = setup(5);
  g.players[3].toilet = true;
  g.table.stacks.meat.entries.push({ card: dish('meat', 100), premiums: [], by: 0 });
  g.table.wine = Array.from({ length: 2 }, () => ({ card: mk('wine'), by: 1 }));
  g.table.count = 5;
  const before = g.players.map((p) => p.savings);
  const [dutch] = give(g, 0, [mk('dutch')]);
  G.act(g, 0, { type: 'ask' }, 0);
  G.act(g, 0, { type: 'billPlay', cardId: dutch.id }, 0);
  const paid = g.players.map((p, k) => before[k] - p.savings);
  assert.deepEqual(paid, [40, 40, 40, 0, 40]);
});

test('asking with fewer cards than players: asker pays, discards whole hand, no increase', () => {
  const g = setup();
  g.players[0].hand = [mk('tip'), mk('fifty')];
  g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 2 });
  g.table.count = 1;
  const s0 = g.players[0].savings;
  assert.equal(G.canAsk(g, 0), true);
  G.act(g, 0, { type: 'ask' }, 0);
  G.act(g, 0, { type: 'ready' }, 0);
  assert.equal(g.players[0].savings, s0 - 10);
  assert.deepEqual(g.players[0].tokens, []);
  assert.equal(g.players[0].hand.length, 5);
  assert.equal(g.phase, 'play');
});

test('negative bill costs nothing', () => {
  const g = setup();
  g.table.stacks.meat.entries.push({ card: mk('burnt', { value: -30 }), premiums: [], by: 0 });
  g.table.stacks.sea.entries.push({ card: dish('sea', 10), premiums: [], by: 1 });
  g.table.stacks.veg.entries.push({ card: mk('burnt', { value: -20 }), premiums: [], by: 2 });
  g.table.count = 3;
  give(g, 0, [dish('sea', 10)]);
  const s0 = g.players[0].savings;
  G.act(g, 0, { type: 'ask' }, 0);
  assert.equal(g.players[0].savings, s0);
});

test('hand increase flips +1 to +2 and never exceeds 10 cards', () => {
  const g = setup();
  for (let r = 0; r < 7; r++) {
    g.phase = 'play';
    g.turn = 0;
    g.table.count = 3;
    g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 1 });
    G.act(g, 0, { type: 'ask' }, 0);
    closeBill(g);
    G.act(g, 0, { type: 'discard', cardIds: [] }, 0);
  }
  assert.equal(G.handSize(g.players[0]), 10);
  assert.deepEqual(g.players[0].tokens, [2, 2, 1]);
  assert.ok(g.players[0].hand.length <= 10);
});

test('bill window closes on timeout, a new card restarts it', (t) => {
  const saved = CFG.billWindowSec;
  CFG.billWindowSec = 15;
  t.after(() => { CFG.billWindowSec = saved; });
  const g = setup();
  g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 1 });
  g.table.count = 3;
  give(g, 0, [dish('sea', 10)]);
  const [t1, t2] = give(g, 1, [mk('tip'), mk('tip')]);
  G.act(g, 0, { type: 'ask' }, 0);
  assert.equal(g.phase, 'bill');
  assert.equal(G.tick(g, 5000), false);
  G.act(g, 1, { type: 'billPlay', cardId: t1.id }, 10000);
  assert.equal(G.tick(g, 16000), false);
  assert.equal(G.tick(g, 25000), true);
  assert.notEqual(g.phase, 'bill');
  assert.ok(g.players[1].hand.some((c) => c.id === t2.id));
});

test('split cards belong to the asker only', () => {
  const g = setup();
  g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 1 });
  g.table.count = 3;
  give(g, 0, [dish('sea', 10)]);
  const [fifty] = give(g, 1, [mk('fifty')]);
  give(g, 1, [mk('tip')]);
  G.act(g, 0, { type: 'ask' }, 0);
  assert.equal(G.billOptions(g, 1)[fifty.id], undefined);
  assert.throws(() => G.act(g, 1, { type: 'billPlay', cardId: fifty.id, target: 0 }, 0), G.GameError);
});

test('game ends when someone runs out; ties are kept', () => {
  const g = setup();
  g.players[0].savings = 50;
  g.players[1].savings = 300;
  g.players[2].savings = 300;
  g.table.stacks.meat.entries.push({ card: dish('meat', 100), premiums: [], by: 1 });
  g.table.count = 3;
  give(g, 0, [dish('sea', 10)]);
  G.act(g, 0, { type: 'ask' }, 0);
  assert.equal(g.phase, 'over');
  assert.deepEqual(g.winners, [1, 2]);
  G.act(g, 0, { type: 'start' }, 0);
  assert.equal(g.phase, 'play');
  assert.equal(g.players[0].savings, 900);
});

function botStep(g, rnd, now) {
  const n = g.players.length;
  if (g.phase === 'play') {
    const out = g.players.map((_, k) => k).filter((k) => k !== g.turn && G.canAsk(g, k));
    if (out.length && rnd() < 0.05) return G.act(g, out[Math.floor(rnd() * out.length)], { type: 'ask' }, now);
    const i = g.turn;
    if (G.canAsk(g, i) && rnd() < 0.12) return G.act(g, i, { type: 'ask' }, now);
    const opts = G.playOptions(g, i);
    const ids = Object.keys(opts).filter((id) => !opts[id].attach);
    if (ids.length) {
      const id = ids[Math.floor(rnd() * ids.length)];
      const o = opts[id];
      const a = { type: 'play', cardId: id };
      if (o.stacks) a.stack = o.stacks[Math.floor(rnd() * o.stacks.length)];
      const min = o.minPremiums || 0;
      const k = o.maxPremiums && (min || rnd() < 0.5) ? min + Math.floor(rnd() * (o.maxPremiums - min + 1)) : 0;
      if (k) a.premiumIds = g.players[i].hand.filter((c) => c.kind === 'premium').slice(0, k).map((c) => c.id);
      return G.act(g, i, a, now);
    }
    if (G.canPass(g, i)) return G.act(g, i, { type: 'pass' }, now);
    return G.act(g, i, { type: 'ask' }, now);
  }
  if (g.phase === 'bill') {
    for (let k = 0; k < n; k++) {
      const o = G.billOptions(g, k);
      const ids = Object.keys(o);
      if (ids.length && rnd() < 0.3) {
        const id = ids[Math.floor(rnd() * ids.length)];
        const a = { type: 'billPlay', cardId: id };
        if (o[id].targets) a.target = o[id].targets[Math.floor(rnd() * o[id].targets.length)];
        return G.act(g, k, a, now);
      }
    }
    if (rnd() < 0.2) return G.tick(g, now + 60000);
    for (let k = 0; k < n; k++) if (Object.keys(G.billOptions(g, k)).length) G.act(g, k, { type: 'ready' }, now);
    return;
  }
  if (g.phase === 'discard') {
    const p = g.players[g.payer];
    const ids = p.hand.filter(() => rnd() < 0.4).map((c) => c.id);
    return G.act(g, g.payer, { type: 'discard', cardIds: ids }, now);
  }
}

test('random games keep every card and finish', () => {
  let finished = 0;
  for (let s = 1; s <= 300; s++) {
    const rnd = seeded(s * 7919);
    G.setRandom(seeded(s));
    const g = G.newGame();
    const n = 3 + (s % 6);
    for (let k = 0; k < n; k++) G.addPlayer(g, 'p' + k, 'P' + k);
    G.startGame(g);
    let steps = 0;
    while (g.phase !== 'over' && steps < 20000) {
      botStep(g, rnd, steps * 1000);
      steps++;
      const cards = allCards(g);
      assert.equal(cards.length, 100, `seed ${s} step ${steps}: ${cards.length} cards`);
      assert.equal(new Set(cards.map((c) => c.id)).size, 100, `seed ${s}: duplicate card`);
      for (const p of g.players) assert.ok(p.hand.length <= 10, `seed ${s}: hand ${p.hand.length}`);
      assert.ok(g.tokenSupply >= 0);
      if (g.phase === 'play') assert.ok(g.turn >= 0 && g.turn < n);
    }
    if (g.phase === 'over') finished++;
    for (let k = 0; k < n; k++) G.view(g, k, null);
  }
  assert.equal(finished, 300);
});

test('a player may play a card and then ask for the bill out of turn', () => {
  const g = setup();
  g.table.count = 2;
  const [w] = give(g, 0, [mk('wine')]);
  G.act(g, 0, { type: 'play', cardId: w.id }, 0);
  assert.equal(g.turn, 1);
  assert.equal(G.canAsk(g, 0), true);
  G.act(g, 0, { type: 'ask' }, 0);
  assert.equal(g.lastBill.payments[0], 30);
});

test('special cards count toward the bill threshold', () => {
  const g = setup();
  const [wc] = give(g, 0, [mk('toilet')]);
  G.act(g, 0, { type: 'play', cardId: wc.id }, 0);
  const [rv] = give(g, 1, [mk('reverse')]);
  G.act(g, 1, { type: 'play', cardId: rv.id }, 0);
  const [d, p] = give(g, 0, [dish('meat', 10), mk('premium')]);
  g.turn = 0;
  G.act(g, 0, { type: 'play', cardId: d.id, premiumIds: [p.id] }, 0);
  assert.equal(g.table.count, 4);
});

test('a player in the toilet cannot play tip cards', () => {
  const g = setup();
  g.table.stacks.meat.entries.push({ card: dish('meat', 50), premiums: [], by: 0 });
  g.table.count = 3;
  g.players[2].toilet = true;
  give(g, 2, [mk('tip')]);
  give(g, 0, [dish('meat', 60)]);
  G.act(g, 0, { type: 'ask' }, 0);
  assert.deepEqual(G.billOptions(g, 2), {});
  assert.notEqual(g.phase, 'bill');
});

test('turn reversal does not carry into the next round', () => {
  const g = setup(4);
  const [r] = give(g, 0, [mk('reverse')]);
  G.act(g, 0, { type: 'play', cardId: r.id }, 0);
  assert.equal(g.dir, -1);
  g.table.count = 4;
  g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 1 });
  G.act(g, 3, { type: 'ask' }, 0);
  closeBill(g);
  G.act(g, 3, { type: 'discard', cardIds: [] }, 0);
  assert.equal(g.phase, 'play');
  assert.equal(g.dir, 1);
});

test('premium can lift a cheaper dish up to the stack bar', () => {
  const g = setup();
  g.table.stacks.veg.entries.push({ card: dish('veg', 40), premiums: [], by: 1 });
  const [d20, prem] = give(g, 0, [dish('veg', 20), mk('premium')]);
  const [d10] = give(g, 0, [dish('veg', 10)]);
  const o = G.playOptions(g, 0);
  assert.deepEqual(o[d20.id], { stacks: ['veg'], minPremiums: 1, maxPremiums: 1 });
  assert.equal(o[d10.id], undefined);
  assert.throws(() => G.act(g, 0, { type: 'play', cardId: d20.id }, 0), /Премиум/);
  G.act(g, 0, { type: 'play', cardId: d20.id, premiumIds: [prem.id] }, 0);
  assert.equal(g.table.stacks.veg.entries[1].premiums.length, 1);
  assert.equal(g.turn, 1);
});

test('two premiums can lift a dish four times', () => {
  const g = setup();
  g.table.stacks.meat.entries.push({ card: dish('meat', 70), premiums: [], by: 1 });
  const [d20, p1, p2] = give(g, 0, [dish('meat', 20), mk('premium'), mk('premium')]);
  assert.equal(G.playOptions(g, 0)[d20.id].minPremiums, 2);
  G.act(g, 0, { type: 'play', cardId: d20.id, premiumIds: [p1.id, p2.id] }, 0);
  assert.equal(G.billBreakdown(g).dishes, 70 + 80);
});

test('without a timer the bill waits until every player with bill cards is done', () => {
  assert.equal(CFG.billWindowSec, 0);
  const g = setup();
  g.table.stacks.meat.entries.push({ card: dish('meat', 50), premiums: [], by: 1 });
  g.table.count = 3;
  const [fifty] = give(g, 0, [mk('fifty'), dish('sea', 10)]);
  const [tip] = give(g, 1, [mk('tip')]);
  give(g, 2, [mk('tip')]);
  G.act(g, 0, { type: 'ask' }, 0);
  assert.equal(g.bill.deadline, null);
  assert.equal(G.tick(g, 1e12), false);
  assert.deepEqual(waiting(g), [0, 1, 2]);
  G.act(g, 1, { type: 'billPlay', cardId: tip.id }, 0);
  G.act(g, 2, { type: 'ready' }, 0);
  assert.equal(g.phase, 'bill');
  assert.deepEqual(waiting(g), [0]);
  G.act(g, 0, { type: 'billPlay', cardId: fifty.id, target: 1 }, 0);
  assert.equal(g.phase, 'bill');
  assert.deepEqual(waiting(g), [2]);
  G.act(g, 2, { type: 'ready' }, 0);
  assert.notEqual(g.phase, 'bill');
  assert.equal(g.lastBill.target, 1);
  assert.deepEqual(g.lastBill.payments, [50, 50, 0]);
});

test('a burnt dish does not count as a dish for coffee', () => {
  const g = setup();
  const [cof] = give(g, 0, [mk('coffee')]);
  g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 1 });
  g.table.stacks.sea.entries.push({ card: dish('sea', 10), premiums: [], by: 1 });
  g.table.stacks.veg.entries.push({ card: mk('burnt', { value: -20 }), premiums: [], by: 2 });
  g.table.stacks.veg.locked = true;
  assert.equal(G.playOptions(g, 0)[cof.id], undefined);
  g.table.stacks.veg.entries.unshift({ card: dish('veg', 10), premiums: [], by: 1 });
  assert.ok(G.playOptions(g, 0)[cof.id]);
});

test('asking too early is announced and locks asking until the next own turn', () => {
  const g = setup();
  give(g, 0, [mk('wine')]);
  give(g, 1, [mk('wine'), mk('wine')]);
  const [w2] = give(g, 2, [mk('wine')]);
  assert.equal(G.canTryAsk(g, 1), true);
  assert.match(G.act(g, 1, { type: 'ask' }, 0), /Рано/);
  assert.equal(g.phase, 'play');
  assert.match(g.log.at(-1).text, /слишком рано/);
  g.table.count = 3;
  assert.equal(G.canTryAsk(g, 1), false);
  assert.throws(() => G.act(g, 1, { type: 'ask' }, 0), G.GameError);
  assert.equal(G.canAsk(g, 2), true);
  G.act(g, 0, { type: 'play', cardId: g.players[0].hand[0].id }, 0);
  assert.equal(g.turn, 1);
  assert.equal(G.canAsk(g, 1), true);
  assert.ok(w2);
});

test('a late ask from the previous round is refused without a penalty', () => {
  const g = setup();
  give(g, 0, [mk('wine')]);
  assert.throws(() => G.act(g, 1, { type: 'ask', round: g.round - 1 }, 0), G.GameError);
  assert.equal(G.canTryAsk(g, 1), true);
});

test('the view does not reveal the total or the card count', () => {
  const g = setup();
  give(g, 0, [dish('meat', 10)]);
  g.table.stacks.meat.entries.push({ card: dish('meat', 30), premiums: [mk('premium')], by: 1 });
  g.table.wine.push({ card: mk('wine'), by: 1 }, { card: mk('wine'), by: 2 });
  const before = G.view(g, 0, null);
  g.table.count = 4;
  const after = G.view(g, 0, null);
  assert.deepEqual(after, before);
  assert.equal(after.breakdown, undefined);
  assert.equal(after.discard, undefined);
  assert.equal(after.table.wine.length, 2);
  assert.deepEqual(Object.keys(after.table.stacks[0].entries[0]), ['card', 'premiums', 'by']);
});

test('the table keeps its cards after the last bill and is cleared by a new game', () => {
  const g = setup();
  g.players[0].savings = 50;
  g.table.stacks.meat.entries.push({ card: dish('meat', 100), premiums: [mk('premium')], by: 1 });
  g.table.wine.push({ card: mk('wine'), by: 2 });
  g.table.count = 3;
  give(g, 0, [dish('sea', 10)]);
  const [tip] = give(g, 1, [mk('tip')]);
  G.act(g, 0, { type: 'ask' }, 0);
  G.act(g, 1, { type: 'billPlay', cardId: tip.id }, 0);
  assert.equal(g.phase, 'over');
  const t = G.view(g, 0, null).table;
  assert.equal(t.stacks[0].entries[0].premiums.length, 1);
  assert.equal(t.wine.length, 1);
  assert.deepEqual(t.others, [{ id: tip.id, kind: 'tip', by: 1 }]);
  G.act(g, 0, { type: 'start' }, 0);
  assert.equal(G.view(g, 0, null).table.stacks[0].entries.length, 0);
});

test('a played card is announced as an event with its player and cards, and there is no log', () => {
  const g = setup();
  const [d, p] = give(g, 0, [dish('meat', 10), mk('premium')]);
  G.act(g, 0, { type: 'play', cardId: d.id, premiumIds: [p.id] }, 0);
  const v = G.view(g, 1, null);
  assert.equal(v.log, undefined);
  const e = v.events.at(-1);
  assert.equal(e.type, 'card');
  assert.equal(e.by, 0);
  assert.deepEqual(e.cards.map((c) => c.id), [d.id, p.id]);
  assert.deepEqual(v.table.stacks[0].entries[0].premiums, [p.id]);
});

test('nothing sent to the other players tells who left a quick tip', () => {
  const run = (tipper) => {
    const g = setup(4);
    g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 0 });
    g.table.count = 4;
    give(g, 0, [dish('sea', 10), { id: 'fifty', kind: 'fifty' }]);
    give(g, 1, [{ id: 'a', kind: 'tip' }]);
    give(g, 2, [{ id: 'b', kind: 'tip' }]);
    for (const [k, id] of [[1, 'a'], [2, 'b']]) g.players[k].hand[0].id = k === tipper ? 'played' : 'kept';
    G.act(g, 0, { type: 'ask' }, 0);
    G.act(g, tipper, { type: 'billPlay', cardId: 'played', quick: true }, 0);
    const during = G.view(g, 3, null);
    G.act(g, tipper === 1 ? 2 : 1, { type: 'ready' }, 0);
    G.act(g, 0, { type: 'ready' }, 0);
    assert.equal(g.phase, 'discard');
    const strip = (v) => JSON.parse(JSON.stringify(v).replace(/"x\d+"/g, '"x"').replace(/"(meat|sea)\d+"/g, '"d"'));
    return [strip(during), strip(G.view(g, 3, null))];
  };
  assert.deepEqual(run(1), run(2));
});

test('a reshuffled deck is announced and marked for the round it starts', () => {
  const g = setup();
  g.discard.push(...g.deck);
  g.deck = [];
  g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 1 });
  g.table.count = 3;
  give(g, 0, [dish('sea', 10)]);
  G.act(g, 0, { type: 'ask' }, 0);
  G.act(g, 0, { type: 'discard', cardIds: [] }, 0);
  const v = G.view(g, 1, null);
  assert.equal(v.phase, 'play');
  assert.equal(v.freshDeck, true);
  assert.ok(v.events.some((e) => e.type === 'deck'));
});

test('an ordinary tip is acted out under the name of its player, a quick one is not', () => {
  const g = setup();
  g.table.stacks.meat.entries.push({ card: dish('meat', 10), premiums: [], by: 0 });
  g.table.count = 3;
  give(g, 0, [dish('sea', 10)]);
  const [open, quick] = give(g, 1, [mk('tip'), mk('tip'), mk('tip')]);
  G.act(g, 0, { type: 'ask' }, 0);
  G.act(g, 1, { type: 'billPlay', cardId: open.id }, 0);
  let v = G.view(g, 2, null);
  const shown = v.events.at(-1);
  assert.deepEqual([shown.type, shown.by, shown.cards[0].id], ['card', 1, open.id]);
  assert.equal(v.players[1].cards, 2);
  G.act(g, 1, { type: 'billPlay', cardId: quick.id, quick: true }, 0);
  v = G.view(g, 2, null);
  assert.equal(v.events.at(-1).n, shown.n);
  assert.equal(v.players[1].cards, 2);
  assert.deepEqual(v.table.others.map((e) => e.by), [1, null]);
});
