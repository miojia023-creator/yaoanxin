# AI 模块接入说明（给 AI 模块同学）

> 本文档说明「你（AI 模块同学）」需要实现什么、怎么自测、边界在哪。规则引擎与前端已就绪，你只需实现「大模型写措辞」这一小块，**不要**重写规则引擎或前端。

## 1. 分工边界（务必先看）

| 谁 | 负责 | 状态 |
| --- | --- | --- |
| 构建 Agent（我） | `packages/rules` 规则引擎（12 药相互作用/错峰/分级/漏服评估）、`packages/ai` 接口 + 校验回退、前端、后端、模拟器 | ✅ 已完成并验证 |
| **你（AI 同学）** | ① 实现一个**真 LLM 的 `AiProvider`**（替换 `ruleProvider`）；② 规则 JSON 的**临床出处 + 药师审核** | 待你实现 |

**红线**：冲突、时间、看护等级**由规则引擎决定**，模型只写推理说明与措辞；模型输出**必须过校验**，不通过就回退规则模板；AI 不改剂量、不诊断、不开药；所有结论附「仅供参考，请遵医嘱」。

## 2. 你要实现的接口（`packages/ai/src/index.ts`）

```ts
export interface AiProvider {
  scheduleReasoning(input: {
    drugName: string; spec: string; freq: string; dose: number;
    currentDrugs: Drug[]; patient: Patient;
    opts?: { course?: { days: number; start: string; end: string }; barcode?: string };
  }): Promise<AiScheduleResult>;

  missedEvalWording(drug: Drug, overdueMin: number, now: string): Promise<MissedEval>;

  doctorNote(facts: { patient: string; conflicts: string[] }): Promise<string>;
}
```

- `AiScheduleResult` / `MissedEval` / `Drug` / `Patient` 的类型都在 `packages/contracts/src/schema.ts`（**契约已冻结，只加字段不改字段**）。
- 你只需**新建一个文件**（如 `packages/ai/src/llm-provider.ts`）导出实现该接口的对象，然后替换 `apps/web` 或 `packages/ai` 里的 `ruleProvider` 引用。

## 3. 校验与回退（已经写好，你会自动被保护）

```ts
// packages/ai/src/index.ts
export function validateSchedule(rule: AiScheduleResult, model: AiScheduleResult | null): AiScheduleResult | null;
export async function scheduleWithFallback(provider, input): Promise<AiScheduleResult>;
```

- 模型输出必须与规则引擎一致：**冲突集合（level|pair）、排班时刻、Tier** 完全一致，且带推理步骤；任一不符 → 回退 `ruleProvider` 的规则模板。
- 所以**你写错/编造冲突，系统会自动回退**，演示不会崩。

## 4. 自测

```bash
cd yaoanxin
pnpm install
pnpm -r typecheck                      # 全绿
pnpm tsx packages/rules/smoke.ts       # 规则引擎 E3/E4/E7/E8 与原型一致
pnpm tsx packages/ai/smoke.ts          # 校验回退 4 类用例
```

把你的 `llm-provider.ts` 接上后，把 `scheduleWithFallback(你的provider, input)` 的结果和 `ruleProvider` 比对即可确认。

## 5. 你还可以补：规则 JSON 的临床出处

`packages/rules/src/index.ts` 里的 `INTERACTIONS` / `KIDNEY_RULES` / `SPACING` / `TIER` 是演示用的整理版。正式版需要：每条规则注明出处（文献/说明书/权威数据库），并经药师审核。**直接在原结构上加 `source` 字段即可（只加字段不改字段）**，不要改现有字段语义。

## 6. 模型供应商

计划默认 Claude（经 Atomhouse 内置 AI 或外部 HTTP）。接入时把供应商差异**封在 `packages/ai` 内**，对外只暴露 `AiProvider` 这一个接口——换供应商不影响前端和后端。

---

> 有任何字段/接口不够用的，在 `packages/contracts` 上**只加不改**，并在 PR 里说明，三方确认后再合。
