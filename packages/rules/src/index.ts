// 药安心规则引擎（阶段 3 实现）。
// 职责：相互作用表、错峰规则、肾功能阈值、高危分级、确定性排班（冲突/时间/看护等级由这里决定）。
// 注意：规则引擎只给确定结论，大模型只写推理说明与措辞。
export const RULES_VERSION = '0.1.0';

// 阶段 3 将导出：
// - evaluateInteractions(drugs, patient): Interaction[]
// - scheduleDrug(drug, drugs, patient): AiScheduleResult
// - evaluateMissed(subTask, now): MissedEval
// - DRUG_RULES: 12 种演示药的人工整理规则（每条注明出处，经药师审核）
