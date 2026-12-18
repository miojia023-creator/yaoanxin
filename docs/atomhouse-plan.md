# 药安心 · 构建与集成计划（Atomhouse 原生修订版）

> 2026-12-19 修订。原计划见 `../yaoanxin-prototype-export/reference/build-and-integration-plan.md`。
> 本修订把「部署与后端」从 **Vercel + Next.js Route Handlers + Postgres/Neon** 换成 **Atomhouse 原生**；
> 界面与交互仍 100% 以原型为准，产品规则仍以产品架构 v2 为准，AI 边界、颜色/文案/交互时长等不可违反的规则不变。

## 1. 决策与不变项

- **部署与后端**：Atomhouse（已连通，账号 `miojia023@gmail.com`，工作区 `n1vhmn9n`，复用现有 App `med`（名称「药安心」，schema `app_med`，当前空表））。
- **不变项**：原型即规格、契约先行、规则引擎决定冲突/时间/看护等级、AI 只写措辞、`packages/contracts` 冻结后只加字段不改字段、只用虚构病例（王秀兰）、不提交密钥。
- **前端形态**：从「Next.js 服务端」改为 **静态 React（Vite）+ PWA**，产物经 `site publish` 发布；SSE 改为轮询 + Web Push（Atomhouse 无原生 SSE 长连）。

## 2. 技术栈映射（原计划 → Atomhouse）

| 层 | 原计划 | 修订后 |
| --- | --- | --- |
| 前端 | Next.js App Router | **Vite + React + TypeScript + Tailwind**（静态 SPA，`next/font` 换成本地/静态字体，`BarcodeDetector` + ZXing 回退不变） |
| PWA | Serwist + manifest | **vite-plugin-pwa（Serwist）**，manifest 名称「药安心」、主题色 `#0A6CDB`、512/192/180 三档图标（从 assets SVG 导出） |
| 后端 API | Route Handlers + Zod | **Atomhouse JS 函数**（`fn deploy` 暴露 HTTP 端点）+ **DuckDB 表** + 行/列角色策略；`packages/contracts` 的 Zod 模式仍是唯一契约来源 |
| 数据库 | Postgres/Neon + Drizzle | **Atomhouse DuckDB 表**（10 张），`packages/db` 改为「表结构定义 + seed/迁移脚本」，经 CLI `table create` / `table insert` 落地 |
| 实时 | SSE `/api/stream` | 轮询（`GET /fn/...`）+ Web Push；`fn trigger`（定时/行变更）做漏服评估与告警触发 |
| 文件 | Vercel Blob | **Atomhouse `object`**（私有对象存储：录音、上传音频） |
| AI | Claude（AI SDK streamObject） | **Atomhouse 内置 AI**（`app ai set` + `fn ai-tool`），仍封装在 `packages/ai` 一个接口后面；规则引擎 `packages/rules` 先算冲突/时间/等级，模型只写措辞，输出过校验、失败回退模板 |
| 硬件通信 | Wi-Fi + HTTPS | 不变：`fn` 端点承载 `sync`/`events`/`heartbeat`，统一事件信封、`event_id` 去重、HMAC 签名（`DEVICE_HMAC_SECRET`） |
| 部署 | Vercel preview + production | Atomhouse `site publish` + `release`（draft/live）；自定义域名 `site domain add`（Pro+） |

## 3. 仓库结构

