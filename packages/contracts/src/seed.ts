// 药安心 · 类型化种子（王秀兰演示病例）。
// 原样取自原型 data/mock-data.json（YAX 常量），按 packages/contracts 的契约类型归一化。
// 同时供：阶段 1 界面（Mock 数据）、阶段 0/2 Atomhouse seed。

import type {
  BarcodeEntry,
  DeviceEvent,
  DeviceSettings,
  DeviceStatus,
  Drug,
  LogEntry,
  Patient,
  Schedule,
  SubTask,
} from './schema.js';

export const DEMO = {
  today: '2026-12-18',
  now: '18:42',
  pastWindowNow: '22:10',
} as const;

export const patient: Patient = {
  id: 'p_wang',
  name: '王秀兰',
  sex: '女',
  age: 78,
  conditions: ['房颤', '2 型糖尿病', '高血压', '甲减', '骨质疏松', '慢性肾病 3a 期'],
  eGFR: 48,
  latestINR: { value: 2.4, date: '2026-12-05' },
  callName: '妈妈',
};

const base = (
  id: string,
  name: string,
  short: string,
  spec: string,
  colorId: Drug['colorId'],
  tier: Drug['tier'],
  drugClass: string,
  dose: Drug['dose'],
  slots: Record<string, string>,
  since: string,
  adh: number | null,
  extra: Partial<Drug> = {},
): Drug => ({
  id,
  name,
  short,
  spec,
  colorId,
  tier,
  drugClass,
  dose,
  schedule: (Object.keys(slots) as Array<keyof typeof slots>).map((slot) => ({
    slot: slot as Drug['schedule'][number]['slot'],
    time: slots[slot]!,
  })),
  source: 'app_barcode',
  needsReview: false,
  status: 'active',
  since,
  adh,
  ...extra,
});

export const drugs: Drug[] = [
  base('d_warf', '华法林钠片', '华法林', '3mg', 'red', 1, '抗凝药', 1, { evening: '18:00' }, '2026-09-02', 96),
  base('d_thy', '左甲状腺素钠片', '优甲乐', '50μg', 'pink', 2, '甲状腺激素', 1, { morning: '06:45' }, '2026-10-10', 97),
  base('d_glim', '格列美脲片', '格列美脲', '2mg', 'green', 1, '磺脲类降糖药', 1, { morning: '07:30' }, '2026-06-15', 98),
  base('d_amlo', '苯磺酸氨氯地平片', '氨氯地平', '5mg', 'blue', 2, '降压药', 1, { morning: '07:30' }, '2025-11-03', 97),
  base('d_met', '二甲双胍缓释片', '二甲双胍', '0.5g', 'yellow', 2, '降糖药', 1, { morning: '07:30', evening: '18:00' }, '2026-06-15', 95),
  base('d_ator', '阿托伐他汀钙片', '他汀', '20mg', 'purple', 2, '调脂药', 1, { bedtime: '21:30' }, '2026-03-20', 93),
  base('d_ca', '碳酸钙D3片', '钙D3', '600mg', 'orange', 3, '营养补充', 1, { noon: '12:30' }, '2026-08-01', 81),
  base('d_ibu', '布洛芬缓释胶囊', '布洛芬', '0.3g', 'brown', 1, '非甾体止痛药', 1, { morning: '07:30', evening: '18:00' }, '2026-12-18', null, {
    source: 'device_barcode',
    needsReview: true,
    blocked: true,
    label: '一次 1 粒，一日 2 次，止痛不超过 5 天',
    suggest: '早 07:30、晚 18:00，每次 1 粒',
    scannedAt: '今天 16:20',
    conflicts: [
      {
        level: '高风险',
        pair: '华法林 + 布洛芬',
        detail: '两种药一起吃，胃出血、皮下出血的风险明显升高。',
        ai: '暂缓加入计划；安心胶囊扫到这盒药时会说「先别吃，问问医生」。',
      },
      {
        level: '高风险',
        pair: '肾功能下降（eGFR 48）',
        detail: '这类止痛药会让本来就弱的肾功能变差。',
        ai: '已整理成问题，请医生评估有没有更合适的止痛办法。',
      },
      {
        level: '中风险',
        pair: '氨氯地平 + 布洛芬',
        detail: '布洛芬会让降压药效果变弱，血压可能升高。',
        ai: '如果医生同意使用，会在报告里提醒观察血压。',
      },
    ],
  }),
];

