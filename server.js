'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { spawn } = require('child_process');
const G = require('./game');

const args = process.argv.slice(2);
const argValue = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const PORT = Number(argValue('--port') || process.env.PORT || 3000);
const USE_TUNNEL = !args.includes('--no-tunnel');
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_FILE = path.join(__dirname, 'data', 'rooms.json');
const POLL_MS = 25000;
const ONLINE_MS = 40000;
const CHAT_KEEP = 100;
const CHAT_MAX_LEN = 300;
const ROOM_TTL_MS = 48 * 3600 * 1000;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

const rooms = new Map();
const live = new Map();

function liveOf(code) {
  let l = live.get(code);
  if (!l) { l = { waiters: new Set(), timer: null, seen: new Map() }; live.set(code, l); }
  return l;
}

function newCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do code = Array.from(crypto.randomBytes(4), (b) => abc[b % abc.length]).join('');
  while (rooms.has(code));
  return code;
}

function newToken() { return crypto.randomBytes(18).toString('base64url'); }

function findPlayer(room, token) {
  const id = token && Object.prototype.hasOwnProperty.call(room.tokens, token) ? room.tokens[token] : null;
  return id ? room.game.players.findIndex((p) => p.id === id) : -1;
}

function touch(room, idx) {
  const p = room.game.players[idx];
  if (p) liveOf(room.code).seen.set(p.id, Date.now());
}

function payload(room, idx) {
  const seen = liveOf(room.code).seen;
  const now = Date.now();
  const online = room.game.players.map((p) => now - (seen.get(p.id) || 0) < ONLINE_MS);
  return { v: room.v, now, room: room.code, view: G.view(room.game, idx, online), chat: room.chat || [],
    joinRequests: idx === 0 ? (room.joinRequests || []).filter((r) => r.status === 'pending').map(({ id, name }) => ({ id, name })) : [] };
}

function addChat(room, idx, raw) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX_LEN);
  if (!text) return false;
  const chat = room.chat || (room.chat = []);
  const n = chat.length ? chat[chat.length - 1].n + 1 : 1;
  chat.push({ n, name: room.game.players[idx].name, text });
  if (chat.length > CHAT_KEEP) chat.shift();
  return true;
}

function send(res, status, body) {
  if (res.writableEnded) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function answer(w) {
  if (w.done) return;
  w.done = true;
  clearTimeout(w.timer);
  liveOf(w.room.code).waiters.delete(w);
  const idx = findPlayer(w.room, w.token);
  if (idx < 0) return send(w.res, 403, { error: 'Вас нет за этим столом' });
  touch(w.room, idx);
  send(w.res, 200, payload(w.room, idx));
}

function changed(room) {
  room.v++;
  room.updated = Date.now();
  armTimer(room);
  scheduleSave();
  for (const w of [...liveOf(room.code).waiters]) answer(w);
}

function armTimer(room) {
  const l = liveOf(room.code);
  clearTimeout(l.timer);
  l.timer = null;
  const deadline = room.game.phase === 'bill' ? room.game.bill.deadline : room.game.phase === 'play' ? room.game.turnDeadline : null;
  if (deadline == null) return;
  const ms = Math.max(0, deadline - Date.now()) + 50;
  l.timer = setTimeout(() => {
    if (rooms.get(room.code) !== room) return;
    if (G.tick(room.game, Date.now())) changed(room);
    else armTimer(room);
  }, ms);
}

let saveTimer = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; saveNow(); }, 500);
}

function saveNow() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    const data = [...rooms.values()].map(({ code, game, tokens, chat, joinRequests, v, updated }) => ({ code, game, tokens, chat, joinRequests, v, updated }));
    fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify(data));
    fs.renameSync(DATA_FILE + '.tmp', DATA_FILE);
  } catch (e) {
    console.error('Не удалось сохранить столы:', e.message);
  }
}

