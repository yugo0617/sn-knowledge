const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

function toRecord(row) {
  return {
    id:         row.id,
    targetType: row.target_type,
    tables:     JSON.parse(row.tables   || '[]'),
    viewName:   row.view_name   || '',
    screenPath: row.screen_path || '',
    scriptType: row.script_type || '',
    title:      row.title,
    why:        row.why,
    rejected:   JSON.parse(row.rejected || '[]'),
    note:       row.note        || '',
    updateSet:  row.update_set  || '',
    impact:     row.impact,
    date:       row.date        || '',
    status:     row.status,
    snSysId:    row.sn_sys_id   || null,
    project:    row.project     || '',
    archived:   row.archived    ? true : false,
  };
}

router.get('/', (req, res) => {
  const rows = db.prepare(
    'SELECT * FROM records ORDER BY date DESC, created_at DESC'
  ).all();
  res.json(rows.map(toRecord));
});

router.post('/', (req, res) => {
  const b = req.body;
  const id = b.id || uuidv4();
  db.prepare(`
    INSERT INTO records
      (id,target_type,tables,view_name,screen_path,script_type,
       title,why,rejected,note,update_set,impact,date,status,sn_sys_id,project)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    id, b.targetType||'logic',
    JSON.stringify(b.tables||[]),
    b.viewName||'', b.screenPath||'', b.scriptType||'',
    b.title, b.why,
    JSON.stringify(b.rejected||[]),
    b.note||'', b.updateSet||'',
    b.impact||'low',
    b.date||new Date().toISOString().slice(0,10),
    b.status||'confirmed',
    b.snSysId||null,
    b.project||''
  );
  const row = db.prepare('SELECT * FROM records WHERE id=?').get(id);
  res.status(201).json(toRecord(row));
});

router.put('/:id', (req, res) => {
  const b = req.body;
  db.prepare(`
    UPDATE records SET
      target_type=?,tables=?,view_name=?,screen_path=?,script_type=?,
      title=?,why=?,rejected=?,note=?,update_set=?,impact=?,date=?,status=?,
      project=?,archived=?,updated_at=datetime('now')
    WHERE id=?
  `).run(
    b.targetType||'logic',
    JSON.stringify(b.tables||[]),
    b.viewName||'', b.screenPath||'', b.scriptType||'',
    b.title, b.why,
    JSON.stringify(b.rejected||[]),
    b.note||'', b.updateSet||'',
    b.impact||'low',
    b.date||new Date().toISOString().slice(0,10),
    b.status||'confirmed',
    b.project||'',
    b.archived ? 1 : 0,
    req.params.id
  );
  const row = db.prepare('SELECT * FROM records WHERE id=?').get(req.params.id);
  res.json(toRecord(row));
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM records WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
