// 安心胶囊 · 设备事件回放（金样例）：硬件同学无需真机，用本脚本验证后端状态流转。
// 用法：先 pnpm db:reset 回到干净演示态，再 `node packages/db/scripts/replay-device-events.mjs`。
// 演示：晚时段「二甲双胍(黄)」的 核验→确认 闭环 + NFC_REQUIRED 拦截。
import { cliJson, appArgs } from './_cli.mjs';

const DEVICE = 'YAX-P1-0381';
const SUB_TASK = 'st_20261218_evening_2'; // 二甲双胍（黄，TAG-Y）
let seq = 2000;

function send(events) {
  const out = cliJson(appArgs(['fn', 'call', 'device_events', '--method', 'POST', '--body', JSON.stringify({ device_id: DEVICE, events })]));
  return out;
}
const body = (type, extra = {}) => ({
  event_id: 'rpl_' + (seq++),
  ts: '2026-12-18T18:08:00',
  fw_state: type === 'task_confirmed' ? 'S4_TASK_WAIT_CONFIRM' : 'S3_TASK_REMINDED',
  type,
  device_seq: seq,
  payload: type === 'task_confirmed' || type === 'nfc_verified' || type === 'task_reminded' ? { sub_task_id: SUB_TASK } : {},
  ...extra,
});

const show = (label, out) => {
  const r = out && (out.body || out) || {};
  const results = r.results || [];
  console.log(label + ' → ' + results.map((x) => (x.reason_code || x.status || '?') + (x.event_id ? '' : '')).join(', '));
  return results;
};

console.log('=== 1. 未先碰标签就按键 → 应被拦 NFC_REQUIRED ===');
show('task_confirmed(无 nfc)', send([body('task_confirmed')]));

console.log('=== 2. 碰对黄色标签 → nfc_verified ===');
const nfc = send([body('nfc_verified', { tag_id: 'TAG-Y' })]);
const verEventId = nfc && nfc.body && nfc.body.results && nfc.body.results[0] && nfc.body.results[0].event_id ? nfc.body.results[0].event_id : 'rpl_0';
show('nfc_verified', nfc);

console.log('=== 3. 按键确认（带 verification_event_id）→ ACKNOWLEDGED ===');
show('task_confirmed', send([body('task_confirmed', { verification_event_id: verEventId })]));

console.log('=== 4. 最终分任务状态 ===');
const st = cliJson(appArgs(['sql', `SELECT status FROM sub_tasks WHERE id = '${SUB_TASK}'`]));
console.log(SUB_TASK + ' status = ' + JSON.stringify(st && st.rows && st.rows[0]));
console.log('\n预期：第 1 步 NFC_REQUIRED；第 3 步 ACKNOWLEDGED；最终 status = taken。');
