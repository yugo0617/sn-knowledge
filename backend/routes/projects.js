const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const registered = db.prepare(`
    SELECT p.id, p.name, p.instance_id,
           i.name AS instance_name, i.url AS instance_url,
           COUNT(r.id) AS record_count
    FROM projects p
    LEFT JOIN instances i ON p.instance_id = i.id
    LEFT JOIN records r ON r.project = p.name
    GROUP BY p.id
  `).all();

  const registeredNames = new Set(registered.map(p => p.name));

  const unregistered = db.prepare(`
    SELECT project AS name, COUNT(*) AS record_count
    FROM records
    WHERE project != '' AND project IS NOT NULL
    GROUP BY project
  `).all()
    .filter(p => !registeredNames.has(p.name))
    .map(p => ({ id: null, name: p.name, instance_id: null, instance_name: null, instance_url: null, record_count: p.record_count }));

  const all = [...registered, ...unregistered].sort((a, b) => a.name.localeCompare(b.name));
  res.json(all);
});

// プロジェクトにインスタンスを割り当て（upsert）
router.post('/assign', (req, res) => {
  const { name, instance_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const existing = db.prepare('SELECT * FROM projects WHERE name=?').get(name);
  if (existing) {
    db.prepare('UPDATE projects SET instance_id=? WHERE name=?').run(instance_id || null, name);
    res.json(db.prepare('SELECT * FROM projects WHERE name=?').get(name));
  } else {
    const id = uuidv4();
    db.prepare('INSERT INTO projects (id, name, instance_id) VALUES (?, ?, ?)').run(id, name, instance_id || null);
    res.status(201).json(db.prepare('SELECT * FROM projects WHERE id=?').get(id));
  }
});

module.exports = router;
