// 药安心数据契约（Zod 模式 + TS 类型）。
// 以原型 data/contracts.ts 为起点；冻结后只加字段不改字段。新增字段统一加 `?`（可选）。

import { z } from 'zod';
import { COLOR_IDS, SLOT_IDS, FW_STATES, TASK_STATUSES } from './constants.js';

// ---------- 基础 ----------
export const colorIdSchema = z.enum(COLOR_IDS);

export const slotIdSchema = z.enum(SLOT_IDS);

export const tierSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const doseSchema = z.union([z.literal(0.5), z.literal(1), z.literal(2)]);
export type Dose = z.infer<typeof doseSchema>;

export const fwStateSchema = z.enum(FW_STATES);

export const taskStatusSchema = z.enum(TASK_STATUSES);

// ---------- 冲突 / 待办 / 推理步骤 ----------
export const interactionLevelSchema = z.enum(['高风险', '中风险', '需确认', '已解决']);
export type InteractionLevel = z.infer<typeof interactionLevelSchema>;

export const interactionSchema = z.object({
  level: interactionLevelSchema,
  pair: z.string(),
  detail: z.string(),
  ai: z.string(),
});
export type Interaction = z.infer<typeof interactionSchema>;

export const todoItemSchema = z.object({
  title: z.string(),
  detail: z.string(),
  action: z.enum(['doctor_note', 'inr_reminder']).optional(),
});
export type TodoItem = z.infer<typeof todoItemSchema>;

export const reasoningStepSchema = z.object({
  title: z.string(),
  detail: z.string(),
});
export type ReasoningStep = z.infer<typeof reasoningStepSchema>;

// ---------- 药品 ----------
export const drugSourceSchema = z.enum(['device_barcode', 'app_barcode', 'app_manual']);
export type DrugSource = z.infer<typeof drugSourceSchema>;

export const drugStatusSchema = z.enum(['active', 'held', 'stopped']);
export type DrugStatus = z.infer<typeof drugStatusSchema>;

export const scheduleItemSchema = z.object({
  slot: slotIdSchema,
  time: z.string(),
});
export type ScheduleItem = z.infer<typeof scheduleItemSchema>;

export const drugSchema = z.object({
  id: z.string(),
  short: z.string().optional(), // 列表/甘特图的短名，如「华法林」
  name: z.string(),
  spec: z.string(),
  colorId: colorIdSchema,
  nfcTagId: z.string().optional(),
  tier: tierSchema,
  drugClass: z.string(),
  dose: doseSchema,
  schedule: z.array(scheduleItemSchema),
  source: drugSourceSchema,
  barcode: z.string().optional(),
  needsReview: z.boolean(),
  aiDraftLabel: z.string().optional(),
  interactions: z.array(z.string()).optional(),
  status: drugStatusSchema,
  stoppedAt: z.string().optional(),
  colorCooldownUntil: z.string().optional(),
  since: z.string(),
  // ---- 新增（原型 Mock / AI 结果需要，冻结后补加）----
  label: z.string().optional(), // 说明书常规用法
  suggest: z.string().optional(), // 建议排期
  blocked: z.boolean().optional(), // AI 建议暂缓（自购药）
  scannedAt: z.string().optional(),
  adh: z.number().nullable().optional(), // 依从率（%）
  isNew: z.boolean().optional(),
  conflicts: z.array(interactionSchema).optional(),
  course: z.object({ days: z.number(), start: z.string(), end: z.string() }).optional(),
  noteKind: z.string().optional(),
  note: z.string().optional(),
  warn: z.boolean().optional(),
});
export type Drug = z.infer<typeof drugSchema>;