export const stoppedDrugs: Drug[] = [
  base('d_mecob', '甲钴胺片', '甲钴胺', '0.5mg', 'cyan', 3, '营养补充', 1, {}, '2026-10-01', null, {
    status: 'stopped',
    stoppedAt: '12-16',
    colorCooldownUntil: '12-30',
  }),
];

export const allDrugs: Drug[] = [...drugs, ...stoppedDrugs];

export const deviceSettings: DeviceSettings = {
  userMode: 'family',
  callName: '妈妈',
  voice: 'preset1',
  voiceText: '妈妈，到时间吃药啦。',
  volume: 'mid',
  remindMin: 3,
  repeatMin: 5,
  notifyMin: 30,
  fontScale: 1,
};

export const device: DeviceStatus = {
  deviceId: 'YAX-P1-0381',
  name: '客厅的安心胶囊',
  online: true,
  batteryPct: 82,
  charging: false,
  etaDays: 9,
  fwState: 'S3_TASK_WAIT_NFC',
  ledColor: 'yellow',
  currentSubTaskId: 'st_20261218_evening_2',
  planVersion: 12,
  settings: deviceSettings,
  firmware: '0.9.3',
  lastHeartbeat: '18:41',
};

// 由在用药推导 schedule（一药一时段一行）
export const schedules: Schedule[] = drugs
  .filter((d) => d.status !== 'stopped')
  .flatMap((d) =>
    d.schedule.map((s) => ({
      drugId: d.id,
      slot: s.slot,
      time: s.time,
      startDate: d.since,
      endDate: d.course ? d.course.end : undefined,
    })),
  );

// 今天（12-18）的 8 个分任务，对应「正常已服」基线：5/8 已服。
export const subTasks: SubTask[] = [
  { id: 'st_20261218_morning_1', date: '2026-12-18', slot: 'morning', order: 1, drugId: 'd_thy', dose: 1, plannedAt: '06:45', status: 'taken', takenAt: '06:48' },
  { id: 'st_20261218_morning_2', date: '2026-12-18', slot: 'morning', order: 2, drugId: 'd_glim', dose: 1, plannedAt: '07:30', status: 'taken', takenAt: '07:34' },
  { id: 'st_20261218_morning_3', date: '2026-12-18', slot: 'morning', order: 3, drugId: 'd_amlo', dose: 1, plannedAt: '07:30', status: 'taken', takenAt: '07:36' },
  { id: 'st_20261218_morning_4', date: '2026-12-18', slot: 'morning', order: 4, drugId: 'd_met', dose: 1, plannedAt: '07:30', status: 'taken', takenAt: '07:38' },
  { id: 'st_20261218_noon_1', date: '2026-12-18', slot: 'noon', order: 1, drugId: 'd_ca', dose: 1, plannedAt: '12:30', status: 'missed' },
  { id: 'st_20261218_evening_1', date: '2026-12-18', slot: 'evening', order: 1, drugId: 'd_warf', dose: 1, plannedAt: '18:00', status: 'taken', takenAt: '18:07' },
  { id: 'st_20261218_evening_2', date: '2026-12-18', slot: 'evening', order: 2, drugId: 'd_met', dose: 1, plannedAt: '18:00', status: 'current' },
  { id: 'st_20261218_bedtime_1', date: '2026-12-18', slot: 'bedtime', order: 1, drugId: 'd_ator', dose: 1, plannedAt: '21:30', status: 'pending' },
];

