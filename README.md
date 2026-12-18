# 药安心（Atomhouse 原生）

面向居家慢病老人及其家人的服药软硬件 + AI 生态。硬件「安心胶囊」到点提醒与核对，Web App（PWA）录药/计划/告警/报告/设置，AI Agent 排班/风险分级/冲突处理。

## 目录

- `apps/web` — Vite + React + TS + Tailwind 静态 PWA（阶段 1 还原界面）
- `packages/contracts` — Zod 契约 + 常量 + 类型化种子（冻结，只加字段不改字段）
- `packages/rules` — 规则引擎（阶段 3）
- `packages/ai` — AI 接口封装（阶段 3）
- `packages/db` — Atomhouse 表结构 + 建表/种子脚本（阶段 0 落地）
- `tools/device-sim` — 安心胶囊模拟器（阶段 2）
- `firmware/` — 固件（硬件同学维护）

## 快速开始

```bash
pnpm install
pnpm --filter @yaoanxin/web dev          # 前端开发
pnpm build                               # 前端构建
node packages/db/scripts/apply-schema.mjs  # 在 med App 建 10 张表（幂等）
node packages/db/scripts/seed.mjs          # 灌入王秀兰演示病例（幂等）
```

环境变量见 `.env.example`。部署用 Atomhouse（复用 App `med`），详见 `docs/atomhouse-plan.md`。

## 原则

- 原型即规格：布局/颜色/字号/文案/交互时长/Mock 数据 100% 按原型，偏离先确认。
- 硬件统一叫「安心胶囊」；包装贴纸叫「X 色贴纸」；不显示使用者姓名；称呼来自设置（默认「妈妈」，本人模式「您」）。
- 样式只取设计令牌；药品色与 LED/NFC 一一对应，色点旁始终带颜色文字；红色只用于高危漏服与冲突。
- AI 有边界：冲突/时间/看护等级由规则引擎决定，大模型只写措辞，输出过校验、失败回退模板；所有结论附「仅供参考，请遵医嘱」。
- 只用虚构演示病例（王秀兰），不提交密钥。
