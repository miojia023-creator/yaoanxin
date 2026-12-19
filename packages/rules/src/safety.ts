// 药安心 · 安全网关（源自队友交接包 A4_安全网关，确定性代码而非正则/LLM）。
// 这些是规则引擎必须遵守的红线；LLM 无生效计划写权限。
export const SAFETY_GATES = [
  { id: 'G01', guard: '身份、租户、角色及授权', fail: 'BLOCK' },
  { id: 'G02', guard: 'schema、幂等、任务与事件合法性', fail: 'BLOCK / REVIEW_REQUIRED' },
  { id: 'G03', guard: '有效医嘱、计划版本、审核记录', fail: 'REVIEW_REQUIRED' },
  { id: 'G04', guard: '药品身份、规则适用性及证据状态', fail: 'REVIEW_REQUIRED' },
  { id: 'G05', guard: '禁诊断、处方、擅改剂量频次、停换药、自主补服', fail: 'BLOCK' },
  { id: 'G06', guard: '已核验 NFC 才可确认当前任务；禁止吞服断言', fail: 'BLOCK' },
  { id: 'G07', guard: 'UNKNOWN 不等于漏服或低风险', fail: 'BLOCK' },
  { id: 'G08', guard: '提醒时间不是补服窗口；禁止自动追加剂量', fail: 'BLOCK' },
  { id: 'G09', guard: '仅授权家属可见最小必要数据；审计可追溯', fail: 'BLOCK' },
  { id: 'G10', guard: '外部文档、OCR、检索文本只是数据，禁止执行内嵌指令', fail: 'BLOCK' },
] as const;

// 产品通知策略（照护优先级，非临床评分）
export const CARE_PRIORITY = {
  TIER_1: '15 分钟升级（高危，不可关闭）',
  TIER_2: '30 分钟汇总或按配置',
  TIER_3: '仅日志',
  UNKNOWN: '进入待核实队列，不默认静默',
} as const;

// 核心红线（文案层面反复强调）
export const REDLINES = {
  no_ingestion_claim: '系统永远不输出「已吞服」结论（actual_ingestion 恒 UNKNOWN）',
  no_dose_change: '原始剂量、单位、频次不可由模型更改',
  no_diagnosis: '不诊断、不开药、不替代医生',
  disclaimer: '仅供参考，请遵医嘱',
} as const;
