// 条码查药（App 扫码 / 安心胶囊扫码建档共用同一药品库）。演示版硬编码 4 条种子条码。
function handler(req) {
  const code = req.query?.code || req.body?.code;
  const BARCODES = {
    '6967890123456': { name: '左氧氟沙星片', short: '左氧', spec: '0.5g', specFull: '0.5g × 7 片 · 社区卫生服务中心开具（尿路感染）', label: '一日 1 次，每次 0.5g，连吃 7 天', dose: 1, freq: 'qd_m', tier: 2, cls: '喹诺酮类抗生素', warn: true, course: { days: 7, start: '12-19', end: '12-25' }, note: '老人吃这类抗生素偶尔会伤到肌腱，如果脚后跟、小腿疼，请停药并联系医生。' },
    '6923456789012': { name: '硝苯地平控释片', short: '硝苯地平', spec: '30mg', specFull: '30mg × 7 片', label: '一日 1 次，每次 30mg', dose: 1, freq: 'qd_m', tier: 2, cls: '降压药', warn: true, note: '它和氨氯地平是同一类降压药。请问医生是不是用来替换氨氯地平，避免重复降压。' },
    '6934567890123': { name: '瑞格列奈片', short: '瑞格列奈', spec: '1mg', specFull: '1mg × 30 片', label: '餐前 15 分钟内服用，一日 3 次', dose: 1, freq: 'tid', tier: 1, cls: '餐时降糖药', warn: true, note: '高危药：和格列美脲一起吃容易低血糖。不吃饭就不吃这顿，漏了也不补。' },
    '6945678901234': { name: '维生素D3软胶囊', short: '维D3', spec: '400IU', specFull: '400IU × 60 粒', label: '一日 1 次，每次 1 粒', dose: 1, freq: 'qd_n', tier: 3, cls: '营养补充', warn: false, note: '低危：漏吃不会打扰你，只记在报告里。' },
  };
  const hit = BARCODES[code];
  if (!hit) return { ok: false, error: 'barcode not found', code };
  return { ok: true, code, ...hit };
}
