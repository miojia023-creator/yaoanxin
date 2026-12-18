// App「今天」页数据：4 时段分任务 + 现在卡 + 设备状态。
function handler(req) {
  const today = req.query?.date || '2026-12-18';
  const cols = (r) => {
    const { columns, rows } = r;
    return (rows || []).map((row) =>
      Object.fromEntries(columns.map((c, i) => [typeof c === 'string' ? c : c.name, row[i]])),
    );
  };
  const subTasks = cols(atomhouse.query(`SELECT * FROM sub_tasks WHERE task_date = '${today}' ORDER BY slot, seq`));
  const drugs = cols(atomhouse.query(`SELECT * FROM drugs WHERE status = 'active'`));
  const device = cols(atomhouse.query(`SELECT * FROM devices LIMIT 1`))[0] || null;

  const taken = subTasks.filter((t) => t.status === 'taken').length;
  const due = subTasks.length;
  return { ok: true, today, taken, due, sub_tasks: subTasks, drugs, device };
}
