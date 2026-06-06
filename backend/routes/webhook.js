const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { fetchUpdateSetXml } = require('../services/servicenow');
const { analyzeUpdateSet } = require('../services/openai');

const router = express.Router();

function resolveProject(requestProject) {
  // 1. Webhookボディに project が含まれていればそれを優先
  if (requestProject) return requestProject;

  // 2. .env の SN_INSTANCE URL とインスタンステーブルを照合してプロジェクトを取得
  const snUrl = (process.env.SN_INSTANCE || '').replace(/\/$/, '');
  if (!snUrl) return '';
  const row = db.prepare(`
    SELECT p.name FROM projects p
    JOIN instances i ON p.instance_id = i.id
    WHERE REPLACE(i.url, '/', '') LIKE ?
    LIMIT 1
  `).get(`%${snUrl.replace(/^https?:\/\//, '')}%`);
  return row?.name || '';
}

router.post('/update-set-complete', async (req, res) => {
  const { sys_id, name, project } = req.body;
  if (!sys_id) return res.status(400).json({ error: 'sys_id is required' });

  const existing = db.prepare('SELECT id FROM records WHERE sn_sys_id=?').get(sys_id);
  if (existing) return res.json({ ok: true, skipped: true, id: existing.id });

  try {
    const { name: setName, xml } = await fetchUpdateSetXml(sys_id);
    const analysis = await analyzeUpdateSet(xml, name || setName);

    const id = uuidv4();
    const today = new Date().toISOString().slice(0, 10);
    const resolvedProject = resolveProject(project);

    db.prepare(`
      INSERT INTO records
        (id,target_type,tables,view_name,screen_path,script_type,
         title,why,rejected,note,update_set,impact,date,status,sn_sys_id,project)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      id,
      analysis.targetType || 'logic',
      JSON.stringify(analysis.tables || []),
      analysis.viewName   || '',
      analysis.screenPath || '',
      analysis.scriptType || '',
      analysis.title      || setName,
      analysis.why        || '',
      JSON.stringify(analysis.rejected || []),
      '※ AI による自動生成ドラフトです。内容を確認・修正してください。',
      name || setName,
      analysis.impact || 'low',
      today,
      'draft',
      sys_id,
      resolvedProject
    );

    res.json({ ok: true, id });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 手動でXMLを貼り付けて解析するエンドポイント
router.post('/analyze-xml', async (req, res) => {
  const { xml, updateSetName } = req.body;
  if (!xml) return res.status(400).json({ error: 'xml is required' });

  try {
    const analysis = await analyzeUpdateSet(xml, updateSetName || 'manual');

    const id = uuidv4();
    const today = new Date().toISOString().slice(0, 10);
    db.prepare(`
      INSERT INTO records
        (id,target_type,tables,view_name,screen_path,script_type,
         title,why,rejected,note,update_set,impact,date,status)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      id,
      analysis.targetType || 'logic',
      JSON.stringify(analysis.tables || []),
      analysis.viewName   || '',
      analysis.screenPath || '',
      analysis.scriptType || '',
      analysis.title      || updateSetName,
      analysis.why        || '',
      JSON.stringify(analysis.rejected || []),
      '※ AI による自動生成ドラフトです。内容を確認・修正してください。',
      updateSetName || '',
      analysis.impact || 'low',
      today,
      'draft'
    );

    res.json({ ok: true, id, analysis });
  } catch (err) {
    console.error('Analyze error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
