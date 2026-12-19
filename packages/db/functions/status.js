// 监控 / 排障：返回设备状态 + 最近事件 + 分任务汇总（方便排查 E1–E10 流程 bug）。
function handler() {
  const cols = (r) => {
    const { columns, rows } = r;
    return (rows || []).map((row) => Object.fromEntries(columns.map((c, i) => [typeof c === 'string' ? c : c.name, row[i]])));
  };

  const device = cols(atomhouse.query(`SELECT device_id, name, battery_pct, fw_state, led_color, plan_version, last_heartbeat FROM devices LIMIT 1`))[0] || null;
  const events = cols(atomhouse.query(`SELECT event_id, ts, fw_state, type, payload FROM events ORDER BY ts DESC LIMIT 20`));
  const subTasks = cols(atomhouse.query(`SELECT id, slot, seq, drug_id, status FROM sub_tasks WHERE task_date = '2026-12-18' ORDER BY slot, seq`));
  const statusCounts = {};
  for (const st of subTasks) statusCounts[st.status] = (statusCounts[st.status] || 0) + 1;
  const drugs = cols(atomhouse.query(`SELECT id, name, status, color_id, tier FROM drugs ORDER BY id`));
  const aiRuns = cols(atomhouse.query(`SELECT id, kind, validation_passed FROM ai_runs LIMIT 10`));

  return {
    ok: true,
    ts: new Date().toISOString(),
    device,
    sub_task_status: statusCounts,
    sub_tasks: subTasks,
    drugs,
    recent_events: events,
    ai_runs: aiRuns,
  };
}
