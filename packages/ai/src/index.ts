// 药安心 · AI 模块：把大模型调用封装在一个接口后面（供应商可替换，默认由 AI 模块同学最终决定）。
// 边界：规则引擎决定冲突/时间/看护等级；大模型只写推理说明与措辞，输出必须过校验，不通过回退规则模板。
import type { AiScheduleResult, MissedEval, ReasoningStep } from '@yaoanxin/contracts';
import { evaluateMissed as rulesMissed, scheduleDrug as rulesSchedule } from '@yaoanxin/rules';

export interface AiProvider {
  scheduleReasoning(input: {
    drugName: string;
    spec: string;
    freq: string;
    dose: number;
    currentDrugs: Parameters<typeof rulesSchedule>[4];
    patient: Parameters<typeof rulesSchedule>[5];
    opts?: Parameters<typeof rulesSchedule>[6];
  }): Promise<AiScheduleResult>;
  missedEvalWording(drug: Parameters<typeof rulesMissed>[0], overdueMin: number, now: string): Promise<MissedEval>;
  doctorNote(facts: { patient: string; conflicts: string[] }): Promise<string>;
}

// ---------- 校验 ----------
export function validateSchedule(rule: AiScheduleResult, model: AiScheduleResult | null): AiScheduleResult | null {
  if (!model) return null;
  const ruleLevels = [...rule.interactions].map((i) => `${i.level}|${i.pair}`).sort().join(',');
  const modelLevels = [...(model.interactions || [])].map((i) => `${i.level}|${i.pair}`).sort().join(',');
  const scheduleMatch = JSON.stringify(rule.schedule) === JSON.stringify(model.schedule);
  const tierMatch = rule.tier === model.tier;
  const conflictMatch = ruleLevels === modelLevels;
  const hasReasoning = (model.reasoningSteps || []).length > 0;
  return scheduleMatch && tierMatch && conflictMatch && hasReasoning ? model : null;
}

// 校验失败回退到规则模板
function ruleReasoning(drugName: string, spec: string, currentCount: number): ReasoningStep[] {
  return [
    { title: '读懂处方', detail: `${drugName} ${spec}，按说明书用法核对剂量与次数` },
    { title: '对照现有计划', detail: `正在服用 ${currentCount} 种药，检查时段与相互作用` },
    { title: '检查互斥', detail: '按相互作用表核对高风险 / 中风险 / 需确认 / 已解决' },
    { title: '合并时段', detail: '合并到已有时段，不新增提醒' },
  ];
}

// ---------- 规则回退 Provider（无大模型时的确定性实现） ----------
export const ruleProvider: AiProvider = {
  async scheduleReasoning({ drugName, spec, freq, dose, currentDrugs, patient, opts }) {
    const rule = rulesSchedule(drugName, spec, freq, dose, currentDrugs, patient, opts);
    return { ...rule, reasoningSteps: ruleReasoning(drugName, spec, currentDrugs.length) };
  },
  async missedEvalWording(drug, overdueMin, now) {
    return rulesMissed(drug, overdueMin, now);
  },
  async doctorNote({ patient, conflicts }) {
    const list = conflicts.map((c, i) => `${i + 1}. ${c}`).join('\n');
    return `患者：${patient}\n\nAI 发现以下情况，请确认：\n${list || '暂无冲突'}\n（药安心 AI 整理，仅供参考）`;
  },
};

// ---------- 统一入口：带校验与回退 ----------
export async function scheduleWithFallback(
  provider: AiProvider,
  input: Parameters<AiProvider['scheduleReasoning']>[0],
): Promise<AiScheduleResult> {
  const rule = await ruleProvider.scheduleReasoning(input);
  let model: AiScheduleResult | null = null;
  try {
    model = await provider.scheduleReasoning(input);
  } catch {
    model = null;
  }
  return validateSchedule(rule, model) ?? rule;
}
