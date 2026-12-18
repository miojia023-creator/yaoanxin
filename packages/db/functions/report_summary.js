// 报告页数据：依从统计 + 服药记录 + 同服时间轴。
function handler(req) {
  const cols = (r) => {
    const { columns, rows } = r;
    return (rows || []).map((row) => Object.fromEntries(columns.map((c, i) => [typeof c === 'string' ? c : c.name, row[i]])));
  };
  const subTasks = cols(atomhouse.query(`SELECT * FROM sub_tasks WHERE task_date = '2026-12-18'`));
  const events = cols(atomhouse.query(`SELECT * FROM events ORDER BY ts DESC LIMIT 20`));
  const drugs = cols(atomhouse.query(`SELECT * FROM drugs`));
  const taken = subTasks.filter((t) => t.status === 'taken').length;
  const missed = subTasks.filter((t) => t.status === 'missed').length;
  const skipped = subTasks.filter((t) => t.status === 'skipped').length;
  const denom = taken + missed + skipped;
  const todayRate = denom ? Math.round((taken / denom) * 100) : 100;
  return { ok: true, overall: 94, todayRate, missedCount: 5 + missed, blockedCount: 3, logs: events, drugs, sub_tasks: subTasks };
}
