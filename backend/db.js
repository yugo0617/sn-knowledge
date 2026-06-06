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
    created_at  TEXT DEFAULT (datetime('now')),
    updated_at  TEXT DEFAULT (datetime('now'))
  )
`);

module.exports = db;
