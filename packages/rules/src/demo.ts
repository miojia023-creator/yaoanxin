// 药安心 · demo 观众互动药（5 大类）+ 确定性排班（约束排班 A1 的演示子集）。
// 规则来源：产品方给定 5 大类及间隔约束；具体药品/条码由现场购买后补入 barcode_lookup。
// 安全边界沿用 A4：本模块只给排班建议，不改剂量、不诊断；临床未批准，仅供参考。
import type { SlotId } from '@yaoanxin/contracts';

export interface DemoCategory {
  id: string;
  name: string; // 大类名
  timing: string; // 服药时机
  spacing: { withName: string; minHours: number }[]; // 间隔约束
  slot: SlotId;
  time: string;
  reason: string; // 为什么这样排
}

export const DEMO_CATEGORIES: DemoCategory[] = [
  {
    id: 'antihypertensive',
    name: '降压药',
    timing: '晨起空腹',
    spacing: [],
    slot: 'morning',
    time: '07:00',
    reason: '晨起血压高峰前服药，多数长效降压药推荐晨服。',
  },
  {
    id: 'hypoglycemic_enteric',
    name: '降糖药（肠溶）',
    timing: '餐前 30 分钟',
    spacing: [],
    slot: 'morning',
    time: '07:00',
    reason: '餐前 30 分钟服用，配合早餐，避免餐后高血糖。',
  },
  {
    id: 'ppi',
    name: '胃药（拉唑）',
    timing: '餐前 30 分钟',
    spacing: [{ withName: '铁剂', minHours: 2 }],
    slot: 'morning',
    time: '07:00',
    reason: '餐前 30 分钟抑制胃酸；与铁剂间隔 ≥2 小时（拉唑类会降低铁吸收）。',
  },
  {
    id: 'iron',
    name: '铁剂',
    timing: '两餐之间',
    spacing: [
      { withName: '钙片', minHours: 2 },
      { withName: '胃药（拉唑）', minHours: 2 },
    ],
    slot: 'noon',
    time: '12:30',
    reason: '与钙片、胃药（拉唑）均间隔 ≥2 小时，避免吸收互相干扰。',
  },
  {
    id: 'calcium',
    name: '钙片',
    timing: '随餐或餐后',
    spacing: [{ withName: '铁剂', minHours: 2 }],
    slot: 'evening',
    time: '18:00',
    reason: '与铁剂间隔 ≥2 小时（钙会抑制铁吸收），放晚餐错开。',
  },
];

export interface DemoSlot {
  slot: SlotId;
  label: string;
  time: string;
  items: DemoCategory[];
}

// 确定性排班：把选中的大类放进可行时段，并给出每个间隔约束是否满足。
export function demoSchedule(ids: string[]) {
  const picked = DEMO_CATEGORIES.filter((c) => ids.includes(c.id));
  const slotLabel: Record<SlotId, string> = { morning: '早', noon: '中', evening: '晚', bedtime: '睡前' };

  const slots: DemoSlot[] = (['morning', 'noon', 'evening', 'bedtime'] as SlotId[])
    .map((slot) => {
      const items = picked.filter((c) => c.slot === slot);
      return items.length
        ? { slot, label: slotLabel[slot], time: items[0]!.time, items }
        : null;
    })
    .filter(Boolean) as DemoSlot[];

  // 汇总所有间隔约束 + 是否满足
  const spacingNotes: { text: string; ok: boolean }[] = [];
  for (const c of picked) {
    for (const s of c.spacing) {
      const other = picked.find((x) => x.name === s.withName);
      if (!other) continue;
      const ok = c.slot !== other.slot; // 演示版：默认已错开到不同时段
      spacingNotes.push({ text: `${c.name} 与 ${s.withName} 间隔 ≥${s.minHours} 小时`, ok });
    }
  }

  return { slots, spacingNotes, picked: picked.map((c) => c.name) };
}
