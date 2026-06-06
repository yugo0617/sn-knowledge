const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'sn_knowledge.sqlite'));

db.exec(`
  CREATE TABLE IF NOT EXISTS records (
    id          TEXT PRIMARY KEY,
    target_type TEXT NOT NULL DEFAULT 'logic',
    tables      TEXT DEFAULT '[]',
    view_name   TEXT DEFAULT '',
    screen_path TEXT DEFAULT '',
    script_type TEXT DEFAULT '',
    title       TEXT NOT NULL,
    why         TEXT NOT NULL,
    rejected    TEXT DEFAULT '[]',
    note        TEXT DEFAULT '',
    update_set  TEXT DEFAULT '',
    impact      TEXT NOT NULL DEFAULT 'low',
    date        TEXT,
    status      TEXT NOT NULL DEFAULT 'confirmed',
    sn_sys_id   TEXT DEFAULT NULL,
    project     TEXT DEFAULT '',
    created_at  TEXT DEFAULT (datetime('now')),
    updated_at  TEXT DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS instances (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    url        TEXT NOT NULL,
    username   TEXT NOT NULL DEFAULT '',
    password   TEXT NOT NULL DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    instance_id TEXT,
    created_at  TEXT DEFAULT (datetime('now'))
  )
`);

// 既存DBへのマイグレーション
try {
  db.exec(`ALTER TABLE records ADD COLUMN project TEXT DEFAULT ''`);
} catch(e) { /* カラムが既にある場合は無視 */ }

try {
  db.exec(`ALTER TABLE records ADD COLUMN archived INTEGER NOT NULL DEFAULT 0`);
} catch(e) { /* カラムが既にある場合は無視 */ }

// リンクテーブル
db.exec(`CREATE TABLE IF NOT EXISTS record_links (
  id TEXT PRIMARY KEY,
  from_id TEXT NOT NULL,
  to_id TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(from_id, to_id)
)`);

// テンプレートテーブル
db.exec(`CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  target_type TEXT NOT NULL DEFAULT 'logic',
  script_type TEXT DEFAULT '',
  tables TEXT DEFAULT '[]',
  why TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
)`);

module.exports = db;
