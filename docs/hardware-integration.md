# 药安心 · 硬件联调手册（双硬件）

> 面向硬件同学。当前支持**两套硬件**，协议不同、互不影响：
> 1. **安心胶囊**（便携 NFC 设备，S0–S7）→ 走 Atomhouse 后端 `device_sync / device_events / device_heartbeat`。
> 2. **EdgiTalk 提醒屏**（局域网屏）→ 走前端本地桥 `POST /drug /plan /song`（`serve.mjs --simulate/--device`）。
>
> 演示数据：安心胶囊用王秀兰病例；EdgiTalk 用「联调测试药 + 手动录入」。均只用虚构数据，`clinical_approved: false`，不产生真实医嘱。

---

## 一、安心胶囊（便携 NFC 设备）

### 1. 接口（Atomhouse 函数）

| 接口 | 方法 | 作用 |
| --- | --- | --- |
| `/fn/device_sync?device_id=…` | GET | 拉计划队列、设置、plan_version、待执行指令 |
| `/fn/device_events` | POST | 批量事件上报（统一信封） |
| `/fn/device_heartbeat` | POST | 电量、fw_state、当前分任务 |

### 2. 事件信封（`POST /fn/device_events`）

```json
{
  "device_id": "YAX-P1-0381",
  "events": [
    {
      "event_id": "ev_xxxxx",          // 唯一，[A-Za-z0-9_.:-]{1,64}
      "type": "task_confirmed",        // 事件类型，见下表
      "ts": "2026-12-18T18:08:00",     // 展示用字符串
      "fw_state": "S4_TASK_WAIT_CONFIRM",
      "device_seq": 12,                // 严格单调递增
      "occurred_at": 1734518880,       // Unix 秒，单调不减
      "payload": { "sub_task_id": "st_20261218_evening_1" },
      "verification_event_id": "ev_nfc_001"  // task_confirmed 必填（指向最近的 nfc_verified event_id）
    }
  ]
}
```

### 3. 事件类型 + 专有字段

| type | 专有字段 | 状态流转 |
| --- | --- | --- |
| `barcode_scanned` | `barcode` | 建档 |
| `nfc_bound` | `tag_id`, `drug_id`, `color` | S2 绑定 |
| `task_reminded` | `sub_task_id`（须队首） | → `current` |
| `nfc_verified` | `tag_id` | 记录，返回 event_id 记为 verification |
| `task_confirmed` | `sub_task_id` + `verification_event_id` | → `taken` |
| `wrong_drug_blocked` | `observed_tag_id` | 只记日志，不改任务状态 |
| `missed` | `sub_task_id` | → `missed` |
| `escalated` | `sub_task_id` | 记告警 |
| `slot_completed` | — | S7 |
| `low_battery` | `battery_percent` | 设备电量 |
| `heartbeat` | `battery_percent` | 心跳 |

### 4. 校验顺序（后端已实现，固件最易踩）

1. `event_id` 幂等：同 ID 同内容 → 重放 ACK；同 ID 改内容 → `ID_COLLISION`。
2. `device_seq` 严格单调递增：倒退 → `OUT_OF_ORDER`。
3. `task_confirmed` 必须先有 `nfc_verified`：缺失 → `NFC_REQUIRED`。
4. `occurred_at` 单调不减（真机须对齐时钟）。

响应：`{ok, results:[{event_id, accepted, reason_code}]}`，`reason_code ∈ ACKNOWLEDGED | DUPLICATE | ID_COLLISION | OUT_OF_ORDER | NFC_REQUIRED`。

### 5. 最小调用顺序（晚时段，王秀兰：红华法林→黄二甲双胍）

```text
1. device_sync → 拿 sub_task_id 列表 + plan_version
2. task_reminded {sub_task_id=evening_1}          → 红药 current
3. nfc_verified  {tag_id=TAG-RED, sub_task_id=evening_1} → 记 event_id=A
4. task_confirmed{verification_event_id=A, sub_task_id=evening_1} → 红药 taken
5. task_reminded {sub_task_id=evening_2}          → 黄药 current
6. nfc_verified  {tag_id=TAG-YELLOW, sub_task_id=evening_2} → 记 event_id=B
7. task_confirmed{verification_event_id=B, sub_task_id=evening_2} → 黄药 taken
8. slot_completed {}
```

---

## 二、EdgiTalk 提醒屏（局域网）

### 1. 启动

```bash
# 模拟模式（无需真机）
node apps/web/serve.mjs --simulate

# 真机模式（需 EDGITALK_IP + EDGITALK_PIN 环境变量）
node apps/web/serve.mjs --device
```

### 2. 设备协议（`/api/edgitalk/*` 同源转发）

| 接口 | 作用 |
| --- | --- |
| `POST /drug` | 写入药袋（药名、颜色、硬件整数 ID） |
| `POST /plan` | 写入提醒计划（整表替换 + 版本校验 + 写后回读） |
| `POST /song` | 上传语音（16kHz/16bit/单声道 PCM WAV） |

### 3. 设备约束（固件要遵守）

- 不支持半片、棕色；同一分钟只能一条提醒，每天最多 9 条。
- 保存是整表替换；编辑时用版本号校验，冲突后重新读取。
- 板端 `POST /drug` 与 `POST /plan` 是两次请求，plan 失败时药袋可在重试复用。

### 4. 联调自检

```bash
node apps/web/server/control.mjs           # 只读当前计划
node apps/web/server/control.mjs 18:00     # 模拟「我吃过了」（18:00 那条）
node apps/web/e2e/edgitalk.mjs             # 端到端（模拟模式，5 项断言）
node apps/web/e2e/edgitalk.mjs --narrow
```

---

## 三、鉴权 / 时间戳（已对齐）

| 项 | 约定 |
| --- | --- |
| 安心胶囊鉴权 | 演示用 `device_id` + `device_key`（`devices` 表字符串比对）；HMAC 留到网关层 |
| EdgiTalk 鉴权 | `--device` 模式用 `EDGITALK_IP` + `EDGITALK_PIN`（仅当前会话，不进仓库） |
| 时间戳 | 统一 `occurred_at`（Unix 秒），展示层 `ts` 字符串并存 |
