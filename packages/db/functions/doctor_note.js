// 给医生的说明：AI 只整理事实与问题，不修改剂量、不替代医生判断。
function handler(req) {
  const kind = req.body?.kind || req.query?.kind || 'generic';
  const drugId = req.body?.drug_id || '';
  const head = '患者：王秀兰，女，78 岁\n诊断：房颤、2 型糖尿病、高血压、甲减、骨质疏松、慢性肾病 3a 期（eGFR 48）\n长期用药：华法林钠片 3mg 每晚（最近 INR 2.4，12-05）；格列美脲片 2mg 早；二甲双胍缓释片 0.5g 早晚；氨氯地平 5mg 早；阿托伐他汀 20mg 睡前；左甲状腺素钠片 50μg 早空腹；碳酸钙D3 600mg 午\n';

  let body = '';
  if (kind === 'levo') {
    body = '新开药：左氧氟沙星片 0.5g 每日 1 次 × 7 天（12-18 社区卫生服务中心，尿路感染）\n\n想请您确认：\n1. 是否知道患者在服华法林？疗程内是否需要加测 INR？\n2. 按 eGFR 48，左氧氟沙星剂量是否需要调整？\n3. 合用格列美脲有低血糖风险，降糖药是否需要临时调整？\n\n已做的安排：左氧氟沙星早 07:30 服用，与钙片间隔 5 小时；疗程内每天 07:00、17:30 测血糖。';
  } else if (kind === 'ibu') {
    body = '情况：膝盖疼，自行购买布洛芬缓释胶囊 0.3g，尚未服用\n\n想请您确认：\n1. 正在服华法林，能否使用布洛芬？胃出血风险如何评估？\n2. 肾功能下降，是否有更合适的止痛方案？\n\n当前处理：已暂缓加入服药计划，安心胶囊扫到该药会提醒先别吃。';
  } else {
    const drugRow = atomhouse.query(`SELECT name, spec, conflicts FROM drugs WHERE id = '${drugId}'`);
    const d = (drugRow.rows && drugRow.rows[0]) || [];
    const conflicts = d[2] ? JSON.parse(d[2]).filter((c) => c.level !== '已解决').map((c, i) => (i + 1) + '. ' + c.pair + '：' + c.detail).join('\n') : '暂无冲突';
    body = '新增药物：' + (d[0] || '') + ' ' + (d[1] || '') + '\n\nAI 发现以下情况，请确认：\n' + conflicts;
  }
  return { ok: true, text: head + body + '\n（药安心 AI 整理，仅供参考）' };
}
