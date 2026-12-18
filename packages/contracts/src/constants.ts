// 药安心契约常量：原样取自原型 design/tokens.json 与 data/mock-data.json。
// 冻结后只加不改。颜色名、色值、时段、Tier、Dose、Freq 均以此为唯一来源。

export const COLOR_IDS = [
  'red',
  'green',
  'blue',
  'yellow',
  'purple',
  'orange',
  'cyan',
  'pink',
  'white',
  'brown',
] as const;

export type ColorId = (typeof COLOR_IDS)[number];

export const DRUG_COLORS: Record<ColorId, { name: string; hex: string }> = {
  red: { name: '红', hex: '#E5484D' },
  green: { name: '绿', hex: '#2F9E64' },
  blue: { name: '蓝', hex: '#3E63DD' },
  yellow: { name: '黄', hex: '#E2A500' },
  purple: { name: '紫', hex: '#8E4EC6' },
  orange: { name: '橙', hex: '#EF7A2E' },
  cyan: { name: '青', hex: '#0E9AA7' },
  pink: { name: '粉', hex: '#D6409F' },
  white: { name: '白', hex: '#FFFFFF' },
  brown: { name: '棕', hex: '#8B5E3C' },
};

export const SLOT_IDS = ['morning', 'noon', 'evening', 'bedtime'] as const;

export type SlotId = (typeof SLOT_IDS)[number];

export const SLOTS: { id: SlotId; label: string; def: string; actual: string }[] = [
  { id: 'morning', label: '早', def: '07:30', actual: '07:36' },
  { id: 'noon', label: '中', def: '12:30', actual: '12:48' },
  { id: 'evening', label: '晚', def: '18:00', actual: '18:08' },
  { id: 'bedtime', label: '睡前', def: '21:30', actual: '21:35' },
];

export const TIERS = [1, 2, 3] as const;

export type Tier = (typeof TIERS)[number];

export const TIER_LABEL: Record<Tier, { label: string; fg: string }> = {
  1: { label: 'Tier 1 高危', fg: '#B42318' },
  2: { label: 'Tier 2 常规', fg: '#0A5BC0' },
  3: { label: 'Tier 3 低危', fg: '#00796F' },
};

export const DOSE_LABEL: Record<string, string> = {
  '0.5': '半片',
  '1': '1 片',
  '2': '2 片',
};

export const FREQS: { id: string; label: string; slots: SlotId[] }[] = [
  { id: 'qd_m', label: '每天 1 次 · 早上', slots: ['morning'] },
  { id: 'bid', label: '每天 2 次 · 早上和晚上', slots: ['morning', 'evening'] },
  { id: 'tid', label: '每天 3 次 · 早中晚', slots: ['morning', 'noon', 'evening'] },
  { id: 'qd_n', label: '每天 1 次 · 中午', slots: ['noon'] },
  { id: 'qn', label: '每天 1 次 · 睡前', slots: ['bedtime'] },
];

export const FW_STATES = [
  'S0_IDLE',
  'S1_SCAN_ENROLL',
  'S2_TAG_BIND',
  'S3_TASK_WAIT_NFC',
  'S4_TASK_WAIT_CONFIRM',
  'S5_VERIFY_ERR',
  'S6_ESCALATE',
  'S7_SLOT_DONE',
] as const;

export type FwState = (typeof FW_STATES)[number];

export const TASK_STATUSES = [
  'pending',
  'current',
  'queued',
  'taken',
  'overdue',
  'missed',
  'skipped',
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

// 设计令牌（颜色/字号/圆角/交互时长），供 apps/web 的 tokens.ts 引用；这里只放最常用颜色。
export const TOKEN_COLOR = {
  primary: '#0A6CDB',
  primaryInk: '#0A5BC0',
  capsuleBlue: '#1A86FF',
  mint: '#00D1C1',
  navy: '#0B2D5E',
  surface: '#F4F7FB',
  surfaceBlue: '#EAF4FF',
  line: '#E8EEF6',
  border: '#D6DFEC',
  ink2: '#4A5A72',
  ink3: '#5B6B82',
  muted: '#8A99AF',
  danger: '#D92D20',
  dangerInk: '#B42318',
  dangerBg: '#FFF4F3',
  dangerSoft: '#FFECEC',
  dangerBorder: '#F3B3AD',
  amber: '#F5A524',
  amberInk: '#6B3F00',
  amberBg: '#FFF7E8',
  amberDeep: '#3D2500',
  done: '#00A396',
  doneInk: '#00796F',
  doneBg: '#DFF8F5',
  white: '#FFFFFF',
  demoBar: '#0B2D5E',
} as const;

export const TOKEN_TIMING = {
  scanAutoRecognizeMs: 2600,
  aiReasoningStepMs: 850,
  recordAutoStopSec: 4,
  toastMs: 2800,
  stepMinDisplayMsProduction: 600,
} as const;

export const FONT_SCALE = { normal: 1, large: 1.12, xl: 1.25 } as const;

export const BREAKPOINT_CONTAINER_PX = 820;
