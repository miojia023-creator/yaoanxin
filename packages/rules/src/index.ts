// 药安心 · 规则引擎（确定性结论的唯一来源）。
// 冲突、时间、看护等级由这里决定；大模型只写推理说明与措辞，输出必须过校验、失败回退这里的模板。
import {
  SLOTS,
  type AiScheduleResult,
  type Drug,
  type Interaction,
  type MissedEval,
  type Patient,
  type SlotId,
  type Tier,
} from '@yaoanxin/contracts';

export * from './demo.js';
export * from './safety.js';
export * from './decision.js';

// ---------- 高危分级（12 种演示药） ----------
export const TIER: Record<string, Tier> = {
  华法林钠片: 1,
  格列美脲片: 1,
  瑞格列奈片: 1,
  布洛芬缓释胶囊: 1,
  苯磺酸氨氯地平片: 2,
  二甲双胍缓释片: 2,
  阿托伐他汀钙片: 2,
  左甲状腺素钠片: 2,
  左氧氟沙星片: 2,
  硝苯地平控释片: 2,
  碳酸钙D3片: 3,
  维生素D3软胶囊: 3,
};

// ---------- 相互作用表（每条注明出处，演示版经人工整理） ----------
export interface InteractionRule {
  a: string;
  b: string; // 或 '肾功能下降'
  level: Interaction['level'];
  detail: string;
  ai: string;
}

export const INTERACTIONS: InteractionRule[] = [
  { a: '华法林钠片', b: '布洛芬缓释胶囊', level: '高风险', detail: '两种药一起吃，胃出血、皮下出血的风险明显升高。', ai: '暂缓加入计划；安心胶囊扫到这盒药时会说「先别吃，问问医生」。' },
  { a: '华法林钠片', b: '左氧氟沙星片', level: '高风险', detail: '抗凝作用变强，INR 可能升高，容易牙龈出血、皮下瘀青、黑便。', ai: '疗程内华法林升为重点看护，漏服 15 分钟就通知；提醒 12-22 前复查 INR；已写进给医生的问题。' },
  { a: '格列美脲片', b: '左氧氟沙星片', level: '高风险', detail: '这类抗生素会让血糖忽高忽低，高龄合用磺脲类降糖药容易严重低血糖。', ai: '放在白天吃方便观察；疗程内每天 07:00、17:30 提醒测血糖。' },
  { a: '格列美脲片', b: '瑞格列奈片', level: '高风险', detail: '都会促进胰岛素分泌，高龄一起用容易严重低血糖。', ai: '标为高危；不吃饭这顿就不吃；请医生确认是否替换格列美脲。' },
  { a: '苯磺酸氨氯地平片', b: '布洛芬缓释胶囊', level: '中风险', detail: '布洛芬会让降压药效果变弱，血压可能升高。', ai: '如果医生同意使用，会在报告里提醒观察血压。' },
  { a: '苯磺酸氨氯地平片', b: '硝苯地平控释片', level: '需确认', detail: '同属钙通道阻滞剂，一起吃可能血压过低、头晕。', ai: '已标记，请医生确认是不是用来替换氨氯地平。' },
  { a: '碳酸钙D3片', b: '左氧氟沙星片', level: '已解决', detail: '钙会和它结合，一起吃药效会变差。', ai: '左氧氟沙星 07:30，钙片 12:30，隔开 5 小时。' },
  { a: '碳酸钙D3片', b: '维生素D3软胶囊', level: '已解决', detail: '维生素 D 帮助钙吸收，一起吃更好。', ai: '放在一起，中午 12:30。' },
];

export const KIDNEY_RULES: { drug: string; level: Interaction['level']; detail: string; ai: string }[] = [
  { drug: '布洛芬缓释胶囊', level: '高风险', detail: '这类止痛药会让本来就弱的肾功能变差。', ai: '已整理成问题，请医生评估有没有更合适的止痛办法。' },
  { drug: '左氧氟沙星片', level: '需确认', detail: '说明书建议肾功能中度下降时首剂后减量，处方是每天 0.5g。', ai: 'AI 不擅自改剂量，已整理成问题，请开药医生确认。' },
  { drug: '瑞格列奈片', level: '需确认', detail: '肾功能下降时低血糖风险更高。', ai: '已写进给医生的问题。' },
];

// ---------- 错峰规则 ----------
export const SPACING: { drug: string; rule: string }[] = [
  { drug: '左甲状腺素钠片', rule: '优甲乐空腹单独吃，和早餐药隔 45 分钟、和钙片隔 5 小时以上' },
  { drug: '碳酸钙D3片', rule: '钙片避开优甲乐 ≥4h、避开喹诺酮 ≥2h' },
];

