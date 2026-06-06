const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

// GET /api/links/:recordId — レコードに関連するリンク一覧
router.get('/:recordId', (req, res) => {
  const { recordId } = req.params;
  const rows = db.prepare(
    `SELECT * FROM record_links WHERE from_id=? OR to_id=? ORDER BY created_at DESC`
  ).all(recordId, recordId);

  const result = rows.map(row => ({
    linkId:   row.id,
    linkedId: row.from_id === recordId ? row.to_id : row.from_id,
  }));
  res.json(result);
});

// POST /api/links — リンク作成
router.post('/', (req, res) => {
  const { from_id, to_id } = req.body;
  if (!from_id || !to_id) return res.status(400).json({ error: 'from_id and to_id required' });
  if (from_id === to_id) return res.status(400).json({ error: 'Cannot link a record to itself' });

  // 重複チェック（双方向）
  const existing = db.prepare(
    `SELECT id FROM record_links WHERE (from_id=? AND to_id=?) OR (from_id=? AND to_id=?)`
  ).get(from_id, to_id, to_id, from_id);
  if (existing) return res.status(409).json({ error: 'Link already exists', linkId: existing.id });

  const id = uuidv4();
  db.prepare(`INSERT INTO record_links (id, from_id, to_id) VALUES (?,?,?)`).run(id, from_id, to_id);
  res.status(201).json({ linkId: id, from_id, to_id });
});

// DELETE /api/links/:id — リンク削除
router.delete('/:id', (req, res) => {
  db.prepare(`DELETE FROM record_links WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
