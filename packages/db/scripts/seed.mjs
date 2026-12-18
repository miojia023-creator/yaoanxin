#!/usr/bin/env node
// 种子脚本（幂等）：把王秀兰演示病例灌入 med App 的 10 张表。已存在的行按主键跳过。
import { cliJson, appArgs } from './_cli.mjs';

const J = JSON.stringify;

// ---------- 病人 / 成员 ----------
const patients = [
  {
    id: 'p_wang',
    name: '王秀兰',
    sex: '女',
    age: 78,
    conditions: J(['房颤', '2 型糖尿病', '高血压', '甲减', '骨质疏松', '慢性肾病 3a 期']),
    e_gfr: 48,
    latest_inr: J({ value: 2.4, date: '2026-12-05' }),
    call_name: '妈妈',
  },
];
const members = [{ id: 'm_daughter', role: 'family', push_subscription: null }];

// ---------- 安心胶囊 / 设置 ----------
const devices = [
  {
    device_id: 'YAX-P1-0381',
    name: '客厅的安心胶囊',
    online: true,
    battery_pct: 82,
    charging: false,
    eta_days: 9,
    fw_state: 'S3_TASK_WAIT_NFC',
    led_color: 'yellow',
    current_sub_task_id: 'st_20261218_evening_2',
    plan_version: 12,
    device_key: null,
    firmware: '0.9.3',
    last_heartbeat: '18:41',
  },
];
const device_settings = [
  {
    device_id: 'YAX-P1-0381',
    user_mode: 'family',
    call_name: '妈妈',
    voice: 'preset1',
    voice_asset_url: null,
    voice_text: '妈妈，到时间吃药啦。',
    volume: 'mid',
    remind_min: 3,
    repeat_min: 5,
    notify_min: 30,
    font_scale: 1,
  },
];

// ---------- 药品 ----------
function drug({ id, short, name, spec, colorId, tier, drugClass, dose, slots, source = 'app_barcode', needsReview = false, status = 'active', since, adh, extra = {} }) {
  return {
    id,
    short,
    name,
    spec,
    color_id: colorId,
    nfc_tag_id: null,
    tier,
    drug_class: drugClass,
    dose,
    schedule: J(Object.entries(slots).map(([slot, time]) => ({ slot, time }))),
    source,
    barcode: null,
    needs_review: needsReview,
    ai_draft_label: null,
    interactions: null,
    status,
    stopped_at: null,
    color_cooldown_until: null,
    since,
    label: null,
    suggest: null,
    blocked: null,
    scanned_at: null,
    adh: adh ?? null,
    is_new: null,
    conflicts: null,
    course: null,
    note_kind: null,
    note: null,
    warn: null,
    ...extra,
  };
}

const ibuConflicts = [
  { level: '高风险', pair: '华法林 + 布洛芬', detail: '两种药一起吃，胃出血、皮下出血的风险明显升高。', ai: '暂缓加入计划；安心胶囊扫到这盒药时会说「先别吃，问问医生」。' },
  { level: '高风险', pair: '肾功能下降（eGFR 48）', detail: '这类止痛药会让本来就弱的肾功能变差。', ai: '已整理成问题，请医生评估有没有更合适的止痛办法。' },
  { level: '中风险', pair: '氨氯地平 + 布洛芬', detail: '布洛芬会让降压药效果变弱，血压可能升高。', ai: '如果医生同意使用，会在报告里提醒观察血压。' },
];