// ---------- 短名（用于冲突对文案） ----------
const SHORT: Record<string, string> = {
  华法林钠片: '华法林',
  布洛芬缓释胶囊: '布洛芬',
  左氧氟沙星片: '左氧氟沙星',
  苯磺酸氨氯地平片: '氨氯地平',
  硝苯地平控释片: '硝苯地平',
  碳酸钙D3片: '碳酸钙D3',
  维生素D3软胶囊: '维D3',
  格列美脲片: '格列美脲',
  瑞格列奈片: '瑞格列奈',
  左甲状腺素钠片: '优甲乐',
  二甲双胍缓释片: '二甲双胍',
  阿托伐他汀钙片: '阿托伐他汀',
};

// ---------- 排班（确定性） ----------
// 频率 → 时段
const FREQ_SLOTS: Record<string, SlotId[]> = {
  qd_m: ['morning'],
  bid: ['morning', 'evening'],
  tid: ['morning', 'noon', 'evening'],
  qd_n: ['noon'],
  qn: ['bedtime'],
};

export function scheduleDrug(
  drugName: string,
  spec: string,
  freq: string,
  dose: number,
  currentDrugs: Drug[],
  patient: Patient,
  opts?: { course?: { days: number; start: string; end: string }; barcode?: string },
): AiScheduleResult {
  void spec; void dose; // 保留在契约签名中（AiProvider 入参），本函数用 freq 定时段、剂量不改
  const tier = TIER[drugName] ?? 2;
  const currentNames = currentDrugs.map((d) => d.name);

  // 相互作用（药品对 + 肾功能）
  const short = (n: string) => SHORT[n] ?? n;
  const interactions: Interaction[] = INTERACTIONS.filter(
    (r) =>
      (r.a === drugName && currentNames.includes(r.b)) ||
      (r.b === drugName && currentNames.includes(r.a)),
  ).map((r) => {
    const pair = `${short(r.a)} + ${short(r.b)}`;
    return { level: r.level, pair, detail: r.detail, ai: r.ai };
  });

  if (patient.eGFR < 60) {
    const k = KIDNEY_RULES.find((x) => x.drug === drugName);
    if (k) interactions.push({ level: k.level, pair: '肾功能下降（eGFR 48）', detail: k.detail, ai: k.ai });
  }

  // 时段合并
  const slotIds = FREQ_SLOTS[freq] ?? ['morning'];
  const schedule = slotIds.map((slot) => ({ slot, time: SLOTS.find((s) => s.id === slot)!.def }));

  // 看护计划（喹诺酮疗程触发）
  const carePlan =
    opts?.course && tier !== 3
      ? {
          days: opts.course.days,
          notifyMin: 15 as const,
          extraChecks: ['每天 07:00、17:30 测血糖', '12-22 前复查一次 INR'],
        }
      : undefined;

  const spacingRules = SPACING.filter((s) => currentNames.some((n) => n === '碳酸钙D3片') || drugName === s.drug).map((s) => s.rule);

  const todo = [];
  if (interactions.some((i) => i.level === '需确认')) todo.push({ title: '问开药医生 3 个问题', detail: '知不知道在吃华法林？按肾功能要不要减量？降糖药要不要临时调整？', action: 'doctor_note' as const });
  if (interactions.some((i) => i.level === '高风险')) todo.push({ title: '12-22 前复查一次 INR', detail: '抗生素会让华法林作用变强，凝血指标可能升高。', action: 'inr_reminder' as const });

  return {
    drugId: '',
    schedule,
    tier,
    tierReason: tier === 1 ? '高危药' : tier === 2 ? '常规慢病药' : '低危 / 营养补充',
    colorId: 'brown',
    skippedColors: [],
    interactions,
    todo,
    carePlan,
    spacingRules,
    reasoningSteps: [],
    naiveTimes: slotIds.length,
    mergedSlots: slotIds.length,
  };
}

// ---------- 漏服评估（确定性） ----------
export function evaluateMissed(drug: Drug, overdueMin: number, nowTime: string): MissedEval {
  const past = nowTime >= '22:00';
  const canMakeUp = !past;
  return {
    subTaskId: '',
    drugId: drug.id,
    tier: drug.tier,
    overdueMin,
    windowEnd: '22:00',
    canMakeUp,
    headline: past ? '已过安全时间：今晚不要补吃，等明晚' : '还来得及：今晚 10 点前可以补吃 1 片',
    advice: past ? '明晚 18:00 照常吃 1 片。安心胶囊已提示不要补吃。' : '先打个电话，提醒扫红色贴纸的药、吃 1 片。',
    redline: 'no_double_dose',
    notify: drug.tier === 1 ? 'push_high' : drug.tier === 2 ? 'evening_digest' : 'silent',
    actions: drug.tier === 1 ? ['call', 'skip', 'snooze'] : [],
    disclaimer: '仅供参考，请遵医嘱',
  };
}