```text
yaoanxin/
├─ docs/atomhouse-plan.md        本文件
├─ pnpm-workspace.yaml / package.json / tsconfig.base.json / .env.example / .gitignore
├─ apps/web/                     Vite + React + TS + Tailwind，静态 SPA + PWA（4 个 Tab + 7 浮层 + DemoBar）
│  ├─ src/lib/tokens.ts          设计令牌（只取 tokens.json，不写裸色值）
│  ├─ src/copy/zh-CN.ts          界面文案（逐条取自原型）
│  ├─ src/hooks/                 useToday / usePlan / useReport / useSettings（拆自 renderVals）
│  └─ public/                    manifest、service worker、图标、assets
├─ packages/contracts/           Zod 模式 + TS 类型（冻结，只加字段不改字段）+ 常量（色板/时段/Tier/Dose/Freq）
│  └─ src/seed.ts                类型化种子（王秀兰病例，来自 mock-data.json，同时供 UI 与 Atomhouse seed）
├─ packages/rules/               规则引擎：相互作用表、错峰、肾功能阈值、高危分级、确定性排班（阶段 3）
├─ packages/ai/                  提示词、Atomhouse 内置 AI 调用封装、输出校验与回退（阶段 3）
├─ packages/db/                  Atomhouse 表结构（schema.ts）+ seed 脚本（scripts/*.mjs，阶段 0 落地）
├─ tools/device-sim/             网页版安心胶囊模拟器（S0–S7，走与真机相同接口；阶段 2）
└─ firmware/                     留空（硬件同学维护）
```

## 4. 数据契约（Atomhouse 表 ↔ contracts 实体）

`packages/contracts` 是三条线唯一类型来源；Atomhouse 的 10 张表是它的持久化落点。

| 表 | 主要字段 | 对应 contracts 实体 | 说明 |
| --- | --- | --- | --- |
| `patients` | id、姓名、性别、年龄、诊断(JSON)、eGFR、最近 INR、称呼 | `Patient`（新增） | AI 排班读取的身体情况 |
| `members` | id、角色、推送订阅 | `Member`（新增） | App 使用者，不显示姓名 |
| `devices` | device_id、名称、电量、fw_state、led_color、plan_version、设备密钥、固件、最后心跳 | `DeviceStatus` | 一个病人一台安心胶囊 |
| `device_settings` | user_mode、call_name、voice、voice_asset_url、voice_text、volume、remind_min、repeat_min、notify_min、font_scale | `DeviceSettings` | 对应设置页 |
| `drugs` | id、名称、规格、short、色标、Tier、药品类别、剂量、schedule(JSON)、来源、needs_review、blocked、状态、疗程、since、adh、冲突(JSON) | `Drug` | 停用色号冷却 14 天 |
| `schedules` | drug_id、slot、time、起止日期 | `Schedule`（新增） | 每次修改 `plan_version+1` |
| `sub_tasks` | id、date、slot、order、drug_id、dose、planned_at、status、各时间点 | `SubTask` | 每天凌晨按计划生成 |
| `events` | event_id、device_id、ts、fw_state、type、payload(JSON)、received_at | `DeviceEvent`（新增） | 安心胶囊原始事件，`event_id` 去重 |
| `ai_runs` | id、输入快照(JSON)、规则命中(JSON)、模型输出(JSON)、校验结果 | `AiRun`（新增） | 每次排班/漏服评估留档 |
| `care_plans` | trigger_drug_id、watch_drug_ids(JSON)、notify_min、extra_checks(JSON)、ends_at | `CarePlan`（新增） | 例如左氧氟沙星疗程 7 天 |

> DuckDB 注意：日期用 `VARCHAR`（`YYYY-MM-DD`）或 `DATE`；`SUM` 返回字符串 Hugeint（读时 `Number()`）；JSON 列用 `VARCHAR` 存序列化文本。

## 5. 分阶段交付物（重写后）

### 阶段 0 · 准备与契约
- 仓库结构（上表）、`packages/contracts`（Zod + TS + 常量）、`packages/db/schema.ts`（10 表 DDL）、`.env.example`、`apps/web` 空壳（Vite 骨架）、`tools/device-sim`/`firmware` 占位。
- 在 `med` App 落地：`table create` ×10 + `table insert` 灌入王秀兰病例；`site publish` 发布空壳拿到预览地址。
- **验收**：契约冻结；预览地址可访问；`app_med` 里有王秀兰病例（patients/drugs/device 等）。

