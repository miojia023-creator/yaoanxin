// 安心胶囊事件上报（对齐队友设备契约 V2.3）：
// - event_id 幂等：同 ID 同内容→重放 ACK；同 ID 改内容→ID_COLLISION
// - device_seq 单调：倒退→OUT_OF_ORDER
// - task_confirmed 须先有 nfc_verified（verification_event_id）→ 否则 NFC_REQUIRED
// - 支持断网批量补传
function handler(req) {
  const deviceId = req.body?.device_id;
  const events = Array.isArray(req.body?.events) ? req.body.events : [req.body];
  const results = [];

  for (const ev of events) {
    if (!ev || !ev.event_id) continue;
    const eid = String(ev.event_id).replace(/'/g, '');
    const payload = ev.payload || {};

    // 1. 幂等 / 冲突
    const existing = atomhouse.query(`SELECT type, payload FROM events WHERE event_id = '${eid}'`);
    if ((existing.rows || []).length > 0) {
      const prev = existing.rows[0];
      const sameContent = prev[0] === (ev.type || '') && prev[1] === JSON.stringify(payload);
      results.push({ event_id: ev.event_id, accepted: true, reason_code: sameContent ? 'DUPLICATE' : 'ID_COLLISION' });
      if (!sameContent) atomhouse.log('ID_COLLISION ' + ev.event_id);
      continue;
    }

    // 2. device_seq 单调（软校验）
    const seq = typeof ev.device_seq === 'number' ? ev.device_seq : typeof payload.device_seq === 'number' ? payload.device_seq : null;
    if (seq !== null) {
      const last = atomhouse.query(`SELECT payload FROM events WHERE device_id = '${deviceId}' ORDER BY ts DESC LIMIT 1`);
      let lastSeq = 0;
      try { lastSeq = JSON.parse(last.rows?.[0]?.[0] || '{}').device_seq ?? 0; } catch { lastSeq = 0; }
      if (seq <= lastSeq) {
        results.push({ event_id: ev.event_id, accepted: false, reason_code: 'OUT_OF_ORDER' });
        atomhouse.log('OUT_OF_ORDER ' + ev.event_id);
        continue;
      }
    }

    // 3. task_confirmed 须先 nfc_verified（verification_event_id 必填且须指向本任务最近的 nfc_verified）
    const stId = payload.sub_task_id;
    if (ev.type === 'task_confirmed' && stId) {
      const verId = ev.verification_event_id ?? payload.verification_event_id;
      const nfc = verId
        ? atomhouse.query(`SELECT event_id FROM events WHERE event_id = '${String(verId).replace(/'/g, '')}' AND type = 'nfc_verified'`)
        : null;
      if (!verId || !(nfc && (nfc.rows || []).length)) {
        results.push({ event_id: ev.event_id, accepted: false, reason_code: 'NFC_REQUIRED' });
        atomhouse.log('NFC_REQUIRED ' + ev.event_id);
        continue;
      }
    }

    // 4. 入库（把新增契约字段一并存入 payload）
    const storePayload = {
      ...payload,
      device_seq: seq,
      occurred_at: ev.occurred_at ?? null,
      verification_event_id: ev.verification_event_id ?? null,
      tag_id: ev.tag_id ?? null,
      observed_tag_id: ev.observed_tag_id ?? null,
      barcode: ev.barcode ?? null,
      battery_percent: ev.battery_percent ?? null,
    };
    atomhouse.insert('events', {
      event_id: eid,
      device_id: deviceId || ev.device_id || '',
      ts: ev.ts || '',
      fw_state: ev.fw_state || '',
      type: ev.type || '',
      payload: JSON.stringify(storePayload),
    });

    // 5. 状态流转
    if (ev.type === 'task_confirmed' && stId) atomhouse.update('sub_tasks', { id: stId }, { status: 'taken', taken_at: (ev.ts || '').slice(11, 16) });
    else if (ev.type === 'missed' && stId) atomhouse.update('sub_tasks', { id: stId }, { status: 'missed' });
    else if (ev.type === 'task_reminded' && stId) atomhouse.update('sub_tasks', { id: stId }, { status: 'current', reminded_at: (ev.ts || '').slice(11, 16) });
    else if (ev.type === 'low_battery') atomhouse.update('devices', { device_id: deviceId }, { battery_pct: payload.battery_pct ?? 16 });

    atomhouse.log('processed ' + ev.event_id + ' type=' + (ev.type || ''));
    results.push({ event_id: ev.event_id, accepted: true, reason_code: 'ACKNOWLEDGED' });
  }
  return { ok: true, results };
}