const drugs = [
  drug({ id: 'd_warf', short: '华法林', name: '华法林钠片', spec: '3mg', colorId: 'red', tier: 1, drugClass: '抗凝药', dose: 1, slots: { evening: '18:00' }, since: '2026-09-02', adh: 96 }),
  drug({ id: 'd_thy', short: '优甲乐', name: '左甲状腺素钠片', spec: '50μg', colorId: 'pink', tier: 2, drugClass: '甲状腺激素', dose: 1, slots: { morning: '06:45' }, since: '2026-10-10', adh: 97 }),
  drug({ id: 'd_glim', short: '格列美脲', name: '格列美脲片', spec: '2mg', colorId: 'green', tier: 1, drugClass: '磺脲类降糖药', dose: 1, slots: { morning: '07:30' }, since: '2026-06-15', adh: 98 }),
  drug({ id: 'd_amlo', short: '氨氯地平', name: '苯磺酸氨氯地平片', spec: '5mg', colorId: 'blue', tier: 2, drugClass: '降压药', dose: 1, slots: { morning: '07:30' }, since: '2025-11-03', adh: 97 }),
  drug({ id: 'd_met', short: '二甲双胍', name: '二甲双胍缓释片', spec: '0.5g', colorId: 'yellow', tier: 2, drugClass: '降糖药', dose: 1, slots: { morning: '07:30', evening: '18:00' }, since: '2026-06-15', adh: 95 }),
  drug({ id: 'd_ator', short: '他汀', name: '阿托伐他汀钙片', spec: '20mg', colorId: 'purple', tier: 2, drugClass: '调脂药', dose: 1, slots: { bedtime: '21:30' }, since: '2026-03-20', adh: 93 }),
  drug({ id: 'd_ca', short: '钙D3', name: '碳酸钙D3片', spec: '600mg', colorId: 'orange', tier: 3, drugClass: '营养补充', dose: 1, slots: { noon: '12:30' }, since: '2026-08-01', adh: 81 }),
  drug({
    id: 'd_ibu', short: '布洛芬', name: '布洛芬缓释胶囊', spec: '0.3g', colorId: 'brown', tier: 1, drugClass: '非甾体止痛药', dose: 1,
    slots: { morning: '07:30', evening: '18:00' }, source: 'device_barcode', needsReview: true, since: '2026-12-18', adh: null,
    extra: { blocked: true, label: '一次 1 粒，一日 2 次，止痛不超过 5 天', suggest: '早 07:30、晚 18:00，每次 1 粒', scanned_at: '今天 16:20', conflicts: J(ibuConflicts) },
  }),
  drug({ id: 'd_mecob', short: '甲钴胺', name: '甲钴胺片', spec: '0.5mg', colorId: 'cyan', tier: 3, drugClass: '营养补充', dose: 1, slots: {}, status: 'stopped', since: '2026-10-01', adh: null, extra: { stopped_at: '12-16', color_cooldown_until: '12-30' } }),
];

// ---------- 排班（由在用药推导，不含待核对/已停用） ----------
const scheduleRows = [
  ['d_warf', 'evening', '18:00'],
  ['d_thy', 'morning', '06:45'],
  ['d_glim', 'morning', '07:30'],
  ['d_amlo', 'morning', '07:30'],
  ['d_met', 'morning', '07:30'],
  ['d_met', 'evening', '18:00'],
  ['d_ator', 'bedtime', '21:30'],
  ['d_ca', 'noon', '12:30'],
].map(([drugId, slot, time]) => ({
  id: `${drugId}@${slot}`,
  drug_id: drugId,
  slot,
  time,
  start_date: null,
  end_date: null,
}));

// ---------- 今天的分任务（正常已服基线 5/8） ----------
const sub_tasks = [
  { id: 'st_20261218_morning_1', task_date: '2026-12-18', slot: 'morning', seq: 1, drug_id: 'd_thy', dose: 1, planned_at: '06:45', status: 'taken', taken_at: '06:48' },
  { id: 'st_20261218_morning_2', task_date: '2026-12-18', slot: 'morning', seq: 2, drug_id: 'd_glim', dose: 1, planned_at: '07:30', status: 'taken', taken_at: '07:34' },
  { id: 'st_20261218_morning_3', task_date: '2026-12-18', slot: 'morning', seq: 3, drug_id: 'd_amlo', dose: 1, planned_at: '07:30', status: 'taken', taken_at: '07:36' },
  { id: 'st_20261218_morning_4', task_date: '2026-12-18', slot: 'morning', seq: 4, drug_id: 'd_met', dose: 1, planned_at: '07:30', status: 'taken', taken_at: '07:38' },
  { id: 'st_20261218_noon_1', task_date: '2026-12-18', slot: 'noon', seq: 1, drug_id: 'd_ca', dose: 1, planned_at: '12:30', status: 'missed' },
  { id: 'st_20261218_evening_1', task_date: '2026-12-18', slot: 'evening', seq: 1, drug_id: 'd_warf', dose: 1, planned_at: '18:00', status: 'taken', taken_at: '18:07' },
  { id: 'st_20261218_evening_2', task_date: '2026-12-18', slot: 'evening', seq: 2, drug_id: 'd_met', dose: 1, planned_at: '18:00', status: 'current' },
  { id: 'st_20261218_bedtime_1', task_date: '2026-12-18', slot: 'bedtime', seq: 1, drug_id: 'd_ator', dose: 1, planned_at: '21:30', status: 'pending' },
].map((r) => ({ ...r, reminded_at: null, verified_at: null, taken_at: r.taken_at ?? null, escalated_at: null, skipped_by: null }));

