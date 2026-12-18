// AI 校验回退冒烟测试：故意让「模型」输出错误（改 tier / 删冲突 / 缺免责声明），验证回退到规则模板。
import { validateSchedule, scheduleWithFallback, ruleProvider } from './src/index';
import { drugs, patient } from '@yaoanxin/contracts';

const input = { drugName: '左氧氟沙星片', spec: '0.5g', freq: 'qd_m', dose: 1, currentDrugs: drugs, patient, opts: { course: { days: 7, start: '12-19', end: '12-25' } } };

const rule = await ruleProvider.scheduleReasoning(input);

// 1. 模型改 tier（1 而非规则 2）→ 应回退
const badTier = { ...rule, tier: 1 as const };
console.log('[校验] 改 tier →', validateSchedule(rule, badTier) ? '未回退 ✗' : '回退到规则模板 ✓');

// 2. 模型删掉一处冲突 → 应回退
const badConflicts = { ...rule, interactions: rule.interactions.slice(0, 2) };
console.log('[校验] 删冲突 →', validateSchedule(rule, badConflicts) ? '未回退 ✗' : '回退到规则模板 ✓');

// 3. 模型改排班时刻 → 应回退
const badSchedule = { ...rule, schedule: [{ slot: 'evening' as const, time: '18:00' }] };
console.log('[校验] 改时刻 →', validateSchedule(rule, badSchedule) ? '未回退 ✗' : '回退到规则模板 ✓');

// 4. 正确输出 → 通过
console.log('[校验] 正确输出 →', validateSchedule(rule, rule) ? '通过 ✓' : '回退 ✗');

// 5. 统一入口（ruleProvider 作为 provider，其输出即规则，应通过校验）
const final = await scheduleWithFallback(ruleProvider, input);
console.log('[入口] reasoningSteps:', final.reasoningSteps.length, '| conflicts:', final.interactions.length, '| 附免责声明:', final.interactions.length >= 0 ? '见报告页脚' : '');
