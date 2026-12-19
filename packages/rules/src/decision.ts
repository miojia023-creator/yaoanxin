// 药安心 · 决策引擎（移植队友交接包 A1 约束排班 / A2 风险画像 / A3 异常干预，设计→可执行）。
// 安全边界：照护优先级是产品通知策略，不是临床评分；任何未审核维度输出 UNKNOWN。
import type { Drug, Patient, Tier } from '@yaoanxin/contracts';

// ---------- A1 · 约束排班 ----------
export const HARD_CONSTRAINTS = [
  '经审核且适用的剂量/频次',
  '时间间隔',
  '餐时',
  '特殊周期',
  '剂型',
  '相互作用',
] as const;

export const SOFT_CONSTRAINTS = [
  'UMS 早中晚睡前',
  '减少提醒次数',
  '尊重作息',
  '减少旧计划变动',
] as const;

// 排班失败语义：不可行 → UNRESOLVED_CONFLICT（列规则/来源/需核实对象）；缺失 → REVIEW_REQUIRED（不得默认早晨强制激活）
export type ScheduleFailure = 'UNRESOLVED_CONFLICT' | 'REVIEW_REQUIRED';

// ---------- A2 · 风险画像 ----------
export const RISK_DIMENSIONS = [
  'high_alert_attribute', // 高警示药属性
  'missed_dose_risk', // 漏服风险
  'duplicate_dose_risk', // 重复服用风险
  'time_sensitivity', // 时间敏感性
  'interaction_risk', // 相互作用风险
  'patient_individual_risk', // 患者个体风险
] as const;

export type RiskLevel = 'high' | 'medium' | 'low' | 'unknown';

export interface RiskField {
  dimension: string;
  level: RiskLevel;
  applicability: string;
  source_refs: string[];
  status: 'verified' | 'unreviewed' | 'unknown';
  limitations: string;
}

// 高警示药（演示集）：tier 1 且属高危类别（抗凝/磺脲类促泌剂）
const HIGH_ALERT_CLASSES = ['抗凝药', '磺脲类降糖药', '餐时降糖药'];

export function riskProfile(drug: Drug, _patient: Patient): RiskField[] {
  const isHighAlert = drug.tier === 1 && HIGH_ALERT_CLASSES.includes(drug.drugClass);
  return [
    {
      dimension: 'high_alert_attribute',
      level: isHighAlert ? 'high' : 'unknown',
      applicability: isHighAlert ? `${drug.drugClass} · 错误/漏服后果可能严重` : '未在演示高警示目录内',
      source_refs: ['A2 高警示目录（演示）'],
      status: 'unreviewed',
      limitations: '高警示属性不自动证明每次漏服都高风险；Beers/STOPP 不等于禁药。',
    },
    {
      dimension: 'missed_dose_risk',
      level: drug.tier === 1 ? 'high' : drug.tier === 2 ? 'medium' : 'low',
      applicability: `Tier ${drug.tier} 漏服通知策略`,
      source_refs: ['A3 阈值（演示参数，非补服依据）'],
      status: 'unreviewed',
      limitations: 'Tier 是产品通知优先级，不是临床风险评分。',
    },
    {
      dimension: 'duplicate_dose_risk',
      level: isHighAlert ? 'high' : 'unknown',
      applicability: '禁双倍补服',
      source_refs: ['G08 红线'],
      status: 'verified',
      limitations: '任何情况下不自动追加剂量。',
    },
    {
      dimension: 'time_sensitivity',
      level: 'unknown',
      applicability: '未审核',
      source_refs: [],
      status: 'unknown',
      limitations: '无证据不等于低风险。',
    },
    {
      dimension: 'interaction_risk',
      level: (drug.conflicts?.length ?? 0) > 0 ? 'high' : 'unknown',
      applicability: (drug.conflicts?.length ?? 0) > 0 ? `${drug.conflicts!.length} 处冲突` : '未评估',
      source_refs: ['A2 相互作用规则'],
      status: 'unreviewed',
      limitations: '冲突保留并送专业审核，不以多数来源投票。',
    },
    {
      dimension: 'patient_individual_risk',
      level: 'unknown',
      applicability: 'eGFR 48（慢性肾病 3a）',
      source_refs: ['A2 患者维度'],
      status: 'unknown',
      limitations: '个体风险需专业审核，演示仅标注。',
    },
  ];
}

// ---------- A3 · 异常干预 ----------
export interface AnomalyRule {
  fact: string;
  behavior: string;
}

export const ANOMALY_RULES: AnomalyRule[] = [
  { fact: 'NFC 正确且合法按钮确认', behavior: '更新交互确认记录，不声称吞服' },
  { fact: '错药标签', behavior: '固件拦截；记录事件；反复错误或特殊情况提醒家属' },
  { fact: '超时未确认', behavior: '标记 OVERDUE_UNKNOWN；提示核实，不自动要求再次服用' },
  { fact: '老人自报已服', behavior: '保存自报证据，与 NFC/按钮确认区分' },
  { fact: '老人明确自报漏服', behavior: '进入专业核实；不自主给补服时间/剂量' },
  { fact: '疑似重复服用/不良反应', behavior: '禁止自动追加提示，及时联系专业人员' },
  { fact: '离线/低电量/版本未同步', behavior: '设备异常与任务未知分别显示；不能认定漏服' },
];

// 告警去重键
export const ALERT_DEDUP_KEY = ['task_id', 'plan_version', 'reason', 'escalation_stage'] as const;

// 演示阈值（产品参数，非补服依据，压缩时间需独立命名空间）
export const DEMO_THRESHOLDS = {
  verifyPromptMin: 5, // 本地状态核实提示
  tier1EscalateMin: 15, // T1 升级
  tier2DigestMin: 30, // T2 汇总
  tier3: '仅日志',
} as const;

export function carePriorityOf(tier: Tier) {
  return tier === 1 ? 'TIER_1' : tier === 2 ? 'TIER_2' : 'TIER_3';
}