// ---------- 分任务 ----------
export const subTaskSchema = z.object({
  id: z.string(),
  date: z.string(),
  slot: slotIdSchema,
  order: z.number(),
  drugId: z.string(),
  dose: doseSchema,
  plannedAt: z.string(),
  status: taskStatusSchema,
  remindedAt: z.string().optional(),
  verifiedAt: z.string().optional(),
  takenAt: z.string().optional(),
  escalatedAt: z.string().optional(),
  skippedBy: z.enum(['family', 'auto_window']).optional(),
});
export type SubTask = z.infer<typeof subTaskSchema>;

// ---------- 日志 ----------
export const logEntrySchema = z.object({
  at: z.string(),
  drugId: z.string().optional(),
  drug: z.string().optional(), // 展示名
  colorId: z.string().optional(),
  type: z.enum(['taken', 'blocked', 'missed', 'stopped', 'plan', 'care']),
  ev: z.string().optional(), // 状态徽标文字，如「已服」
  short: z.string().optional(),
  detail: z.string().optional(),
  src: z.string().optional(),
  source: z.enum(['device', 'app', 'ai']).optional(),
});
export type LogEntry = z.infer<typeof logEntrySchema>;

// ---------- 安心胶囊 ----------
export const deviceSettingsSchema = z.object({
  userMode: z.enum(['family', 'self']),
  callName: z.string(),
  voice: z.enum(['preset1', 'preset2', 'record', 'upload']),
  voiceAssetUrl: z.string().optional(),
  voiceText: z.string(),
  volume: z.enum(['low', 'mid', 'high']),
  remindMin: z.union([z.literal(1), z.literal(3), z.literal(5)]),
  repeatMin: z.union([z.literal(5), z.literal(10)]),
  notifyMin: z.union([z.literal(15), z.literal(30)]),
  fontScale: z.union([z.literal(1), z.literal(1.12), z.literal(1.25)]),
});
export type DeviceSettings = z.infer<typeof deviceSettingsSchema>;

export const deviceStatusSchema = z.object({
  deviceId: z.string(),
  name: z.string(),
  online: z.boolean(),
  batteryPct: z.number(),
  charging: z.boolean(),
  etaDays: z.number(),
  fwState: fwStateSchema,
  ledColor: colorIdSchema.optional(),
  currentSubTaskId: z.string().optional(),
  planVersion: z.number(),
  settings: deviceSettingsSchema,
  firmware: z.string(),
  lastHeartbeat: z.string(),
});
export type DeviceStatus = z.infer<typeof deviceStatusSchema>;

// ---------- AI：漏服评估 ----------
export const missedEvalSchema = z.object({
  subTaskId: z.string(),
  drugId: z.string(),
  tier: tierSchema,
  overdueMin: z.number(),
  windowEnd: z.string(),
  canMakeUp: z.boolean(),
  headline: z.string(),
  advice: z.string(),
  redline: z.literal('no_double_dose'),
  notify: z.enum(['push_high', 'evening_digest', 'silent']),
  actions: z.array(z.enum(['call', 'skip', 'snooze'])),
  disclaimer: z.literal('仅供参考，请遵医嘱'),
});
export type MissedEval = z.infer<typeof missedEvalSchema>;

// ---------- AI：排班结果 ----------
export const aiScheduleResultSchema = z.object({
  drugId: z.string(),
  schedule: z.array(scheduleItemSchema),
  tier: tierSchema,
  tierReason: z.string(),
  colorId: colorIdSchema,
  skippedColors: z.array(colorIdSchema),
  interactions: z.array(interactionSchema),
  todo: z.array(todoItemSchema),
  carePlan: z
    .object({ days: z.number(), notifyMin: z.literal(15), extraChecks: z.array(z.string()) })
    .optional(),
  spacingRules: z.array(z.string()),
  reasoningSteps: z.array(reasoningStepSchema),
  naiveTimes: z.number(),
  mergedSlots: z.number(),
});
export type AiScheduleResult = z.infer<typeof aiScheduleResultSchema>;

