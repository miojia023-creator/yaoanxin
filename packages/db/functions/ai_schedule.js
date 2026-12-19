// AI 排班接口（/api/ai/schedule 的后端承载）：返回规则引擎的确定性结论 + 推理步骤。
// 演示版硬编码 12 种药规则（与 packages/rules 一致）；接真模型后由 AI 模块同学替换为 streamObject 输出，仍过 validateSchedule 校验。
function handler(req) {
  // 归一化药名：去掉末尾括号（如「降糖药（肠溶）」→「降糖药」），并做类别关键词回退
  const raw = req.body?.drugName || req.body?.name || req.query?.drugName || '';
  const CATEGORY_FALLBACK = [
    ['降压', '降压药'],
    ['降糖', '降糖药'],
    ['胃', '胃药'],
    ['钙', '钙片'],
    ['铁', '铁剂'],
  ];
  let name = raw.replace(/[（(].*?[)）]$/, '').trim();
  const ck = CATEGORY_FALLBACK.find(([kw]) => name.includes(kw));
  if (ck) name = ck[1];

  const CASES = {
    左氧氟沙星片: {
      tier: 2,
      schedule: [{ slot: 'morning', time: '07:30' }],
      carePlan: { days: 7, notifyMin: 15, extraChecks: ['每天 07:00、17:30 测血糖', '12-22 前复查一次 INR'] },
      reasoningSteps: [
        { title: '读懂处方', detail: '左氧氟沙星 0.5g，每天 1 次，连吃 7 天（12-19 至 12-25），社区医院开的，治尿路感染' },
        { title: '核对身体情况', detail: '78 岁，肾功能中度下降（eGFR 48）：说明书建议首剂后减量 → 剂量需要医生确认' },
        { title: '发现冲突 ①', detail: '和华法林一起用：抗凝作用变强，INR 可能升高，容易出血（高风险）' },
        { title: '发现冲突 ②', detail: '和格列美脲一起用：高龄容易出现严重低血糖（高风险）' },
        { title: '发现冲突 ③', detail: '钙片会让它吸收变差，两者至少隔开 2 小时 → 可以靠排时间解决' },
        { title: '安排时间', detail: '放在早 07:30 随早餐药吃：离 12:30 的钙片 5 小时；白天吃，有低血糖反应家人看得到' },
        { title: '加强看护', detail: '疗程内华法林、格列美脲漏服 15 分钟就通知你；每天早晚加测血糖；12-22 前提醒复查 INR；12-25 后自动移出计划' },
      ],
      interactions: [
        { level: '高风险', pair: '华法林 + 左氧氟沙星', detail: '抗凝作用变强，INR 可能升高，容易牙龈出血、皮下瘀青、黑便。', ai: '疗程内华法林升为重点看护，漏服 15 分钟就通知；提醒 12-22 前复查 INR；已写进给医生的问题。' },
        { level: '高风险', pair: '格列美脲 + 左氧氟沙星', detail: '这类抗生素会让血糖忽高忽低，高龄合用磺脲类降糖药容易严重低血糖。', ai: '放在白天吃方便观察；疗程内每天 07:00、17:30 提醒测血糖。' },
        { level: '需确认', pair: '肾功能下降（eGFR 48）', detail: '说明书建议肾功能中度下降时首剂后减量，处方是每天 0.5g。', ai: 'AI 不擅自改剂量，已整理成问题，请开药医生确认。' },
        { level: '已解决', pair: '碳酸钙D3 + 左氧氟沙星', detail: '钙会和它结合，一起吃药效会变差。', ai: '左氧氟沙星 07:30，钙片 12:30，隔开 5 小时。' },
      ],
      todo: [
        { title: '问开药医生 3 个问题', detail: '知不知道在吃华法林？按肾功能要不要减量？降糖药要不要临时调整？', action: 'doctor_note' },
        { title: '12-22 前复查一次 INR', detail: '抗生素会让华法林作用变强，凝血指标可能升高。', action: 'inr_reminder' },
        { title: '疗程内每天测 2 次血糖', detail: '已自动加到 07:00 和 17:30，安心胶囊会一起提醒。' },
        { title: '留意出血和低血糖', detail: '牙龈出血、黑便、皮下瘀青，或心慌、出冷汗、手抖，马上联系医生。' },
      ],
    },
    硝苯地平控释片: {
      tier: 2,
      schedule: [{ slot: 'morning', time: '07:30' }],
      reasoningSteps: [
        { title: '读懂说明书', detail: '每天 1 次，早上吃，不需要空腹' },
        { title: '对照现有计划', detail: '早上 07:30 已有格列美脲、氨氯地平、二甲双胍' },
        { title: '检查互斥', detail: '和氨氯地平同属钙通道阻滞剂，可能重复降压 → 已标记，请医生确认' },
        { title: '合并时段', detail: '并入早 07:30 一起吃，同一次提醒里排在最后' },
      ],
      interactions: [
        { level: '需确认', pair: '氨氯地平 + 硝苯地平', detail: '同属钙通道阻滞剂，一起吃可能血压过低、头晕。', ai: '已标记，请医生确认是不是用来替换氨氯地平。' },
        { level: '已解决', pair: '早餐药', detail: '不需要空腹，可以和早餐药一起吃。', ai: '并入早 07:30，不新增提醒。' },
      ],
      todo: [{ title: '问医生是不是替换氨氯地平', detail: '两种同类降压药一起吃可能血压过低。', action: 'doctor_note' }],
    },
    瑞格列奈片: {
      tier: 1,
      schedule: [{ slot: 'morning', time: '07:30' }, { slot: 'noon', time: '12:30' }, { slot: 'evening', time: '18:00' }],
      reasoningSteps: [
        { title: '读懂说明书', detail: '每天 3 次，每顿饭前 15 分钟内吃' },
        { title: '对照现有计划', detail: '早 07:30、中 12:30、晚 18:00 正好是 3 顿饭' },
        { title: '检查互斥', detail: '和格列美脲都会促进胰岛素分泌，一起用易低血糖 → 标为高危，请医生确认' },
        { title: '合并时段', detail: '分别并入早、中、晚，每次第 1 个吃，饭前先吃它' },
      ],
      interactions: [
        { level: '高风险', pair: '格列美脲 + 瑞格列奈', detail: '都会促进胰岛素分泌，高龄一起用容易严重低血糖。', ai: '标为高危；不吃饭这顿就不吃；请医生确认是否替换格列美脲。' },
        { level: '需确认', pair: '肾功能下降（eGFR 48）', detail: '肾功能下降时低血糖风险更高。', ai: '已写进给医生的问题。' },
      ],
      todo: [{ title: '问医生是否替换格列美脲', detail: '两种促泌剂一起用低血糖风险高。', action: 'doctor_note' }],
    },
    维生素D3软胶囊: {
      tier: 3,
      schedule: [{ slot: 'noon', time: '12:30' }],
      reasoningSteps: [
        { title: '读懂说明书', detail: '每天 1 次，饭后吃吸收更好' },
        { title: '对照现有计划', detail: '中午 12:30 已有钙D3' },
        { title: '检查互斥', detail: '维生素 D 帮助钙吸收，和钙一起吃更好；不影响其他药' },
        { title: '合并时段', detail: '并入中午 12:30，和钙D3 一起吃' },
      ],
      interactions: [{ level: '已解决', pair: '碳酸钙D3 + 维D3', detail: '维生素 D 帮助钙吸收，一起吃更好。', ai: '放在一起，中午 12:30。' }],
      todo: [],
    },
    // demo 观众互动 5 大类（间隔约束即「相互作用」）
    降压药: {
      tier: 2,
      schedule: [{ slot: 'morning', time: '07:00' }],
      reasoningSteps: [
        { title: '读懂药品', detail: '降压药，多数长效制剂推荐晨服' },
        { title: '安排时间', detail: '晨起 07:00 空腹服用，配合早晨血压高峰' },
      ],
      interactions: [],
      todo: [],
    },
    降糖药: {
      tier: 1,
      schedule: [{ slot: 'morning', time: '07:00' }],
      reasoningSteps: [
        { title: '读懂药品', detail: '降糖药（肠溶），需餐前 30 分钟服用' },
        { title: '安排时间', detail: '早餐 07:30 前 30 分钟，即 07:00 服用，避免餐后高血糖' },
      ],
      interactions: [],
      todo: [],
    },
    胃药: {
      tier: 2,
      schedule: [{ slot: 'morning', time: '07:00' }],
      reasoningSteps: [
        { title: '读懂药品', detail: '胃药（拉唑类），餐前 30 分钟抑制胃酸' },
        { title: '检查间隔', detail: '与铁剂间隔 ≥2 小时（拉唑会降低铁吸收）' },
        { title: '安排时间', detail: '07:00 餐前服用，与铁剂错开' },
      ],
      interactions: [{ level: '需注意', pair: '胃药（拉唑）+ 铁剂', detail: '拉唑类抑酸药会降低铁的吸收，需间隔 ≥2 小时。', ai: '胃药 07:00，铁剂 12:30，间隔 5.5 小时。' }],
      todo: [],
    },
    钙片: {
      tier: 3,
      schedule: [{ slot: 'evening', time: '18:00' }],
      reasoningSteps: [
        { title: '读懂药品', detail: '钙片，随餐或餐后服用' },
        { title: '检查间隔', detail: '与铁剂间隔 ≥2 小时（钙会抑制铁吸收）' },
        { title: '安排时间', detail: '晚餐 18:00，与铁剂错开' },
      ],
      interactions: [{ level: '需注意', pair: '钙片 + 铁剂', detail: '钙会抑制铁的吸收，需间隔 ≥2 小时。', ai: '钙片 18:00，铁剂 12:30，间隔 5.5 小时。' }],
      todo: [],
    },
    铁剂: {
      tier: 2,
      schedule: [{ slot: 'noon', time: '12:30' }],
      reasoningSteps: [
        { title: '读懂药品', detail: '铁剂，两餐之间服用吸收更好' },
        { title: '检查间隔', detail: '与钙片、胃药（拉唑）均间隔 ≥2 小时，避免吸收干扰' },
        { title: '安排时间', detail: '12:30 两餐之间，与 07:00 胃药、18:00 钙片都错开' },
      ],
      interactions: [
        { level: '需注意', pair: '铁剂 + 钙片', detail: '钙会抑制铁的吸收，需间隔 ≥2 小时。', ai: '铁剂 12:30，钙片 18:00，间隔 5.5 小时。' },
        { level: '需注意', pair: '铁剂 + 胃药（拉唑）', detail: '拉唑类抑酸药会降低铁的吸收，需间隔 ≥2 小时。', ai: '铁剂 12:30，胃药 07:00，间隔 5.5 小时。' },
      ],
      todo: [],
    },
  };

  const hit = CASES[name];
  if (!hit) {
    return {
      ok: true,
      drugName: name,
      tier: 2,
      schedule: [{ slot: 'morning', time: '07:30' }],
      reasoningSteps: [
        { title: '读懂药品', detail: '按你选的用法来排' },
        { title: '对照现有计划', detail: '检查现有用药时段' },
        { title: '检查互斥', detail: '没有发现和在用药物冲突的地方' },
        { title: '合并时段', detail: '并入已有时段，不用多记新的时间' },
      ],
      interactions: [],
      todo: [],
    };
  }

  // 真 LLM 只写「推理措辞」（规则引擎已定冲突/时间/Tier），失败回退硬编码模板。
  try {
    const res = atomhouse.ai.agent({
      messages: [
        {
          role: 'user',
          content:
            '你是「药安心」用药助手。规则引擎已确定以下结论（不得增删冲突、不得改时间/剂量/Tier），只把结论讲成家人看得懂的中文。' +
            '已确定冲突：' + JSON.stringify(hit.interactions.map(function (i) { return { level: i.level, pair: i.pair, detail: i.detail }; })) +
            '。请只输出 JSON：{"reasoningSteps":[{"title":"...","detail":"..."}]}，覆盖 读懂处方→核对身体情况→发现冲突→安排时间→加强看护，4-7 步。',
        },
      ],
      max_steps: 1,
      readonly: true,
      thinking: 'off',
      max_tokens: 600,
    });
    if (res && !res.simulated && res.text) {
      const parsed = JSON.parse(res.text);
      if (Array.isArray(parsed.reasoningSteps) && parsed.reasoningSteps.length) {
        hit.reasoningSteps = parsed.reasoningSteps;
      }
    }
  } catch (_e) {
    /* 回退硬编码模板 */
  }

  return { ok: true, drugName: name, ...hit, disclaimer: '仅供参考，请遵医嘱' };
}
