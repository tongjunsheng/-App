/* 译学后端 · 数据库层（Node 内置 node:sqlite，零依赖）
 * 所有 SQL 都收在这里，将来换 PostgreSQL 只改这一个文件。 */
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');

const DATA_DIR = process.env.YS_DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'yixue.db'));

db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT    UNIQUE NOT NULL,
  pass_hash   TEXT    NOT NULL,
  salt        TEXT    NOT NULL,
  plan        TEXT    NOT NULL DEFAULT 'free',
  plan_until  INTEGER,
  created_at  INTEGER NOT NULL,
  last_login  INTEGER
);
`);

db.exec(`
CREATE TABLE IF NOT EXISTS syncs (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  rev         INTEGER NOT NULL DEFAULT 0,
  payload     TEXT,
  updated_at  INTEGER,
  bytes       INTEGER NOT NULL DEFAULT 0
);
`);

db.exec(`
CREATE TABLE IF NOT EXISTS sessions_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  kind        TEXT    NOT NULL,
  ip          TEXT,
  ua          TEXT,
  ts          INTEGER NOT NULL
);
`);

const q = {
  userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  userById: db.prepare('SELECT id, email, plan, plan_until, created_at FROM users WHERE id = ?'),
  insertUser: db.prepare(
    'INSERT INTO users (email, pass_hash, salt, created_at) VALUES (?, ?, ?, ?)'
  ),
  touchLogin: db.prepare('UPDATE users SET last_login = ? WHERE id = ?'),
  setPlan: db.prepare('UPDATE users SET plan = ?, plan_until = ? WHERE id = ?'),

  syncByUser: db.prepare('SELECT rev, payload, updated_at, bytes FROM syncs WHERE user_id = ?'),
  initSync: db.prepare(
    'INSERT INTO syncs (user_id, rev, payload, updated_at, bytes) VALUES (?, 0, NULL, NULL, 0)'
  ),
  writeSync: db.prepare(
    'UPDATE syncs SET rev = ?, payload = ?, updated_at = ?, bytes = ? WHERE user_id = ?'
  ),

  logSession: db.prepare(
    'INSERT INTO sessions_log (user_id, kind, ip, ua, ts) VALUES (?, ?, ?, ?, ?)'
  ),
};

function now() { return Date.now(); }

module.exports = { db, q, now, DATA_DIR };
