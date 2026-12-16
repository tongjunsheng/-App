/* 译学后端 · HTTP 服务（零依赖，Node 内置 http）
 * 启动： node server/app.js     默认 http://0.0.0.0:8787
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { q, now } = require('./db');
const A = require('./auth');

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = path.join(__dirname, '..');          // 前端根目录（index.html 所在）
const MAX_BODY = 8 * 1024 * 1024;                 // 8MB，足够塞下整包词库

/* ==================== 小工具 ==================== */
function json(res, code, obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error('payload too large'), { code: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('invalid json'), { code: 400 })); }
    });
    req.on('error', reject);
  });
}

function clientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (xf) return String(xf).split(',')[0].trim();
  return (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}

function bearer(req) {
  const h = req.headers.authorization || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1].trim() : '';
}

/* 登录/注册限流：同一 IP 10 分钟最多 20 次失败 */
const fails = new Map();
function tooMany(ip) {
  const r = fails.get(ip);
  if (!r) return false;
  if (Date.now() - r.ts > 10 * 60 * 1000) { fails.delete(ip); return false; }
  return r.n >= 20;
}
function addFail(ip) {
  const r = fails.get(ip);
  if (!r || Date.now() - r.ts > 10 * 60 * 1000) fails.set(ip, { n: 1, ts: Date.now() });
  else r.n++;
}

/* ==================== 业务接口 ==================== */
async function apiRegister(req, res) {
  const ip = clientIp(req);
  if (tooMany(ip)) return json(res, 429, { error: '尝试太频繁，10 分钟后再试' });

  const body = await readBody(req);
  const email = A.normalizeEmail(body.email);
  const password = String(body.password || '');

  if (!A.validEmail(email)) return json(res, 400, { error: '邮箱格式不对' });
  if (password.length < 8) return json(res, 400, { error: '密码至少 8 位' });
  if (password.length > 128) return json(res, 400, { error: '密码太长' });

  if (q.userByEmail.get(email)) return json(res, 409, { error: '这个邮箱已经注册过了' });

  const { salt, hash } = A.hashPassword(password);
  const info = q.insertUser.run(email, hash, salt, now());
  const uid = Number(info.lastInsertRowid);
  q.initSync.run(uid);
  q.touchLogin.run(now(), uid);
  q.logSession.run(uid, 'register', ip, String(req.headers['user-agent'] || '').slice(0, 200), now());

  return json(res, 201, {
    token: A.signToken(uid),
    user: { id: uid, email, plan: 'free', planUntil: null },
  });
}

async function apiLogin(req, res) {
  const ip = clientIp(req);
  if (tooMany(ip)) return json(res, 429, { error: '尝试太频繁，10 分钟后再试' });

  const body = await readBody(req);
  const email = A.normalizeEmail(body.email);
  const password = String(body.password || '');

  const row = q.userByEmail.get(email);
  if (!row || !A.verifyPassword(password, row.salt, row.pass_hash)) {
    addFail(ip);
    return json(res, 401, { error: '邮箱或密码不对' });
  }
  fails.delete(ip);
  q.touchLogin.run(now(), row.id);
  q.logSession.run(row.id, 'login', ip, String(req.headers['user-agent'] || '').slice(0, 200), now());
  if (!q.syncByUser.get(row.id)) q.initSync.run(row.id);

  return json(res, 200, {
    token: A.signToken(row.id),
    user: { id: row.id, email: row.email, plan: row.plan, planUntil: row.plan_until || null },
  });
}

function requireAuth(req, res) {
  const data = A.verifyToken(bearer(req));
  if (!data) { json(res, 401, { error: '登录已失效，请重新登录' }); return null; }
  const user = q.userById.get(data.uid);
  if (!user) { json(res, 401, { error: '账号不存在' }); return null; }
  return user;
}

function apiMe(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  const s = q.syncByUser.get(user.id) || { rev: 0, bytes: 0, updated_at: null };
  json(res, 200, {
    user: { id: user.id, email: user.email, plan: user.plan, planUntil: user.plan_until || null },
    sync: { rev: s.rev, bytes: s.bytes || 0, updatedAt: s.updated_at || null },
  });
}

/* 拉取：服务端没有内容时 payload 为 null，客户端据此决定"首次上传" */
function apiSyncGet(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  const s = q.syncByUser.get(user.id);
  if (!s || !s.payload) return json(res, 200, { rev: 0, updatedAt: null, payload: null });
  let payload;
  try { payload = JSON.parse(s.payload); } catch { payload = null; }
  json(res, 200, { rev: s.rev, updatedAt: s.updated_at, payload });
}

/* 上传：带 baseRev 做乐观并发；rev 对不上就 409 并回服务端最新，客户端提示"另一台设备改过" */
async function apiSyncPut(req, res) {
  const user = requireAuth(req, res);
  if (!user) return;
  const body = await readBody(req);
  const baseRev = Number(body.baseRev);
  if (!Number.isInteger(baseRev) || baseRev < 0) return json(res, 400, { error: 'baseRev 不合法' });
  if (!body.payload || typeof body.payload !== 'object' || !Array.isArray(body.payload.words)) {
    return json(res, 400, { error: '数据格式不对' });
  }

  const s = q.syncByUser.get(user.id);
  const curRev = s ? s.rev : 0;
  if (!s) q.initSync.run(user.id);

  if (baseRev !== curRev) {
    let remote = null;
    if (s && s.payload) { try { remote = JSON.parse(s.payload); } catch { remote = null; } }
    return json(res, 409, { error: '另一台设备已经更新过数据', rev: curRev, updatedAt: s && s.updated_at, payload: remote });
  }

  const text = JSON.stringify(body.payload);
  const nextRev = curRev + 1;
  const ts = now();
  q.writeSync.run(nextRev, text, ts, Buffer.byteLength(text, 'utf8'), user.id);
  json(res, 200, { rev: nextRev, updatedAt: ts, bytes: Buffer.byteLength(text, 'utf8') });
}

/* ==================== 静态文件 ==================== */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  if (rel.includes('..')) return json(res, 400, { error: 'bad path' });
  const file = path.join(ROOT, rel.replace(/^\/+/, ''));
  if (!file.startsWith(ROOT)) return json(res, 400, { error: 'bad path' });

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404');
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': rel === '/index.html' ? 'no-cache' : 'public, max-age=600',
    });
    fs.createReadStream(file).pipe(res);
  });
}

/* ==================== 路由 ==================== */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  const method = req.method || 'GET';

  if (method === 'OPTIONS') return json(res, 204, {});

  try {
    if (p === '/health') return json(res, 200, { ok: true, ts: now() });
    if (p === '/api/auth/register' && method === 'POST') return await apiRegister(req, res);
    if (p === '/api/auth/login' && method === 'POST') return await apiLogin(req, res);
    if (p === '/api/me' && method === 'GET') return apiMe(req, res);
    if (p === '/api/sync' && method === 'GET') return apiSyncGet(req, res);
    if (p === '/api/sync' && method === 'PUT') return await apiSyncPut(req, res);

    if (p.startsWith('/api/')) return json(res, 404, { error: 'no such api' });
    return serveStatic(req, res, p);
  } catch (e) {
    const code = e && e.code ? e.code : 500;
    if (!res.headersSent) json(res, typeof code === 'number' ? code : 500, { error: e.message || 'server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log('译学后端已启动  http://localhost:' + PORT);
  console.log('前端静态目录    ' + ROOT);
  console.log('数据文件        ' + path.join(__dirname, 'data', 'yixue.db'));
});
