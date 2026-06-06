const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, name, url, username FROM instances ORDER BY name').all();
  res.json(rows);
});

router.post('/', (req, res) => {
  const b = req.body;
  if (!b.name || !b.url || !b.username) {
    return res.status(400).json({ error: 'name, url, username are required' });
  }
  const id = uuidv4();
  db.prepare('INSERT INTO instances (id, name, url, username, password) VALUES (?, ?, ?, ?, ?)')
    .run(id, b.name, b.url, b.username, b.password || '');
  const row = db.prepare('SELECT id, name, url, username FROM instances WHERE id=?').get(id);
  res.status(201).json(row);
});

router.put('/:id', (req, res) => {
  const b = req.body;
  const existing = db.prepare('SELECT * FROM instances WHERE id=?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'not found' });
  const password = b.password ? b.password : existing.password;
  db.prepare('UPDATE instances SET name=?, url=?, username=?, password=? WHERE id=?')
    .run(b.name, b.url, b.username, password, req.params.id);
  const row = db.prepare('SELECT id, name, url, username FROM instances WHERE id=?').get(req.params.id);
  res.json(row);
});

router.delete('/:id', (req, res) => {
  db.prepare('UPDATE projects SET instance_id=NULL WHERE instance_id=?').run(req.params.id);
  db.prepare('DELETE FROM instances WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