// 服药记录（展示形态，取自 YAX.LOGS）
export const logs: LogEntry[] = [
  { at: '12-18 16:20', drug: '布洛芬缓释胶囊', colorId: 'brown', type: 'blocked', ev: 'AI 拦截', short: '安心胶囊扫码添加，和华法林、肾功能冲突，建议先别吃', src: '安心胶囊 S1 + AI', source: 'ai' },
  { at: '12-18 13:00', drug: '碳酸钙D3片', colorId: 'orange', type: 'missed', ev: '漏服', short: '低危，只记录不打扰', detail: '12:30 应服，30 分钟无响应 · Tier 3 静默记录', src: '安心胶囊 S6', source: 'device' },
  { at: '12-18 07:38', drug: '二甲双胍缓释片', colorId: 'yellow', type: 'taken', ev: '已服', short: '早 · 1 片', detail: 'NFC 核销 + 按键确认', src: '安心胶囊 S4', source: 'device' },
  { at: '12-18 07:36', drug: '苯磺酸氨氯地平片', colorId: 'blue', type: 'taken', ev: '已服', short: '早 · 1 片', detail: 'NFC 核销 + 按键确认', src: '安心胶囊 S4', source: 'device' },
  { at: '12-18 07:35', drug: '苯磺酸氨氯地平片', colorId: 'blue', type: 'blocked', ev: '拦截', short: '先扫错了蓝色盒，已提醒先吃绿色', detail: '语音提示「现在先吃绿色」', src: '安心胶囊 S5', source: 'device' },
  { at: '12-18 07:34', drug: '格列美脲片', colorId: 'green', type: 'taken', ev: '已服', short: '早 · 1 片', detail: '第 1 步', src: '安心胶囊 S4', source: 'device' },
  { at: '12-18 06:48', drug: '左甲状腺素钠片', colorId: 'pink', type: 'taken', ev: '已服', short: '早 06:45 · 空腹 1 片', src: '安心胶囊 S4', source: 'device' },
  { at: '12-17 21:36', drug: '阿托伐他汀钙片', colorId: 'purple', type: 'taken', ev: '已服', short: '睡前 · 1 片', src: '安心胶囊 S4', source: 'device' },
  { at: '12-17 18:09', drug: '华法林钠片', colorId: 'red', type: 'taken', ev: '已服', short: '晚 · 1 片', src: '安心胶囊 S4', source: 'device' },
  { at: '12-16 08:02', drug: '甲钴胺片', colorId: 'cyan', type: 'stopped', ev: '停药', short: '医生停药，青色贴纸已失效', detail: '色号冷却至 12-30', src: 'App', source: 'app' },
];

// 依从率 14 天柱图（YAX.TREND）
export const trend: number[] = [100, 100, 93, 100, 86, 100, 100, 93, 100, 79, 100, 100, 93];

// 安心胶囊原始事件（从 logs 推导，event_id 唯一，用于 event_id 去重演示）
const EVENT_TYPE_BY_LOG: Record<string, DeviceEvent['type']> = {
  taken: 'task_confirmed',
  blocked: 'wrong_drug_blocked',
  missed: 'missed',
  stopped: 'settings_applied',
};

export const deviceEvents: DeviceEvent[] = logs
  .filter((l) => EVENT_TYPE_BY_LOG[l.type] && l.at)
  .map((l, i) => {
    const type = EVENT_TYPE_BY_LOG[l.type]!;
    return {
      event_id: `ev_${type}_${String(i + 1).padStart(3, '0')}`,
      device_id: device.deviceId,
      ts: `2026-${l.at.replace(' ', 'T')}:00`,
      fw_state: type === 'task_confirmed' ? 'S4_TASK_WAIT_CONFIRM' : type === 'missed' ? 'S6_ESCALATE' : 'S5_VERIFY_ERR',
      type,
      payload: { drug_id: l.drugId ?? null, drug: l.drug, short: l.short },
    };
  });

