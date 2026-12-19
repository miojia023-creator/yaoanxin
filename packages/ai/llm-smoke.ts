// LLM provider 冒烟测试：用真实 LLM 给左氧氟沙星写推理措辞，并验证校验/回退。
// 用法（先配 key）：
//   LLM_API_KEY=sk-xxx LLM_BASE_URL=https://api.deepseek.com/v1 LLM_MODEL=deepseek-chat pnpm tsx packages/ai/llm-smoke.ts
import { llmProvider } from './src/llm-provider';
import { ruleProvider } from './src/index';
import { drugs, patient } from '@yaoanxin/contracts';

const input = { drugName: '左氧氟沙星片', spec: '0.5g', freq: 'qd_m', dose: 1, currentDrugs: drugs, patient, opts: { course: { days: 7, start: '12-19', end: '12-25' } } };

if (!process.env.LLM_API_KEY) {
  console.log('未配置 LLM_API_KEY，先用规则模板输出：');
  const rule = await ruleProvider.scheduleReasoning(input);
  console.log('Tier:', rule.tier, '| 冲突数:', rule.interactions.length);
  console.log('推理步骤:', rule.reasoningSteps.map((s) => s.title).join(' → '));
  console.log('\n（配置 LLM_API_KEY 后重跑，将用真模型写措辞并过校验）');
  process.exit(0);
}

const result = await llmProvider.scheduleReasoning(input);
console.log('Tier:', result.tier, '| 冲突数:', result.interactions.length, '| 排班:', result.schedule.map((s) => s.slot + '@' + s.time).join('、'));
console.log('\n推理步骤（LLM 措辞）:');
result.reasoningSteps.forEach((s) => console.log('  -', s.title, '：', s.detail));
console.log('\n冲突 AI 处理（LLM 措辞）:');
result.interactions.forEach((i) => console.log('  -', i.level, i.pair, '→', i.ai));
console.log('\n（若 LLM 输出非法会自动回退规则模板，上面文案即为规则模板）');