// ---------- 新增：病人 / 成员 / 排班 / 事件 / 看护 / AI 留档 ----------
export const patientSchema = z.object({
  id: z.string(),
  name: z.string(),
  sex: z.string(),
  age: z.number(),
  conditions: z.array(z.string()),
  eGFR: z.number(),
  latestINR: z.object({ value: z.number(), date: z.string() }),
  callName: z.string(),
});
export type Patient = z.infer<typeof patientSchema>;

export const memberSchema = z.object({
  id: z.string(),
  role: z.enum(['family', 'self']),
  pushSubscription: z.string().optional(), // 序列化的 PushSubscription JSON
});
export type Member = z.infer<typeof memberSchema>;

export const scheduleSchema = z.object({
  drugId: z.string(),
  slot: slotIdSchema,
  time: z.string(),
  startDate: z.string(),
  endDate: z.string().optional(),
});
export type Schedule = z.infer<typeof scheduleSchema>;

export const deviceEventTypeSchema = z.enum([
  'barcode_scanned',
  'nfc_bound',
  'task_reminded',
  'nfc_verified',
  'task_confirmed',
  'wrong_drug_blocked',
  'missed',
  'escalated',
  'slot_completed',
  'low_battery',
  'heartbeat',
  'plan_ack',
  'settings_applied',
]);
export type DeviceEventType = z.infer<typeof deviceEventTypeSchema>;

export const deviceEventSchema = z.object({
  event_id: z.string(),
  device_id: z.string(),
  ts: z.string(),
  fw_state: fwStateSchema,
  type: deviceEventTypeSchema,
  payload: z.record(z.unknown()),
  received_at: z.string().optional(),
  // 新增（对齐队友设备契约，只加不改）：设备单调序号、发生时刻(unix秒)、NFC/条码/确认相关
  device_seq: z.number().int().nonnegative().optional(),
  occurred_at: z.number().int().optional(),
  verification_event_id: z.string().optional(),
  tag_id: z.string().optional(),
  observed_tag_id: z.string().optional(),
  barcode: z.string().optional(),
  barcode_type: z.string().optional(),
  battery_percent: z.number().optional(),
  command_id: z.string().optional(),
});
export type DeviceEvent = z.infer<typeof deviceEventSchema>;

export const carePlanSchema = z.object({
  id: z.string(),
  triggerDrugId: z.string(),
  watchDrugIds: z.array(z.string()),
  notifyMin: z.number(),
  extraChecks: z.array(z.string()),
  endsAt: z.string(),
});
export type CarePlan = z.infer<typeof carePlanSchema>;

export const aiRunSchema = z.object({
  id: z.string(),
  kind: z.enum(['schedule', 'missed_eval', 'doctor_note']),
  inputSnapshot: z.record(z.unknown()),
  ruleHits: z.record(z.unknown()),
  modelOutput: z.record(z.unknown()).nullable(),
  validationPassed: z.boolean(),
  createdAt: z.string(),
});
export type AiRun = z.infer<typeof aiRunSchema>;

// ---------- 条码库（12 种药知识来源之一；阶段 3 由 rules 产出发行） ----------
export const barcodeEntrySchema = z.object({
  code: z.string(),
  name: z.string(),
  short: z.string(),
  spec: z.string(),
  specFull: z.string().optional(),
  label: z.string(),
  dose: doseSchema,
  freq: z.string(),
  tier: tierSchema,
  cls: z.string(),
  warn: z.boolean(),
  severe: z.boolean().optional(),
  course: z.object({ days: z.number(), start: z.string(), end: z.string() }).optional(),
  noteKind: z.string().optional(),
  note: z.string(),
  before: z.string(),
  after: z.string(),
  ai: z.array(z.tuple([z.string(), z.string()])),
  conflicts: z.array(interactionSchema),
  todo: z.array(
    z.object({ t: z.string(), d: z.string(), btn: z.string().optional(), act: z.string().optional() }),
  ),
});
export type BarcodeEntry = z.infer<typeof barcodeEntrySchema>;
