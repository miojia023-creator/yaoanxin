// 安心胶囊同步：拉取计划差量、设置、语音文件地址与待执行指令。
// 请求：GET /fn/device_sync?device_id=YAX-P1-0381&plan_version=12
function handler(req) {
  const deviceId = req.query?.device_id || req.body?.device_id;
  const today = '2026-12-18'; // 演示时钟

  const deviceRows = atomhouse.query(`SELECT * FROM devices WHERE device_id = '${deviceId}'`);
  const taskRows = atomhouse.query(
    `SELECT * FROM sub_tasks WHERE task_date = '${today}' ORDER BY slot, seq`,
  );
  const settingsRows = atomhouse.query(`SELECT * FROM device_settings WHERE device_id = '${deviceId}'`);
  const commandRows = atomhouse.query(`SELECT * FROM events WHERE type = 'settings_applied' ORDER BY ts DESC LIMIT 0`);

  const cols = (r) => {
    const { columns, rows } = r;
    return (rows || []).map((row) =>
      Object.fromEntries(columns.map((c, i) => [typeof c === 'string' ? c : c.name, row[i]])),
    );
  };

  return {
    ok: true,
    device_id: deviceId,
    plan_version: deviceRows.rows?.[0]?.plan_version ?? 12,
    settings: cols(settingsRows)[0] || null,
    sub_tasks: cols(taskRows),
    commands: cols(commandRows),
    voice_asset_url: null,
  };
}
