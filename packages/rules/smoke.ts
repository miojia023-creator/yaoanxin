// 规则引擎冒烟测试：验证 E8（左氧氟沙星）、E3/E4（华法林漏服）与原型一致。
import { drugs, patient } from '@yaoanxin/contracts';
import { scheduleDrug, evaluateMissed } from './src/index';

// E8：左氧氟沙星 0.5g qd ×7 天
const levo = scheduleDrug('左氧氟沙星片', '0.5g', 'qd_m', 1, drugs, patient, { course: { days: 7, start: '12-19', end: '12-25' }, barcode: '6967890123456' });
console.log('[E8] tier:', levo.tier, '| 冲突数:', levo.interactions.length, '| carePlan:', levo.carePlan?.days + '天');
for (const i of levo.interactions) console.log('   -', i.level, i.pair);
console.log('   排班:', levo.schedule.map((s) => s.slot + '@' + s.time).join('、'));
console.log('   看护:', JSON.stringify(levo.carePlan));

// E7：布洛芬（自购，3 处冲突）
const ibu = drugs.find((d) => d.id === 'd_ibu')!;
const ibuEval = scheduleDrug('布洛芬缓释胶囊', '0.3g', 'bid', 1, drugs.filter((d) => d.id !== 'd_ibu'), patient);
console.log('\n[E7] 布洛芬 冲突数:', ibuEval.interactions.length, '| tier:', ibuEval.tier);
for (const i of ibuEval.interactions) console.log('   -', i.level, i.pair);

// E3：华法林 漏服 42 分钟（安全窗内）
const warf = drugs.find((d) => d.id === 'd_warf')!;
const e3 = evaluateMissed(warf, 42, '18:42');
console.log('\n[E3] canMakeUp:', e3.canMakeUp, '| headline:', e3.headline, '| notify:', e3.notify);

// E4：华法林 已过安全窗 22:10
const e4 = evaluateMissed(warf, 250, '22:10');
console.log('[E4] canMakeUp:', e4.canMakeUp, '| headline:', e4.headline, '| redline:', e4.redline);
