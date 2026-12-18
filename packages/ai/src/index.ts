// 药安心 AI 模块（阶段 3 实现）。
// 职责：把大模型调用封装在一个接口后面（供应商可替换，默认由 AI 模块同学最终决定，Atomhouse 内置 AI 或外部）。
// 边界：规则引擎决定冲突/时间/看护等级；大模型只写推理说明与措辞，输出必须过校验，不通过回退规则模板。
export const AI_VERSION = '0.1.0';

// 阶段 3 将导出统一接口：
// export interface AiProvider {
//   scheduleReasoning(input): Promise<AiScheduleResult>       // 推理步骤 + 措辞（规则引擎已定结论）
//   missedEvalWording(eval): Promise<MissedEval>              // 家人看得懂的建议
//   doctorNote(facts): Promise<string>                        // 给医生的说明
//   reportAttention(facts): Promise<string[]>                 // 报告「请医生关注」
// }
