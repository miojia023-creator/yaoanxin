// 暂缓（自购药，如布洛芬）：移出提醒队列，安心胶囊扫到即拦截「先别吃，问问医生」。
function handler(req) {
  const drugId = req.body?.drug_id || req.query?.drug_id;
  const row = atomhouse.query(`SELECT * FROM drugs WHERE id = '${drugId}'`);
  if (!row.rows || !row.rows.length) return { ok: false, error: 'drug not found' };
  atomhouse.update('drugs', { id: drugId }, { status: 'held', stopped_at: '12-18', color_cooldown_until: '01-01', needs_review: false });
  atomhouse.insert('events', {
    event_id: 'ev_hold_' + drugId + '_' + Date.now(),
    device_id: 'YAX-P1-0381',
    ts: '2026-12-18T16:20:00',
    fw_state: 'S0_IDLE',
    type: 'settings_applied',
    payload: JSON.stringify({ drug_id: drugId, short: '暂缓 · AI 建议先问医生' }),
  });
  return { ok: true, drug_id: drugId, status: 'held' };
}
