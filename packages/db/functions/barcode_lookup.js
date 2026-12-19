// 条码查药（App 扫码 / 安心胶囊扫码建档共用同一药品库）。
// 含：王秀兰演示 4 条 + 观众互动 5 大类真实药。
// 真实药条码以真药盒核对为准（队友 demoBarcodes.json 校正过）；另收录「相机可能误读」的码作为别名。
function handler(req) {
  const code = req.query?.code || req.body?.code;

  const BARCODES = {
    // ---- 王秀兰演示（12 药流程）----
    '6967890123456': { name: '左氧氟沙星片', short: '左氧', spec: '0.5g', specFull: '0.5g × 7 片 · 社区卫生服务中心开具（尿路感染）', label: '一日 1 次，每次 0.5g，连吃 7 天', dose: 1, freq: 'qd_m', tier: 2, cls: '喹诺酮类抗生素', warn: true, course: { days: 7, start: '12-19', end: '12-25' }, note: '老人吃这类抗生素偶尔会伤到肌腱，如果脚后跟、小腿疼，请停药并联系医生。' },
    '6923456789012': { name: '硝苯地平控释片', short: '硝苯地平', spec: '30mg', specFull: '30mg × 7 片', label: '一日 1 次，每次 30mg', dose: 1, freq: 'qd_m', tier: 2, cls: '降压药', warn: true, note: '它和氨氯地平是同一类降压药。请问医生是不是用来替换氨氯地平，避免重复降压。' },
    '6934567890123': { name: '瑞格列奈片', short: '瑞格列奈', spec: '1mg', specFull: '1mg × 30 片', label: '餐前 15 分钟内服用，一日 3 次', dose: 1, freq: 'tid', tier: 1, cls: '餐时降糖药', warn: true, note: '高危药：和格列美脲一起吃容易低血糖。不吃饭就不吃这顿，漏了也不补。' },
    '6945678901234': { name: '维生素D3软胶囊', short: '维D3', spec: '400IU', specFull: '400IU × 60 粒', label: '一日 1 次，每次 1 粒', dose: 1, freq: 'qd_n', tier: 3, cls: '营养补充', warn: false, note: '低危：漏吃不会打扰你，只记在报告里。' },

    // ---- 观众互动 5 大类真实药（条码已按真药盒校正）----
    '6902919200325': { name: '苯磺酸氨氯地平片', short: '氨氯地平', spec: '5mg × 21 片', specFull: '苯磺酸氨氯地平片（仁和/苯岱平）· 5mg × 21 片', label: '口服，每日 1 次（详见说明书或遵医嘱）', dose: 1, freq: 'qd_m', tier: 2, cls: '降压药', warn: false, category: 'antihypertensive', categoryName: '降压药', note: '晨起空腹服用，配合早晨血压高峰。' },
    '6927829602336': { name: '盐酸二甲双胍片', short: '二甲双胍', spec: '0.25g × 48 片', specFull: '盐酸二甲双胍片（北京京丰制药）· 0.25g × 48 片', label: '随餐/餐后口服（详见说明书或遵医嘱）', dose: 1, freq: 'qd_m', tier: 2, cls: '降糖药', warn: false, category: 'hypoglycemic', categoryName: '降糖药', note: '随餐或餐后服用，减少胃肠不适。' },
    '6924161603774': { name: '铝碳酸镁咀嚼片', short: '铝碳酸镁', spec: '20 片', specFull: '铝碳酸镁咀嚼片（达喜/Bayer）· 20 片', label: '咀嚼后服用（详见说明书或遵医嘱）', dose: 1, freq: 'qd_m', tier: 2, cls: '胃药（抗酸）', warn: false, category: 'antacid', categoryName: '胃药（抗酸）', note: '随餐嚼碎后服用；与铁剂间隔 ≥2 小时。' },
    '6921361200325': { name: '钙尔奇D 碳酸钙D3片', short: '钙尔奇D', spec: '72 片/瓶（钙 600mg + 维D3 125IU）', specFull: '钙尔奇D 碳酸钙D3片（Caltrate）· 72 片/瓶', label: '每日 1～2 片，随餐/餐后', dose: 1, freq: 'qd_n', tier: 3, cls: '钙片', warn: false, category: 'calcium', categoryName: '钙片', note: '随餐或餐后服用；与铁剂间隔 ≥2 小时。' },
    '6902641121017': { name: '琥珀酸亚铁片', short: '琥珀酸亚铁', spec: '0.1g × 20 片/瓶', specFull: '琥珀酸亚铁片（速力菲/京丰制药）· 0.1g × 20 片/瓶', label: '口服（详见说明书），用于缺铁性贫血', dose: 1, freq: 'qd_m', tier: 2, cls: '铁剂', warn: false, category: 'iron', categoryName: '铁剂', note: '两餐之间服用；与钙片、胃药间隔 ≥2 小时。' },

    // ---- 相机可能误读的码 → 指向正确条目 ----
    '6903919184455': { name: '苯磺酸氨氯地平片', short: '氨氯地平', spec: '5mg × 21 片', specFull: '苯磺酸氨氯地平片（仁和/苯岱平）· 5mg × 21 片', label: '口服，每日 1 次（详见说明书或遵医嘱）', dose: 1, freq: 'qd_m', tier: 2, cls: '降压药', warn: false, category: 'antihypertensive', categoryName: '降压药', note: '晨起空腹服用，配合早晨血压高峰。' },
    '6937829602556': { name: '盐酸二甲双胍片', short: '二甲双胍', spec: '0.25g × 48 片', specFull: '盐酸二甲双胍片（北京京丰制药）· 0.25g × 48 片', label: '随餐/餐后口服（详见说明书或遵医嘱）', dose: 1, freq: 'qd_m', tier: 2, cls: '降糖药', warn: false, category: 'hypoglycemic', categoryName: '降糖药', note: '随餐或餐后服用，减少胃肠不适。' },
    '6906841121017': { name: '琥珀酸亚铁片', short: '琥珀酸亚铁', spec: '0.1g × 20 片/瓶', specFull: '琥珀酸亚铁片（速力菲/京丰制药）· 0.1g × 20 片/瓶', label: '口服（详见说明书），用于缺铁性贫血', dose: 1, freq: 'qd_m', tier: 2, cls: '铁剂', warn: false, category: 'iron', categoryName: '铁剂', note: '两餐之间服用；与钙片、胃药间隔 ≥2 小时。' },
  };
  const hit = BARCODES[code];
  if (!hit) return { ok: false, error: 'barcode not found', code };
  return { ok: true, code, ...hit };
}