// 条码库（12 种药知识来源之一；阶段 3 由 rules 产出发行，这里作为 seed 夹具）
export const barcodes: BarcodeEntry[] = [
  {
    code: '6967890123456',
    name: '左氧氟沙星片',
    short: '左氧',
    spec: '0.5g',
    specFull: '0.5g × 7 片 · 社区卫生服务中心开具（尿路感染）',
    label: '一日 1 次，每次 0.5g，连吃 7 天',
    dose: 1,
    freq: 'qd_m',
    tier: 2,
    cls: '喹诺酮类抗生素',
    warn: true,
    severe: true,
    course: { days: 7, start: '12-19', end: '12-25' },
    noteKind: 'levo',
    note: '老人吃这类抗生素偶尔会伤到肌腱，如果脚后跟、小腿疼，请停药并联系医生。',
    before: '照说明书：哪顿都行，可能和钙片撞在一起',
    after: '早 07:30 吃，离钙片 5 小时；7 天后自动移出',
    ai: [
      ['读懂处方', '左氧氟沙星 0.5g，每天 1 次，连吃 7 天（12-19 至 12-25），社区医院开的，治尿路感染'],
      ['核对身体情况', '78 岁，肾功能中度下降（eGFR 48）：说明书建议首剂后减量 → 剂量需要医生确认'],
      ['发现冲突 ①', '和华法林一起用：抗凝作用变强，INR 可能升高，容易出血（高风险）'],
      ['发现冲突 ②', '和格列美脲一起用：高龄容易出现严重低血糖（高风险）'],
      ['发现冲突 ③', '钙片会让它吸收变差，两者至少隔开 2 小时 → 可以靠排时间解决'],
      ['安排时间', '放在早 07:30 随早餐药吃：离 12:30 的钙片 5 小时；白天吃，有低血糖反应家人看得到'],
      ['加强看护', '疗程内华法林、格列美脲漏服 15 分钟就通知你；每天早晚加测血糖；12-22 前提醒复查 INR；12-25 后自动移出计划'],
    ],
    conflicts: [
      { level: '高风险', pair: '华法林 + 左氧氟沙星', detail: '抗凝作用变强，INR 可能升高，容易牙龈出血、皮下瘀青、黑便。', ai: '疗程内华法林升为重点看护，漏服 15 分钟就通知；提醒 12-22 前复查 INR；已写进给医生的问题。' },
      { level: '高风险', pair: '格列美脲 + 左氧氟沙星', detail: '这类抗生素会让血糖忽高忽低，高龄合用磺脲类降糖药容易严重低血糖。', ai: '放在白天吃方便观察；疗程内每天 07:00、17:30 提醒测血糖。' },
      { level: '需确认', pair: '肾功能下降（eGFR 48）', detail: '说明书建议肾功能中度下降时首剂后减量，处方是每天 0.5g。', ai: 'AI 不擅自改剂量，已整理成问题，请开药医生确认。' },
      { level: '已解决', pair: '碳酸钙D3 + 左氧氟沙星', detail: '钙会和它结合，一起吃药效会变差。', ai: '左氧氟沙星 07:30，钙片 12:30，隔开 5 小时。' },
    ],
    todo: [
      { t: '问开药医生 3 个问题', d: '知不知道在吃华法林？按肾功能要不要减量？降糖药要不要临时调整？', btn: '生成给医生的说明', act: 'note' },
      { t: '12-22 前复查一次 INR', d: '抗生素会让华法林作用变强，凝血指标可能升高。', btn: '加入提醒', act: 'inr' },
      { t: '疗程内每天测 2 次血糖', d: '已自动加到 07:00 和 17:30，安心胶囊会一起提醒。', btn: '', act: '' },
      { t: '留意出血和低血糖', d: '牙龈出血、黑便、皮下瘀青，或心慌、出冷汗、手抖，马上联系医生。', btn: '', act: '' },
    ],
  },
  {
    code: '6923456789012',
    name: '硝苯地平控释片',
    short: '硝苯地平',
    spec: '30mg',
    specFull: '30mg × 7 片',
    label: '一日 1 次，每次 30mg',
    dose: 1,
    freq: 'qd_m',
    tier: 2,
    cls: '降压药',
    warn: true,
    note: '它和氨氯地平是同一类降压药。请问医生是不是用来替换氨氯地平，避免重复降压。',
    before: '单独设 1 个提醒',
    after: '并入早 07:30，不新增提醒',
    conflicts: [
      { level: '需确认', pair: '氨氯地平 + 硝苯地平', detail: '同属钙通道阻滞剂，一起吃可能血压过低、头晕。', ai: '已标记，请医生确认是不是用来替换氨氯地平。' },
      { level: '已解决', pair: '早餐药', detail: '不需要空腹，可以和早餐药一起吃。', ai: '并入早 07:30，不新增提醒。' },
    ],
    todo: [{ t: '问医生是不是替换氨氯地平', d: '两种同类降压药一起吃可能血压过低。', btn: '生成给医生的说明', act: 'note' }],
    ai: [
      ['读懂说明书', '每天 1 次，早上吃，不需要空腹'],
      ['对照现有计划', '早上 07:30 已有格列美脲、氨氯地平、二甲双胍'],
      ['检查互斥', '和氨氯地平同属钙通道阻滞剂，可能重复降压 → 已标记，请医生确认'],
      ['合并时段', '并入早 07:30 一起吃，同一次提醒里排在最后'],
    ],
  },
  {
    code: '6934567890123',
    name: '瑞格列奈片',
    short: '瑞格列奈',
    spec: '1mg',
    specFull: '1mg × 30 片',
    label: '餐前 15 分钟内服用，一日 3 次',
    dose: 1,
    freq: 'tid',
    tier: 1,
    cls: '餐时降糖药',
    warn: true,
    note: '高危药：和格列美脲一起吃容易低血糖。不吃饭就不吃这顿，漏了也不补。',
    before: '每天另记 3 个饭前时间',
    after: '并入早、中、晚 3 个已有时段',
    conflicts: [
      { level: '高风险', pair: '格列美脲 + 瑞格列奈', detail: '都会促进胰岛素分泌，高龄一起用容易严重低血糖。', ai: '标为高危；不吃饭这顿就不吃；请医生确认是否替换格列美脲。' },
      { level: '需确认', pair: '肾功能下降（eGFR 48）', detail: '肾功能下降时低血糖风险更高。', ai: '已写进给医生的问题。' },
    ],
    todo: [{ t: '问医生是否替换格列美脲', d: '两种促泌剂一起用低血糖风险高。', btn: '生成给医生的说明', act: 'note' }],
    ai: [
      ['读懂说明书', '每天 3 次，每顿饭前 15 分钟内吃'],
      ['对照现有计划', '早 07:30、中 12:30、晚 18:00 正好是 3 顿饭'],
      ['检查互斥', '和格列美脲都会促进胰岛素分泌，一起用易低血糖 → 标为高危，请医生确认'],
      ['合并时段', '分别并入早、中、晚，每次第 1 个吃，饭前先吃它'],
    ],
  },
  {
    code: '6945678901234',
    name: '维生素D3软胶囊',
    short: '维D3',
    spec: '400IU',
    specFull: '400IU × 60 粒',
    label: '一日 1 次，每次 1 粒',
    dose: 1,
    freq: 'qd_n',
    tier: 3,
    cls: '营养补充',
    warn: false,
    note: '低危：漏吃不会打扰你，只记在报告里。',
    before: '单独设 1 个提醒',
    after: '并入中午 12:30，和钙片一起',
    conflicts: [
      { level: '已解决', pair: '碳酸钙D3 + 维D3', detail: '维生素 D 帮助钙吸收，一起吃更好。', ai: '放在一起，中午 12:30。' },
    ],
    todo: [],
    ai: [
      ['读懂说明书', '每天 1 次，饭后吃吸收更好'],
      ['对照现有计划', '中午 12:30 已有钙D3'],
      ['检查互斥', '维生素 D 帮助钙吸收，和钙一起吃更好；不影响其他药'],
      ['合并时段', '并入中午 12:30，和钙D3 一起吃'],
    ],
  },
];
