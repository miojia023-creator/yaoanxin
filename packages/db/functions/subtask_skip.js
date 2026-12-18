// 远程跳过当前分任务（E5）：S6 → 下一分任务或 S0。
function handler(req) {
  const subTaskId = req.body?.sub_task_id || req.query?.sub_task_id;
  const row = atomhouse.query(`SELECT * FROM sub_tasks WHERE id = '${subTaskId}'`);
  if (!row.rows || !row.rows.length) return { ok: false, error: 'sub_task not found' };
  atomhouse.update('sub_tasks', { id: subTaskId }, { status: 'skipped', skipped_by: 'family' });
  atomhouse.insert('events', {
    event_id: 'ev_skip_' + subTaskId + '_' + Date.now(),
    device_id: 'YAX-P1-0381',
    ts: '2026-12-18T18:43:00',
    fw_state: 'S6_ESCALATE',
    type: 'settings_applied',
    payload: JSON.stringify({ sub_task_id: subTaskId, short: '远程跳过' }),
  });
  return { ok: true, sub_task_id: subTaskId };
}
