// 停药（E9）：药移入已停用，色号 14 天冷却，写日志。
function handler(req) {
  const drugId = req.body?.drug_id || req.query?.drug_id;
  const row = atomhouse.query(`SELECT * FROM drugs WHERE id = '${drugId}'`);
  if (!row.rows || !row.rows.length) return { ok: false, error: 'drug not found' };
  atomhouse.update('drugs', { id: drugId }, { status: 'stopped', stopped_at: '12-18', color_cooldown_until: '01-01' });
  atomhouse.insert('events', {
    event_id: 'ev_stop_' + drugId + '_' + Date.now(),
    device_id: 'YAX-P1-0381',
    ts: '2026-12-18T18:43:00',
    fw_state: 'S0_IDLE',
    type: 'settings_applied',
    payload: JSON.stringify({ drug_id: drugId, short: 'App 停药' }),
  });
  return { ok: true, drug_id: drugId };
}
