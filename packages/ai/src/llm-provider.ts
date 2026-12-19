// 真 LLM provider（OpenAI 兼容接口，DeepSeek/OpenAI/Moonshot/通义 等都兼容）。
// 边界：规则引擎（packages/rules）定冲突/时间/看护等级，LLM 只写「推理说明与措辞」；
// 输出过 validateSchedule 校验，不通过回退规则模板。
// API key 从环境变量注入（.env，不入库）：
//   LLM_BASE_URL  默认 https://api.openai.com/v1
//   LLM_API_KEY   必填
//   LLM_MODEL     默认 gpt-4o-mini
import type { AiProvider } from './index';
import { ruleProvider, validateSchedule } from './index';
import type { AiScheduleResult, MissedEval, ReasoningStep } from '@yaoanxin/contracts';
import { evaluateMissed } from '@yaoanxin/rules';

// Node 环境变量（模块内声明，避免依赖 @types/node；运行在 tsx/Node 下）
declare const process: { env: Record<string, string | undefined> };

const BASE_URL = process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1';
const API_KEY = process.env.LLM_API_KEY ?? '';
const MODEL = process.env.LLM_MODEL ?? 'gpt-4o-mini';

async function chat(messages: { role: string; content: string }[]): Promise<string> {
  if (!API_KEY) throw new Error('LLM_API_KEY 未配置');
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({ model: MODEL, messages, temperature: 0.2, response_format: { type: 'json_object' } }),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${await res.text().catch(() => '')}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content ?? '';
}

export const llmProvider: AiProvider = {
  async scheduleReasoning(input) {
    // 1. 规则引擎先给确定结论
    const rule = await ruleProvider.scheduleReasoning(input);

    // 2. LLM 只写措辞（推理步骤 + 每条冲突的「AI 处理」一句话）
    try {
      const prompt = `你是「药安心」的用药助手。规则引擎已确定以下结论，你**不得增删冲突、不得改时间/剂量/Tier**，只把结论讲成家人看得懂的中文：
已确定的冲突（level/pair/detail）：
${JSON.stringify(rule.interactions.map((i) => ({ level: i.level, pair: i.pair, detail: i.detail })))}
请输出 JSON：
{"reasoningSteps":[{"title":"...","detail":"..."}], "interactions":[{"pair":"...","ai":"一句话处理方式"}]}
其中 reasoningSteps 覆盖：读懂处方 → 核对身体情况 → 发现冲突 → 安排时间 → 加强看护（按需 4-7 步）。`;
      const raw = await chat([{ role: 'user', content: prompt }]);
      const parsed = JSON.parse(raw) as { reasoningSteps?: ReasoningStep[]; interactions?: { pair: string; ai: string }[] };
      const aiMap = new Map((parsed.interactions ?? []).map((x) => [x.pair, x.ai]));
      const model: AiScheduleResult = {
        ...rule,
        reasoningSteps: parsed.reasoningSteps?.length ? parsed.reasoningSteps : rule.reasoningSteps,
        interactions: rule.interactions.map((i) => ({ ...i, ai: aiMap.get(i.pair) ?? i.ai })),
      };
      return validateSchedule(rule, model) ?? rule;
    } catch {
      return rule; // LLM 失败/非法 → 回退规则模板
    }
  },

  async missedEvalWording(drug, overdueMin, now) {
    const rule: MissedEval = evaluateMissed(drug, overdueMin, now);
    try {
      const raw = await chat([{ role: 'user', content: `漏服评估结论已定（不改结论/红线/是否可补服），请把 headline/advice 用家人看得懂的中文重写。结论：${JSON.stringify(rule)}。只输出 JSON：{"headline":"...","advice":"..."}` }]);
      const parsed = JSON.parse(raw) as { headline?: string; advice?: string };
      if (parsed.headline && parsed.advice) return { ...rule, headline: parsed.headline, advice: parsed.advice };
    } catch {}
    return rule;
  },

  async doctorNote(facts) {
    try {
      const raw = await chat([{ role: 'user', content: `把以下事实整理成给医生看的说明（只整理事实与问题，不修改剂量、不诊断），结尾附「（药安心 AI 整理，仅供参考）」。事实：${JSON.stringify(facts)}` }]);
      return raw.trim() || ruleProvider.doctorNote(facts);
    } catch {
      return ruleProvider.doctorNote(facts);
    }
  },
};
