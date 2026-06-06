require('dotenv').config();

const SN_INSTANCE = process.env.SN_INSTANCE;
const AUTH = Buffer.from(`${process.env.SN_USER}:${process.env.SN_PASSWORD}`).toString('base64');

const headers = {
  'Authorization': `Basic ${AUTH}`,
  'Accept': 'application/json',
  'Content-Type': 'application/json',
};

async function fetchUpdateSetXml(sysId) {
  const fetch = (await import('node-fetch')).default;

  // Update Set のメタ情報を取得
  const metaRes = await fetch(
    `${SN_INSTANCE}/api/now/table/sys_update_set/${sysId}?sysparm_fields=name,state,description`,
    { headers }
  );
  if (!metaRes.ok) throw new Error(`SN meta fetch failed: ${metaRes.status}`);
  const meta = (await metaRes.json()).result;

  // Update Set に含まれる変更 XML を取得（最大50件）
  const xmlRes = await fetch(
    `${SN_INSTANCE}/api/now/table/sys_update_xml?sysparm_query=update_set=${sysId}&sysparm_fields=name,type,payload&sysparm_limit=50`,
    { headers }
  );
  if (!xmlRes.ok) throw new Error(`SN XML fetch failed: ${xmlRes.status}`);
  const xmlRecords = (await xmlRes.json()).result;

  // payload を結合して返す
  const combinedXml = xmlRecords
    .map(r => `<!-- ${r.type}: ${r.name} -->\n${r.payload || ''}`)
    .join('\n\n');

  return { name: meta.name, xml: combinedXml };
}

module.exports = { fetchUpdateSetXml };
