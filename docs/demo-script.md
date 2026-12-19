# 药安心 · 演示脚本（彩排 runbook）

> 部署：Atomhouse（复用 App `med`，schema `app_med`）。
> 预览站点：`https://n1vhmn9n-web.web.atomhouse.cn/`（需 Atomhouse 登录，健康数据默认 members-only）。
> 后端：`app_med` 10 张 DuckDB 表 + 7 个 JS 函数。
> 病例：王秀兰（虚构，78 岁，房颤/糖尿病/高血压/甲减/骨质疏松/CKD3a eGFR48），7 种长期药 + 布洛芬 + 左氧氟沙星。

## 一、跑起来

```bash
cd yaoanxin
pnpm install
pnpm -r typecheck                 # 契约/规则/AI/前端全绿
node apps/web/build.mjs           # 构建前端（dist/）
node apps/web/serve.mjs           # 本地静态服务 http://localhost:4173
node packages/db/scripts/apply-schema.mjs   # 幂等建 10 表
node packages/db/scripts/seed.mjs            # 幂等灌王秀兰病例
```

**发布前端**（把 dist 推到 Atomhouse 站点）：

```bash
CLI="/Users/pattern/.dsh/skills/atomhouse/scripts/atomhouse.mjs"
cd apps/web/dist && for f in $(find . -type f | sed 's|^\./||'); do
  node "$CLI" site upload "$f" --file "$f" -a med; done
```

**部署函数**（新增/改动后）：

```bash
node "$CLI" fn deploy today -a med --method get --file packages/db/functions/today.js
node "$CLI" fn deploy device_sync -a med --method get --file packages/db/functions/device_sync.js
node "$CLI" fn deploy device_events -a med --method post --file packages/db/functions/device_events.js
node "$CLI" fn deploy device_heartbeat -a med --method post --file packages/db/functions/device_heartbeat.js
node "$CLI" fn deploy drug_stop -a med --method post --file packages/db/functions/drug_stop.js
node "$CLI" fn deploy subtask_skip -a med --method post --file packages/db/functions/subtask_skip.js
node "$CLI" fn deploy report_summary -a med --method get --file packages/db/functions/report_summary.js
node "$CLI" fn deploy status -a med --method get --file packages/db/functions/status.js
```

**排障 / 监控**：`GET /fn/status` 返回设备电量/fw_state、分任务状态计数、最近 20 条事件、药品状态、ai_runs 校验结果；`device_events` 每个事件写 `atomhouse.log`（processed/dedup），在 `fn test`/`fn call` 的 `logs` 里可看到。

**安心胶囊模拟器**：打开 `tools/device-sim/index.html`（S0–S7 状态机，走与真机相同接口）。

## 二、端到端用例（E1–E10）

| 用例 | 操作 | App 应看到 | 安心胶囊应做到 |
| --- | --- | --- | --- |
| E1 正常服药 | 模拟器：扫红色贴纸 → 按确认 → 扫黄色 → 按确认 | 晚时段两项变「已吃」，进度 +2 | S3 红 → S4 → S3 黄 → S4 → S7 → S0 |
| E2 扫错颜色 | 模拟器：该吃红时先扫蓝色 | 记录多一条「拦截」 | S5 播「现在先吃红色」，3s 回 S3 |
| E3 高危漏服(窗内) | App `?demo=alert`，切「演示 18:42」 | 弹窗+红卡，建议 22:00 前补吃 | S6 分层升级 |
| E4 高危漏服(过窗) | 同上，切「演示 22:10」 | 建议「今晚不要补吃，等明晚」 | 锁屏「切勿补服，等下顿」 |
| E5 远程跳过 | 红卡点「远程跳过这一次」 | 华法林「已跳过」，现在卡切二甲双胍 | 10s 内切下一分任务 |
| E6 低电量 | 模拟器点「电量 16%」 | 顶部低电量条变红 | 本地亮低电灯 |
| E7 自购布洛芬 | 模拟器扫布洛芬条码 | 首页「AI 建议先别吃」，3 处冲突 | 扫到即拦截「先别吃，问问医生」 |
| E8 录入左氧氟沙星 | App `?demo=add` | 推理 7 步、4 处冲突、4 项待办、7 天加强看护卡 | 收到新计划，亮白灯等贴纸 |
| E9 停药 | App `?demo=stop`，确认停碳酸钙D3 | 移入已停用，橙色冷却 14 天 | 不再提醒；误扫旧贴纸播「此药已停用」 |
| E10 断网补传 | 模拟器断网吃完药再恢复 | 记录补齐，时间为实际服药时间 | 本地队列补传，不重复记录 |

> 9 个演示状态直达：`?demo=normal|review|alert|lowbat|stop|scan|add|report|settings`，组合 `?mode=self`（长者本人模式）或 `?tab=plan|report|settings`。

## 三、AI 边界与红线（演示时口播）

- 冲突/时间/看护等级由规则引擎决定（`packages/rules`），大模型只写推理与措辞，输出过校验、失败回退模板（`packages/ai`，已验证 4 类回退）。
- AI 不改剂量、不诊断、不开药；所有结论与报告附「仅供参考，请遵医嘱」。
- 高危药漏服最晚 30 分钟通知且不可关；任何时候不一次吃两倍剂量。
- 规则引擎冒烟测试：`pnpm tsx packages/rules/smoke.ts`、`pnpm tsx packages/ai/smoke.ts`。

## 四、已知限制（如实告知）

1. 预览站点需 Atomhouse 登录（健康数据 members-only）；公开演示可考虑 `showcase` 分享。
2. PWA Service Worker 因本机沙箱下 esbuild(workbox) 写文件挂起，改用 `build.mjs` 后 SW 留待真机环境接入（manifest + 三档图标已就位）。
3. Web Push（VAPID）为 Should 项，需真机 + VAPID 密钥 + 推送到家人在线订阅，暂以 App 内告警兜底。
4. 手机窄屏顶部「演示状态条」（非产品界面）换行与原型有 27px 差异，属演示条美化项。
