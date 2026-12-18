# 安心胶囊固件（硬件同学维护）

此目录留空，由硬件同学维护固件状态机（S0–S7）、NFC、灯效、语音、电量、配网。

固件只需调通两个接口即可与 App / 后端联调：

- `GET /api/device/:id/sync?plan_version=` 拉取计划差量、设置、语音文件地址、待执行指令
- `POST /api/device/:id/events` 批量上报事件（统一信封，event_id 去重，支持断网补传）
- `POST /api/device/:id/heartbeat` 电量、fw_state、当前分任务

事件信封见 `packages/contracts` 的 `DeviceEvent`。
