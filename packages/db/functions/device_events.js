// 安心胶囊事件上报：统一事件信封，按 event_id 去重，支持断网补传。
// 请求体：{ device_id, events: [{ event_id, ts, fw_state, type, payload }] }
function handler(req) {
  const deviceId = req.body?.device_id;
  const events = Array.isArray(req.body?.events) ? req.body.events : [req.body];
  const results = [];

  for (const ev of events) {
    if (!ev || !ev.event_id) continue;
    const existing = atomhouse.query(
      `SELECT event_id FROM events WHERE event_id = '${String(ev.event_id).replace(/'/g, '')}'`,
    );
    if ((existing.rows || []).length > 0) {
      atomhouse.log('dedup ' + ev.event_id);
      results.push({ event_id: ev.event_id, deduped: true });
      continue;
    }
    atomhouse.insert('events', {
      event_id: ev.event_id,
      device_id: deviceId || ev.device_id || '',
      ts: ev.ts || '',
      fw_state: ev.fw_state || '',
      type: ev.type || '',
      payload: JSON.stringify(ev.payload || {}),
    });

    const stId = ev.payload && ev.payload.sub_task_id;
    // 处理分任务状态流转
    if (ev.type === 'task_confirmed' && stId) {
      atomhouse.update('sub_tasks', { id: stId }, { status: 'taken', taken_at: (ev.ts || '').slice(11, 16) });
    } else if (ev.type === 'missed' && stId) {
      atomhouse.update('sub_tasks', { id: stId }, { status: 'missed' });
    } else if (ev.type === 'task_reminded' && stId) {
      atomhouse.update('sub_tasks', { id: stId }, { status: 'current', reminded_at: (ev.ts || '').slice(11, 16) });
    } else if (ev.type === 'low_battery') {
      atomhouse.update('devices', { device_id: deviceId }, { battery_pct: ev.payload.battery_pct ?? 16 });
    }
    atomhouse.log('processed ' + ev.event_id + ' type=' + (ev.type || ''));
    results.push({ event_id: ev.event_id, processed: true });
  }
  return { ok: true, results };
}