function loadRooms() {
  try {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    for (const r of data) {
      r.joinRequests = r.joinRequests || [];
      const usedAvatars = new Set();
      for (const p of r.game.players) {
        if (!Number.isInteger(p.avatar) || p.avatar < 0 || p.avatar >= 8 || usedAvatars.has(p.avatar)) {
          const available = Array.from({ length: 8 }, (_, i) => i).filter((i) => !usedAvatars.has(i));
          p.avatar = available[Math.floor(Math.random() * available.length)] ?? 0;
        }
        usedAvatars.add(p.avatar);
      }
      if (r.game.phase === 'play' && !r.game.turnDeadline) r.game.turnDeadline = Date.now() + 50000;
      rooms.set(r.code, r);
    }
    for (const r of rooms.values()) armTimer(r);
    if (rooms.size) console.log(`  Восстановлено столов: ${rooms.size}`);
  } catch (e) {
    if (e.code !== 'ENOENT') console.error('Файл со столами повреждён, начинаем с нуля:', e.message);
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 16 * 1024) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

function roomFrom(value) {
  return rooms.get(String(value || '').trim().toUpperCase()) || null;
}

async function handleApi(req, res, url) {
  const token = req.headers['x-token'];

  if (req.method === 'GET' && url.pathname === '/api/state') {
    const room = roomFrom(url.searchParams.get('room'));
    if (!room) return send(res, 404, { error: 'Стол не найден' });
    const idx = findPlayer(room, token);
    if (idx < 0) return send(res, 403, { error: 'Вас нет за этим столом' });
    touch(room, idx);
    const since = Number(url.searchParams.get('since'));
    if (since !== room.v) return send(res, 200, payload(room, idx));
    const w = { res, room, token, done: false };
    w.timer = setTimeout(() => answer(w), POLL_MS);
    liveOf(room.code).waiters.add(w);
    req.on('close', () => { if (!w.done) { w.done = true; clearTimeout(w.timer); liveOf(room.code).waiters.delete(w); } });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/cards') return send(res, 200, G.catalog());

  if (req.method === 'GET' && url.pathname === '/api/join-status') {
    const room = roomFrom(url.searchParams.get('room'));
    if (!room) return send(res, 404, { error: 'Стол не найден' });
    const request = (room.joinRequests || []).find((r) => r.id === url.searchParams.get('request'));
    if (!request) return send(res, 404, { error: 'Запрос не найден' });
    if (request.status === 'rejected') return send(res, 200, { status: 'rejected' });
    if (request.status !== 'approved') return send(res, 200, { status: 'pending' });
    return send(res, 200, { status: 'approved', room: room.code, token: request.token });
  }

  if (req.method !== 'POST') return send(res, 404, { error: 'Нет такого адреса' });
  let body;
  try { body = await readBody(req); } catch { return send(res, 400, { error: 'Плохой запрос' }); }

  try {
    if (url.pathname === '/api/create') {
      const code = newCode();
      const room = { code, game: G.newGame(), tokens: {}, chat: [], joinRequests: [], v: 1, updated: Date.now() };
      const id = crypto.randomUUID();
      G.addPlayer(room.game, id, body.name);
      const t = newToken();
      room.tokens[t] = id;
      rooms.set(code, room);
      scheduleSave();
      return send(res, 200, { room: code, token: t });
    }

    if (url.pathname === '/api/join') {
      const room = roomFrom(body.room);
      if (!room) return send(res, 404, { error: 'Стол с таким кодом не найден' });
      if (room.game.phase === 'over') return send(res, 400, { error: 'Игра уже закончилась' });
      const name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Игрок';
      const requestId = crypto.randomUUID();
      room.joinRequests = room.joinRequests || [];
      room.joinRequests.push({ id: requestId, name, status: 'pending' });
      changed(room);
      return send(res, 200, { room: room.code, requestId });
    }

    if (url.pathname === '/api/cancel-join') {
      const room = roomFrom(body.room);
      if (!room) return send(res, 404, { error: 'Стол не найден' });
      const request = (room.joinRequests || []).find((r) => r.id === body.requestId && r.status === 'pending');
      if (request) { request.status = 'cancelled'; changed(room); }
      return send(res, 200, { cancelled: true });
    }

    if (url.pathname === '/api/act') {
      const room = roomFrom(body.room);
      if (!room) return send(res, 404, { error: 'Стол не найден' });
      const idx = findPlayer(room, token);
      if (idx < 0) return send(res, 403, { error: 'Вас нет за этим столом' });
      const action = body.action || {};
      if (action.type === 'leave') {
        const p = G.removePlayer(room.game, idx, Date.now());
        delete room.tokens[token];
        if (!room.game.players.length) { rooms.delete(room.code); live.delete(room.code); scheduleSave(); }
        else changed(room);
        return send(res, 200, { left: true, balance: p ? p.savings : 0 });
      }
      if (action.type === 'chat') {
        if (!addChat(room, idx, action.text)) return send(res, 400, { error: 'Пустое сообщение' });
        touch(room, idx);
        changed(room);
        return send(res, 200, payload(room, idx));
      }
      const notice = G.act(room.game, idx, action, Date.now());
      touch(room, idx);
      changed(room);
      return send(res, 200, { ...payload(room, idx), notice });
    }

    if (url.pathname === '/api/admission') {
      const room = roomFrom(body.room);
      if (!room) return send(res, 404, { error: 'Стол не найден' });
      const idx = findPlayer(room, token);
      if (idx !== 0) return send(res, 403, { error: 'Разрешать вход может только хозяин стола' });
      const request = (room.joinRequests || []).find((r) => r.id === body.requestId && r.status === 'pending');
      if (!request) return send(res, 404, { error: 'Запрос уже обработан' });
      if (body.decision === 'reject') request.status = 'rejected';
      else if (body.decision === 'approve') {
        if (room.game.phase === 'over') return send(res, 400, { error: 'Игра уже закончилась' });
        const id = crypto.randomUUID();
        if (room.game.phase === 'lobby') G.addPlayer(room.game, id, request.name);
        else G.addActivePlayer(room.game, id, request.name);
        request.token = newToken();
        request.status = 'approved';
        room.tokens[request.token] = id;
      } else return send(res, 400, { error: 'Выберите разрешить или отклонить' });
      changed(room);
      return send(res, 200, payload(room, idx));
    }
  } catch (e) {
    if (e instanceof G.GameError) return send(res, 400, { error: e.message });
    throw e;
  }
  return send(res, 404, { error: 'Нет такого адреса' });
}

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }
  if (rel === '/') rel = '/index.html';
  const file = path.resolve(PUBLIC_DIR, '.' + rel);
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Не найдено'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
    else serveStatic(req, res, url);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Ошибка сервера' });
  }
});

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  }
  return out;
}

