'use strict';

const CFG = require('./config');

const TYPES = ['meat', 'sea', 'veg'];
const TYPE_RU = { meat: 'Мясо', sea: 'Морепродукты', veg: 'Веганское' };
const KIND_RU = {
  wine: 'Вино', burnt: 'Подгорело', premium: 'Премиум', reverse: 'Разворот', toilet: 'Туалет',
  coffee: 'Кофе', cake: 'Торт', fifty: 'Пополам', dutch: 'Поровну', tip: 'Чаевые',
};
const COFFEE_LOCKED = new Set(['wine', 'tapas', 'burnt', 'reverse', 'cake', 'premium']);
const KIND_ORDER = ['tapas', 'wine', 'burnt', 'premium', 'reverse', 'toilet', 'coffee', 'cake', 'tip', 'fifty', 'dutch'];

class GameError extends Error {}
const fail = (msg) => { throw new GameError(msg); };

let random = Math.random;
function setRandom(fn) { random = fn; }

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck() {
  const cards = [];
  const add = (c) => cards.push({ id: 'c' + (cards.length + 1), ...c });
  for (const type of TYPES) {
    for (const d of CFG.dishes[type]) {
      for (let i = 0; i < CFG.dishCopies; i++) add({ kind: 'tapas', type, price: d.price, es: d.es, ru: d.ru });
    }
  }
  for (let i = 0; i < CFG.wineCards; i++) add({ kind: 'wine' });
  for (const value of CFG.burntValues) add({ kind: 'burnt', value });
  for (const [kind, n] of Object.entries(CFG.specials)) for (let i = 0; i < n; i++) add({ kind });
  return cards;
}

function emptyTable() {
  const stacks = {};
  for (const t of TYPES) stacks[t] = { entries: [], locked: false };
  return { stacks, wine: [], others: [], count: 0 };
}

function newGame() {
  return {
    phase: 'lobby', players: [], deck: [], discard: [], table: emptyTable(),
    turn: 0, dir: 1, coffee: false, bill: null, payer: null, round: 0, turnDeadline: null, departed: [],
    tokenSupply: CFG.tokenSupply, log: [], seq: 0, lastBill: null, winners: null,
  };
}

// Entries with `ev` are shown to players as they happen; there is no visible history.
function log(g, text, ev) {
  g.log.push({ n: ++g.seq, text, ev });
  if (g.log.length > 100) g.log.shift();
}

function cardName(c) {
  if (c.kind === 'tapas') return `${c.es} ${c.price} €`;
  if (c.kind === 'burnt') return `Подгорело ${fmt(c.value)} €`;
  return KIND_RU[c.kind];
}

function plural(n, one, few, many) {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}

function fmt(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }

function addPlayer(g, id, rawName) {
  if (g.phase !== 'lobby') fail('Игра уже началась — дождитесь следующей');
  if (g.players.length >= CFG.maxPlayers) fail(`За столом уже ${CFG.maxPlayers} человек`);
  const base = String(rawName || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Игрок';
  let name = base;
  for (let k = 2; g.players.some((p) => p.name === name); k++) name = `${base} ${k}`;
  const used = new Set(g.players.map((p) => p.avatar).filter((n) => Number.isInteger(n) && n >= 0 && n < 8));
  const available = Array.from({ length: 8 }, (_, i) => i).filter((i) => !used.has(i));
  const avatar = available[Math.floor(random() * available.length)] ?? 0;
  g.players.push({ id, name, avatar, hand: [], savings: 0, tokens: [], toilet: false, birthday: false });
  log(g, `${name} садится за стол`);
  return g.players.length - 1;
}

function addActivePlayer(g, id, rawName) {
  if (g.phase === 'lobby') return addPlayer(g, id, rawName);
  if (g.phase === 'over') fail('Игра уже закончилась');
  if (g.players.length >= CFG.maxPlayers) fail(`За столом уже ${CFG.maxPlayers} человек`);
  const index = addPlayer({ ...g, phase: 'lobby' }, id, rawName);
  // addPlayer operates on the supplied players array, shared with the game.
  const p = g.players[index];
  p.savings = Math.round(g.players.filter((x) => x !== p).reduce((sum, x) => sum + x.savings, 0) / (g.players.length - 1 || 1));
  p.balanceStart = p.savings;
  p.toilet = false; p.birthday = false;
  refill(g, p);
  log(g, `${p.name} входит в игру со средним балансом ${p.savings} €`);
  return index;
}

function removePlayer(g, idx, now = Date.now()) {
  if (g.phase === 'bill') resolveBill(g);
  const [p] = g.players.splice(idx, 1);
  if (!p) return null;
  g.departed = g.departed || [];
  g.departed.push({ name: p.name, savings: p.savings, round: g.round });
  if (g.departed.length > 20) g.departed.shift();
  g.discard.push(...p.hand);
  if (g.bill) {
    if (g.bill.asker === idx) g.bill.asker = 0;
    else if (g.bill.asker > idx) g.bill.asker--;
    if (g.bill.split && g.bill.split.target != null) {
      if (g.bill.split.target === idx) g.bill.split = null;
      else if (g.bill.split.target > idx) g.bill.split.target--;
    }
    for (const tip of g.bill.tips) { if (tip.by === idx) tip.by = g.bill.asker; else if (tip.by > idx) tip.by--; }
    const ready = {};
    for (const [k, value] of Object.entries(g.bill.ready)) if (+k !== idx) ready[+k > idx ? +k - 1 : +k] = value;
    g.bill.ready = ready;
  }
  if (g.payer === idx) g.payer = null; else if (g.payer > idx) g.payer--;
  const remap = (k) => k == null ? k : k === idx ? null : k > idx ? k - 1 : k;
  for (const stack of Object.values(g.table.stacks)) for (const e of stack.entries) e.by = remap(e.by);
  for (const e of g.table.wine) e.by = remap(e.by);
  for (const e of g.table.others) e.by = remap(e.by);
  if (g.lastBill) {
    if (Array.isArray(g.lastBill.payments)) g.lastBill.payments.splice(idx, 1);
    g.lastBill.asker = remap(g.lastBill.asker);
    if (g.lastBill.asker == null) g.lastBill.asker = 0;
    g.lastBill.target = remap(g.lastBill.target);
    if (g.lastBill.split === 'fifty' && g.lastBill.target == null) g.lastBill.split = null;
    if (g.lastBill.table) {
      for (const stack of g.lastBill.table.stacks) for (const e of stack.entries) e.by = remap(e.by);
      for (const e of g.lastBill.table.wine) e.by = remap(e.by);
      for (const e of g.lastBill.table.others) e.by = remap(e.by);
    }
  }
  if (g.phase === 'play') {
    if (idx < g.turn) g.turn--;
    else if (idx === g.turn) g.turn = g.dir === 1
      ? idx % Math.max(1, g.players.length)
      : (idx - 1 + g.players.length) % Math.max(1, g.players.length);
    g.turnDeadline = g.players.length ? now + CFG.turnWindowSec * 1000 : null;
  } else if (g.phase === 'discard' && g.payer == null && g.players.length) {
    finishRound(g, idx % g.players.length, now);
  }
  if (g.phase === 'over' && g.players.length) {
    const max = Math.max(...g.players.map((x) => x.savings));
    g.winners = g.players.map((_, k) => k).filter((k) => g.players[k].savings === max);
  } else if (g.winners) g.winners = g.winners.filter((k) => k !== idx).map((k) => k > idx ? k - 1 : k);
  log(g, `${p.name} уходит со стола с ${p.savings} €`);
  return p;
}

function handSize(p) {
  return Math.min(CFG.maxHand, CFG.baseHand + p.tokens.reduce((a, b) => a + b, 0));
}

function draw(g, p) {
  if (!g.deck.length) {
    if (!g.discard.length) return false;
    g.deck = shuffle(g.discard);
    g.discard = [];
    g.shuffledFor = g.phase === 'play' ? g.round : g.round + 1;
    log(g, 'Колода закончилась', { type: 'deck' });
  }
  p.hand.push(g.deck.pop());
  return true;
}

function refill(g, p) {
  while (p.hand.length < handSize(p) && draw(g, p));
}

function effective(e) {
  const base = e.card.kind === 'tapas' ? e.card.price : e.card.value;
  return base * 2 ** e.premiums.length;
}

function topValue(stack) {
  let top = 0;
  for (const e of stack.entries) if (e.card.kind === 'tapas') top = Math.max(top, effective(e));
  return top;
}

function hasEveryType(g) {
  return TYPES.every((t) => g.table.stacks[t].entries.some((e) => e.card.kind === 'tapas'));
}

function cheapestTapas(g) {
  let best = null;
  for (const t of TYPES) {
    for (const e of g.table.stacks[t].entries) {
      if (e.card.kind !== 'tapas') continue;
      const v = effective(e);
      if (!best || e.card.price < best.price || (e.card.price === best.price && v < best.value)) {
        best = { price: e.card.price, value: v };
      }
    }
  }
  return best;
}

function billBreakdown(g) {
  let dishes = 0, burnt = 0, cake = 0, coffee = 0;
  for (const t of TYPES) {
    for (const e of g.table.stacks[t].entries) {
      if (e.card.kind === 'tapas') dishes += effective(e);
      else burnt += effective(e);
    }
  }
  const w = g.table.wine.length;
  const wine = Math.floor(w / 5) * CFG.winePrices[5] + CFG.winePrices[w % 5];
  for (const e of g.table.others) {
    if (e.card.kind === 'cake') cake += CFG.values.cake;
    if (e.card.kind === 'coffee') coffee += CFG.values.coffee;
  }
  const cheapest = cheapestTapas(g);
  const tipEach = cheapest ? cheapest.value : 0;
  const tipCount = g.bill ? g.bill.tips.length : 0;
  const tips = tipEach * tipCount;
  return { dishes, wine, wineCount: w, burnt, cake, coffee, tips, tipCount, tipEach, total: dishes + wine + burnt + cake + coffee + tips };
}

function baseOption(g, c, premiums) {
  if (g.coffee && COFFEE_LOCKED.has(c.kind)) return null;
  const st = g.table.stacks;
  switch (c.kind) {
    case 'tapas': {
      const s = st[c.type];
      if (s.locked) return null;
      const top = topValue(s);
      let need = 0;
      while (c.price * 2 ** need < top && need < premiums) need++;
      if (c.price * 2 ** need < top) return null;
      return need ? { stacks: [c.type], minPremiums: need } : { stacks: [c.type] };
    }
    case 'burnt': {
      const open = TYPES.filter((t) => !st[t].locked);
      return open.length ? { stacks: open } : null;
    }
    case 'wine': case 'reverse': case 'toilet': case 'cake':
      return {};
    case 'coffee':
      return hasEveryType(g) ? {} : null;
    default:
      return null;
  }
}

function playOptions(g, i) {
  const res = {};
  if (g.phase !== 'play' || g.turn !== i) return res;
  const hand = g.players[i].hand;
  const premiums = g.coffee ? 0 : hand.filter((c) => c.kind === 'premium').length;
  let attachable = false;
  for (const c of hand) {
    const o = baseOption(g, c, premiums);
    if (!o) continue;
    if (premiums && (c.kind === 'tapas' || c.kind === 'burnt')) {
      o.maxPremiums = premiums;
      attachable = true;
    }
    res[c.id] = o;
  }
  if (attachable) for (const c of hand) if (c.kind === 'premium') res[c.id] = { attach: true };
  return res;
}

function hasPlay(g, i) {
  return Object.keys(playOptions(g, i)).length > 0;
}

function canAsk(g, i) {
  if (g.phase !== 'play') return false;
  const p = g.players[i];
  if (!p || p.toilet || p.birthday) return false;
  if (g.turn === i && !hasPlay(g, i)) return true;
  return !p.askLock && g.table.count >= g.players.length;
}

// Must not depend on the card count: the client shows the button from this flag.
function canTryAsk(g, i) {
  const p = g.players[i];
  return g.phase === 'play' && !!p && !p.toilet && !p.birthday && (!p.askLock || mustAsk(g, i));
}

function mustAsk(g, i) {
  return g.phase === 'play' && g.turn === i && !g.players[i].birthday && !hasPlay(g, i);
}

function canPass(g, i) {
  return g.phase === 'play' && g.turn === i && g.players[i].birthday;
}

function startGame(g, now = Date.now()) {
  const n = g.players.length;
  if (n < CFG.minPlayers) fail(`Нужно минимум ${CFG.minPlayers} игрока`);
  if (n > CFG.maxPlayers) fail(`Максимум ${CFG.maxPlayers} игроков`);
  g.deck = shuffle(buildDeck());
  g.discard = [];
  g.tokenSupply = CFG.tokenSupply;
  g.round = 0;
  g.lastBill = null;
  g.winners = null;
  g.shuffledFor = null;
  g.log = [];
  for (const p of g.players) {
    p.hand = [];
    p.tokens = [];
    p.savings = CFG.savings[n];
    p.balanceStart = p.savings;
    p.toilet = false;
    p.birthday = false;
    refill(g, p);
  }
  log(g, `Игра началась: у каждого ${CFG.savings[n]} €`);
  startRound(g, Math.floor(random() * n), now);
}

function startRound(g, starter, now = Date.now()) {
  g.table = emptyTable();
  g.coffee = false;
  g.dir = 1;
  g.bill = null;
  g.payer = null;
  g.shownCards = null;
  g.round++;
  g.phase = 'play';
  g.turn = starter;
  g.turnDeadline = now + CFG.turnWindowSec * 1000;
  for (const p of g.players) { p.toilet = false; p.birthday = false; p.askLock = false; }
  const p = g.players[starter];
  log(g, `Раунд ${g.round}. Начинает ${p.name}`, { type: 'note' });
  for (let k = 0; k < 10 && !hasPlay(g, starter); k++) {
    g.discard.push(...p.hand);
    p.hand = [];
    refill(g, p);
    log(g, `${p.name} нечем начать — сбрасывает руку и берёт новую`, { type: 'note' });
  }
}

function advance(g) {
  const n = g.players.length;
  g.turn = (g.turn + g.dir + n) % n;
  const p = g.players[g.turn];
  p.askLock = false;
  if (p.toilet) {
    p.toilet = false;
    log(g, `${p.name} возвращается из туалета`, { type: 'note' });
  }
}

function takeFromHand(p, id) {
  const k = p.hand.findIndex((c) => c.id === id);
  if (k < 0) fail('Такой карты нет в руке');
  return p.hand.splice(k, 1)[0];
}

function doPlay(g, i, a) {
  if (g.phase !== 'play') fail('Сейчас нельзя ходить');
  if (g.turn !== i) fail('Сейчас не ваш ход');
  const p = g.players[i];
  const o = playOptions(g, i)[a.cardId];
  if (!o) fail('Эту карту сейчас нельзя сыграть');
  if (o.attach) fail('Премиум кладётся вместе с блюдом или «Подгорело»');
  const card = p.hand.find((c) => c.id === a.cardId);
  const premIds = [...new Set(Array.isArray(a.premiumIds) ? a.premiumIds.map(String) : [])];
  if (premIds.length < (o.minPremiums || 0)) {
    fail(`Без Премиума это блюдо дешевле верхнего — нужно Премиумов: ${o.minPremiums}`);
  }
  if (premIds.length) {
    if (!o.maxPremiums) fail('Премиум можно только к блюду или «Подгорело»');
    for (const id of premIds) {
      const c = p.hand.find((x) => x.id === id);
      if (!c || c.kind !== 'premium') fail('Такого премиума нет в руке');
    }
  }
  let stack = null;
  if (card.kind === 'tapas') stack = card.type;
  if (card.kind === 'burnt') {
    stack = String(a.stack || '');
    if (!o.stacks.includes(stack)) fail('Выберите открытую стопку для «Подгорело»');
  }
  takeFromHand(p, card.id);
  const premiums = premIds.map((id) => takeFromHand(p, id));
  const ev = { type: 'card', by: i, cards: [card, ...premiums] };
  const premTxt = ' + Премиум'.repeat(premiums.length);
  switch (card.kind) {
    case 'tapas': {
      const e = { card, premiums, by: i };
      g.table.stacks[stack].entries.push(e);
      log(g, `${p.name}: ${card.es} ${card.price} €${premTxt}`, ev);
      break;
    }
    case 'burnt': {
      const e = { card, premiums, by: i };
      g.table.stacks[stack].entries.push(e);
      g.table.stacks[stack].locked = true;
      log(g, `${p.name}: Подгорело ${fmt(card.value)} € на «${TYPE_RU[stack]}»${premTxt} — стопка закрыта`, ev);
      break;
    }
    case 'wine':
      g.table.wine.push({ card, by: i });
      log(g, `${p.name}: Вино`, ev);
      break;
    case 'reverse':
      g.dir *= -1;
      g.table.others.push({ card, by: i });
      log(g, `${p.name}: Разворот — ход идёт в другую сторону`, ev);
      break;
    case 'toilet':
      p.toilet = true;
      g.table.others.push({ card, by: i });
      log(g, `${p.name} уходит в туалет`, ev);
      break;
    case 'coffee':
      g.coffee = true;
      g.table.others.push({ card, by: i });
      log(g, `${p.name}: Кофе — дальше можно только Кофе и Туалет`, ev);
      break;
    case 'cake':
      p.birthday = true;
      g.table.others.push({ card, by: i });
      log(g, `${p.name}: Торт — у ${p.name} день рождения!`, ev);
      break;
    default:
      fail('Эту карту сейчас нельзя сыграть');
  }
  g.table.count += 1 + premiums.length;
  advance(g);
}

function doPass(g, i) {
  if (!canPass(g, i)) fail('Пропустить ход сейчас нельзя');
  log(g, `${g.players[i].name} пропускает ход (день рождения)`, { type: 'note' });
  advance(g);
}

function doAsk(g, i, a, now) {
  if (a.round != null && a.round !== g.round) fail('Этот раунд уже закончился');
  if (!a.timeout && !canAsk(g, i)) {
    const p = g.players[i];
    if (g.phase !== 'play') fail('Счёт уже попросили');
    if (p.toilet) fail('Из туалета счёт не просят');
    if (p.birthday) fail('В день рождения счёт не просят — вас угощают');
    if (p.askLock) fail('Вы уже ошиблись — снова просить счёт можно с вашего следующего хода');
    p.askLock = true;
    log(g, `${p.name} просит счёт слишком рано`, { type: 'note' });
    return 'Рано: карт на столе меньше, чем игроков. Снова просить счёт можно с вашего следующего хода';
  }
  g.phase = 'bill';
  g.bill = {
    asker: i, countAtAsk: g.table.count, tips: [], split: null, ready: {},
    deadline: billDeadline(now),
  };
  // Quick tips are anonymous: they must not show up in the hand sizes the others see until the next round.
  g.shownCards = g.players.map((p) => p.hand.length);
  log(g, `${g.players[i].name} просит счёт`, { type: 'ask' });
  settleBill(g);
}

function billOptions(g, j) {
  const res = {};
  if (g.phase !== 'bill') return res;
  const p = g.players[j];
  if (!p || p.toilet) return res;
  const tipOk = cheapestTapas(g) !== null;
  const asker = j === g.bill.asker && !g.bill.split;
  const targets = asker
    ? g.players.map((_, k) => k).filter((k) => k !== j && !g.players[k].toilet && !g.players[k].birthday)
    : [];
  for (const c of p.hand) {
    if (c.kind === 'tip' && tipOk) res[c.id] = {};
    else if (c.kind === 'fifty' && asker && targets.length) res[c.id] = { targets };
    else if (c.kind === 'dutch' && asker) res[c.id] = {};
  }
  return res;
}

function needsDecision(g, j) {
  return g.phase === 'bill' && !g.bill.ready[j] && Object.keys(billOptions(g, j)).length > 0;
}

function settleBill(g) {
  if (g.phase === 'bill' && g.players.every((_, j) => !needsDecision(g, j))) resolveBill(g);
}

function doBillPlay(g, j, a, now) {
  if (g.phase !== 'bill') fail('Счёт сейчас не просили');
  const o = billOptions(g, j)[a.cardId];
  if (!o) fail('Эту карту сейчас нельзя сыграть');
  const p = g.players[j];
  const card = p.hand.find((c) => c.id === a.cardId);
  let target = null;
  if (card.kind === 'fifty') {
    target = Number(a.target);
    if (!o.targets.includes(target)) fail('Этого игрока нельзя выбрать');
  }
  takeFromHand(p, card.id);
  const ev = { type: 'card', by: j, cards: [card] };
  if (card.kind === 'tip') {
    const anon = a.quick === true;
    g.bill.tips.push({ card, by: j, anon });
    if (anon) log(g, 'Кто-то оставил чаевые');
    else log(g, `${p.name} оставляет чаевые`, ev);
  } else if (card.kind === 'fifty') {
    g.bill.split = { kind: 'fifty', target, card };
    log(g, `${p.name} делит счёт пополам с игроком ${g.players[target].name}`, { ...ev, target });
  } else {
    g.bill.split = { kind: 'dutch', card };
    log(g, `${p.name}: Поровну — счёт делят все`, ev);
  }
  if (g.shownCards && !(card.kind === 'tip' && a.quick === true)) g.shownCards[j]--;
  g.bill.ready = {};
  g.bill.deadline = billDeadline(now);
  settleBill(g);
}

function doReady(g, j) {
  if (g.phase !== 'bill') fail('Счёт сейчас не просили');
  g.bill.ready[j] = true;
  settleBill(g);
}

function billDeadline(now) {
  return CFG.billWindowSec > 0 ? now + CFG.billWindowSec * 1000 : null;
}

function tick(g, now) {
  if (g.phase === 'bill' && g.bill.deadline != null && now >= g.bill.deadline) {
    resolveBill(g);
    return true;
  }
  if (g.phase === 'play' && g.turnDeadline != null && now >= g.turnDeadline) {
    const i = g.turn;
    const p = g.players[i];
    log(g, `${p.name}: время хода вышло`, { type: 'note' });
    if (p.birthday) {
      advance(g);
      if (g.phase === 'play') g.turnDeadline = now + CFG.turnWindowSec * 1000;
    } else doAsk(g, i, { timeout: true }, now);
    return true;
  }
  return false;
}

function addIncrease(g, p) {
  if (handSize(p) >= CFG.maxHand) return false;
  const k = p.tokens.indexOf(1);
  if (k >= 0) { p.tokens[k] = 2; return true; }
  if (g.tokenSupply > 0) { g.tokenSupply--; p.tokens.push(1); return true; }
  return false;
}

function resolveBill(g) {
  const b = billBreakdown(g);
  const { asker, split, countAtAsk } = g.bill;
  const n = g.players.length;
  const pay = new Array(n).fill(0);
  if (b.total > 0) {
    if (split && split.kind === 'fifty') {
      const half = Math.floor(b.total / 2);
      pay[split.target] += half;
      pay[asker] += b.total - half;
    } else if (split && split.kind === 'dutch') {
      const payers = g.players.map((_, k) => k).filter((k) => !g.players[k].toilet && !g.players[k].birthday);
      const share = Math.floor(b.total / payers.length);
      for (const k of payers) pay[k] += share;
      pay[asker] += b.total - share * payers.length;
    } else {
      pay[asker] = b.total;
    }
  }
  g.players.forEach((p, k) => { p.savings -= pay[k]; });
  const full = countAtAsk >= n;
  g.billNo = (g.billNo || 0) + 1;
  g.lastBill = {
    no: g.billNo, round: g.round, asker, total: b.total, breakdown: b, split: split ? split.kind : null,
    target: split && split.kind === 'fifty' ? split.target : null,
    payments: pay, countAtAsk, full, table: tableView(g),
  };
  const who = pay.map((v, k) => (v ? `${g.players[k].name} −${v} €` : null)).filter(Boolean).join(', ');
  log(g, b.total > 0 ? `Счёт ${b.total} €: ${who}` : `Счёт ${fmt(b.total)} € — платить ничего не нужно`);

  if (g.players.some((p) => p.savings <= 0)) {
    g.table.others.push(...g.bill.tips);
    if (split) g.table.others.push({ card: split.card, by: asker });
    g.bill = null;
    endGame(g);
    return;
  }

  for (const t of TYPES) {
    for (const e of g.table.stacks[t].entries) g.discard.push(e.card, ...e.premiums);
  }
  for (const e of g.table.wine) g.discard.push(e.card);
  for (const e of g.table.others) g.discard.push(e.card);
  for (const e of g.bill.tips) g.discard.push(e.card);
  if (split) g.discard.push(split.card);
  g.table = emptyTable();
  g.bill = null;

  const p = g.players[asker];
  if (full) {
    g.phase = 'discard';
    g.payer = asker;
    log(g, `${p.name} может сбросить ненужные карты и получает +1 карту к руке`);
  } else {
    g.discard.push(...p.hand);
    p.hand = [];
    log(g, `Сыграно меньше ${n} карт — ${p.name} сбрасывает всю руку, без прибавки`);
    finishRound(g, asker);
  }
}

function doDiscard(g, i, ids) {
  if (g.phase !== 'discard' || g.payer !== i) fail('Сейчас сбрасывать нельзя');
  const p = g.players[i];
  const unique = [...new Set(Array.isArray(ids) ? ids.map(String) : [])];
  for (const id of unique) if (!p.hand.some((c) => c.id === id)) fail('Такой карты нет в руке');
  for (const id of unique) g.discard.push(takeFromHand(p, id));
  const before = handSize(p);
  const inc = addIncrease(g, p);
  const what = unique.length ? `сбрасывает ${unique.length} ${plural(unique.length, 'карту', 'карты', 'карт')}` : 'оставляет все карты';
  log(g, `${p.name} ${what}${inc ? ' и получает +1 к руке' : before >= CFG.maxHand ? ' (рука уже максимальная)' : ''}`, { type: 'note' });
  finishRound(g, i);
}

function finishRound(g, starter) {
  const n = g.players.length;
  for (let k = 0; k < n; k++) refill(g, g.players[(starter + k) % n]);
  startRound(g, starter);
}

function endGame(g) {
  g.phase = 'over';
  g.payer = null;
  const max = Math.max(...g.players.map((p) => p.savings));
  g.winners = g.players.map((_, k) => k).filter((k) => g.players[k].savings === max);
  const names = g.winners.map((k) => g.players[k].name).join(', ');
  log(g, g.winners.length > 1 ? `Игра окончена. Ничья: ${names}` : `Игра окончена. Побеждает ${names}`);
}

function act(g, i, a, now = Date.now()) {
  if (!a || typeof a !== 'object') fail('Пустое действие');
  if (i < 0 || i >= g.players.length) fail('Вы не за этим столом');
  const beforePhase = g.phase, beforeTurn = g.turn;
  let result;
  switch (a.type) {
    case 'start':
      if (i !== 0) fail('Начать может только создатель стола');
      if (g.phase !== 'lobby' && g.phase !== 'over') fail('Игра уже идёт');
      startGame(g, now);
      break;
    case 'play': doPlay(g, i, a); break;
    case 'ask': result = doAsk(g, i, a, now); break;
    case 'pass': doPass(g, i); break;
    case 'billPlay': doBillPlay(g, i, a, now); break;
    case 'ready': doReady(g, i); break;
    case 'discard': doDiscard(g, i, a.cardIds); break;
    default: fail('Неизвестное действие');
  }
  if (g.phase === 'play' && (beforePhase !== 'play' || beforeTurn !== g.turn || a.type === 'play' || a.type === 'pass' || a.type === 'discard')) {
    g.turnDeadline = now + CFG.turnWindowSec * 1000;
  }
  return result;
}

function sortHand(hand) {
  return hand.slice().sort((a, b) => {
    const ka = KIND_ORDER.indexOf(a.kind), kb = KIND_ORDER.indexOf(b.kind);
    if (ka !== kb) return ka - kb;
    if (a.kind === 'tapas') return TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || a.price - b.price;
    if (a.kind === 'burnt') return b.value - a.value;
    return 0;
  });
}

function tableView(g) {
  const others = g.table.others.slice();
  if (g.bill) {
    others.push(...g.bill.tips);
    if (g.bill.split) others.push({ card: g.bill.split.card, by: g.bill.asker });
  }
  return {
    stacks: TYPES.map((t) => {
      const s = g.table.stacks[t];
      return { type: t, locked: s.locked, entries: s.entries.map((e) => ({ card: e.card, premiums: e.premiums.map((c) => c.id), by: e.by })) };
    }),
    wine: g.table.wine.map((e) => ({ id: e.card.id, by: e.by })),
    others: others.map((e) => ({ id: e.card.id, kind: e.card.kind, by: e.anon ? null : e.by })),
  };
}

// Players do the maths themselves: never send the running total or the card count.
function view(g, i, online) {
  const me = g.players[i];
  const b = g.bill;
  return {
    phase: g.phase, round: g.round, turn: g.turn, dir: g.dir, coffee: g.coffee, me: i,
    deck: g.deck.length, freshDeck: g.shuffledFor === g.round, tokenSupply: g.tokenSupply,
    cfg: { values: CFG.values, winePrices: CFG.winePrices, billWindowSec: CFG.billWindowSec, turnWindowSec: CFG.turnWindowSec, minPlayers: CFG.minPlayers, maxPlayers: CFG.maxPlayers, savings: CFG.savings },
    turnDeadline: g.turnDeadline,
    departed: (g.departed || []).map((p) => ({ ...p })),
    players: g.players.map((p, k) => ({
      name: p.name, avatar: Number.isInteger(p.avatar) ? p.avatar : 0, savings: p.savings, balanceStart: p.balanceStart || Math.max(p.savings, CFG.savings[Math.max(1, Math.min(CFG.maxPlayers, g.players.length))] || 900),
      cards: g.shownCards && k !== i ? g.shownCards[k] : p.hand.length, handSize: handSize(p),
      tokens: p.tokens.slice(), toilet: p.toilet, birthday: p.birthday, online: online ? !!online[k] : true,
    })),
    hand: me ? sortHand(me.hand) : [],
    table: tableView(g),
    bill: b ? {
      asker: b.asker, deadline: b.deadline, readyMe: !!b.ready[i],
      waiting: g.players.filter((_, j) => j !== i && needsDecision(g, j)).length,
      split: b.split ? { kind: b.split.kind, target: b.split.kind === 'fifty' ? b.split.target : null } : null,
    } : null,
    payer: g.payer,
    lastBill: g.lastBill,
    winners: g.winners,
    events: g.log.filter((l) => l.ev).slice(-8).map((l) => ({ n: l.n, text: l.text, ...l.ev })),
    options: me ? {
      play: playOptions(g, i), canTryAsk: canTryAsk(g, i), mustAsk: mustAsk(g, i), canPass: canPass(g, i),
      bill: billOptions(g, i), needsReady: needsDecision(g, i),
    } : {},
  };
}

// One of each card with its number of copies, for the card gallery.
function catalog() {
  const seen = new Map();
  for (const card of buildDeck()) {
    const key = [card.kind, card.type, card.price, card.value].join();
    if (seen.has(key)) seen.get(key).copies++;
    else seen.set(key, { card, copies: 1 });
  }
  return { cfg: { values: CFG.values }, cards: [...seen.values()] };
}

module.exports = {
  catalog,
  GameError, TYPES, newGame, addPlayer, addActivePlayer, removePlayer, startGame, act, tick, view,
  buildDeck, billBreakdown, playOptions, billOptions, canAsk, canTryAsk, canPass, needsDecision, mustAsk, handSize, setRandom, cardName,
};