### 阶段 1 · 界面还原（Mock 数据）
- 4 页面 + 7 浮层 + DemoBar（`?demo=` 状态名直达），数据来自 `packages/contracts/src/seed.ts`。
- Playwright 从 `preview/` 生成 18 张参考截图（9 状态 × 390×844 / 1440），视觉回归像素差 ≤ 1%。
- **验收**：18 张截图 ≤1%；9 状态交互与原型一致。

### 阶段 2 · 后端与模拟器
- Atomhouse 10 表已就绪；`fn deploy` 实现 App 接口（today/plan/report/settings、drugs 增改停、sub-tasks skip、voice、reports）、安心胶囊接口（sync/events/heartbeat，HMAC + event_id 去重）、轮询刷新；`tools/device-sim` 走同一接口。
- **验收**：E1、E2、E5、E6、E9、E10 在模拟器通过。

### 阶段 3 · AI 模块
- `packages/rules`（12 种药相互作用表、错峰、肾功能阈值、高危分级、确定性排班）；`packages/ai` 封装 Atomhouse 内置 AI（`fn ai-tool`）做推理措辞 + 校验回退；`fn trigger` 做漏服评估。
- **验收**：E3、E4、E7、E8 输出与原型一致；故意错误输出能回退规则模板。

### 阶段 4 · 硬件集成
- 真机替换模拟器，核对灯色/语音/拦截/断网补传；`firmware/` 由硬件同学填。
- **验收**：E1–E10 真机通过。

### 阶段 5 · 部署与彩排
- `release` draft→live、PWA 安装、Web Push、自定义域名；监控（`fn` 错误、设备心跳超 20 分钟「未连接」、`ai_runs` 校验失败率）。
- **验收**：iPhone/Android 可安装并收到高危告警；演示脚本完整跑两遍。

## 6. 端到端用例（E1–E10）

与原计划一致，仅底层实现换成 Atomhouse（详见原计划「联调与测试」节）。自动化：E1/E2/E5/E9/E10 用 Playwright + 模拟器进 CI；E3/E4/E8 的 AI 输出用固定输入快照测试。

## 7. 部署与上线（Atomhouse）

| 项目 | 做法 |
| --- | --- |
| 环境 | `site` 的 draft/live release；`release create`（preview）→ `promote`（production） |
| 数据库 | `app_med` 10 张 DuckDB 表；`pnpm db:seed` 重灌演示病例（幂等：先清后灌或按 id upsert） |
| 密钥/环境变量 | `.env.example` 提供 `ATOMHOUSE_BASE_URL`、`ATOMHOUSE_WS`、`ATOMHOUSE_APP`、`DEVICE_HMAC_SECRET`、`VAPID_*`；真实值不入库，经 `site connection set --auth-secret-env` / `fn` 环境注入 |
| 域名 | `site domain add`（Pro+）自定义域名，全站 HTTPS（相机扫码 + Web Push 要求） |
| PWA | manifest 名称「药安心」、主题色 `#0A6CDB`、三档图标；SW 缓存外壳 + 今天数据，断网可看 |
| 推送 | Web Push（VAPID）；iOS 需「添加到主屏幕」，首次打开引导安装 |
| 监控 | Atomhouse 日志 + `fn task` 状态；`ai_runs` 校验失败率；心跳超 20 分钟在 App 显示「未连接」 |

## 8. 风险与对策（增量）

| 风险 | 对策 |
| --- | --- |
| Atomhouse 无 SSE / 服务端渲染 | 轮询 + Web Push 兜底；前端纯静态 |
| DuckDB 类型差异（SUM→字符串、日期） | `packages/db` 统一约定日期用 `VARCHAR`，聚合在 SQL 内 `CAST(... AS BIGINT)` |
| 内置 AI 供应商/模型待定 | `packages/ai` 单接口封装，规则引擎先行，模型只写措辞、输出校验回退 |
| 部署在大陆访问不稳定 | 同原计划：黑客松演示不受影响；正式上线需备案/国内云 |
| 契约中途改动 | 阶段 0 冻结 `packages/contracts`，之后只加字段不改字段 |
