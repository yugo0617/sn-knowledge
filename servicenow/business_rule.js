// ============================================================
// Business Rule 設定
// ------------------------------------------------------------
// Name    : SN Knowledge — Notify on Update Set Complete
// Table   : Update Set [sys_update_set]
// When    : after
// Insert  : false
// Update  : true
// Condition: current.state == 'complete' && previous.state != 'complete'
// ============================================================

(function executeRule(current, previous) {

  var WEBHOOK_URL = 'http://<あなたのPCのIPアドレス>:3000/webhook/update-set-complete';

  var body = {
    sys_id: current.sys_id.toString(),
    name:   current.name.toString(),
  };

  var request = new sn_ws.RESTMessageV2();
  request.setEndpoint(WEBHOOK_URL);
  request.setHttpMethod('POST');
  request.setRequestHeader('Content-Type', 'application/json');
  request.setRequestBody(JSON.stringify(body));

  try {
    var response = request.execute();
    gs.info('SN Knowledge webhook sent. Status: ' + response.getStatusCode());
  } catch (e) {
    gs.error('SN Knowledge webhook failed: ' + e.message);
  }

})(current, previous);
