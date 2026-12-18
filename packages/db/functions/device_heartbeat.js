// 安心胶囊心跳：电量、fw_state、当前分任务。
function handler(req) {
  const b = req.body || {};
  const deviceId = b.device_id;
  atomhouse.update(
    'devices',
    { device_id: deviceId },
    {
      battery_pct: b.battery_pct,
      fw_state: b.fw_state || null,
      led_color: b.led_color || null,
      current_sub_task_id: b.current_sub_task_id || null,
      last_heartbeat: b.ts || null,
    },
  );
  return { ok: true, device_id: deviceId };
}
