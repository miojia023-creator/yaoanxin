// 同服时间轴（报告页）：按时段返回一起吃哪些药。
function handler() {
  const cols = (r) => {
    const { columns, rows } = r;
    return (rows || []).map((row) => Object.fromEntries(columns.map((c, i) => [typeof c === 'string' ? c : c.name, row[i]])));
  };
  const drugs = cols(atomhouse.query(`SELECT name, color_id, schedule FROM drugs WHERE status = 'active' AND needs_review = false`));
  const SLOT_LABEL = { morning: '早', noon: '中', evening: '晚', bedtime: '睡前' };
  const SLOT_DEF = { morning: '07:30', noon: '12:30', evening: '18:00', bedtime: '21:30' };
  const slots = ['morning', 'noon', 'evening', 'bedtime'].map((slot) => {
    const inSlot = drugs.filter((d) => (d.schedule || '').includes('"slot":"' + slot + '"'));
    return { slot, label: SLOT_LABEL[slot], time: SLOT_DEF[slot], count: inSlot.length, drug_names: inSlot.map((d) => d.name), colors: inSlot.map((d) => d.color_id) };
  });
  return { ok: true, slots };
}