// ---------- 事件（对应 YAX.LOGS，event_id 唯一） ----------
const events = [
  { event_id: 'ev_blocked_001', device_id: 'YAX-P1-0381', ts: '2026-12-18T16:20:00', fw_state: 'S5_VERIFY_ERR', type: 'wrong_drug_blocked', payload: J({ drug_id: 'd_ibu', drug: '布洛芬缓释胶囊', short: 'AI 拦截' }) },
  { event_id: 'ev_missed_001', device_id: 'YAX-P1-0381', ts: '2026-12-18T13:00:00', fw_state: 'S6_ESCALATE', type: 'missed', payload: J({ drug_id: 'd_ca', short: '低危，只记录不打扰' }) },
  { event_id: 'ev_confirmed_001', device_id: 'YAX-P1-0381', ts: '2026-12-18T07:38:00', fw_state: 'S4_TASK_WAIT_CONFIRM', type: 'task_confirmed', payload: J({ drug_id: 'd_met' }) },
  { event_id: 'ev_confirmed_002', device_id: 'YAX-P1-0381', ts: '2026-12-18T07:36:00', fw_state: 'S4_TASK_WAIT_CONFIRM', type: 'task_confirmed', payload: J({ drug_id: 'd_amlo' }) },
  { event_id: 'ev_blocked_002', device_id: 'YAX-P1-0381', ts: '2026-12-18T07:35:00', fw_state: 'S5_VERIFY_ERR', type: 'wrong_drug_blocked', payload: J({ drug_id: 'd_amlo', short: '先扫错了蓝色盒，已提醒先吃绿色' }) },
  { event_id: 'ev_confirmed_003', device_id: 'YAX-P1-0381', ts: '2026-12-18T07:34:00', fw_state: 'S4_TASK_WAIT_CONFIRM', type: 'task_confirmed', payload: J({ drug_id: 'd_glim' }) },
  { event_id: 'ev_confirmed_004', device_id: 'YAX-P1-0381', ts: '2026-12-18T06:48:00', fw_state: 'S4_TASK_WAIT_CONFIRM', type: 'task_confirmed', payload: J({ drug_id: 'd_thy' }) },
  { event_id: 'ev_confirmed_005', device_id: 'YAX-P1-0381', ts: '2026-12-17T21:36:00', fw_state: 'S4_TASK_WAIT_CONFIRM', type: 'task_confirmed', payload: J({ drug_id: 'd_ator' }) },
  { event_id: 'ev_confirmed_006', device_id: 'YAX-P1-0381', ts: '2026-12-17T18:09:00', fw_state: 'S4_TASK_WAIT_CONFIRM', type: 'task_confirmed', payload: J({ drug_id: 'd_warf' }) },
  { event_id: 'ev_settings_001', device_id: 'YAX-P1-0381', ts: '2026-12-16T08:02:00', fw_state: 'S0_IDLE', type: 'settings_applied', payload: J({ drug_id: 'd_mecob', short: '停药，青色贴纸已失效' }) },
].map((e) => ({ ...e, received_at: null }));

// 表名 -> 行（care_plans / ai_runs 暂空，阶段 3/4 填充）
const SEED = {
  patients,
  members,
  devices,
  device_settings,
  drugs,
  schedules: scheduleRows,
  sub_tasks,
  events,
  care_plans: [],
  ai_runs: [],
};

// 主键列名（用于幂等跳过）
const PK = {
  patients: 'id',
  members: 'id',
  devices: 'device_id',
  device_settings: 'device_id',
  drugs: 'id',
  schedules: 'id',
  sub_tasks: 'id',
  events: 'event_id',
  care_plans: 'id',
  ai_runs: 'id',
};

async function insertIfAbsent(table, rows) {
  if (!rows.length) {
    console.log(`○ ${table}: 0 行（跳过）`);
    return;
  }
  const pk = PK[table];
  const existing = cliJson(appArgs(['table', 'read', table, '--limit', '500'])) || { rows: [], columns: [] };
  const colIdx = (existing.columns || []).findIndex((c) => (typeof c === 'string' ? c : c.name) === pk);
  const existingPks = new Set((existing.rows || []).map((r) => String(r[colIdx])));
  const toInsert = rows.filter((r) => !existingPks.has(String(r[pk])));
  if (!toInsert.length) {
    console.log(`○ ${table}: 已存在（${rows.length} 行，跳过）`);
    return;
  }
  const out = cliJson(appArgs(['table', 'insert', table, '--json', J(toInsert)]));
  console.log(`✓ ${table}: 插入 ${toInsert.length} 行 →`, J(out));
}

for (const [table, rows] of Object.entries(SEED)) {
  await insertIfAbsent(table, rows);
}
console.log('完成：王秀兰演示病例已就绪。');
