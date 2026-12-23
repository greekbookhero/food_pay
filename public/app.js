'use strict';
(() => {
  const TYPE_RU = { meat: 'Мясо', sea: 'Морепродукты', veg: 'Веганское' };
  const EATER_AVATARS = [
    ['🤤', '🍖', 'Мясной аппетит'], ['😋', '🍕', 'Любит пиццу'], ['🥴', '🌮', 'Тако после полуночи'], ['😮', '🍰', 'Тортоед'],
    ['😆', '🍜', 'Лапша до ушей'], ['🥸', '🍔', 'Бургерный эксперт'], ['🫠', '🍦', 'Растаял от десерта'], ['😎', '🥘', 'Шеф по паэлье'],
  ];
  const KIND = {
    wine: { name: 'Vino tinto', sub: '(Красное вино)', cls: 'k-wine', price: '30+ €',
      rule: 'Можно всегда (кроме как после Кофе). Бутылки за раунд: 1 — 30 €, 2 — 60 €, 3 — 120 €, 4 — 180 €, 5 — 240 €; шестая начинает новый набор.' },
    burnt: { name: 'Подгорело', cls: 'k-burnt',
      rule: 'Кладётся на любую открытую стопку, даже пустую: этот вид блюд закрыт до конца раунда. Даёт скидку со всего счёта.' },
    premium: { name: 'Премиум', cls: 'k-gold', price: '×2',
      rule: 'Кладётся вместе с блюдом или «Подгорело» и удваивает его цену. Два премиума — ×4.' },
    reverse: { name: 'Разворот', cls: 'k-reverse', price: '⇄', rule: 'Ход идёт в другую сторону до конца раунда.' },
    toilet: { name: 'Туалет', cls: 'k-sp', price: 'WC',
      rule: 'До вашего следующего хода вас не трогают: вы не платите, не просите счёт и не играете карты.' },
    coffee: { name: 'Кофе', cls: 'k-sp',
      rule: 'Только если на столе есть блюда всех трёх видов («Подгорело» не считается). Дальше в этом раунде можно играть только Кофе и Туалет.' },
    cake: { name: 'Торт', cls: 'k-cake',
      rule: 'У вас день рождения: до конца раунда можно не ходить, вы не платите и не просите счёт.' },
    fifty: { name: 'Пополам', cls: 'k-post', price: '50%',
      rule: 'Играется после счёта и только тем, кто попросил счёт: выбранный игрок платит половину.' },
    dutch: { name: 'Поровну', cls: 'k-post', price: '1/N',
      rule: 'Играется после счёта и только тем, кто попросил счёт: счёт делят все, кроме тех, кто в туалете или с тортом.' },
    tip: { name: 'Чаевые', cls: 'k-tip', price: '+€',
      rule: 'Играется после счёта любым игроком: к счёту прибавляется цена самого дешёвого блюда на столе. Можно кинуть открыто или быстро: тогда никто не увидит, кто это был.' },
  };
  const POST_BILL = new Set(['fifty', 'dutch', 'tip']);
  const QUICK_EMOJIS = ['😂', '🔥', '👏', '😱', '💸', '❤️'];

  const S = {
    code: null, token: null, v: 0, view: null, offset: 0, polling: false, pollId: 0,
    sel: null, prem: 0, drop: new Set(), rules: false, overClosed: false, seenBill: 0,
    chat: [], chatSeen: null, viewJson: '', game: null, joinRequests: [], joinJson: '[]',
    cfg: null, evSeen: null, queue: [], staging: false, flying: new Set(), from: new Map(), billShown: 0, billSeen: null,
  };
  const $app = document.getElementById('app');
  const $toast = document.getElementById('toast');
  const $conn = document.getElementById('conn');
  const tokenKey = (code) => 'kp:tok:' + code;

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'value' || k === 'disabled' || k === 'checked') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : String(kid));
    }
    return el;
  }

  function playerAvatar(player, size = '') {
    const n = Number.isInteger(player.avatar) ? ((player.avatar % EATER_AVATARS.length) + EATER_AVATARS.length) % EATER_AVATARS.length : 0;
    const [face, food, label] = EATER_AVATARS[n];
    return h('span', { class: `eater-avatar avatar-${n} ${size}`, role: 'img', 'aria-label': `${player.name}, ${label}`, title: label },
      h('span', { class: 'eater-face' }, face), h('span', { class: 'eater-food', 'aria-hidden': 'true' }, food));
  }

  const eur = (n) => (n < 0 ? '−' + Math.abs(n) : String(n)) + ' €';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let toastTimer = null;
  function toast(msg) {
    $toast.textContent = msg;
    $toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $toast.hidden = true; }, 3500);
  }

  async function api(path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (S.token) headers['X-Token'] = S.token;
    let r;
    try {
      r = await fetch(path, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    } catch {
      throw Object.assign(new Error('Нет связи с сервером'), { status: 0 });
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'Ошибка сервера'), { status: r.status });
    return d;
  }

  async function act(action) {
    try {
      const d = await api('/api/act', { room: S.code, action });
      if (d.view) apply(d);
      if (d.notice) toast(d.notice);
      return true;
    } catch (e) {
      toast(e.message);
    }
  }

  function apply(d) {
    $conn.hidden = true;
    S.offset = d.now - Date.now();
    if (!S.view || d.v !== S.v) {
      const prev = S.view;
      const v = d.view;
      const split = v.phase === 'bill' && v.bill.split;
      if (split && prev && !(prev.phase === 'bill' && prev.bill.split)) toast(splitText(v, split.kind, v.bill.asker, split.target));
      S.v = d.v;
      S.view = v;
      S.cfg = v.cfg;
      S.chat = d.chat || [];
      const requests = d.joinRequests || [];
      const requestJson = JSON.stringify(requests);
      const requestsChanged = requestJson !== S.joinJson;
      S.joinRequests = requests;
      S.joinJson = requestJson;
      // A chat message alone must not rebuild the table under someone's finger.
      const json = JSON.stringify(v);
      if (json !== S.viewJson) {
        S.viewJson = json;
        reconcile();
        collectEvents(v);
        const billNo = v.lastBill && v.lastBill.no;
        if (S.billSeen === null) S.billSeen = billNo || 0;
        else if (billNo && billNo > S.billSeen) {
          S.billSeen = billNo;
          S.queue.push({ type: 'payment', bill: v.lastBill });
        }
        render();
        runStage();
      } else if (requestsChanged) render();
      updateChat();
    }
  }

  async function poll() {
    const id = ++S.pollId;
    S.polling = true;
    while (S.polling && id === S.pollId) {
      try {
        const d = await api(`/api/state?room=${encodeURIComponent(S.code)}&since=${S.v}`);
        if (id !== S.pollId) return;
        apply(d);
      } catch (e) {
        if (id !== S.pollId) return;
        if (e.status === 403 || e.status === 404) {
          localStorage.removeItem(tokenKey(S.code));
          S.polling = false;
          S.token = null;
          S.view = null;
          toast(e.status === 404 ? 'Стол не найден — возможно, сервер перезапускали без сохранения' : 'Вас нет за этим столом');
          renderJoin();
          return;
        }
        $conn.hidden = false;
        await sleep(2000);
      }
    }
  }

  function enterRoom(code, token) {
    S.seenBill = Number(sessionStorage.getItem('kp:bill:' + code)) || 0;
    S.code = code;
    S.token = token;
    S.v = 0;
    S.view = null;
    S.viewJson = '';
    S.chat = [];
    S.joinRequests = [];
    S.joinJson = '[]';
    S.chatSeen = null;
    S.game = null;
    S.evSeen = null;
    S.billSeen = null;
    S.queue = [];
    S.flying.clear();
    $chatInput.value = '';
    localStorage.setItem(tokenKey(code), token);
    history.replaceState(null, '', '/?r=' + encodeURIComponent(code));
    $app.replaceChildren(h('div', { class: 'entry' }, h('p', null, 'Подключаемся к столу…')));
    poll();
  }

  function reconcile() {
    const v = S.view;
    const opts = (v.options && v.options.play) || {};
    if (S.sel && !opts[S.sel]) { S.sel = null; S.prem = 0; }
    if (S.sel && opts[S.sel]) S.prem = Math.max(opts[S.sel].minPremiums || 0, Math.min(S.prem, opts[S.sel].maxPremiums || 0));
    if (v.phase !== 'discard' || v.payer !== v.me) S.drop.clear();
    else for (const id of [...S.drop]) if (!v.hand.some((c) => c.id === id)) S.drop.delete(id);
    if (v.phase !== 'over') S.overClosed = false;
  }

  function cardInfo(c, cfg) {
    if (c.kind === 'tapas') {
      return { cls: 'k-' + c.type, price: eur(c.price), name: c.es, sub: '(' + c.ru + ')',
        rule: `${TYPE_RU[c.type]}: кладётся в свою стопку, если не дешевле верхнего блюда.` };
    }
    const k = KIND[c.kind] || { name: c.kind, cls: 'k-sp', rule: '' };
    let price = k.price || '';
    if (c.kind === 'burnt') price = eur(c.value);
    if (c.kind === 'coffee') price = eur(cfg.values.coffee);
    if (c.kind === 'cake') price = eur(cfg.values.cake);
    return { cls: k.cls, price, name: k.name, sub: k.sub || '', rule: k.rule };
  }

  function cardEl(c, cfg, extra, onClick) {
    const info = cardInfo(c, cfg);
    const art = h('span', { class: 'card-svg', 'aria-hidden': 'true' });
    art.innerHTML = window.renderRaboCard ? window.renderRaboCard(c) : '';
    return h('button', {
      class: `card ${info.cls} ${extra || ''}`, type: 'button', title: info.rule,
      'data-id': c.id, 'aria-label': `${info.name} ${info.sub} ${info.price}`.trim(), onclick: onClick,
    }, art);
  }

  function inviteLink() { return `${location.origin}/?r=${encodeURIComponent(S.code)}`; }

  function copyInvite() {
    const link = inviteLink();
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link).then(() => toast('Ссылка скопирована — отправьте её друзьям'), () => toast(link));
    } else {
      toast(link);
    }
  }

  /* entry screens */

  function nameField(id) {
    return h('label', { class: 'field' }, 'Ваше имя',
      h('input', { id, maxlength: '16', autocomplete: 'nickname', value: localStorage.getItem('kp:name') || '', placeholder: 'Например, Ерлан' }));
  }

  function readName(id) {
    const name = document.getElementById(id).value.trim();
    if (!name) { toast('Введите имя'); return null; }
    localStorage.setItem('kp:name', name);
    return name;
  }

  function renderHome() {
    S.polling = false;
    S.pollId++;
    const create = async () => {
      const name = readName('nm');
      if (!name) return;
      try {
        const d = await api('/api/create', { name });
        enterRoom(d.room, d.token);
      } catch (e) { toast(e.message); }
    };
    const join = () => {
      const code = document.getElementById('code').value.trim().toUpperCase();
      if (!code) return toast('Введите код стола');
      history.replaceState(null, '', '/?r=' + encodeURIComponent(code));
      S.code = code;
      const saved = localStorage.getItem(tokenKey(code));
      if (saved) enterRoom(code, saved);
      else renderJoin();
    };
    $app.replaceChildren(h('div', { class: 'entry' },
      h('h1', null, 'Кто платит?'),
      h('p', null, 'Ходите по барам с друзьями и заказываете тапас. Кто попросит счёт — тот и платит. Побеждает тот, у кого останется больше денег.'),
      h('div', { class: 'box' },
        nameField('nm'),
        h('button', { class: 'btn primary', type: 'button', onclick: create }, 'Создать стол')),
      h('div', { class: 'or' }, 'или'),
      h('div', { class: 'box' },
        h('label', { class: 'field' }, 'Код стола от друга',
          h('input', { id: 'code', maxlength: '4', autocapitalize: 'characters', placeholder: 'K7QX', onkeydown: (e) => { if (e.key === 'Enter') join(); } })),
        h('button', { class: 'btn outline', type: 'button', onclick: join }, 'Войти по коду')),
      h('button', { class: 'btn small', type: 'button', onclick: () => { S.rules = true; renderRulesOnly(); } }, 'Правила игры'),
      h('a', { class: 'btn small', href: '/?cards' }, 'Все карты и анимации'),
    ));
  }

  function renderJoin() {
    S.polling = false;
    S.pollId++;
    const join = async () => {
      const name = readName('nm');
      if (!name) return;
      try {
        const d = await api('/api/join', { room: S.code, name });
        waitForHost(d.room, d.requestId);
      } catch (e) { toast(e.message); }
    };
    $app.replaceChildren(h('div', { class: 'entry' },
      h('h1', null, 'Кто платит?'),
      h('p', null, 'Вас позвали за стол ', h('b', null, S.code), '. Как вас зовут?'),
      h('div', { class: 'box' },
        nameField('nm'),
        h('button', { class: 'btn primary', type: 'button', onclick: join }, 'Сесть за стол')),
      h('button', { class: 'btn small', type: 'button', onclick: () => { history.replaceState(null, '', '/'); renderHome(); } }, 'На главную'),
    ));
    const input = document.getElementById('nm');
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
  }

  async function waitForHost(room, requestId) {
    S.polling = false;
    $app.replaceChildren(h('div', { class: 'entry' }, h('h1', null, 'Ждём хозяина'),
      h('p', null, 'Запрос на вход отправлен. Хозяин стола должен разрешить присоединиться.'),
      h('div', { class: 'box' }, h('span', { class: 'muted' }, 'Стол ', h('b', null, room)), h('span', { class: 'pending-dots' }, 'Запрос отправлен…')),
      h('button', { class: 'btn small', type: 'button', onclick: () => {
        api('/api/cancel-join', { room, requestId }).catch(() => {});
        history.replaceState(null, '', '/'); renderHome();
      } }, 'Отмена')));
    while (location.search.includes('r=')) {
      try {
        const d = await api(`/api/join-status?room=${encodeURIComponent(room)}&request=${encodeURIComponent(requestId)}`);
        if (d.status === 'approved') return enterRoom(d.room, d.token);
        if (d.status === 'rejected') {
          $app.replaceChildren(h('div', { class: 'entry' }, h('h1', null, 'Вход отклонён'), h('p', null, 'Хозяин стола не разрешил присоединиться.'),
            h('button', { class: 'btn primary', type: 'button', onclick: () => { history.replaceState(null, '', '/'); renderHome(); } }, 'На главную')));
          return;
        }
      } catch (e) { toast(e.message); return; }
      await sleep(1500);
    }
  }

  function renderRulesOnly() {
    const close = () => { S.rules = false; overlayRoot().replaceChildren(); };
    overlayRoot().replaceChildren(rulesModal(close));
  }

  function overlayRoot() {
    let el = document.getElementById('overlay-root');
    if (!el) { el = h('div', { id: 'overlay-root' }); document.body.append(el); }
    return el;
  }

  /* lobby */

  function renderLobby(v) {
    const isHost = v.me === 0;
    const n = v.players.length;
    const leave = async () => {
      let result;
      try {
        result = await api('/api/act', { room: S.code, action: { type: 'leave' } });
      } catch (e) { toast(e.message); return; }
      toast(`Вы ушли со стола с ${result.balance} €`);
      localStorage.removeItem(tokenKey(S.code));
      S.token = null;
      history.replaceState(null, '', '/');
      renderHome();
    };
    const savings = v.cfg.savings[Math.min(Math.max(n, v.cfg.minPlayers), v.cfg.maxPlayers)];
    return h('div', { class: 'entry' },
      h('h1', null, 'Кто платит?'),
      h('p', null, 'Зовите друзей по ссылке. Когда все сядут, создатель стола начинает игру.'),
      h('div', { class: 'box' },
        h('div', { class: 'row' }, h('span', { class: 'muted grow' }, 'Код стола'), h('span', { class: 'code-big' }, S.code)),
        h('div', { class: 'linkline' }, inviteLink()),
        h('button', { class: 'btn outline', type: 'button', onclick: copyInvite }, 'Скопировать ссылку для друзей')),
      isHost ? admissionPanel(v) : null,
      h('div', { class: 'row muted', style: 'font-size:14px' }, h('span', { class: 'grow' }, 'За столом'), h('span', null, `${n} из ${v.cfg.maxPlayers}`)),
      v.players.map((p, k) => h('div', { class: 'seat' },
        playerAvatar(p, 'avatar-small'),
        h('span', { class: 'dot' + (p.online ? '' : ' off') }),
        h('b', null, p.name + (k === v.me ? ' (вы)' : '')),
        h('span', { class: 'muted', style: 'font-size:12px' }, k === 0 ? 'создатель стола' : ''))),
      h('p', null, n >= v.cfg.minPlayers
        ? `У каждого будет ${savings} € (при ${n} игроках).`
        : `Нужно ещё ${v.cfg.minPlayers - n} — играют от ${v.cfg.minPlayers} до ${v.cfg.maxPlayers} человек.`),
      h('div', { class: 'grow' }),
      isHost
        ? h('button', { class: 'btn primary', type: 'button', style: 'min-height:54px;font-size:17px', disabled: n < v.cfg.minPlayers, onclick: () => act({ type: 'start' }) }, 'Начать игру')
        : h('div', { class: 'note' }, `Ждём, когда ${v.players[0].name} начнёт игру`),
      h('div', { class: 'row' },
        h('button', { class: 'btn small', type: 'button', onclick: () => { S.rules = true; render(); } }, 'Правила'),
        h('button', { class: 'btn small', type: 'button', onclick: leave }, 'Выйти')),
    );
  }

  async function decideJoin(requestId, decision) {
    try {
      await api('/api/admission', { room: S.code, requestId, decision });
    } catch (e) { toast(e.message); }
  }

  function admissionPanel(v) {
    if (v.me !== 0) return null;
    const pending = S.joinRequests;
    return h('div', { class: 'panel admission-panel' },
      h('b', null, `Запросы на вход${pending.length ? ` · ${pending.length}` : ''}`),
      pending.length ? pending.map((r) => h('div', { class: 'admission-row' },
        h('span', { class: 'grow' }, r.name),
        h('button', { class: 'btn primary small', type: 'button', onclick: () => decideJoin(r.id, 'approve') }, 'Разрешить'),
        h('button', { class: 'btn small', type: 'button', onclick: () => decideJoin(r.id, 'reject') }, 'Отклонить')))
        : h('span', { class: 'muted', style: 'font-size:13px' }, 'Новых запросов нет'));
  }

  /* game */

  // The chat node stays attached between renders, otherwise typing would lose focus on every move.
  function renderGame(v) {
    const parts = { header: header(v), players: playersBar(v), table: tableEl(v), side: gameSide(v), bottom: bottom(v) };
    if (S.game) {
      for (const k of Object.keys(parts)) S.game[k].replaceWith(parts[k]);
    } else {
      $app.replaceChildren(h('div', { class: 'game' }, parts.header, parts.players,
        h('div', { class: 'main' }, parts.table, parts.side), parts.bottom));
    }
    S.game = parts;
  }

  function gameSide(v) {
    const extras = [];
    if (v.me === 0 && S.joinRequests.length) extras.push(admissionPanel(v));
    if (v.departed && v.departed.length) extras.push(h('section', { class: 'panel departed' },
      h('b', null, 'Ушли со стола'),
      v.departed.slice(-5).reverse().map((p) => h('div', { class: 'standing' }, h('span', null, p.name), h('b', null, eur(p.savings))))));
    return h('aside', { class: 'side' }, ...extras, $chat);
  }

  async function leaveTable() {
    const room = S.code;
    try {
      const d = await api('/api/act', { room, action: { type: 'leave' } });
      localStorage.removeItem(tokenKey(room));
      S.polling = false;
      S.token = null;
      S.view = null;
      history.replaceState(null, '', '/');
      renderHome();
      toast(`Вы ушли со стола с ${d.balance} €`);
    } catch (e) { toast(e.message); }
  }

  /* stage: every move is acted out once, in order, slowly enough for the whole table to see */

  const STAGE = { toCenter: 900, hold: 1300, toTable: 900, note: 1900, party: 3600, fire: 2600, deck: 5000, maxQueue: 5 };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function stageRoot() {
    let el = document.getElementById('stage');
    if (!el) { el = h('div', { id: 'stage', 'aria-live': 'polite' }); document.body.append(el); }
    return el;
  }

  // Bill results wait until the cards that led to them have landed.
  function stageHolds() {
    return S.queue.some((e) => e.type === 'card' || e.type === 'ask' || e.type === 'payment');
  }

  function collectEvents(v) {
    const events = v.events || [];
    const last = events.length ? events[events.length - 1].n : 0;
    if (S.evSeen !== null && !document.hidden) {
      for (const e of events) {
        if (e.n <= S.evSeen) continue;
        S.queue.push(e);
        if (e.type !== 'card') continue;
        for (const c of e.cards) S.flying.add(c.id);
        const own = e.by === v.me && document.querySelector(`.hand [data-id="${e.cards[0].id}"]`);
        if (own) S.from.set(e.n, center(own));
      }
    }
    // Never fall far behind the real table: skip the oldest moves still waiting (index 0 is on stage).
    while (S.queue.length > STAGE.maxQueue) {
      const k = S.queue.findIndex((e, j) => j > 0 && e.type !== 'deck');
      if (k < 0) break;
      const [old] = S.queue.splice(k, 1);
      S.from.delete(old.n);
      for (const c of old.cards || []) S.flying.delete(c.id);
    }
    S.evSeen = Math.max(S.evSeen || 0, last);
  }

  function center(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
  }

  async function runStage() {
    if (S.staging) return;
    S.staging = true;
    while (S.queue.length) {
      const e = S.queue[0];
      const held = stageHolds();
      const pace = S.queue.length > 2 ? 0.5 : 1;
      try {
        if (!document.hidden) await (e.type === 'card' ? flyCards(e, pace) : e.type === 'deck' ? showDeck() : e.type === 'payment' ? showPayment(e.bill) : showNote(e, pace));
      } finally {
        if (S.queue[0] === e) S.queue.shift();
        S.from.delete(e.n);
        for (const c of e.cards || []) {
          S.flying.delete(c.id);
          const spot = tableSpot(c.id);
          if (spot) { spot.classList.remove('await'); if (spot.parentElement.classList.contains('combo')) spot.parentElement.classList.remove('await'); }
        }
      }
      if (S.view && held && !stageHolds()) render();
    }
    S.staging = false;
  }

  // Animations start on the next painted frame, so a plain timer would cut them short on a slow
  // screen. The timeout covers tabs that stop painting altogether.
  function played(anim, ms) { return Promise.race([anim.finished.catch(() => {}), sleep(ms + 1500)]); }

  async function showPayment(bill) {
    const v = S.view;
    const split = bill.split;
    const payers = bill.payments.map((amount, i) => ({ amount, i })).filter((p) => p.amount > 0);
    const big = payers.some((p) => p.amount >= 150);
    const tiny = payers.length > 0 && payers.every((p) => p.amount <= 60);
    const mood = split ? 'split' : big ? 'big' : tiny ? 'small' : 'medium';
    const label = split === 'dutch' ? 'Счёт разделён поровну' : split === 'fifty' ? 'Счёт поделили пополам' : 'Счёт оплачен';
    const el = h('div', { class: `stage-payment ${mood}` },
      h('div', { class: 'payment-icon', 'aria-hidden': 'true' }, split ? '🧾' : big ? '💸' : '🪙'),
      h('b', null, label),
      h('strong', null, eur(bill.total)),
      h('div', { class: 'payment-shares' }, payers.length
        ? payers.map((p) => h('span', null, `${v.players[p.i] ? v.players[p.i].name : 'Игрок'} · ${eur(p.amount)}`))
        : h('span', null, 'Никто не платит')));
    stageRoot().append(el);
    stageRoot().classList.add('front');
    const ms = split ? 3400 : big ? 3000 : 2100;
    await played(el.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.65) rotate(-5deg)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1.08)', offset: .18 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: .78 },
      { opacity: 0, transform: 'translate(-50%, -58%) scale(.9)' },
    ], { duration: ms, fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1)' }), ms);
    el.remove();
    stageRoot().classList.remove('front');
  }

  function tableSpot(id) { return document.querySelector(`.main .table [data-id="${id}"], .gallery [data-id="${id}"]`); }

  // Always at full length and above any open window: this one must not be missed.
  async function showDeck() {
    const el = h('div', { class: 'stage-deck' },
      h('div', { class: 'shuffle' }, h('span'), h('span'), h('span')),
      h('b', null, 'Колода закончилась'), h('div', null, 'Сброс перемешан, сыгранные карты снова в игре'));
    stageRoot().append(el);
    stageRoot().classList.add('front');
    await played(el.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.9)' }, { opacity: 1, transform: 'translate(-50%, -50%)', offset: 0.07 },
      { opacity: 1, transform: 'translate(-50%, -50%)', offset: 0.93 }, { opacity: 0, transform: 'translate(-50%, -50%)' },
    ], { duration: STAGE.deck, fill: 'both' }), STAGE.deck);
    el.remove();
    stageRoot().classList.remove('front');
  }

  function confetti(ms) {
    if (calm.matches) return;
    const colors = ['#f7a1c4', '#ffd76a', '#8fd3e8', '#bfe8a6', '#cdb8f5', '#ffffff'];
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < 90; i++) {
      const bit = h('i', { class: 'confetti', style: `background:${colors[i % colors.length]};left:${W / 2}px;top:${H * 0.4}px` });
      stageRoot().append(bit);
      const x = (Math.random() - 0.5) * W * 0.95, up = -H * (0.1 + Math.random() * 0.3), spin = (Math.random() - 0.5) * 1400;
      const a = bit.animate([
        { transform: 'translate(0, 0) rotate(0)', opacity: 1, easing: 'cubic-bezier(.1, .7, .4, 1)' },
        { transform: `translate(${x * 0.8}px, ${up}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.3, easing: 'cubic-bezier(.5, 0, .9, .6)' },
        { transform: `translate(${x}px, ${H * 0.65}px) rotate(${spin}deg)`, opacity: 0.9 },
      ], { duration: ms * (0.75 + Math.random() * 0.25), fill: 'both' });
      played(a, ms).then(() => bit.remove());
    }
  }

  async function showNote(e, pace) {
    const el = h('div', { class: 'stage-note' + (e.type === 'ask' ? ' ask' : '') }, e.text);
    stageRoot().append(el);
    const ms = STAGE.note * pace;
    const anim = el.animate([
      { opacity: 0, transform: 'translate(-50%, -12px)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.15 },
      { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.85 }, { opacity: 0, transform: 'translate(-50%, -12px)' },
    ], { duration: ms, fill: 'both', easing: 'ease-out' });
    await played(anim, ms);
    el.remove();
  }

  async function flyCards(e, pace) {
    const cfg = S.cfg;
    const group = h('div', { class: 'fly' }, e.cards.map((c) => {
      const info = cardInfo(c, cfg);
      const art = h('span', { class: 'card-svg', 'aria-hidden': 'true' });
      art.innerHTML = window.renderRaboCard ? window.renderRaboCard(c) : '';
      return h('div', { class: 'card ' + info.cls }, art);
    }));
    const caption = h('div', { class: 'stage-caption' }, e.text);
    stageRoot().append(group, caption);
    const w = group.offsetWidth, ht = group.offsetHeight;
    const mid = { x: window.innerWidth / 2, y: window.innerHeight * 0.4 };
    const big = Math.min(1.35, window.innerHeight * 0.5 / ht);
    caption.style.top = `${mid.y + ht * big / 2 + 18}px`;
    const at = (p, scale, turn) => `translate(${p.x - w / 2}px, ${p.y - ht / 2}px) scale(${scale}) rotate(${turn}deg)`;
    const clamp = (p) => ({ ...p, x: Math.max(20, Math.min(window.innerWidth - 20, p.x)) });
    const seat = document.querySelector(`[data-seat="${e.by}"]`);
    const seatBacks = seat && seat.querySelector('.backs');
    const own = S.from.get(e.n);
    const from = own || (seatBacks ? clamp(center(seatBacks)) : mid);
    const still = calm.matches;
    const act = still ? null : e.cards[0].kind;
    if (act === 'cake' || act === 'burnt') caption.classList.add(act);
    const hold = act === 'cake' ? STAGE.party : act === 'burnt' ? STAGE.fire : STAGE.hold * pace;
    const [t1, t2, t3] = [STAGE.toCenter * pace, hold, STAGE.toTable * pace];
    if (seat) seat.classList.add('acting');

    caption.animate([{ opacity: 0 }, { opacity: 1 }], { duration: t1, fill: 'both', easing: 'ease-in' });
    const lift = group.animate(still
      ? [{ opacity: 0, transform: at(mid, big, 0) }, { opacity: 1, transform: at(mid, big, 0) }]
      : [{ opacity: own ? 1 : 0.2, transform: at(from, own ? 1 : 0.25, own ? 0 : -14) }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: at(mid, big, 0) }],
    { duration: t1, fill: 'both', easing: 'cubic-bezier(.3, .1, .2, 1)' });
    await played(lift, t1);
    const finish = () => {
      group.remove();
      caption.remove();
      for (const el of document.querySelectorAll('.player.acting')) el.classList.remove('acting');
    };
    if (act === 'fifty') {
      await tear(group, caption, { at, mid, big, seats: [e.by, e.target] });
      return finish();
    }
    if (act === 'burnt') burn(group, t2);
    if (act === 'cake') await birthday(group, t2);
    else await sleep(t2);

    // Looked up only now: the table may have been redrawn while the card was held up.
    const tile = tableSpot(e.cards[0].id);
    const spot = tile && (tile.closest('.combo') || tile);
    const table = document.querySelector('.main .table');
    const to = spot ? center(spot) : table ? center(table) : mid;
    const end = still ? mid : to;
    const land = group.animate([{ opacity: 1, transform: at(mid, big, 0) }, { opacity: spot && !still ? 1 : 0, transform: at(end, still ? big : spot ? to.h / ht : 0.6, 0) }],
      { duration: t3, fill: 'both', easing: 'cubic-bezier(.5, 0, .3, 1)' });
    caption.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t3 / 2, fill: 'both' });
    await played(land, t3);
    finish();
  }

  // Flames lick up from behind the card and along its lower edge.
  function burn(group, ms) {
    const r = group.getBoundingClientRect();
    const root = stageRoot();
    for (let i = 0; i < 130; i++) {
      const front = i % 4 === 0;
      const size = r.width * (front ? 0.12 + Math.random() * 0.12 : 0.22 + Math.random() * 0.26);
      const x = r.left + Math.random() * r.width - size / 2;
      const y = front ? r.bottom - size : r.top + r.height * (0.25 + Math.random() * 0.75) - size;
      const bit = h('i', { class: 'flame', style: `left:${x}px;top:${y}px;width:${size}px;height:${size * 1.7}px` });
      if (front) root.append(bit); else root.insertBefore(bit, group);
      const rise = r.height * (front ? 0.15 + Math.random() * 0.2 : 0.3 + Math.random() * 0.45);
      const life = 550 + Math.random() * 500;
      const delay = Math.random() * Math.max(0, ms - life);
      const a = bit.animate([
        { transform: 'translate(0, 0) scale(.3)', opacity: 0 },
        { transform: `translate(${(Math.random() - 0.5) * 14}px, ${-rise * 0.35}px) scale(1)`, opacity: front ? 0.8 : 1, offset: 0.3 },
        { transform: `translate(${(Math.random() - 0.5) * 34}px, ${-rise}px) scale(.15, .5)`, opacity: 0 },
      ], { duration: life, delay, fill: 'both', easing: 'ease-out' });
      played(a, life + delay).then(() => bit.remove());
    }
    group.firstElementChild.animate([{ boxShadow: '0 0 20px #ff5a00' }, { boxShadow: '0 0 70px 14px #ff5a00' }, { boxShadow: '0 0 30px #ff5a00' }], { duration: ms, fill: 'both' });
  }

  // Candles rise from the card, get blown out, and the confetti goes off.
  async function birthday(group, ms) {
    const card = group.firstElementChild;
    const candles = h('div', { class: 'candles' }, Array.from({ length: 5 }, () => h('span', null, h('i'))));
    group.insertBefore(candles, card);
    candles.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 500, fill: 'both', easing: 'cubic-bezier(.3, 1.5, .5, 1)' });
    card.animate([{ transform: 'none' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'none' }], { duration: 750, iterations: 2, easing: 'ease-in-out' });
    await sleep(ms * 0.42);
    [...candles.querySelectorAll('i')].forEach((f, i) => f.animate([
      { transform: 'none', opacity: 1 }, { transform: 'skewX(-38deg) scaleY(.6)', opacity: 1, offset: 0.6 }, { transform: 'skewX(-60deg) scale(0)', opacity: 0 },
    ], { duration: 320, delay: i * 60, fill: 'both' }));
    await sleep(450);
    confetti(ms * 0.75);
    await sleep(Math.max(0, ms * 0.58 - 450));
    candles.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 200, fill: 'both' });
  }

  // The card is torn from the top; each half goes to one of the two players who pay.
  async function tear(group, caption, { at, mid, big, seats }) {
    const zig = [[53, 0], [46, 9], [55, 18], [47, 28], [54, 39], [45, 50], [53, 61], [46, 72], [55, 82], [48, 91], [51, 100]];
    const line = zig.map(([x, y]) => `${x}% ${y}%`);
    const twin = group.cloneNode(true);
    twin.style.transform = at(mid, big, 0);
    const halves = [group, twin];
    await played(group.firstElementChild.animate(
      [0, -2, 2, -3, 3, -2, 0].map((d) => ({ transform: `translateX(${d}px) rotate(${d / 3}deg)` })), { duration: 450 }), 450);
    stageRoot().insertBefore(twin, caption);
    group.firstElementChild.style.clipPath = `polygon(0 0, ${line.join(', ')}, 0 100%)`;
    twin.firstElementChild.style.clipPath = `polygon(100% 0, ${line.join(', ')}, 100% 100%)`;
    halves.forEach((el, i) => el.classList.add('torn', i ? 'right' : 'left'));
    const rip = halves.map((el, i) => {
      const s = i ? 1 : -1;
      el.firstElementChild.style.transformOrigin = '50% 100%';
      return el.firstElementChild.animate([
        { transform: 'none' }, { transform: `rotate(${s * 11}deg)`, offset: 0.6 }, { transform: `translateX(${s * 34}px) rotate(${s * 7}deg)` },
      ], { duration: 900, fill: 'both', easing: 'ease-in-out' });
    });
    await played(rip[0], 900);
    await sleep(800);
    caption.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'both' });
    const out = halves.map((el, i) => {
      const seat = document.querySelector(`[data-seat="${seats[i]}"]`);
      const to = seat ? center(seat) : { x: window.innerWidth * (i ? 0.92 : 0.08), y: mid.y };
      return el.animate([{ transform: at(mid, big, 0), opacity: 1 }, { opacity: 1, offset: 0.75 }, { transform: at(to, 0.3, i ? 30 : -30), opacity: 0 }],
        { duration: 1000, fill: 'both', easing: 'cubic-bezier(.5, 0, .3, 1)' });
    });
    await played(out[1], 1000);
    twin.remove();
  }

  /* card gallery: the same cards and the same stage as in the game */

  async function renderCards() {
    let d;
    try { d = await api('/api/cards'); } catch (e) { toast(e.message); return renderHome(); }
    S.cfg = d.cfg;
    const show = (cards) => {
      if (S.queue.length) return;
      const el = tableSpot(cards[0].id);
      if (el && cards.length === 1) el.classList.add('await');
      const n = -1;
      S.from.set(n, { x: window.innerWidth / 2, y: window.innerHeight + 90 });
      S.queue.push({ n, type: 'card', by: -1, cards, text: cards.map((c) => cardInfo(c, S.cfg).name).join(' + ') });
      runStage();
    };
    const one = (f) => d.cards.find((x) => f(x.card)).card;
    const group = (title, f) => [h('h2', null, title), h('div', { class: 'cards' }, d.cards.filter((x) => f(x.card)).map((x) =>
      h('div', null, cardEl(x.card, S.cfg, '', () => show([x.card])), h('small', { class: 'muted' }, `${x.copies} шт.`))))];
    const kinds = (...k) => (c) => k.includes(c.kind);
    $app.replaceChildren(h('div', { class: 'gallery' },
      h('div', { class: 'row' }, h('h1', { class: 'grow' }, 'Все карты'), h('a', { class: 'btn small', href: '/' }, 'На главную')),
      h('p', { class: 'muted' }, 'Нажмите на карту, чтобы увидеть, как она выходит на стол.'),
      group('Подгорело', kinds('burnt')), group('Вино и действия', kinds('wine', 'premium', 'reverse', 'toilet', 'coffee', 'cake')),
      group('После счёта', kinds('fifty', 'dutch', 'tip')),
      h('h2', null, 'Ещё анимации'),
      h('div', { class: 'opts' },
        h('button', { class: 'btn', type: 'button', onclick: () => show([one((c) => c.price === 30), ...Array.from({ length: 4 }, () => one(kinds('premium')))]) }, 'Блюдо с 4 Премиумами'),
        h('button', { class: 'btn', type: 'button', onclick: () => { if (!S.queue.length) { S.queue.push({ n: -1, type: 'deck' }); runStage(); } } }, 'Колода закончилась')),
      Object.keys(TYPE_RU).map((t) => group(TYPE_RU[t], (c) => c.type === t))));
  }

  /* chat */

  const $chatList = h('div', { class: 'chat-list', role: 'log', 'aria-label': 'Сообщения' });
  const $chatInput = h('input', { maxlength: '300', placeholder: 'Сообщение…', 'aria-label': 'Сообщение', autocomplete: 'off', enterkeyhint: 'send' });
  const $chat = h('form', { class: 'panel chat', onsubmit: sendChat },
    h('div', { class: 'chat-title' }, 'Чат за столом'), $chatList,
    h('div', { class: 'chat-emotions', role: 'group', 'aria-label': 'Быстрые эмоции' }, QUICK_EMOJIS.map((emoji) =>
      h('button', { class: 'emotion', type: 'button', title: `Отправить ${emoji}`, 'aria-label': `Отправить эмоцию ${emoji}`, onclick: () => act({ type: 'chat', text: emoji }) }, emoji))),
    h('div', { class: 'chat-send' }, $chatInput, h('button', { class: 'btn primary send', type: 'submit', 'aria-label': 'Отправить', title: 'Отправить' }, '➤')));

  async function sendChat(e) {
    e.preventDefault();
    const text = $chatInput.value.trim();
    if (!text) return;
    $chatInput.value = '';
    if (!(await act({ type: 'chat', text })) && !$chatInput.value) $chatInput.value = text;
  }

  function chatOnScreen() {
    const r = $chatList.getBoundingClientRect();
    const hand = S.game && S.game.bottom;
    const floor = hand && getComputedStyle(hand).position === 'sticky' ? hand.getBoundingClientRect().top : window.innerHeight;
    return $chat.isConnected && !overlayRoot().childElementCount && r.bottom > 0 && r.bottom <= floor;
  }

  function updateChat() {
    const last = S.chat.length ? S.chat[S.chat.length - 1] : null;
    const n = last ? last.n : 0;
    if (S.chatSeen === n) return;
    const first = S.chatSeen === null;
    if (!first) {
      const fresh = S.chat.filter((m) => m.n > S.chatSeen && QUICK_EMOJIS.includes(m.text));
      fresh.forEach(animateReaction);
    }
    S.chatSeen = n;
    const myName = S.view.players[S.view.me].name;
    const atEnd = $chatList.scrollHeight - $chatList.scrollTop - $chatList.clientHeight < 40;
    $chatList.replaceChildren(...(S.chat.length
      ? S.chat.map((m, i) => {
        const mine = m.name === myName;
        const follows = i > 0 && S.chat[i - 1].name === m.name;
        const seat = S.view.players.findIndex((p) => p.name === m.name);
        return h('div', { class: 'msg' + (mine ? ' mine' : '') + (follows ? ' follows' : '') },
          mine || follows ? null : h('b', { class: 'who-' + Math.max(0, seat) }, m.name), h('span', null, m.text));
      })
      : [h('div', { class: 'chat-empty' }, 'Блефуйте, торгуйтесь, считайте вслух')]));
    if (first || atEnd || (last && last.name === myName)) $chatList.scrollTop = $chatList.scrollHeight;
    if (!first && last && last.name !== myName && !chatOnScreen()) toast(`${last.name}: ${last.text}`);
  }

  function animateReaction(message) {
    const burst = h('div', { class: 'reaction-burst', 'aria-hidden': 'true' },
      h('span', { class: 'reaction-emoji' }, message.text),
      h('span', { class: 'reaction-who' }, `${message.name} реагирует`));
    document.body.append(burst);
    const duration = 1450;
    const main = burst.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.25) rotate(-18deg)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1.18) rotate(7deg)', offset: .24 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1) rotate(0)', offset: .68 },
      { opacity: 0, transform: 'translate(-50%, -72%) scale(.75)' },
    ], { duration, easing: 'cubic-bezier(.18,.8,.25,1)' });
    const sparks = [];
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let i = 0; i < 10; i++) {
        const spark = h('span', { class: 'reaction-spark', 'aria-hidden': 'true' }, message.text);
        document.body.append(spark);
        const angle = (Math.PI * 2 * i) / 10;
        const dx = Math.cos(angle) * (75 + Math.random() * 90);
        const dy = Math.sin(angle) * (65 + Math.random() * 90);
        const anim = spark.animate([
          { left: '50%', top: '42%', opacity: 0, transform: 'translate(-50%,-50%) scale(.35)' },
          { opacity: .95, offset: .18 },
          { left: `calc(50% + ${dx}px)`, top: `calc(42% + ${dy}px)`, opacity: 0, transform: `translate(-50%,-50%) scale(.8) rotate(${i * 42}deg)` },
        ], { duration: duration * .9, easing: 'cubic-bezier(.15,.65,.4,1)' });
        sparks.push(anim.finished.catch(() => {}).then(() => spark.remove()));
      }
    }
    main.finished.catch(() => {}).then(() => burst.remove());
    Promise.all(sparks).catch(() => {});
  }

  function header(v) {
    return h('header', { class: 'top' },
      h('div', { class: 'logo' }, 'Кто платит?'),
      h('div', { class: 'meta' },
        h('span', null, 'Стол ', h('b', null, S.code)),
        h('span', null, 'Раунд ', h('b', null, v.round)),
        h('span', null, 'Колода ', h('b', null, v.deck), v.freshDeck ? h('span', { class: 'badge hot fresh' }, 'перемешана') : null),
        h('span', null, 'Ход: ', h('b', null, v.dir === 1 ? 'по часовой' : 'против часовой')),
        v.phase === 'play' ? h('span', null, 'До автохода ', h('b', { id: 'turn-cd' }, v.turnDeadline ? secondsLeft(v.turnDeadline) : v.cfg.turnWindowSec), ' сек.') : null),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn small', type: 'button', onclick: () => { S.rules = true; render(); } }, 'Правила'),
      h('button', { class: 'btn small', type: 'button', onclick: () => { $chat.scrollIntoView({ block: 'center' }); $chatInput.focus({ preventScroll: true }); } }, 'Чат'),
      h('button', { class: 'btn small', type: 'button', onclick: copyInvite }, 'Ссылка на стол'),
      h('button', { class: 'btn small leave-btn', type: 'button', onclick: leaveTable }, 'Выйти · баланс'));
  }

  function playersBar(v) {
    return h('div', { class: 'players' }, v.players.map((p, k) => {
      const badges = [];
      if (v.phase === 'play' && v.turn === k) badges.push(h('span', { class: 'badge hot' }, 'ходит'));
      if (v.bill && v.bill.asker === k) badges.push(h('span', { class: 'badge hot' }, 'просит счёт'));
      if (v.phase === 'discard' && v.payer === k) badges.push(h('span', { class: 'badge hot' }, 'сбрасывает'));
      if (p.toilet) badges.push(h('span', { class: 'badge' }, 'Туалет'));
      if (p.birthday) badges.push(h('span', { class: 'badge' }, 'Д. р.'));
      if (v.winners && v.winners.includes(k)) badges.push(h('span', { class: 'badge hot' }, 'победа'));
      const turn = (v.phase === 'play' && v.turn === k) || (v.bill && v.bill.asker === k);
      const ratio = p.balanceStart > 0 ? Math.max(0, Math.min(1, p.savings / p.balanceStart)) : 0;
      return h('div', { class: 'player' + (turn ? ' turn' : ''), 'data-seat': k },
        playerAvatar(p),
        h('div', { class: 'who' },
          h('div', { class: 'name' }, h('span', { class: 'dot' + (p.online ? '' : ' off'), title: p.online ? 'в сети' : 'не в сети' }),
            h('span', { class: 'n' }, p.name + (k === v.me ? ' (вы)' : '')), badges),
          h('span', { class: 'money' }, h('b', { class: p.savings <= 0 ? 'neg' : null }, p.savings), ' €'),
          h('div', { class: 'money-meter' + (ratio < .25 ? ' critical' : ratio < .5 ? ' low' : ''), role: 'meter',
            'aria-label': `Баланс ${p.name}`, 'aria-valuemin': '0', 'aria-valuemax': String(p.balanceStart), 'aria-valuenow': String(Math.max(0, p.savings)),
            title: `Осталось ${p.savings} из ${p.balanceStart} €` }, h('span', { style: `width:${ratio * 100}%` }))),
        h('div', { class: 'backs', title: 'Карты в руке; пустые места — сколько доберёт после счёта' },
          Array.from({ length: Math.max(p.cards, p.handSize) }, (_, c) => h('span', { class: 'back' + (c < p.cards ? '' : ' gone') }))));
    }));
  }

  function tile(v, c, by) {
    const info = cardInfo(c, v.cfg);
    const who = v.players[by] ? v.players[by].name : '';
    const art = h('span', { class: 'tile-svg', 'aria-hidden': 'true' });
    art.innerHTML = window.renderRaboCard ? window.renderRaboCard(c) : '';
    return h('div', { class: 'tile ' + info.cls + (S.flying.has(c.id) ? ' await' : ''), 'data-id': c.id, title: [`${info.name} ${info.sub}`.trim(), who].filter(Boolean).join(' — ') },
      art, who ? h('span', { class: 'tile-owner' }, who) : null);
  }

  // One tile per physical card, so the table can be counted by eye.
  function tableCols(v, t, hints) {
    const col = (cls, title, hint, locked, tiles) => h('div', { class: 'col' },
      h('div', { class: 'col-head' }, h('span', { class: 'col-title ' + cls }, title),
        hints ? h('span', { class: 'col-hint' + (locked ? ' locked' : '') }, hint) : null),
      tiles.length ? h('div', { class: 'tiles' }, tiles) : h('div', { class: 'empty' }, 'пусто'));
    const cols = t.stacks.map((s) => col('t-' + s.type, TYPE_RU[s.type],
      s.locked ? 'закрыто до конца раунда' : s.entries.length ? 'не дешевле верхнего' : 'любая цена', s.locked,
      s.entries.map((e) => {
        const dish = tile(v, e.card, e.by);
        if (!e.premiums.length) return dish;
        return h('div', { class: 'combo' + (S.flying.has(e.card.id) ? ' await' : '') }, dish, e.premiums.map((id) => tile(v, { id, kind: 'premium' }, e.by)));
      })));
    cols.push(col('t-other', 'Вино и другое', v.coffee ? 'был кофе: только Кофе и Туалет' : 'вино можно всегда', v.coffee,
      [...t.wine.map((e) => tile(v, { id: e.id, kind: 'wine' }, e.by)), ...t.others.map((e) => tile(v, { id: e.id, kind: e.kind }, e.by))]));
    return cols;
  }

  function tableEl(v) {
    // The server clears the table at once; keep the paid round visible until its last cards land.
    const lb = v.lastBill;
    const paid = lb && lb.table && v.phase !== 'bill' && v.phase !== 'over' && stageHolds() && lb.no > S.seenBill && lb.no !== S.billShown;
    return h('section', { class: 'table', 'aria-label': 'Стол' }, tableCols(v, paid ? lb.table : v.table, v.phase === 'play' && !paid));
  }

  function breakdownLines(b) {
    const out = [];
    const add = (label, value) => out.push(h('span', null, label), h('span', null, eur(value)));
    if (b.dishes) add('Блюда', b.dishes);
    if (b.wineCount) add(`Вино, ${b.wineCount} бут.`, b.wine);
    if (b.cake) add('Торт', b.cake);
    if (b.coffee) add('Кофе', b.coffee);
    if (b.burnt) add('Подгорело', b.burnt);
    if (b.tipCount) add(`Чаевые ×${b.tipCount}`, b.tips);
    if (!out.length) out.push(h('span', null, 'Пока ничего не заказали'), h('span', null, ''));
    return h('div', { class: 'lines' }, out);
  }

  function whyNot(v, c) {
    if (c.kind === 'fifty' || c.kind === 'dutch') return 'Играется только после того, как вы сами попросите счёт';
    if (POST_BILL.has(c.kind)) return 'Эта карта играется после того, как кто-то попросит счёт';
    if (v.coffee) return 'После кофе можно играть только Кофе и Туалет';
    if (c.kind === 'tapas') {
      const s = v.table.stacks.find((x) => x.type === c.type);
      if (s.locked) return `Стопка «${TYPE_RU[c.type]}» закрыта до конца раунда`;
      return `В стопку «${TYPE_RU[c.type]}» нужно блюдо не дешевле верхнего (с учётом Премиума)`;
    }
    if (c.kind === 'coffee') return 'Кофе — только когда на столе есть блюда всех трёх видов («Подгорело» не считается)';
    if (c.kind === 'premium') return 'Премиум кладётся вместе с блюдом или «Подгорело», а подходящего нет';
    if (c.kind === 'burnt') return 'Все стопки уже закрыты';
    return 'Эту карту сейчас нельзя сыграть';
  }

  function onCardClick(c) {
    const v = S.view;
    const o = v.options;
    if (v.phase === 'play' && v.turn === v.me) {
      const opt = o.play[c.id];
      if (!opt) return toast(whyNot(v, c));
      if (opt.attach) return toast('Премиум кладётся вместе с блюдом или «Подгорело»: выберите ту карту и добавьте премиум');
      S.sel = S.sel === c.id ? null : c.id;
      S.prem = S.sel ? opt.minPremiums || 0 : 0;
      return render();
    }
    if (v.phase === 'discard' && v.payer === v.me) {
      if (S.drop.has(c.id)) S.drop.delete(c.id); else S.drop.add(c.id);
      return render();
    }
    if (v.phase === 'bill') {
      if (o.bill[c.id]) return toast('Сыграйте её кнопкой над рукой');
      if ((c.kind === 'fifty' || c.kind === 'dutch') && v.bill.asker !== v.me) return toast('«Пополам» и «Поровну» играет только тот, кто попросил счёт');
      return toast(POST_BILL.has(c.kind) ? 'Эту карту сейчас сыграть нельзя' : 'Счёт уже попросили — играются только карты «после счёта»');
    }
    if (v.phase === 'play') return toast(cardInfo(c, v.cfg).rule || 'Сейчас не ваш ход');
  }

  function playSelected(stack) {
    const v = S.view;
    const premiumIds = v.hand.filter((c) => c.kind === 'premium').slice(0, S.prem).map((c) => c.id);
    const a = { type: 'play', cardId: S.sel, premiumIds };
    if (stack) a.stack = stack;
    S.sel = null;
    S.prem = 0;
    act(a);
  }

  function bottom(v) {
    const o = v.options;
    const me = v.players[v.me];
    const myTurn = v.phase === 'play' && v.turn === v.me;
    let status = '';
    const controls = [];

    if (v.phase === 'play') {
      if (myTurn) {
        if (o.mustAsk) status = h('span', null, h('em', null, 'Сыграть нечем.'), ' Нужно попросить счёт');
        else if (me.birthday) status = h('span', null, h('em', null, 'Ваш ход.'), ' У вас день рождения — можно сыграть карту или пропустить');
        else status = h('span', null, h('em', null, 'Ваш ход.'), ' Сыграйте одну карту или попросите счёт');
      } else {
        status = `Ходит ${v.players[v.turn].name}`;
        if (me.toilet) status += ' · вы в туалете до своего хода';
        else if (me.birthday) status += ' · у вас день рождения';
      }
      const opt = myTurn && S.sel ? o.play[S.sel] : null;
      if (opt) {
        const card = v.hand.find((c) => c.id === S.sel);
        if (opt.maxPremiums) {
          const steps = [];
          for (let k = opt.minPremiums || 0; k <= opt.maxPremiums; k++) {
            steps.push(h('button', { class: 'btn small' + (S.prem === k ? ' on' : ''), type: 'button', 'aria-pressed': String(S.prem === k), onclick: () => { S.prem = k; render(); } }, k ? `×${2 ** k}` : 'нет'));
          }
          controls.push(h('div', { class: 'prem' }, 'Премиум:', steps));
        }
        if (card.kind === 'burnt') {
          for (const t of opt.stacks) controls.push(h('button', { class: 'btn primary', type: 'button', onclick: () => playSelected(t) }, `На «${TYPE_RU[t]}»`));
        } else {
          controls.push(h('button', { class: 'btn primary', type: 'button', onclick: () => playSelected() }, `Сыграть: ${cardInfo(card, v.cfg).name}`));
        }
        controls.push(h('button', { class: 'btn small', type: 'button', onclick: () => { S.sel = null; S.prem = 0; render(); } }, 'Отмена'));
      }
      if (o.canPass) controls.push(h('button', { class: 'btn outline', type: 'button', onclick: () => act({ type: 'pass' }) }, 'Пропустить ход'));
      if (o.canTryAsk) controls.push(h('button', { class: o.mustAsk ? 'btn primary' : 'btn outline', type: 'button', onclick: () => { S.sel = null; act({ type: 'ask', round: v.round }); } }, 'Попросить счёт'));
    } else if (v.phase === 'discard') {
      if (v.payer === v.me) {
        status = h('span', null, h('em', null, 'Вы оплатили.'), ' Отметьте карты, которые хотите сбросить — потом все доберут руку');
        controls.push(h('button', { class: 'btn primary', type: 'button', onclick: () => act({ type: 'discard', cardIds: [...S.drop] }) },
          S.drop.size ? `Сбросить ${S.drop.size} и продолжить` : 'Оставить всё и продолжить'));
      } else {
        status = `${v.players[v.payer].name} выбирает карты для сброса…`;
      }
    } else if (v.phase === 'over') {
      status = 'Игра окончена';
      controls.push(h('button', { class: 'btn outline', type: 'button', onclick: () => { S.overClosed = false; render(); } }, 'Итоги'));
    }

    const billOpts = o.bill || {};
    const hand = v.hand.map((c) => {
      let extra = '';
      if (myTurn) extra = S.sel === c.id ? 'sel' : o.play[c.id] ? '' : 'dim';
      else if (v.phase === 'discard' && v.payer === v.me) extra = S.drop.has(c.id) ? 'drop' : '';
      else if (v.phase === 'bill') extra = billOpts[c.id] ? '' : 'dim';
      return cardEl(c, v.cfg, extra, () => onCardClick(c));
    });

    return h('section', { class: 'bottom', 'aria-label': 'Ваша рука' },
      v.phase === 'bill' ? billPanel(v) : null,
      v.phase === 'bill' ? null : h('div', { class: 'actions' }, h('div', { class: 'status' }, status), controls),
      h('div', { class: 'hand' }, hand.length ? hand : h('div', { class: 'empty' }, 'В руке нет карт')));
  }

  function secondsLeft(deadline) {
    return Math.max(0, Math.ceil((deadline - (Date.now() + S.offset)) / 1000));
  }

  function billPanel(v) {
    const o = v.options;
    const me = v.players[v.me];
    const asker = v.players[v.bill.asker];
    const opts = o.bill || {};
    const mine = [];
    if (me.toilet) {
      mine.push(h('div', { class: 'note' }, 'Вы в туалете — не платите и не играете карты.'));
    } else {
      const tips = v.hand.filter((c) => c.kind === 'tip' && opts[c.id]);
      if (tips.length) {
        const tip = (quick) => act({ type: 'billPlay', cardId: tips[0].id, quick });
        mine.push(h('button', { class: 'btn post tip', type: 'button', onclick: () => tip(false) }, 'Кинуть чаевые'),
          h('button', { class: 'btn post tip', type: 'button', title: 'Без имени и без анимации', onclick: () => tip(true) }, 'Кинуть чаевые быстро'));
      }
      const fifty = v.hand.find((c) => c.kind === 'fifty' && opts[c.id]);
      if (fifty) {
        mine.push(h('div', { class: 'opts' }, h('span', null, 'Пополам с:'), opts[fifty.id].targets.map((k) =>
          h('button', { class: 'btn post', type: 'button', onclick: () => act({ type: 'billPlay', cardId: fifty.id, target: k }) }, v.players[k].name))));
      }
      const dutch = v.hand.find((c) => c.kind === 'dutch' && opts[c.id]);
      if (dutch) mine.push(h('button', { class: 'btn post', type: 'button', onclick: () => act({ type: 'billPlay', cardId: dutch.id }) }, 'Поровну на всех'));
      if (o.needsReady) mine.push(h('button', { class: 'btn', type: 'button', onclick: () => act({ type: 'ready' }) }, 'Отмена'));
      if (!mine.length) mine.push(h('div', { class: 'muted' }, v.bill.readyMe ? 'Вы закончили — ждём остальных.' : 'У вас нет карт для этого момента — ждём остальных.'));
    }
    const split = v.bill.split ? splitText(v, v.bill.split.kind, v.bill.asker, v.bill.split.target) : null;
    return h('section', { class: 'bill-panel', 'aria-label': 'Счёт' },
      h('div', { class: 'bill-head' },
        h('h2', null, v.bill.asker === v.me ? 'Вы просите счёт' : `${asker.name} просит счёт`),
        o.needsReady ? h('span', { class: 'muted' }, 'Ждём вас') : v.bill.waiting ? h('span', { class: 'muted' }, 'Ждём остальных') : null,
        v.bill.deadline ? h('span', null, h('b', { id: 'cd' }, secondsLeft(v.bill.deadline)), ' сек.') : null),
      split ? h('div', { class: 'note' }, split) : null,
      h('div', { class: 'opts' }, mine),
      h('div', { class: 'muted', style: 'font-size:13px' },
        'Сумма откроется, когда все, у кого есть карты после счёта, сыграют их или нажмут «Отмена».'));
  }

  function splitText(v, kind, asker, target) {
    if (kind === 'dutch') return 'Счёт поделили со всеми';
    if (v.me === target) return 'Счёт поделили пополам с вами';
    if (v.me === asker) return `Вы поделили счёт пополам с ${v.players[target].name}`;
    return `Счёт поделили пополам: ${v.players[asker].name} и ${v.players[target].name}`;
  }

  function closeResult() {
    S.seenBill = S.view.lastBill.no;
    sessionStorage.setItem('kp:bill:' + S.code, String(S.seenBill));
    render();
  }

  function payRows(v, lb) {
    return lb.payments.map((x, k) => (x ? h('div', { class: 'standing' },
      h('span', null, v.players[k].name + (k === v.me ? ' (вы)' : '')),
      h('span', null, h('b', null, `−${x} €`), h('span', { class: 'muted' }, ` · осталось ${eur(v.players[k].savings)}`))) : null));
  }

  function resultModal(v) {
    const lb = v.lastBill;
    let who;
    if (lb.total <= 0) who = 'Платить ничего не нужно';
    else if (lb.split) who = splitText(v, lb.split, lb.asker, lb.target);
    else who = lb.asker === v.me ? 'Платите вы' : `Платит ${v.players[lb.asker].name}`;
    return h('div', { class: 'overlay' }, h('section', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Итог счёта' },
      h('div', { class: 'muted' }, `Раунд ${lb.round}`),
      h('h2', null, `Счёт ${eur(lb.total)}`),
      h('div', { style: 'font-size:18px;font-weight:600' }, who),
      breakdownLines(lb.breakdown),
      payRows(v, lb),
      lb.table ? h('div', { class: 'table in-modal' }, tableCols(v, lb.table, false)) : null,
      h('button', { class: 'btn primary', type: 'button', onclick: closeResult }, 'Понятно')));
  }

  function overModal(v) {
    const order = v.players.map((p, k) => ({ ...p, k })).sort((a, b) => b.savings - a.savings);
    const names = v.winners.map((k) => v.players[k].name);
    const isHost = v.me === 0;
    return h('div', { class: 'overlay' }, h('section', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Итоги' },
      h('h2', null, 'Игра окончена'),
      v.lastBill ? h('div', { style: 'font-weight:600' }, `Последний счёт ${eur(v.lastBill.total)}`) : null,
      v.lastBill ? breakdownLines(v.lastBill.breakdown) : null,
      v.lastBill ? v.lastBill.payments.map((x, k) => (x && v.players[k].savings <= 0
        ? h('div', { class: 'note' }, `${v.players[k].name} платит ${x} € — деньги кончились (${eur(v.players[k].savings)})`) : null)) : null,
      v.lastBill && v.lastBill.split ? h('div', { class: 'muted' }, splitText(v, v.lastBill.split, v.lastBill.asker, v.lastBill.target)) : null,
      names.length > 1
        ? h('div', { class: 'note' }, `Ничья: ${names.join(' и ')}. По правилам побеждает тот, у кого больше наличных в кармане — проверьте карманы!`)
        : h('div', { style: 'font-size:18px' }, 'Победитель: ', h('b', null, names[0])),
      order.map((p) => h('div', { class: 'standing' + (v.winners.includes(p.k) ? ' win' : '') },
        h('span', null, p.name + (p.k === v.me ? ' (вы)' : '')), h('b', null, eur(p.savings)))),
      h('div', { class: 'row' },
        isHost ? h('button', { class: 'btn primary', type: 'button', onclick: () => act({ type: 'start' }) }, 'Новая игра') : h('div', { class: 'muted grow' }, `Новую игру начинает ${v.players[0].name}`),
        h('button', { class: 'btn', type: 'button', onclick: () => { S.overClosed = true; render(); } }, 'Посмотреть стол'))));
  }

  function rulesModal(close) {
    const li = (...t) => h('li', null, ...t);
    return h('div', { class: 'overlay', onclick: (e) => { if (e.target === e.currentTarget) close(); } },
      h('section', { class: 'modal plain', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Правила' },
        h('div', { class: 'modal-head' }, h('h2', { class: 'grow' }, 'Правила'), h('button', { class: 'btn small', type: 'button', onclick: close }, 'Закрыть')),
        h('div', { class: 'rules' },
          h('p', null, 'Вы с друзьями ходите по барам. В каждом баре кто-то оплачивает счёт. Когда у кого-то кончаются деньги, игра заканчивается — побеждает тот, у кого денег больше всех.'),
          h('h3', null, 'Начало'),
          h('ul', null, li('Можно начать одному. Стартовые деньги: 1–3 игрока — 900 €, 4 — 1000 €, 5 — 1100 €, 6 — 1200 €, 7 — 1300 €, 8 — 1400 €. Новых игроков хозяин впускает по запросу со средним балансом стола.'), li('У каждого 5 карт. Колода — 100 карт.')),
          h('h3', null, 'Ход'),
          h('ul', null,
            li('На ход даётся 50 секунд. Если время вышло, ход автоматически переходит дальше; если сыграть нечем, игра попросит счёт.'),
            li('В свой ход сыграйте ровно одну карту. Карты из колоды не добираются.'),
            li('Блюда: у каждого вида (мясо, морепродукты, веганское) одна стопка. Первое блюдо — любой цены, каждое следующее — не дешевле верхнего (с учётом Премиума).'),
            li('Вино можно всегда. Бутылки за раунд: 1 — 30 €, 2 — 60 €, 3 — 120 €, 4 — 180 €, 5 — 240 €, шестая начинает новый набор.'),
            li('Нечем ходить — обязаны попросить счёт.')),
          h('h3', null, 'Счёт'),
          h('ul', null,
            li('Попросить счёт может любой в любой момент, если за раунд сыграно карт не меньше, чем игроков. Считается каждая карта, Премиум тоже.'),
            li('Сумму и число карт игра не подсказывает — считайте сами. Попросили счёт слишком рано — это увидят все, а снова просить можно только с вашего следующего хода.'),
            li('Кто попросил — тот платит сумму всех карт на столе. Если сумма отрицательная, никто не платит.'),
            li('Если карт сыграно не меньше, чем игроков: плательщик может сбросить ненужные карты и получает +1 карту к руке (максимум 10). Иначе он сбрасывает всю руку без прибавки.'),
            li('Потом все добирают руку до своего размера, а плательщик начинает следующий раунд.')),
          h('h3', null, 'Особые карты'),
          h('ul', null, Object.values(KIND).map((k) => li(h('b', null, k.name), ' — ', k.rule))),
          h('h3', null, 'После счёта'),
          h('p', null, 'Когда попросили счёт, очереди нет: можно играть Чаевые, Пополам и Поровну. Счёт считается, когда все, у кого есть такие карты, сыграют их или нажмут «Отмена».'))));
  }

  function render() {
    const v = S.view;
    if (!v) return;
    if (v.phase === 'lobby') {
      S.game = null;
      $app.replaceChildren(renderLobby(v));
    } else {
      renderGame(v);
    }
    renderOverlays();
  }

  function renderOverlays() {
    const v = S.view;
    const overlays = [];
    const hold = stageHolds();
    if (v.phase !== 'over' && v.phase !== 'bill' && v.lastBill && v.lastBill.no > S.seenBill && (!hold || S.billShown === v.lastBill.no)) {
      S.billShown = v.lastBill.no;
      overlays.push(resultModal(v));
    }
    if (v.phase === 'over' && !S.overClosed && !hold) overlays.push(overModal(v));
    if (S.rules) overlays.push(rulesModal(() => { S.rules = false; render(); }));
    overlayRoot().replaceChildren(...overlays);
  }

  setInterval(() => {
    const el = document.getElementById('cd');
    if (el && S.view && S.view.bill && S.view.bill.deadline) el.textContent = secondsLeft(S.view.bill.deadline);
    const turn = document.getElementById('turn-cd');
    if (turn && S.view && S.view.turnDeadline) turn.textContent = secondsLeft(S.view.turnDeadline);
  }, 250);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.rules) { S.rules = false; if (S.view) render(); else overlayRoot().replaceChildren(); }
  });

  const code = (new URLSearchParams(location.search).get('r') || '').trim().toUpperCase();
  if (new URLSearchParams(location.search).has('cards')) {
    renderCards();
  } else if (code) {
    S.code = code;
    const saved = localStorage.getItem(tokenKey(code));
    if (saved) enterRoom(code, saved);
    else renderJoin();
  } else {
    renderHome();
  }
})();
