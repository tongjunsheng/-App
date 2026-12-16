/* 译学后端 · 账号与令牌（scrypt 存密码，HMAC-SHA256 自签 token，零依赖） */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = process.env.YS_DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

/* 密钥：优先环境变量；否则首次启动生成并落在 data/secret.key，之后一直复用 */
function loadSecret() {
  if (process.env.YS_SECRET) return process.env.YS_SECRET;
  const f = path.join(DATA_DIR, 'secret.key');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8').trim();
  const s = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(f, s, { mode: 0o600 });
  return s;
}
const SECRET = loadSecret();
const TTL_MS = 90 * 24 * 3600 * 1000;   // 90 天，够用且不至于永久有效

/* ---------- 密码 ---------- */
function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(pw), salt, 64).toString('hex');
  return { salt, hash };
}
function verifyPassword(pw, salt, hash) {
  const a = crypto.scryptSync(String(pw), salt, 64);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ---------- token ---------- */
function b64u(buf) {
  return Buffer.from(buf).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64uDecode(s) {
  return Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}
function signToken(uid) {
  const payload = b64u(JSON.stringify({ uid, exp: Date.now() + TTL_MS }));
  const sig = b64u(crypto.createHmac('sha256', SECRET).update(payload).digest());
  return payload + '.' + sig;
}
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const i = token.indexOf('.');
  if (i <= 0) return null;
  const payload = token.slice(0, i);
  const sig = token.slice(i + 1);
  const want = b64u(crypto.createHmac('sha256', SECRET).update(payload).digest());
  const a = Buffer.from(sig), b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let data;
  try { data = JSON.parse(b64uDecode(payload).toString('utf8')); } catch { return null; }
  if (!data || !data.uid || !data.exp || Date.now() > data.exp) return null;
  return data;
}

/* ---------- 邮箱校验 ---------- */
function normalizeEmail(s) {
  return String(s || '').trim().toLowerCase();
}
function validEmail(s) {
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(s) && s.length <= 254;
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, normalizeEmail, validEmail, TTL_MS };