let tunnel = null;
function startTunnel() {
  const local = ['cloudflared.exe', 'cloudflared'].map((f) => path.join(__dirname, f)).find((f) => fs.existsSync(f));
  let shown = false;
  tunnel = spawn(local || 'cloudflared', ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], {
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  const onData = (buf) => {
    const m = String(buf).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (m && !shown) {
      shown = true;
      console.log(`\n  Ссылка для друзей:   ${m[0]}\n  (откройте её сами и создайте стол — ссылку на стол можно скопировать в лобби)\n`);
    }
  };
  tunnel.stdout.on('data', onData);
  tunnel.stderr.on('data', onData);
  tunnel.on('error', () => {
    tunnel = null;
    console.log([
      '',
      '  cloudflared не найден — ссылка для друзей через интернет не создана.',
      '  Windows:  winget install --id Cloudflare.cloudflared   (потом перезапустите)',
      '  Mac:      brew install cloudflared',
      '  Или положите cloudflared(.exe) в эту папку.',
      '  Без него можно играть в одной Wi-Fi сети по адресу выше.',
      '',
    ].join('\n'));
  });
  tunnel.on('exit', (code) => {
    if (tunnel && !shown) console.log(`  cloudflared завершился (код ${code}) — ссылка не создана.`);
    tunnel = null;
  });
}

function shutdown() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  saveNow();
  if (tunnel) try { tunnel.kill(); } catch {}
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

setInterval(() => {
  const cutoff = Date.now() - ROOM_TTL_MS;
  for (const [code, r] of rooms) {
    if (r.updated < cutoff && !liveOf(code).waiters.size) { rooms.delete(code); live.delete(code); scheduleSave(); }
  }
}, 10 * 60 * 1000).unref();

loadRooms();
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`\n  Порт ${PORT} занят. Закройте другой запуск или укажите другой: node server.js --port 3001\n`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, () => {
  console.log('\n  Кто платит? — сервер запущен');
  console.log(`  На этом компьютере:  http://localhost:${PORT}`);
  for (const ip of lanAddresses()) console.log(`  В домашней сети:     http://${ip}:${PORT}`);
  console.log('  Остановить: Ctrl+C');
  if (USE_TUNNEL) startTunnel();
  else console.log('');
});
