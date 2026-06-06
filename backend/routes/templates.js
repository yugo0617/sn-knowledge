const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

function toTemplate(row) {
  return {
    id:         row.id,
    name:       row.name,
    targetType: row.target_type,
    scriptType: row.script_type || '',
    tables:     JSON.parse(row.tables || '[]'),
    why:        row.why || '',
    createdAt:  row.created_at,
  };
}

// GET /api/templates — 全テンプレート
router.get('/', (req, res) => {
  const rows = db.prepare(`SELECT * FROM templates ORDER BY name ASC`).all();
  res.json(rows.map(toTemplate));
});

// POST /api/templates — テンプレート作成
router.post('/', (req, res) => {
  const b = req.body;
  if (!b.name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO templates (id, name, target_type, script_type, tables, why)
    VALUES (?,?,?,?,?,?)
  `).run(
    id,
    b.name,
    b.targetType || 'logic',
    b.scriptType || '',
    JSON.stringify(b.tables || []),
    b.why || ''
  );
  const row = db.prepare(`SELECT * FROM templates WHERE id=?`).get(id);
  res.status(201).json(toTemplate(row));
});

// PUT /api/templates/:id — テンプレート更新
router.put('/:id', (req, res) => {
  const b = req.body;
  db.prepare(`
    UPDATE templates SET name=?, target_type=?, script_type=?, tables=?, why=?
    WHERE id=?
  `).run(
    b.name,
    b.targetType || 'logic',
    b.scriptType || '',
    JSON.stringify(b.tables || []),
    b.why || '',
    req.params.id
  );
  const row = db.prepare(`SELECT * FROM templates WHERE id=?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(toTemplate(row));
});

// DELETE /api/templates/:id — テンプレート削除
router.delete('/:id', (req, res) => {
  db.prepare(`DELETE FROM templates WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
