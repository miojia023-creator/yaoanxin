// 药安心 · 应用状态层：忠实移植原型 Main.dc.html 的 `fresh()` / `applyDemo()` / 各交互方法 / `renderVals()`。
// 状态拆成 React Context；`deriveVals(state)` 等价于 renderVals()，组件只消费它，不直接改状态。
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DRUG_COLORS,
  DOSE_LABEL,
  SLOTS,
  TIER_LABEL,
  FREQS,
  barcodes,
  drugs as seedDrugs,
  stoppedDrugs as seedStopped,
  logs as seedLogs,
  trend as seedTrend,
  type BarcodeEntry,
  type Drug,
  type ColorId,
  type SlotId,
} from '@yaoanxin/contracts';
import { board, bridgeMode, readConfirmations, readDrugs, writeDrug, beijing, colorMap } from '../lib/edgitalk/adapter';
import { colors as deviceColors, toWav, nextReminder, displayMinute, type Preferences, type Snapshot } from '../lib/edgitalk/device.mjs';
import { record } from '../lib/edgitalk/voice';
import { api } from '../lib/api';
import demoBarcodes from '../lib/demoBarcodes.json';
import { DEMO_CATEGORIES } from '@yaoanxin/rules';

export type Mode = 'family' | 'self';
export type Tab = 'today' | 'plan' | 'report' | 'settings';
export type DemoId = 'normal' | 'review' | 'alert' | 'lowbat' | 'stop' | 'scan' | 'add' | 'report' | 'settings';
export type SheetKind = 'add' | 'edit' | null;
export type AddStep = 'scan' | 'confirm' | 'thinking' | 'result';
export type LogFilter = 'all' | 'taken' | 'missed' | 'blocked' | 'stopped';

export interface State {
  boardData?: Snapshot;
  prefsRev?: number;
  prefsDirty?: boolean;
  savingPrefs?: boolean;
  boardError?: string;
  narrow: boolean;
  dev: boolean;
  showDemo: boolean;
  toast: string;
  mode: Mode;
  callName: string;
  voice: string;
  recState: 'idle' | 'recording' | 'done';
  recSec: number;
  uploadName: string;
  audioPhase?: 'idle' | 'converting' | 'sending' | 'local' | 'done' | 'error';
  audioError?: string;
  wav?: Blob;
  volume: string;
  remindMin: number;
  repeatMin: number;
  notifyMin: number;
  font: 'normal' | 'large' | 'xl';
  prevFont: 'normal' | 'large' | 'xl' | null;
  syncAt: string;
  tab: Tab;
  demo: DemoId;
  battery: number;
  alert: boolean;
  pastWindow: boolean;
  alertModal: boolean;
  alertDetail: boolean;
  resolved: null | 'skipped';
  drugs: Drug[];
  stopped: Drug[];
  planVer: number;
  openSlot: SlotId | null;
  showStopped: boolean;
  sheet: SheetKind;
  editId: string | null;
  draft: { dose: Drug['dose']; slots: Record<string, string> } | null;
  addStep: AddStep;
  addMode: 'scan' | 'manual';
  scanIdx: number;
  scanned: BarcodeEntry | null;
  scannedCode: string | null;
  scanMissed: boolean;
  addCategory: string | null;
  addName: string;
  addDose: number;
  addFreq: string;
  addTimes?: Partial<Record<SlotId,string>>;
  addResultId: string | null;
  addMeta: Record<string, unknown> | null;
  aiIdx: number;
  note: { kind: string; id: string } | null;
  stopId: string | null;
  report: boolean;
  logFilter: LogFilter;
  extraLogs: LogEntry[];
  // 后端联调：来自 /fn/today 的分任务状态与设备电量（键为 drugId@slot）
  remoteStatuses: Record<string, string> | null;
  remoteBattery: number | null;
}

type LogEntry = { t: string; drug: string; color: ColorId; type: string; ev: string; short: string; detail?: string; src: string };

const volumes=['low','mid','high'] as const;
const fonts=['normal','large','xl'] as const;
const voices=['preset1','preset2','record','upload'];
function restorePrefs(p: Preferences): Partial<State> {
  const [prefsRev,volume,remindMin,repeatMin,notifyMin,mode,font,voice,callName]=p;
  return {prefsRev,volume:volumes[volume],remindMin,repeatMin,notifyMin,
    mode:mode?'self':'family',font:fonts[font],voice:voices[voice],callName,prefsDirty:false};
}

function addSchedule(s: State) {
  const freq = FREQS.find(f=>f.id===s.addFreq) ?? FREQS[0];
  return freq.slots.map(slot=>{
    const def = SLOTS.find(x=>x.id===slot)!;
    return { slot, time:s.addTimes?.[slot] ?? def.def };
  });
}

function demoLabel(code: string | null) {
  return demoBarcodes.find(item=>item.code===code || item.originalScan===code);
}

function customSteps(s: State): [string,string][] | undefined {
  if (bridgeMode || (!s.addMeta?.fromBarcode && demoLabel(s.scannedCode)) || Object.keys(s.addTimes ?? {}).length) {
    return [['核对药品',s.addName],['核对提醒时间',addSchedule(s).map(x=>x.time).join('、')],['保存计划',bridgeMode?'等待设备确认':'保存到当前页面']];
  }
}

function scheduleError(rows: {time:string}[]) {
  if (!rows.length || rows.some(r=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time))) return '请完整填写提醒时间';
  if (new Set(rows.map(r=>r.time)).size !== rows.length) return '同一药物的提醒时间不能重复';
  return '';
}

const cloneDrugs = (list: Drug[]) => list.map((d) => ({ ...d, schedule: d.schedule.map((s) => ({ ...s })) }));

function fresh(): Partial<State> {
  return {
    tab: 'today',
    demo: 'normal',
    battery: 82,
    alert: false,
    pastWindow: false,
    alertModal: false,
    alertDetail: false,
    resolved: null,
    drugs: cloneDrugs(seedDrugs),
    stopped: cloneDrugs(seedStopped),
    planVer: 12,
    openSlot: 'evening',
    showStopped: false,
    sheet: null,
    editId: null,
    draft: null,
    addStep: 'scan',
    addMode: 'scan',
    scanIdx: 0,
    scanned: null,
    scannedCode: null,
    scanMissed: false,
    addCategory: null,
    addName: '',
    addDose: 1,
    addTimes: {}, addFreq: 'qd_m',
    addResultId: null,
    addMeta: null,
    aiIdx: 0,
    note: null,
    stopId: null,
    report: false,
    logFilter: 'all',
    extraLogs: [],
    remoteStatuses: null,
    remoteBattery: null,
  };
}

const PALETTE = Object.keys(DRUG_COLORS) as ColorId[];
const col = (id: ColorId) => {
  const base=DRUG_COLORS[id] || DRUG_COLORS.red;
  const index=colorMap.indexOf(id);
  return bridgeMode && index>=0 ? {...base,hex:deviceColors[index]} : base;
};

const DOSE_KEY = (n: number) => DOSE_LABEL[String(n)] ?? String(n);

// ---------- 派生值（等价 renderVals） ----------
export function deriveVals(s: State) {
  const narrow = s.narrow;
  const wide = !narrow;
  const edgeLogs=s.boardData?readConfirmations(s.boardData):[];
  const changes=s.boardData?.changes?.map(([at,id,kind,daily])=>{
    const info=s.boardData!.drugs.find(d=>d[0]===id);
    return {at,id,kind,t:at ? displayMinute(at).slice(5) : '时间未同步',
      drug:info?.[1] ?? '药物资料缺失',color:colorMap[info?.[2] ?? 7] ?? 'white',
      type:kind===3?'stopped':'plan',ev:kind===1?'新增':kind===2?'调整':'停用',
      short:daily?'每日 '+daily+' 次提醒':'已移除设备提醒',src:'安心胶囊'};
  });
  const clock=s.boardData?.now ? displayMinute(s.boardData.now) : beijing();
  const day=clock.slice(0,10);
  const edgeTitle=bridgeMode==='sim'?'模拟设备':'安心胶囊';
  const edgeStatus=s.boardError || (s.boardData?.now===0?'等待设备校时':!s.boardData?'正在连接':s.boardData.version!==s.planVer?'设备计划已变化，请关闭编辑后重新读取':('已同步 · 计划版本 '+s.boardData.version));
  const active = s.drugs.filter((d) => d.status === 'active');
  const effective = active.filter((d) => !d.needsReview);
  const review = active.filter((d) => d.needsReview);
  const alertOn = s.alert && s.resolved !== 'skipped';
  const now = bridgeMode ? clock.slice(11) : s.alert && s.pastWindow ? '22:10' : '18:42';
  const self = s.mode === 'self';
  const W = self ? '您' : s.callName || '家人';

  const cfStyle = (c: { level: string; pair: string; detail: string; ai: string }) => {
    const M: Record<string, [string, string, string, string]> = {
      高风险: ['#D92D20', '#FFFFFF', '#F3B3AD', '#FFF7F6'],
      中风险: ['#FFE7B3', '#6B3F00', '#F5D08A', '#FFFFFF'],
      需确认: ['#F5A524', '#3D2500', '#F5D08A', '#FFFBF2'],
      已解决: ['#00A396', '#FFFFFF', '#BFEDE7', '#F3FCFB'],
    };
    const m = M[c.level] || ['#EEF1F6', '#4A5A72', '#E3EAF4', '#FFFFFF'];
    return { ...c, chipBg: m[0], chipFg: m[1], bd: m[2], bg: m[3] };
  };

  const levo = active.find((d) => d.course);
  const hasSlot = (d: Drug, slot: SlotId) => d.schedule.some((x) => x.slot === slot);
  const slotTime = (d: Drug, slot: SlotId) => d.schedule.find((x) => x.slot === slot)?.time;

  // 分任务状态（对应今天页 BASE 基线）
  const BASE: Record<string, { s: string; t?: string }> = {
    'd_thy@morning': { s: 'taken', t: '06:48' },
    'd_glim@morning': { s: 'taken', t: '07:34' },
    'd_amlo@morning': { s: 'taken', t: '07:36' },
    'd_met@morning': { s: 'taken', t: '07:38' },
    'd_ca@noon': { s: 'missed' },
  };
  const statusOf = (d: Drug, slot: SlotId): { s: string; t?: string } => {
    const k = d.id + '@' + slot;
    if(bridgeMode) {
      const time=slotTime(d,slot);
      const hit=edgeLogs.find(e=>e.id===d.id && e.planned===day+' '+time && e.pills===d.dose);
      return hit?{s:'taken',t:hit.confirmed.slice(11)}:{s:'pending'};
    }
    if (d.isNew) return { s: 'new' };
    // 演示告警态优先
    if (s.alert) {
      if (k === 'd_warf@evening') return s.resolved === 'skipped' ? { s: 'skipped' } : { s: 'overdue' };
      if (k === 'd_met@evening') return s.resolved === 'skipped' ? { s: 'current' } : { s: 'queued' };
    }
    // 后端联调状态（来自 /fn/today）
    if (s.remoteStatuses && s.remoteStatuses[k]) return { s: s.remoteStatuses[k] };
    // 种子基线
    if (k === 'd_warf@evening') return { s: 'taken', t: '18:07' };
    if (k === 'd_met@evening') return { s: 'current' };
    return BASE[k] || { s: 'pending' };
  };

  let takenCount = 0;
  let dueTotal = 0;
  let missedToday = 0;
  let skippedToday = 0;
  type CurrentT = { d: Drug; c: { name: string; hex: string }; step: number; total: number; slot: (typeof SLOTS)[number] };
  const current = { v: null as CurrentT | null };

  const slots = SLOTS.map((sl) => {
    let step = 0;
    const list = effective.filter((d) => hasSlot(d, sl.id));
    const slotLabel=list.length ? [...new Set(list.map(d=>slotTime(d,sl.id)))].sort().join(' / ') : sl.def;
    const tasks = list.map((d) => {
      const st = statusOf(d, sl.id);
      const c = col(d.colorId);
      step += 1;
      const time = slotTime(d, sl.id);
      const textMap: Record<string, string> = {
        taken: (st.t || '') + ' 已吃', current: '正在提醒', queued: '等下一个', pending: time + ' 提醒',
        overdue: '没吃', missed: '漏了', skipped: '已跳过', new: '明天开始',
      };
      const fgMap: Record<string, string> = {
        taken: '#00796F', current: '#0A5BC0', queued: '#5B6B82', pending: '#5B6B82',
        overdue: '#B42318', missed: '#8A4B00', skipped: '#5B6B82', new: '#0A5BC0',
      };
      if (st.s !== 'new') dueTotal += 1;
      if (st.s === 'taken') takenCount += 1;
      if (st.s === 'missed' || st.s === 'overdue') missedToday += 1;
      if (st.s === 'skipped') skippedToday += 1;
      if (st.s === 'current' && !current.v) current.v = { d, c, step, total: list.length, slot: sl };
      return {
        s: st.s, name: d.name, hex: c.hex, colorName: c.name, half: d.dose === 0.5,
        doseText: DOSE_KEY(d.dose), stText: textMap[st.s], stFg: fgMap[st.s],
        rowBg: st.s === 'overdue' ? '#FFF4F3' : st.s === 'current' ? '#EAF4FF' : '#F4F7FB',
      };
    });
    const has = (k: string) => tasks.some((t) => t.s === k);
    const n = tasks.length;
    let summary = '';
    let sumFg = '#0B2D5E';
    let icon = 'wait';
    let iconBg = '#EEF1F6';
    let iconFg = '#5B6B82';
    if (!n) summary = '这个时段没有药';
    else if (has('overdue')) { summary = '华法林还没吃'; sumFg = '#B42318'; icon = 'alert'; iconBg = '#D92D20'; iconFg = '#FFFFFF'; }
    else if (has('current') || has('queued')) { const done = tasks.filter((t) => t.s === 'taken' || t.s === 'skipped').length; summary = '正在吃 · 第 ' + (done + 1) + ' 种，共 ' + n + ' 种'; sumFg = '#0A5BC0'; icon = 'now'; iconBg = '#EAF4FF'; iconFg = '#0A6CDB'; }
    else if (tasks.every((t) => t.s === 'taken')) { summary = n + ' 种药都吃了'; icon = 'done'; iconBg = '#00A396'; iconFg = '#FFFFFF'; }
    else if (has('missed')) { summary = '漏了 1 种 · 低危，已记录'; sumFg = '#8A4B00'; icon = 'alert'; iconBg = '#FFF4E0'; iconFg = '#8A4B00'; }
    else if (tasks.every((t) => t.s === 'pending' || t.s === 'new')) summary = n + ' 种药 · ' + slotLabel + ' 提醒';
    else { summary = '已处理'; icon = 'done'; iconBg = '#EEF1F6'; iconFg = '#4A5A72'; }
    const open = s.openSlot === sl.id;
    return {
      id: sl.id, label: sl.label, time: slotLabel, tasks, summary, sumFg,
      iconBg, iconFg, isDone: icon === 'done', isAlert: icon === 'alert', isNow: icon === 'now', isWait: icon === 'wait',
      open: open && n > 0,
    };
  });

  // 现在卡
  let nowCard: Record<string, unknown> = { show: false };
  if (!alertOn) {
    if (current.v) {
      nowCard = {
        show: true, eyebrow: '现在 · ' + current.v.slot.label + ' ' + current.v.slot.def, name: current.v.d.name, hex: current.v.c.hex,
        sub: DOSE_KEY(current.v.d.dose) + ' · 第 ' + current.v.step + ' 种，共 ' + current.v.total + ' 种',
        line: '安心胶囊亮着' + current.v.c.name + '灯，等' + W + '扫' + current.v.c.name + '色贴纸的药', glow: 'rgba(226,165,0,0.22)',
      };
    } else {
      nowCard = { show: true, eyebrow: '下一次 · 睡前 21:30', name: '阿托伐他汀钙片', hex: col('purple').hex, sub: '1 片', line: '到时间安心胶囊会亮紫灯提醒' + W, glow: 'rgba(142,78,198,0.2)' };
    }
  }

  if(bridgeMode){
    const next=!s.boardError && s.boardData && nextReminder(s.boardData);
    nowCard=next ? {show:true,eyebrow:(next.tomorrow?'明天服药 · ':'下次服药 · ')+next.time,name:next.name,
      hex:next.hex,sub:next.pills+' 粒',line:edgeTitle+' · '+edgeStatus,glow:'rgba(10,108,219,0.12)'}:{show:false};
  }
  // 安心胶囊
  const bat = s.remoteBattery ?? s.battery;
  const low = bat < 20;
  let fwText = '';
  let fwKey = '';
  if (alertOn && s.pastWindow) { fwText = '安心胶囊屏幕正在提示：已过安全时间，今晚不要补吃。'; fwKey = 'S6_ESCALATE'; }
  else if (alertOn) { fwText = '安心胶囊在闪红灯，已经第二次语音提醒' + W + '。'; fwKey = 'S6_ESCALATE'; }
  else if (current.v) { fwText = '安心胶囊亮着' + current.v.c.name + '灯，在等' + W + '扫' + current.v.c.name + '色贴纸的药。'; fwKey = 'S3_TASK_WAIT_NFC'; }
  else { fwText = '安心胶囊在待机，下次 21:30 提醒。'; fwKey = 'S0_IDLE'; }
  if(bridgeMode){fwText=edgeTitle+' · '+edgeStatus;fwKey=bridgeMode;}
  const hw = {
    batText: bridgeMode?'—':bat + '%', batPct: bat + '%', batColor: low ? '#D92D20' : '#00A396', batFg: low ? '#B42318' : '#0B2D5E',
    batW: String(Math.max(1.5, Math.round((bat / 100) * 15 * 10) / 10)), batNote: bridgeMode?'暂无电量数据':low ? '大约还能用 1 天' : '大约还能用 9 天',
    chipBg: low ? '#FFECEC' : '#F4F7FB', fwText, fwKey,
  };

  // AI 评估
  const past = s.pastWindow;
  const ai = {
    age: past ? '已过 4 小时' : '已超时 42 分钟',
    nowStep: past ? '已过安全时间，安心胶囊锁屏提示「切勿补服」' : 'AI 评估：还在安全时间内',
    head: past ? '已过安全时间：今晚不要补吃，等明晚' : '还来得及：今晚 10 点前可以补吃 1 片',
    headFg: past ? '#B42318' : '#0A5BC0',
    short: past ? '明晚 18:00 照常吃 1 片。安心胶囊已提示' + W + '不要补吃。' : (self ? '现在扫红色贴纸的药，吃 1 片就好。' : '先打个电话，提醒' + W + '扫红色贴纸的药、吃 1 片。'),
    body: past ? '距该吃的时间已超过 4 小时，今晚再吃会和明晚的剂量太近，增加出血风险。' : '华法林当天发现漏吃可以补；超过晚上 10 点，AI 会自动改成「不要补吃」。',
    redline: past ? '红线：明晚也只吃 1 片，绝不加倍' : '红线：任何情况下都不能一次吃 2 片',
    canMake: past ? 'false' : 'true',
    hasExtra: !!levo, extra: '提示：正在吃左氧氟沙星，华法林作用会变强，更不能加倍。',
    inBg: past ? 'transparent' : '#0B2D5E', inFg: past ? '#4A5A72' : '#FFFFFF',
    pastBg: past ? '#0B2D5E' : 'transparent', pastFg: past ? '#FFFFFF' : '#4A5A72',
  };

  // 计划
  const schedText = (d: Drug) =>
    SLOTS.filter((sl) => hasSlot(d, sl.id)).map((sl) => sl.label + ' ' + slotTime(d, sl.id)).join(' · ') +
    ' · 每次 ' + DOSE_KEY(d.dose) + (d.course ? ' · 疗程 ' + d.course.start + '–' + d.course.end : '');
  const drugRows = effective.map((d) => ({ name: d.name, hex: col(d.colorId).hex, isT1: d.tier === 1, isNew: !!d.isNew, schedText: schedText(d), id: d.id }));
  const reviewCards = review.map((d) => ({
    name: d.name, hex: col(d.colorId).hex, id: d.id,
    tag: d.blocked ? 'AI 建议暂缓' : '待核对剂量', tagBg: d.blocked ? '#D92D20' : '#F5A524', tagFg: d.blocked ? '#FFFFFF' : '#3D2500', bg: d.blocked ? '#FFF1F0' : '#FFF7E8',
    sub: (d.scannedAt || '') + ' 在安心胶囊上扫码添加' + (d.blocked ? ' · 和华法林、肾功能有冲突' : ''), btn: d.blocked ? '查看 AI 建议' : '核对剂量',
  }));
  const ums = bridgeMode ? effective.flatMap(d=>d.schedule.map(x=>({label:SLOTS.find(sl=>sl.id===x.slot)!.label, time:x.time,items:[{hex:col(d.colorId).hex}],count:'1 种',hasSub:false,sub:''}))).sort((a,b)=>a.time.localeCompare(b.time)) : SLOTS.map((sl) => {
    const inSlot = effective.filter((d) => hasSlot(d, sl.id));
    const times = [...new Set(inSlot.map(d=>slotTime(d,sl.id)))].sort();
    const items = inSlot.map((d) => ({ hex: col(d.colorId).hex }));
    return {
      label: sl.label, time: times.includes(sl.def) ? sl.def : times[0] ?? sl.def, items, count: items.length ? items.length + ' 种' : '无',
      hasSub: times.length > 1,
      sub: times.map(t=>t+' '+inSlot.filter(d=>slotTime(d,sl.id)===t).map(d=>d.short||d.name).join('、')).join('，'),
    };
  }).filter((u) => u.items.length > 0);
  const umsCount = bridgeMode && s.boardData ? s.boardData.items.filter(r=>r[1]>9).length : ums.length;
  const naiveTimes = effective.reduce((n, d) => n + d.schedule.length, 0);
  const stoppedList = changes ? changes.filter((c,i,all)=>c.kind===3 &&
    all.findIndex(x=>x.id===c.id)===i && !s.boardData!.items.some(item=>item[1]===c.id))
    .map(c=>({name:c.drug,hex:col(c.color).hex,line:c.t+' 停用'}))
    : s.stopped.map(x=>({name:x.name,hex:col(x.colorId).hex,line:bridgeMode ? '已停用' :
      x.stoppedAt+' 停用 · '+col(x.colorId).name+'色贴纸已失效 · 色号冷却到 '+x.colorCooldownUntil}));

  // 编辑
  let ed: Record<string, unknown> = { title: '', doses: [], slotOpts: [], times: [], notBlocked: true, blocked: false };
  const editing = s.sheet === 'edit' && s.draft && s.drugs.find((x) => x.id === s.editId);
  if (editing) {
    const d = editing;
    const c = col(d.colorId);
    const t = TIER_LABEL[d.tier];
    const dr = s.draft!;
    ed = {
      title: d.needsReview ? '核对剂量' : '药品详情', name: d.name, spec: d.spec, hex: c.hex, colorName: c.name,
      tierLabel: t.label, tierFg: t.fg, label: d.label || '', hasWarn: !!d.warn && !d.blocked, warn: d.warn || '',
      blocked: !!(d.blocked && d.needsReview), notBlocked: !(d.blocked && d.needsReview),
      reviewOpen: !!d.needsReview && !d.blocked, suggest: d.suggest || '早 07:30，每次 1 片',
      conflicts: (d.conflicts || []).map(cfStyle), cfCount: (d.conflicts || []).length,
      blockHead: '建议' + W + '先别吃' + (d.short || d.name),
      blockBody: W + (d.scannedAt || '').replace('今天 ', '今天 ') + ' 在安心胶囊上扫了这盒药（多半是自己买来治膝盖疼的）。它和正在吃的华法林、以及肾功能情况都有冲突。',
      saveLabel: !bridgeMode ? '保存到当前页面' : d.needsReview ? '确认，开始提醒' : '保存并同步到安心胶囊',
      doses: [0.5, 1, 2].map((v) => ({ value: v, label: DOSE_KEY(v), half: v === 0.5, on: dr.dose === v })),
      slotOpts: SLOTS.map((sl) => ({ id: sl.id, label: sl.label, on: sl.id in dr.slots })),
      times: SLOTS.filter((sl) => sl.id in dr.slots).map((sl) => ({ id: sl.id, label: sl.label, time: dr.slots[sl.id] })),
      id: d.id,
    };
  }

  // 扫码录药结果
  const rd = s.drugs.find((x) => x.id === s.addResultId);
  let r: Record<string, unknown> = {};
  if (rd) {
    const c = col(rd.colorId);
    const t = TIER_LABEL[rd.tier];
    const m = (s.addMeta || {}) as Record<string, any>;
    r = {
      name: rd.name, hex: c.hex, colorName: c.name, slotsText: SLOTS.filter((sl) => hasSlot(rd, sl.id)).map((sl) => sl.label + ' ' + slotTime(rd, sl.id)).join('、'),
      dose: DOSE_KEY(rd.dose), tierLabel: t.label, tierFg: t.fg, coolNote: m.coolNote || '', note: m.note || '',
      noteBg: m.warn ? '#FFF7E8' : '#DFF8F5', noteFg: m.warn ? '#5A3A00' : '#0B5F50',
      before: m.before || '', after: m.after || '', why: (m.why || []).map((t: string) => ({ text: t })),
      conflicts: (m.conflicts || []).map(cfStyle), cfCount: (m.conflicts || []).filter((x: { level: string }) => x.level !== '已解决').length,
      hasConflicts: (m.conflicts || []).length > 0,
      todo: (m.todo || []).map((x: { t: string; d: string; btn: string; act: string }, i: number) => ({ n: String(i + 1), t: x.t, d: x.d, btn: x.btn, hasBtn: !!x.btn, act: x.act })),
      hasTodo: (m.todo || []).length > 0,
      headTitle: m.severe ? '已加入计划 · ' + (m.conflicts || []).filter((x: { level: string }) => x.level === '需确认' || x.level === '高风险').length + ' 项要请医生确认' : bridgeMode ? '已同步到'+edgeTitle : '已加入当前演示计划',
      headSub: '每日提醒时间 ' + rd.schedule.map(x=>x.time).sort().join('、'), headBg: m.severe ? '#F5A524' : '#00A396',
      courseText: m.course ? ' · 疗程 ' + m.course.days + ' 天（' + m.course.start + '–' + m.course.end + '）' : '',
      plan: SLOTS.map((sl) => {
        const inSlot = effective.filter((d) => hasSlot(d, sl.id));
        const isIn = hasSlot(rd, sl.id);
        const times = [...new Set(inSlot.map(d=>slotTime(d,sl.id)))].sort();
        const note = isIn ? (rd.short || rd.name) + ' · ' + slotTime(rd, sl.id) : '';
        return { label: sl.label, time: times.join(' / '), hasNote: isIn, note, items: inSlot.map((d) => ({ hex: col(d.colorId).hex, ring: d.id === rd.id ? '0 0 0 3px #FFFFFF, 0 0 0 5px #0A6CDB' : 'inset 0 0 0 1.5px rgba(0,0,0,0.18)' })) };
      }).filter((p) => p.items.length > 0),
    };
  }

  const step = s.addStep;
  const stepNo = step === 'scan' ? 1 : step === 'confirm' ? 2 : 3;
  const sample = s.addMode==='scan' && !s.addMeta?.fromBarcode && demoLabel(s.scannedCode);
  const aiStepsSrc = (s.sheet === 'add' && s.addStep === 'thinking' ? aiStepsFor(s) : []) as [string, string][];
  const steps = aiStepsSrc.map((x, i) => {
    const done = i < s.aiIdx;
    const act = i === s.aiIdx;
    return {
      title: x[0], detail: done || act ? x[1] : '等待中…', mark: done ? '✓' : String(i + 1),
      bg: act ? '#EAF4FF' : done ? '#F4F7FB' : '#FFFFFF', dotBg: done ? '#00A396' : act ? '#0A6CDB' : '#A9B6C8', op: done || act ? '1' : '0.55',
    };
  });
  const add = {
    steps, existing: effective.filter((d) => !d.isNew).length,
    title: { scan: '扫码录药', confirm: s.addMode === 'manual' ? '手动录药' : '确认药品', thinking: sample ? '保存演示提醒' : 'AI 排班中', result: '录好了' }[step] || '',
    stepNo, p1: '#0A6CDB', p2: stepNo >= 2 ? '#0A6CDB' : '#E1E8F2', p3: stepNo >= 3 ? '#0A6CDB' : '#E1E8F2',
    isScan: step === 'scan', isConfirm: step === 'confirm', isThinking: step === 'thinking', isResult: step === 'result' && !!rd,
    fromScan: s.addMode === 'scan' && !!(s.scanned || s.scannedCode), isManual: s.addMode === 'manual',
    isSample: !!sample,
    scanMissed: s.scanMissed, scannedCode: s.scannedCode, categories: DEMO_CATEGORIES,
    code: s.scannedCode ?? s.scanned?.code ?? '', scanHint: '正在识别…',
    name: s.addName, specFull: s.scanned?.specFull ?? s.addMeta?.specFull, label: s.scanned?.label ?? s.addMeta?.label, r,
    doses: [0.5, 1, 2].map((v) => ({ value: v, label: DOSE_KEY(v), half: v === 0.5, on: s.addDose === v })),
    addTimes: s.addTimes,
    times: addSchedule(s).map(x=>({...x, label:SLOTS.find(y=>y.id===x.slot)!.label})),
    freqs: FREQS.map((f) => ({ label: f.label, id: f.id, on: s.addFreq === f.id })),
    submitBg: s.addName.trim() ? '#0A6CDB' : '#A9CCF5',
  };

  // 停药
  const sd = s.drugs.find((x) => x.id === s.stopId);
  const stop = sd ? { name: sd.name, hex: col(sd.colorId).hex, colorName: col(sd.colorId).name, cool: '01-01' } : {};

  // 纵向甘特
  const toMin = (t: string) => { const p = String(t).split(':'); return +p[0] * 60 + (+p[1] || 0); };
  const HP = 24;
  const H0 = 6;
  const H1 = 23;
  const gH = (H1 - H0) * HP + 'px';
  const gHours = [6, 8, 10, 12, 14, 16, 18, 20, 22].map((h) => ({ label: (h < 10 ? '0' : '') + h + ':00', top: (h - H0) * HP + 'px' }));
  const firstMin = (d: Drug) => Math.min(...d.schedule.map((x) => toMin(x.time)));
  const gCols = effective.slice().sort((a, b) => firstMin(a) - firstMin(b)).map((d) => {
    const c = col(d.colorId);
    return {
      short: d.short || d.name.slice(0, 4), hex: c.hex, ink: d.colorId === 'yellow' || d.colorId === 'white' ? '#0B2D5E' : '#FFFFFF',
      blocks: d.schedule.map((x) => ({ top: Math.round(((toMin(x.time) - H0 * 60) / 60) * HP - 11) + 'px', dose: d.dose === 0.5 ? '½' : String(d.dose) })),
    };
  });
  const gBands = SLOTS.map((sl) => {
    const n = effective.filter((d) => hasSlot(d, sl.id) && slotTime(d, sl.id) === sl.def).length;
    const y = ((toMin(sl.def) - H0 * 60) / 60) * HP;
    return { n, top: Math.round(y - 15) + 'px', mid: Math.round(y) + 'px', label: sl.label + ' ' + sl.def, count: n > 1 ? n + ' 种同服' : '单独吃', bg: n > 1 ? 'rgba(10, 108, 219, 0.10)' : 'rgba(10, 108, 219, 0.04)' };
  }).filter((b) => b.n > 0);
  const has = (id: string) => effective.some((d) => d.id === id);
  const gNotes: { text: string; bg: string; fg: string }[] = [];
  if (levo) gNotes.push({ text: '注意：左氧氟沙星（' + levo.course!.start + '–' + levo.course!.end + '）和华法林、格列美脲同时在用：INR 可能升高、容易低血糖，疗程内已加强看护。', bg: '#FFECEC', fg: '#7A1A12' });
  if (has('d_thy')) gNotes.push({ text: '优甲乐 06:45 空腹单独吃，和早餐药隔 45 分钟、和钙片隔 5 小时以上。', bg: '#EAF4FF', fg: '#0A3F86' });
  if (has('d_ca')) gNotes.push({ text: '钙D3 放在中午单独吃，和早、晚的药至少间隔 4 小时，避免影响吸收。', bg: '#DFF8F5', fg: '#06302C' });
  if (effective.some((d) => d.name === '硝苯地平控释片') && has('d_amlo')) gNotes.push({ text: '注意：早上同时有硝苯地平和氨氯地平，同属一类降压药，请医生确认是否重复。', bg: '#FFF7E8', fg: '#5A3A00' });

  // 设置
  const nm = s.callName || '您';
  const opt = (key: string, list: [string | number, string, string?][]) => list.map((it) => ({ label: it[1], size: it[2] || '17px', on: s[key as keyof State] === it[0], value: it[0] }));
  const set = {
    prefsReady:s.prefsRev!==undefined, prefsDirty:s.prefsDirty, savingPrefs:s.savingPrefs,
    sync: bridgeMode?edgeTitle+' · '+edgeStatus:'未连接开发板 · 当前为演示模式',
    modeOpts: ([['family', '我是家人 / 照护人', '帮长辈管药，有情况第一时间知道'], ['self', '我自己用', '我是吃药的人，字更大、说法更直接']] as [Mode, string, string][]).map((it) => ({ label: it[1], sub: it[2], on: s.mode === it[0], value: it[0] })),
    nameTitle: self ? '安心胶囊怎么称呼您？' : '安心胶囊怎么称呼 TA？',
    callName: s.callName,
    nameOpts: ['妈妈', '爸爸', '奶奶', '爷爷', '王阿姨'].map((n) => ({ label: n, on: s.callName === n })),
    voicePreview: nm + '，到时间吃药啦。',
    voiceCards: [
      { id: 'preset1', title: '预设声音 1 · 温和女声', sub: '真人录制，语速慢、吐字清楚', canPlay: true },
      { id: 'preset2', title: '预设声音 2 · 亲切男声', sub: '真人录制，声音沉稳', canPlay: true },
      { id: 'record', title: '自己录一段', sub: bridgeMode ? '录制 1–30 秒，停止后自动转为 WAV 并发送到设备' : '录制 1–30 秒，停止后在本机转为 WAV', canPlay:false },
      { id: 'upload', title: '上传音频文件', sub: 'MP3 / M4A / WAV 等，至少 1 秒，超过 59 秒自动截取前 59 秒', canPlay:false },
    ].map((v) => ({ ...v, on: s.voice === v.id, bd: s.voice === v.id ? '#0A6CDB' : '#D6DFEC', bg: s.voice === v.id ? '#EAF4FF' : '#FFFFFF', radioBd: s.voice === v.id ? '#0A6CDB' : '#A9B6C8', radioFill: s.voice === v.id ? '#0A6CDB' : '#FFFFFF' })),
    isRecord: s.voice === 'record', isUpload: s.voice === 'upload', recording:s.recState==='recording',
    recLabel: s.recState === 'recording' ? '正在录音… 点一下停止' : s.recState === 'done' ? '重新录一段' : '点一下开始录音',
    recHint: s.recState === 'recording' ? '已录 ' + s.recSec + ' 秒，30 秒自动停止' : '对着麦克风说：「' + nm + '，到时间吃药啦」',
    recBg: s.recState === 'recording' ? '#D92D20' : '#00796F', recGlow: s.recState === 'recording' ? 'rgba(217,45,32,0.18)' : 'rgba(0,121,111,0.15)',
    audioBusy: s.audioPhase==='converting' || s.audioPhase==='sending',
    audioPhase:s.audioPhase, audioError:s.audioError, wav:s.wav, uploadName:s.uploadName,
    volOpts: opt('volume', [['low', '小'], ['mid', '中'], ['high', '大']]),
    remindOpts: opt('remindMin', [[1, '1 分钟'], [3, '3 分钟'], [5, '5 分钟']]),
    repeatOpts: opt('repeatMin', [[5, '5 分钟'], [10, '10 分钟']]),
    notifyOpts: opt('notifyMin', [[15, '15 分钟'], [30, '30 分钟']]),
    notifyTitle: bridgeMode ? '多久未确认后停止重复提醒并进入核对' : self ? '多久没吃，通知家人' : '多久没吃，通知我',
    fontOpts: opt('font', [['normal', '标准', '17px'], ['large', '大', '20px'], ['xl', '特大', '24px']]),
  };

  // 报告/记录
  const missedCount = bridgeMode ? 0 : 5 + (s.alert ? 1 : 0);
  const denom = bridgeMode ? dueTotal : takenCount + missedToday + skippedToday;
  const todayRate = denom ? Math.round((takenCount / denom) * 100) : 100;
  const trendArr = (bridgeMode ? [] as number[] : seedTrend.slice(1)).concat([todayRate]);
  const bars = trendArr.map((v, i) => ({ h: Math.max(8, Math.round((v - 50) * 1.9)) + 'px', bg: i === trendArr.length - 1 ? '#0A5BC0' : v < 90 ? '#F5A524' : '#A9CCF5' }));
  const metrics = bridgeMode ? [
    {v:String(edgeLogs.length),l:'条确认',fg:'#00796F'},
    {v:String(takenCount),l:'次今日确认',fg:'#00796F'},
    {v:String(dueTotal),l:'次每日提醒',fg:'#0A5BC0'},
  ] : [
    { v: '212', l: '次按时', fg: '#00796F' },
    { v: String(missedCount), l: '次漏服', fg: '#B42318' },
    { v: '3', l: '次拦截', fg: '#8A4B00' },
  ];
  const stateLogs: LogEntry[] = s.alert
    ? [{ t: '12-18 18:30', drug: '华法林钠片', color: 'red', type: 'missed', ev: '漏服', short: '高危，已通知你', src: '安心胶囊 S6 + AI' }]
    : [{ t: '12-18 18:07', drug: '华法林钠片', color: 'red', type: 'taken', ev: '已服', short: '晚 · 1 片', src: '安心胶囊 S4' }];
  const allLogs:LogEntry[] = bridgeMode ? (changes ?
    [...edgeLogs,...changes].sort((a,b)=>b.at-a.at)
    : [...edgeLogs,...s.extraLogs].sort((a,b)=>b.t.localeCompare(a.t))) : s.extraLogs.concat(stateLogs, seedLogs as unknown as LogEntry[]);
  const FL: [LogFilter, string][] = [['all', '全部'], ['taken', '已服'], ['missed', '漏服'], ['blocked', '拦截'], ['stopped', '停药和调整']];
  const logFilters = FL.map((f) => ({ label: f[1], id: f[0], on: s.logFilter === f[0] }));
  const LT: Record<string, [string, string]> = {
    taken: ['#DFF8F5', '#00796F'], blocked: ['#FFF4E0', '#8A4B00'], missed: ['#FFECEC', '#B42318'],
    stopped: ['#EEF1F6', '#4A5A72'], plan: ['#EAF4FF', '#0A5BC0'], care: ['#F1ECFB', '#5B3A9E'],
  };
  const logs = allLogs.filter((l) => s.logFilter === 'all' || l.type === s.logFilter || (s.logFilter === 'stopped' && (l.type === 'plan' || l.type === 'care'))).slice(0, bridgeMode?30:10).map((l) => {
    const st = LT[l.type] || LT.plan;
    return { t: l.t, drug: l.drug, hex: col(l.color).hex, ev: l.ev, short: l.short, bg: st[0], fg: st[1] };
  });
  const reportRows = effective.map((d) => ({
    name: d.name, spec: d.spec,
    usage: SLOTS.filter((sl) => hasSlot(d, sl.id)).map((sl) => sl.label + ' ' + slotTime(d, sl.id)).join('、') + ' · 每次 ' + DOSE_KEY(d.dose),
    tier: TIER_LABEL[d.tier].label, since: d.since.slice(2), adh: d.adh != null ? d.adh + '%' : '新增',
  }));
  const combos = SLOTS.map((sl) => ({ label: sl.label, time: [...new Set(effective.filter(d=>hasSlot(d,sl.id)).map(d=>slotTime(d,sl.id)))].sort().join(' / ') || '—', actual: bridgeMode ? '—' : sl.actual, names: effective.filter((d) => hasSlot(d, sl.id)).map((d) => d.name).join(' + ') || '—' }));
  const reportWarf = bridgeMode ? edgeTitle+' · '+edgeLogs.length+' 条确认记录' : s.alert
    ? s.resolved === 'skipped'
      ? '华法林钠片 12-18 晚漏服 1 次，家属远程跳过、未补服（遵循禁双倍规则）；30 天依从率 96%，建议复查 INR。'
      : '华法林钠片 12-18 晚漏服 1 次（处理中），30 天依从率 96%，建议复查 INR。'
    : '华法林钠片 30 天依从率 96%，无漏服升级；晚间实际服药中位时间 18:08，建议按期复查 INR。';

  const navOf = (t: Tab) => {
    const on = s.tab === t;
    return { bg: on ? '#EAF4FF' : 'transparent', fg: on ? '#0A5BC0' : '#0B2D5E', fw: on ? 700 : 500, tab: on ? '#0A5BC0' : '#5B6B82' };
  };
  const DEMOS: [DemoId, string][] = [['normal', '正常已服'], ['review', '待核对剂量'], ['alert', '高危超时告警'], ['lowbat', '硬件低电量'], ['stop', '一键停药确认'], ['scan', '扫码录药'], ['add', '录入新药生效'], ['report', '报告预览'], ['settings', '设置']];

  return {
    wide, narrow, who: W, set, self,
    conds: ['房颤', '2 型糖尿病', '高血压', '甲减', '骨质疏松', '肾功能下降 eGFR 48'].map((t, i) => ({ text: t, bg: i === 5 ? '#FFF1D6' : '#F4F7FB', fg: i === 5 ? '#6B3F00' : '#0B2D5E' })),
    care: levo ? {
      show: true, chip: '疗程 ' + levo.course!.start + ' 开始 · 共 ' + levo.course!.days + ' 天 · 加强看护',
      title: W + '要吃左氧氟沙星，它和华法林、格列美脲有冲突',
      items: [
        { text: '华法林、格列美脲漏服 15 分钟就通知你（平时 30 分钟）' },
        { text: '每天 07:00、17:30 提醒测血糖' },
        { text: '12-22 前提醒复查一次 INR' },
        { text: levo.course!.end + ' 疗程结束后自动移出计划，看护恢复正常' },
      ],
      id: levo.id,
    } : { show: false, items: [], id: null },
    reviewBg: review.length && review[0].blocked ? '#FFF1F0' : '#FFF7E8', reviewDot: review.length && review[0].blocked ? '#D92D20' : '#F5A524',
    reviewText: review.length && review[0].blocked ? '：AI 建议先别吃，点开看原因' : '待你核对剂量',
    note: s.note ? { show: true, id: s.note.id, kind: s.note.kind } : { show: false },
    zoom: ({ normal: '1', large: '1.12', xl: '1.25' } as const)[s.font] || '1',
    gH, gHours, gCols, gBands, gNotes,
    deviceTitle: self ? '我的安心胶囊' : W + '的安心胶囊',
    chargeLabel: self ? '让安心胶囊响一下，提醒我充电' : '让安心胶囊提醒' + W + '充电',
    callLabel: self ? '给女儿打电话' : '给' + W + '打电话',
    careTitle: self ? '和家人说说话' : '和' + W + '说说话',
    careText: bridgeMode?edgeTitle+' · '+edgeStatus:self ? '早上的药都按时吃了，女儿在手机上也能看到。' : W + '早上的药都按时吃了。上次通话是 2 天前。',
    careCall: self ? '给女儿打个电话' : '打个电话',
    careVoice: self ? '听一句女儿的语音' : '发一句语音鼓励到安心胶囊',
    skipLabel: self ? '这次先不吃了' : '远程跳过这一次',
    patientTitle: self ? '王秀兰（我）' : W + ' · 王秀兰',
    patientSub: self ? '自己管理用药 · 78 岁' : '由你守护 · 78 岁',
    avatarChar: self ? '我' : (W.charAt(0) || '家'),
    shellDir: narrow ? 'column' : 'row', mainPad: narrow ? '8px 20px 170px' : '40px 48px 64px',
    boardCols: narrow ? 'minmax(0, 1fr)' : 'minmax(0, 1.5fr) minmax(300px, 1fr)',
    sideTop: narrow ? '0px' : '96px', h1Size: narrow ? '28px' : '34px',
    isToday: s.tab === 'today', isPlan: s.tab === 'plan', isReport: s.tab === 'report', isSettings: s.tab === 'settings',
    nav: { today: navOf('today'), plan: navOf('plan'), report: navOf('report'), settings: navOf('settings') },
    demos: DEMOS.map((d) => ({ id: d[0], label: d[1], on: s.demo === d[0] })),
    dev: s.dev,
    lockedReminders: s.boardData?.items.filter(([,id])=>id>9 && !effective.some(d=>d.id==='edge:'+id)).map(([time,id,n])=>{
      const info=s.boardData!.drugs.find(d=>d[0]===id);
      return {time, name:info?.[1] ?? '药物资料缺失', dose:n, hex:col(colorMap[info?.[2] ?? id-1] ?? 'white').hex};
    }) ?? [],
    showDemo: s.showDemo,
    edgeMode: bridgeMode, edgeTitle, edgeStatus, edgeRecords: edgeLogs.length,
    now, takenCount, dueTotal,
    lowBat: low, hw, planVer: s.planVer,
    alertCard: alertOn, resolvedCard: s.alert && s.resolved === 'skipped', alertModal: s.alertModal && alertOn, alertBadge: alertOn, ai,
    alertDetail: s.alertDetail, alertDetailLabel: s.alertDetail ? '收起提醒经过' : '查看提醒经过',
    nowCard,
    hasReview: review.length > 0, reviewName: review.length ? review[0].name : '',
    slots, activeCount: effective.length, drugRows, umsCount, naiveTimes, aiTotal: effective.length, reviewCards, ums,
    stoppedList, showStopped: s.showStopped, stoppedLabel: (s.showStopped ? '收起' : '已停用的药') + ' · ' + stoppedList.length + ' 种',
    showFab: narrow && (s.tab === 'today' || s.tab === 'plan'),
    showEdit: !!editing, ed, showAdd: s.sheet === 'add', add,
    showStop: !!sd, stop,
    sheetBox: narrow
      ? { position: 'fixed', left: 0, right: 0, bottom: 0, maxHeight: '94%', background: '#FFFFFF', borderRadius: '28px 28px 0 0', boxShadow: '0 -12px 40px rgba(27,43,72,0.2)', zIndex: 60, display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }
      : { position: 'fixed', top: 0, right: 0, bottom: 0, width: 'min(500px, 100%)', background: '#FFFFFF', boxShadow: '-12px 0 40px rgba(27,43,72,0.18)', zIndex: 60, display: 'flex', flexDirection: 'column', boxSizing: 'border-box' },
    metrics, bars, todayRate, logFilters, logs, missedCount,
    reportOpen: s.report, reportRows, combos, reportWarf,
    toast: s.toast, hasToast: !!s.toast, toastBottom: narrow ? '160px' : '32px',
    demo: s.demo,
  };
}

function fallbackAiSteps(s: State): [string, string][] {
  const freq = FREQS.find((f) => f.id === s.addFreq) || FREQS[0];
  const st = freq.slots.map((id) => { const x = SLOTS.find((y) => y.id === id)!; return x.label + ' ' + x.def; }).join('、');
  return [['读懂药品', '按你选的「' + freq.label + '」来排'], ['对照现有计划', st + ' 已经有药在吃，可以一起提醒'], ['检查互斥', '没有发现和在用药物冲突的地方'], ['合并时段', '并入 ' + st + '，不用多记新的时间']];
}

// AI 排班推理步骤（动画显示 + 本地回退共用同一来源）
function aiStepsFor(s: State): [string, string][] {
  const custom=customSteps(s);
  if(custom) return custom;
  if (s.addCategory) {
    const cat = DEMO_CATEGORIES.find((c) => c.id === s.addCategory);
    if (cat) {
      const slotLabel = SLOTS.find((x) => x.id === cat.slot)?.label || cat.slot;
      const steps: [string, string][] = [['识别药品', cat.name + ' · ' + cat.timing]];
      for (const sp of cat.spacing) steps.push(['检查间隔', '需与「' + sp.withName + '」间隔 ≥' + sp.minHours + ' 小时']);
      steps.push(['安排时间', slotLabel + ' ' + cat.time + ' · ' + cat.reason]);
      return steps;
    }
  }
  const b = barcodes.find((x) => x.name === s.addName.trim());
  if (b && s.addFreq === b.freq) return b.ai as [string, string][];
  return fallbackAiSteps(s);
}

// ---------- Context / Provider ----------
interface Ctx {
  state: State;
  vals: ReturnType<typeof deriveVals>;
  act: {
    set: (patch: Partial<State>) => void;
    applyDemo: (id: DemoId) => void;
    go: (tab: Tab) => void;
    toggleDev: () => void;
    toggleDemo: () => void;
    toggleStopped: () => void;
    toggleSlot: (id: SlotId) => void;
    openEdit: (id: string) => void;
    saveEdit: () => void;
    holdDrug: () => void;
    allowDrug: () => void;
    askStopFromEdit: () => void;
    confirmStop: () => void;
    cancelStop: () => void;
    openAdd: (opts?: { simulate?: boolean }) => void;
    recognize: () => void;
    manualAdd: () => void;
    onBarcodeDetected: (code: string, manualQuery?: boolean) => void;
    onManualCategory: (id: string) => void;
    submitAdd: () => void;
    editNew: () => void;
    closeSheet: () => void;
    toggleRec: () => void;
    onFile: (f: File | null) => void;
    saveSettings: () => void;
    retryAudio: () => void;
    previewVoice: () => void;
    onName: (v: string) => void;
    onCallName: (v: string) => void;
    setWinIn: () => void;
    setWinPast: () => void;
    toggleAlertDetail: () => void;
    callMom: () => void;
    skipTask: () => void;
    snooze: () => void;
    remindCharge: () => void;
    sendVoice: () => void;
    openReport: () => void;
    closeReport: () => void;
    printReport: () => void;
    openNote: (kind: string, id: string) => void;
    closeNote: () => void;
    copyNote: () => void;
    setLogFilter: (f: LogFilter) => void;
    flash: (msg: string) => void;
    noteText: (kind: string, id: string) => string;
    setMode: (m: Mode) => void;
    setDraftDose: (v: number) => void;
    toggleDraftSlot: (slot: SlotId) => void;
    setDraftTime: (slot: SlotId, time: string) => void;
    reviewNow: () => void;
  };
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setStateRaw] = useState<State>(() => {
    const base: State = {
      narrow: false, dev: false, showDemo: false, toast: '', mode: 'family', callName: '妈妈', voice: 'preset1', recState: 'idle', recSec: 0,
      uploadName: '', volume: 'mid', remindMin: 3, repeatMin: 5, notifyMin: 30, font: 'normal', prevFont: null, syncAt: '18:41',
      ...(fresh() as Partial<State>),
    } as State;
    if(bridgeMode) Object.assign(base,{drugs:[],stopped:[],planVer:-1,syncAt:''});
    return base;
  });
  const timers = useRef<Record<string, ReturnType<typeof setTimeout> | ReturnType<typeof setInterval> | undefined>>({});

  const set = useCallback((patch: Partial<State>) => setStateRaw((p) => ({ ...p, ...patch })), []);
  const stateRef = useRef(state);
  stateRef.current = state;

  // 容器宽度 820px 切换手机/桌面布局
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 820px)');
    const check = () => set({ narrow: !mq.matches });
    check();
    if (mq.addEventListener) mq.addEventListener('change', check);
    else mq.addListener(check);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', check);
      else mq.removeListener(check);
    };
  }, [set]);

  // 预热语音合成（iOS Safari 需先加载 voices，否则首次 speak 无声）
  useEffect(() => {
    if ('speechSynthesis' in window) {
      speechSynthesis.getVoices();
      const onVoices = () => speechSynthesis.getVoices();
      speechSynthesis.addEventListener('voiceschanged', onVoices);
      return () => speechSynthesis.removeEventListener('voiceschanged', onVoices);
    }
  }, []);

  // URL 参数直达 demo/tab/mode
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const patch: Partial<State> = {};
    if (q.get('mode')) patch.mode = q.get('mode') as Mode;
    if (q.get('tab')) patch.tab = q.get('tab') as Tab;
    set(patch);
    const demo = q.get('demo');
    if (demo) applyDemo(demo as DemoId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 后端联调：每 30s 轮询 /fn/today 覆盖分任务状态与设备电量（替代 SSE）；本地无后端时回退种子
  useEffect(() => {
    if(bridgeMode)return;
    let cancelled = false;
    const fetchToday = () => {
      api
        .today()
        .then((d: { sub_tasks?: { drug_id: string; slot: string; status: string }[]; device?: { battery_pct?: number } }) => {
          if (cancelled || !d) return;
          const statuses: Record<string, string> = {};
          for (const st of d.sub_tasks || []) {
            if (st.drug_id && st.slot) statuses[st.drug_id + '@' + st.slot] = st.status;
          }
          set({ remoteStatuses: statuses, remoteBattery: d.device?.battery_pct ?? null });
        })
        .catch(() => {});
    };
    fetchToday();
    const timer = setInterval(fetchToday, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [set]);

  const clearTimer = (k: string) => { if (timers.current[k]) { clearTimeout(timers.current[k] as ReturnType<typeof setTimeout>); clearInterval(timers.current[k] as ReturnType<typeof setInterval>); timers.current[k] = undefined; } };

  const flash = useCallback((msg: string) => {
    clearTimer('tt');
    set({ toast: msg });
    timers.current.tt = setTimeout(() => set({ toast: '' }), 2800);
  }, [set]);

  const writing = useRef(false);
  const editing = useRef<Snapshot | null>(null);
  const stopMic = useRef<((save:boolean)=>void) | null>(null);
  const micPending = useRef(false);


  useEffect(()=>{
    if(!bridgeMode)return;
    let cancelled=false, reading=false;
    const poll=async()=>{
      if(cancelled || reading || writing.current || document.hidden)return;
      reading=true;
      const before=stateRef.current.boardData;
      try{
        const data=await board.read();
        if(cancelled || writing.current || stateRef.current.boardData!==before)return;
        const s=stateRef.current;
        const patch:Partial<State>={boardData:data, boardError:data.sd?'':'SD 卡未就绪', syncAt:beijing().slice(11)};
        if (data.sd && data.prefs && !s.prefsDirty && s.prefsRev!==data.prefs[0])
          Object.assign(patch,restorePrefs(data.prefs));
        if(data.sd && (!before || s.planVer!==data.version || JSON.stringify(before.items)!==JSON.stringify(data.items) || JSON.stringify(before.drugs)!==JSON.stringify(data.drugs)) && !s.sheet && !s.stopId){
          const {drugs,skipped}=readDrugs(data,s.drugs);
          patch.drugs=drugs;
          patch.planVer=data.version;
          if(skipped.length)flash('已保留无法在网页编辑的提醒：'+skipped.join('、'));
        }
        set(patch);
      }catch(e){
        if(!cancelled && !writing.current)set({boardError:e instanceof Error?e.message:'设备未连接'});
      }finally{reading=false}
    };
    void poll();
    const timer=setInterval(poll,bridgeMode==='sim'?1800:10000);
    document.addEventListener('visibilitychange',poll);
    return ()=>{
      cancelled=true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange',poll);
    };
  },[set,flash]);

  async function syncDrug(drug:Drug,action:'add'|'edit'|'stop'){
    const base=editing.current;
    if(base && (base.version!==stateRef.current.planVer || base.version!==stateRef.current.boardData?.version)){flash('计划已更新，请关闭编辑后重新读取');return false;}
    if(!base || !base.sd || stateRef.current.boardError){flash('等待设备连接和 SD 卡就绪');return false}
    if(writing.current){flash('正在同步，请稍候');return false}
    writing.current=true;
    try{
      const {id,snapshot}=await writeDrug(base,drug,action);
      if(action==='add')drug.id=id;
      editing.current=snapshot;
      set({boardData:snapshot,planVer:snapshot.version,syncAt:beijing().slice(11),boardError:''});
      return true;
    }catch(e){
      flash(e instanceof Error?e.message:'设备写入未确认，请重新读取');
      return false;
    }finally{writing.current=false}
  }

  async function saveSettings() {
    const s=stateRef.current;
    if (!bridgeMode || s.prefsRev===undefined || writing.current) return;
    // 停止录音后要立即上传，避免设置写入占用设备。
    if (micPending.current || stopMic.current) { flash('请在录音上传后保存设置'); return; }
    const prefs:Preferences=[s.prefsRev,volumes.findIndex(v=>v===s.volume),s.remindMin,
      s.repeatMin,s.notifyMin,s.mode==='self'?1:0,fonts.indexOf(s.font),voices.indexOf(s.voice),s.callName.trim()];
    writing.current=true;
    set({savingPrefs:true});
    try {
      const result=await board.savePrefs(prefs);
      const current=stateRef.current;
      // Changes made while the request was in flight still need a save.
      const changed=current.callName!==s.callName || current.font!==s.font || current.volume!==s.volume ||
        current.mode!==s.mode || current.voice!==s.voice || current.repeatMin!==s.repeatMin ||
        current.notifyMin!==s.notifyMin || current.remindMin!==s.remindMin;
      set({prefsRev:result.prefs![0],prefsDirty:changed,
        ...(changed?{}:{callName:prefs[8]}),boardData:result,boardError:''});
      flash(changed?'上次设置已保存，请保存新改动':'设置已写入设备 SD 卡');
    } catch (e) {
      flash(e instanceof Error ? e.message : '设备未确认设置，请重试');
    } finally { writing.current=false; set({savingPrefs:false}); }
  }

  async function sendAudio(blob: Blob | null, name?: string, retry = false) {
    if (!blob) {
      set({recState:'idle', audioPhase:'error', audioError:'录音已取消，没有发送音频。'});
      return;
    }
    if (writing.current) { flash('正在同步，请稍候'); return; }
    writing.current = true;
    let wav: Blob | undefined;
    try {
      set({audioPhase:'converting', audioError:'', wav:undefined, uploadName:name || '', recState:'idle'});
      wav = retry ? blob : await toWav(blob);
      const result = {
        wav, recState:name ? 'idle' as const : 'done' as const,
        recSec:Math.round((wav.size-44)/32000),
      };
      if (!bridgeMode) {
        set({...result, audioPhase:'local'});
        return;
      }
      set({...result, audioPhase:'sending'});
      await board.uploadWav(wav);
      set({audioPhase:'done', syncAt:beijing().slice(11)});
    } catch (e) {
      const message = e instanceof Error ? e.message : '请检查音频或网络连接';
      set({audioPhase:'error', audioError:(wav ? '设备未确认上传。' : '转换失败，未上传。') + message});
    } finally { writing.current = false; }
  }

  const addLog = useCallback((e: Omit<LogEntry, 't'>) => {
    const s = stateRef.current;
    const t = bridgeMode ? beijing().slice(5) : '12-18 ' + (s.alert && s.pastWindow ? '22:10' : '18:43');
    set({ extraLogs: [{ ...e, t }].concat(s.extraLogs) });
  }, [set]);

  const pickColor = useCallback(() => {
    const s = stateRef.current;
    const used = s.drugs.filter((d) => d.status === 'active').map((d) => d.colorId);
    const cooling = s.stopped.map((x) => x.colorId);
    const skipped: string[] = [];
    for (const p of PALETTE) {
      if(bridgeMode && !colorMap.includes(p))continue;
      if (used.indexOf(p) >= 0) continue;
      if (cooling.indexOf(p) >= 0) { skipped.push(DRUG_COLORS[p].name); continue; }
      return { id: p, note: skipped.length ? skipped.join('、') + '色刚停用不久，还在冷却期，已自动跳过。' : '' };
    }
    return { id: 'brown' as ColorId, note: '颜色已用满，建议先停用不再吃的药。' };
  }, []);

  const openNote = useCallback((kind: string, id: string) => set({ note: { kind, id } }), [set]);

  const noteText = (kind: string, id: string) => {
    const s = stateRef.current;
    const d = s.drugs.find((x) => x.id === id);
    const head = '患者：王秀兰，女，78 岁\n诊断：房颤、2 型糖尿病、高血压、甲减、骨质疏松、慢性肾病 3a 期（eGFR 48）\n长期用药：华法林钠片 3mg 每晚（最近 INR 2.4，12-05）；格列美脲片 2mg 早；二甲双胍缓释片 0.5g 早晚；氨氯地平 5mg 早；阿托伐他汀 20mg 睡前；左甲状腺素钠片 50μg 早空腹；碳酸钙D3 600mg 午\n';
    if (kind === 'levo') return head + '新开药：左氧氟沙星片 0.5g 每日 1 次 × 7 天（12-18 社区卫生服务中心，尿路感染）\n\n想请您确认：\n1. 是否知道患者在服华法林？疗程内是否需要加测 INR？\n2. 按 eGFR 48，左氧氟沙星剂量是否需要调整？\n3. 合用格列美脲有低血糖风险，降糖药是否需要临时调整？\n\n已做的安排：左氧氟沙星早 07:30 服用，与钙片间隔 5 小时；疗程内每天 07:00、17:30 测血糖。\n（药安心 AI 整理，仅供参考）';
    if (kind === 'ibu') return head + '情况：膝盖疼，自行购买布洛芬缓释胶囊 0.3g，尚未服用\n\n想请您确认：\n1. 正在服华法林，能否使用布洛芬？胃出血风险如何评估？\n2. 肾功能下降，是否有更合适的止痛方案？\n\n当前处理：已暂缓加入服药计划，安心胶囊扫到该药会提醒先别吃。\n（药安心 AI 整理，仅供参考）';
    const cf = (d && d.conflicts ? d.conflicts : []).filter((c) => c.level !== '已解决').map((c, i) => i + 1 + '. ' + c.pair + '：' + c.detail).join('\n');
    return head + '新增药物：' + (d ? d.name + ' ' + d.spec : '') + '\n\nAI 发现以下情况，请确认：\n' + (cf || '暂无冲突') + '\n（药安心 AI 整理，仅供参考）';
  };

  // ---------- Demo ----------
  const applyDemo = useCallback((id: DemoId) => {
    if(bridgeMode){location.search='?demo='+encodeURIComponent(id);return;}
    clearTimer('at'); clearTimer('st');
    const s = stateRef.current;
    const base: Partial<State> = { demo: id, tab: 'today', battery: 82, alert: false, pastWindow: false, alertModal: false, alertDetail: false, resolved: null, sheet: null, stopId: null, report: false, openSlot: 'evening' };
    let drugs = s.drugs;
    let stopped = s.stopped;
    if (id === 'normal') { set({ ...fresh(), toast: '' }); return; }
    if (id === 'review') {
      drugs = drugs.map((d) => (d.id === 'd_ibu' ? { ...d, needsReview: true, blocked: true, status: 'active', dose: 1, schedule: [{ slot: 'morning', time: '07:30' }, { slot: 'evening', time: '18:00' }] } : d));
      stopped = stopped.filter((x) => x.id !== 'd_ibu');
      Object.assign(base, { tab: 'plan', drugs, stopped, sheet: 'edit', editId: 'd_ibu', draft: { dose: 1, slots: { morning: '07:30', evening: '18:00' } } });
    }
    if (id === 'alert') Object.assign(base, { alert: true, alertModal: true });
    if (id === 'lowbat') base.battery = 16;
    if (id === 'stop') {
      drugs = drugs.map((d) => (d.id === 'd_ca' ? { ...d, status: 'active' } : d));
      stopped = stopped.filter((x) => x.id !== 'd_ca');
      Object.assign(base, { tab: 'plan', drugs, stopped, stopId: 'd_ca' });
    }
    if (id === 'scan') Object.assign(base, { tab: 'plan' });
    if (id === 'add') Object.assign(base, { tab: 'plan', drugs: drugs.filter((d) => !(d.isNew && d.name === barcodes[0].name)) });
    if (id === 'report') Object.assign(base, { tab: 'report', report: true });
    if (id === 'settings') Object.assign(base, { tab: 'settings' });
    set(base);
    if (id === 'scan') openAdd({ simulate: true });
    if (id === 'add') {
      const b = barcodes[0];
      set({ sheet: 'add', addStep: 'confirm', addMode: 'scan', scanned: b, addName: b.name, addDose: b.dose, addTimes: {}, addFreq: b.freq, scanIdx: 1, addResultId: null });
      timers.current.at = setTimeout(() => submitAdd(), 30);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);

  // ---------- 扫码录药 ----------
  const scanSession = useRef(0);
  const openAdd = useCallback((opts?: { simulate?: boolean }) => {
    scanSession.current++;
    if(bridgeMode)editing.current=stateRef.current.boardData??null;
    clearTimer('st'); clearTimer('at');
    set({ sheet: 'add', addStep: 'scan', addMode: 'scan', scanIdx: 0, scanned: null, scannedCode: null, scanMissed: false, addCategory: null, addName: '', addDose: 1, addTimes: {}, addFreq: 'qd_m', addResultId: null, addMeta: null });
    if (opts?.simulate) timers.current.st = setTimeout(() => recognize(), 2600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);

  const recognize = useCallback(() => {
    clearTimer('st');
    const s = stateRef.current;
    if (s.sheet !== 'add' || s.addStep !== 'scan') return;
    const b = barcodes[s.scanIdx % barcodes.length];
    set({ addStep: 'confirm', addMode: 'scan', scanned: b, addName: b.name, addDose: b.dose, addTimes: {}, addFreq: b.freq, scanIdx: s.scanIdx + 1 });
  }, [set]);

  // 印刷示例仅匹配已核对的完整码值，不按药名或条码前缀猜测。
  const onBarcodeDetected = useCallback((code: string, manualQuery=false) => {
    const s = stateRef.current;
    if (s.sheet !== 'add' || s.addStep !== 'scan') return;
    clearTimer('st');
    const session = ++scanSession.current;
    const sample = !manualQuery && demoLabel(code);
    if (sample) {
      set({addStep:'confirm', addMode:'scan', scannedCode:code, scanned:null, scanMissed:false,
        addName:sample.name, addDose:0, addFreq:'qd_m', addTimes:{morning:''}, addMeta:null});
      return;
    }
    api
      .barcodeLookup(code)
      .then((d: { ok?: boolean; name?: string; short?: string; spec?: string; specFull?: string; label?: string; dose?: number; freq?: string; warn?: boolean; note?: string; course?: unknown; conflicts?: unknown; ai?: unknown; todo?: unknown; category?: string; categoryName?: string }) => {
        const cur = stateRef.current;
        if (session!==scanSession.current || cur.sheet !== 'add' || cur.addStep !== 'scan' || cur.scanMissed) return;
        if (d && d.ok && d.name) {
          set({
            addStep: 'confirm', addMode: 'scan', scannedCode: code, addName: d.name, addCategory: d.category || null, addDose: (d.dose ?? 1) as number, addTimes: {}, addFreq: d.freq ?? 'qd_m',
            addMeta: { fromBarcode: true, short: d.short, spec: d.spec, specFull: d.specFull, label: d.label, note: d.note, warn: d.warn, course: d.course, conflicts: d.conflicts, ai: d.ai, todo: d.todo, categoryName: d.categoryName },
          });
        } else {
          set({ scanMissed: true, scannedCode: code });
        }
      })
      .catch(() => {
        const cur=stateRef.current;
        if (session===scanSession.current && cur.sheet==='add' && cur.addStep==='scan')
          set({ scanMissed:true, scannedCode:code });
      });
  }, [set]);

  // 手动选类别（demo 5 大类）→ 确认
  const onManualCategory = useCallback((id: string) => {
    const cat = DEMO_CATEGORIES.find((c) => c.id === id);
    if (!cat) return;
    set({ addStep: 'confirm', addMode: 'manual', scanned: null, scanMissed: false, addCategory: id, addName: cat.name, addDose: 1, addTimes: {[cat.slot]:cat.time}, addFreq: FREQS.find(f=>f.slots.length===1 && f.slots[0]===cat.slot)?.id ?? 'qd_m', addMeta: { demoCategory: cat } });
  }, [set]);

  const manualAdd = useCallback(() => { clearTimer('st'); set({ addStep: 'confirm', addMode: 'manual', scanned: null, scanMissed: false, addCategory: null, addName: '', addDose: 1, addTimes: {}, addFreq: 'qd_m' }); }, [set]);

  const submitAdd = useCallback(() => {
    if (!stateRef.current.addName.trim()) { flash('请先填写药品名称'); return; }
    if (!stateRef.current.addDose) { flash('请选择每次的片数'); return; }
    const problem = scheduleError(addSchedule(stateRef.current));
    if (problem) { flash(problem); return; }
    clearTimer('at'); clearTimer('aiT'); clearTimer('poll');
    set({ addStep: 'thinking', aiIdx: 0, addMeta: { ...stateRef.current.addMeta, aiSteps: null } });

    const localSteps = aiStepsFor(stateRef.current);
    const n = localSteps.length;
    const startedAt = Date.now();
    let finished = false;
    let animDone = n === 0;
    let aiDone = false;
    let aiSteps: [string, string][] | null = null;

    // 三者都满足才进结果：①步骤动画走完 ②DeepSeek 已回（或回退）③至少 2 秒
    const maybeFinish = () => {
      if (finished || !animDone || !aiDone) return;
      finished = true;
      clearTimer('at'); clearTimer('poll'); clearTimer('aiT');
      set({ addMeta: { ...stateRef.current.addMeta, aiSteps } });
      const remaining = Math.max(0, 2000 - (Date.now() - startedAt));
      if (remaining > 0) timers.current.at = setTimeout(() => finishAdd(), remaining);
      else finishAdd();
    };

    // ① 本地规则步骤动画（逐个点亮，全程约 2s）
    if (n > 0) {
      timers.current.aiT = setInterval(() => {
        const s = stateRef.current;
        if (s.addStep !== 'thinking') { clearTimer('aiT'); return; }
        if (s.aiIdx < n) { set({ aiIdx: s.aiIdx + 1 }); return; }
        animDone = true;
        clearTimer('aiT');
        maybeFinish();
      }, 500);
    }

    // ② 后端 DeepSeek：规则引擎定结论（冲突/时间/Tier），LLM 只写推理措辞；失败/超时回退本地模板
    const setAi = (steps: [string, string][] | null) => { aiSteps = steps; aiDone = true; maybeFinish(); };

    if (customSteps(stateRef.current)) { setAi(localSteps); return; }
    const cat = stateRef.current.addCategory ? DEMO_CATEGORIES.find((c) => c.id === stateRef.current.addCategory) : null;
    const aiDrugName = cat ? cat.name : stateRef.current.addName;
    api
      .aiScheduleTask({ drugName: aiDrugName, spec: '', freq: stateRef.current.addFreq, dose: stateRef.current.addDose })
      .then((r: { task_id?: string }) => {
        if (!r || !r.task_id) { setAi(localSteps); return; }
        const taskId = r.task_id;
        const poll = () => {
          api
            .taskStatus(taskId)
            .then((st: { status?: string; result?: { reasoningSteps?: { title: string; detail: string }[] } }) => {
              if (finished) return;
              if (st.status === 'ok' || st.status === 'done' || st.status === 'failed' || st.status === 'error') {
                const ds = st.result && Array.isArray(st.result.reasoningSteps) && st.result.reasoningSteps.length
                  ? st.result.reasoningSteps.map((x) => [x.title, x.detail] as [string, string])
                  : null;
                setAi(ds);
              } else {
                timers.current.poll = setTimeout(poll, 900);
              }
            })
            .catch(() => setAi(localSteps));
        };
        poll();
      })
      .catch(() => setAi(localSteps));

    // 15s 超时保护：强制回退本地步骤并完成
    timers.current.at = setTimeout(() => { animDone = true; setAi(localSteps); }, 15000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, flash]);

  const finishAdd = useCallback(async () => {
    const s = stateRef.current;
    const name = s.addName.trim() || '新药';
    const cat = s.addCategory ? DEMO_CATEGORIES.find((c) => c.id === s.addCategory) : null;
    const b = s.scanned && s.scanned.name === name ? s.scanned : barcodes.find((x) => x.name === name);
    const freq = FREQS.find((f) => f.id === s.addFreq) || FREQS[0];
    const schedule = addSchedule(s);
    const mb = b && s.addFreq === b.freq ? b : null;
    const fromBarcode = !!(s.addMeta && s.addMeta.fromBarcode);
    const meta0 = (s.addMeta || {}) as Record<string, any>;
    const pc = pickColor();
    const tier = b ? b.tier : cat ? (cat.id === 'iron' ? 2 : 3) : 2;
    const drug: Drug = {
      id: 'd_new_' + Date.now(), name, short: fromBarcode ? (meta0.short || name.slice(0, 4)) : cat ? cat.name : b ? b.short : name.slice(0, 4), spec: fromBarcode ? (meta0.spec || '') : b ? b.spec : cat ? cat.timing : '', colorId: pc.id, tier, drugClass: fromBarcode ? (meta0.categoryName || '常规用药') : b ? b.cls : cat ? cat.name : '常规用药',
      dose: s.addDose as 0.5 | 1 | 2, schedule, source: s.addMode === 'scan' ? 'app_barcode' : 'app_manual', barcode: b ? b.code : s.scannedCode ?? '',
      needsReview: false, status: 'active', since: '2026-12-18', isNew: true, adh: null,
      course: b && b.course ? b.course : undefined, noteKind: b && b.noteKind ? b.noteKind : undefined, conflicts: b && b.conflicts ? b.conflicts : [],
    };
    const ds = (s.addMeta && s.addMeta.aiSteps) as [string, string][] | null | undefined;
    const steps = ds && ds.length ? ds : aiStepsFor(s);
    const meta = !fromBarcode && demoLabel(s.scannedCode) ? {
      coolNote:pc.note, note:'扫码示例仅用于演示药名录入，时间和片数由你填写。', warn:true,
      before:'手动设置', after:schedule.map(x=>x.time).join('、'), why:['按确认页填写的时间保存提醒'],
    } : cat
      ? {
          coolNote: pc.note, note: fromBarcode && meta0.note ? meta0.note : cat.reason, warn: fromBarcode ? !!meta0.warn : false,
          before: '按「' + cat.timing + '」单独设提醒', after: schedule.map(x=>x.time).join('、'),
          why: steps.map((x) => x[1]),
          conflicts: [], todo: [], severe: false, course: null, demoCategory: cat,
        }
      : {
          coolNote: pc.note, note: b ? b.note : 'AI 没有发现高危特征，按常规药处理：漏吃不会强提醒，汇总到晚间摘要。', warn: b ? b.warn : false,
          before: mb ? mb.before : '单独设 ' + freq.slots.length + ' 个提醒', after: schedule.map(x=>x.time).join('、'),
          why: (b && b.conflicts && b.conflicts.length > 2 ? steps.slice(-2) : steps).map((x) => x[1]),
          conflicts: b && b.conflicts ? b.conflicts : [], todo: b && b.todo ? b.todo : [], severe: !!(b && b.severe), course: b && b.course ? b.course : null,
        };
    if(bridgeMode && !await syncDrug(drug,'add')){
      set({addStep:'confirm'});
      return;
    }
    set({ drugs: s.drugs.concat([drug]), addStep: 'result', addResultId: drug.id, addMeta: meta, ...(bridgeMode ? {} : {planVer: s.planVer + 1}) });
    addLog({ drug: name, color: pc.id, type: 'plan', ev: '新增', short: (s.addMode === 'scan' ? 'App 扫码录入' : 'App 手动录入') + (bridgeMode ? '，已同步设备' : '，仅当前页面'), src: 'App' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, addLog, pickColor]);

  // ---------- 编辑 / 停药 ----------
  const openEdit = useCallback((id: string) => {
    const d = stateRef.current.drugs.find((x) => x.id === id);
    if (!d) return;
    clearTimer('st');
    if(bridgeMode)editing.current=stateRef.current.boardData??null;
    const slots: Record<string, string> = {};
    d.schedule.forEach((x) => { slots[x.slot] = x.time; });
    set({ sheet: 'edit', editId: id, draft: { dose: d.dose, slots } });
  }, [set]);

  const saveEdit = useCallback(async () => {
    const s = stateRef.current;
    const d = s.drugs.find((x) => x.id === s.editId);
    if (!d || !s.draft) return;
    const wasReview = d.needsReview;
    const schedule = Object.entries(s.draft.slots).map(([slot, time]) => ({ slot: slot as SlotId, time }));
    const problem = scheduleError(schedule);
    if (problem) { flash(problem); return; }
    const drugs = s.drugs.map((x): Drug => (x.id === d.id ? { ...x, dose: s.draft!.dose, schedule, needsReview: false } : x));
    if(bridgeMode && !await syncDrug(drugs.find(x=>x.id===d.id)!,'edit'))return;
    set({ drugs, sheet: null, ...(bridgeMode ? {} : {planVer: s.planVer + 1}) });
    const slotsText = SLOTS.filter((sl) => s.draft!.slots[sl.id]).map((sl) => sl.label + ' ' + s.draft!.slots[sl.id]).join('、');
    addLog({ drug: d.name, color: d.colorId, type: 'plan', ev: wasReview ? '已核对' : '已调整', short: slotsText + ' · 每次 ' + DOSE_KEY(s.draft.dose), src: 'App' });
    flash(bridgeMode ? '已保存并核对设备计划' : '仅保存在当前页面，未连接开发板');
  }, [set, addLog, flash]);

  const holdDrug = useCallback(async () => {
    const s = stateRef.current;
    const d = s.drugs.find((x) => x.id === s.editId);
    if (!d) return;
    const drugs = s.drugs.map((x): Drug => (x.id === d.id ? { ...x, status: 'held', needsReview: false } : x));
    const stopped: Drug[] = [{ ...d, status: 'stopped', stoppedAt: '12-18', colorCooldownUntil: '01-01' } as Drug].concat(s.stopped.filter((x) => x.id !== d.id));
    if(bridgeMode && !await syncDrug(d,'stop'))return;
    set({ drugs, stopped, sheet: null, showStopped: true });
    addLog({ drug: d.name, color: d.colorId, type: 'blocked', ev: '暂缓', short: '家属确认先不吃，安心胶囊会拦截并提醒问医生', src: 'App' });
    flash('已暂缓：安心胶囊扫到布洛芬会提醒「先别吃，问问医生」');
  }, [set, addLog, flash]);

  const allowDrug = useCallback(() => {
    const s = stateRef.current;
    set({ drugs: s.drugs.map((x) => (x.id === s.editId ? { ...x, blocked: false } : x)) });
    flash('请按医生说的剂量和时间核对后再保存');
  }, [set, flash]);

  const askStopFromEdit = useCallback(() => set({ stopId: stateRef.current.editId }), [set]);

  const confirmStop = useCallback(async () => {
    const s = stateRef.current;
    const d = s.drugs.find((x) => x.id === s.stopId);
    if (!d) { set({ stopId: null }); return; }
    const drugs = s.drugs.map((x): Drug => (x.id === d.id ? { ...x, status: 'stopped' } : x));
    const stopped: Drug[] = [{ ...d, status: 'stopped', stoppedAt: '12-18', colorCooldownUntil: '01-01' } as Drug].concat(s.stopped);
    const cn = col(d.colorId).name;
    if(bridgeMode && !await syncDrug(d,'stop'))return;
    set({ drugs, stopped, stopId: null, sheet: null, ...(bridgeMode ? {} : {planVer: s.planVer + 1}), showStopped: true });
    addLog({ drug: d.name, color: d.colorId, type: 'stopped', ev: '停药', short: 'App 停药，' + cn + '色贴纸已失效', src: 'App' });
    flash(bridgeMode ? '设备已移除提醒 · ' + d.name : '已从当前演示计划移除');
  }, [set, addLog, flash]);

  const toggleRec = useCallback(async () => {
    // 统一走真实麦克风录音（手机站点 + 电脑 + bridgeMode 都一样）
    if (stopMic.current) { stopMic.current(true); return; }
    if (micPending.current || writing.current) return;
    micPending.current = true;
    try {
      stopMic.current = await record(recSec=>set({recSec}), blob=>{
        stopMic.current = null;
        void sendAudio(blob);
      });
      if (stateRef.current.tab!=='settings' || stateRef.current.voice!=='record') {
        stopMic.current(false);
        return;
      }
      set({recState:'recording', recSec:0, audioPhase:'idle', audioError:'', wav:undefined, uploadName:''});
    } catch {
      set({audioPhase:'error', audioError:'无法录音，请检查麦克风权限或选择音频文件。', wav:undefined, recState:'idle', uploadName:''});
    } finally { micPending.current = false; }
  }, [set]);

  useEffect(()=>{
    if (state.tab!=='settings' || state.voice!=='record') stopMic.current?.(false);
  },[state.tab,state.voice]);
  useEffect(()=>()=>stopMic.current?.(false),[]);

  const onFile = (file: File | null) => {
    if (file && !micPending.current && !stopMic.current) void sendAudio(file,file.name);
  };
  // 试听：有录音就播放录音，否则用浏览器语音合成读预设文案
  const previewVoice = useCallback(() => {
    const s = stateRef.current;
    const preview = (s.callName || '您') + '，到时间吃药啦。';
    if (s.wav) {
      const url = URL.createObjectURL(s.wav);
      const a = new Audio(url);
      a.onended = () => URL.revokeObjectURL(url);
      a.play().catch(() => flash('无法播放录音，请重录或换浏览器'));
      return;
    }
    try {
      if (!('speechSynthesis' in window)) { flash('当前浏览器不支持语音合成'); return; }
      speechSynthesis.cancel();
      const voices = speechSynthesis.getVoices();
      const zh = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('zh'));
      const u = new SpeechSynthesisUtterance(preview);
      u.lang = 'zh-CN';
      u.rate = 0.9;
      if (zh) u.voice = zh;
      speechSynthesis.speak(u);
    } catch { flash('试听：' + preview); }
  }, [flash]);

  const callMom = useCallback(() => {
    const s = stateRef.current;
    flash('正在呼叫 ' + (s.mode === 'self' ? '女儿' : s.callName) + ' 138****6721 …（演示）');
    addLog({ drug: '华法林钠片', color: 'red', type: 'care', ev: '致电', short: '家属一键致电，线下确认状态', src: 'App' });
  }, [flash, addLog]);

  const skipTask = useCallback(() => {
    set({ resolved: 'skipped', alertModal: false });
    addLog({ drug: '华法林钠片', color: 'red', type: 'plan', ev: '跳过', short: '远程跳过今晚这次，不补吃', src: 'App' });
    flash('已跳过，安心胶囊开始提醒下一种药');
  }, [set, addLog, flash]);

  const remindCharge = useCallback(() => {
    const s = stateRef.current;
    flash('安心胶囊已说：「' + (s.callName || '您') + '，电量不足，请插上充电线」');
    addLog({ drug: '安心胶囊', color: 'white', type: 'care', ev: '提醒充电', short: '电量 ' + s.battery + '%，远程让安心胶囊语音提醒', src: 'App' });
  }, [flash, addLog]);

  const sendVoice = useCallback(() => {
    const s = stateRef.current;
    flash(s.mode === 'self' ? '安心胶囊播放女儿的语音：「妈，今天真棒，晚上的药也记得吃哦」' : '已发到安心胶囊：「' + (s.callName || '您') + '今天真棒，晚上的药也记得吃哦」');
  }, [flash]);

  const printReport = useCallback(() => {
    // 导出报告为一张完整长图（PNG）
    const doExport = async () => {
      const node = document.getElementById('report-print');
      if (!node) { flash('报告内容未找到'); return; }
      try {
        const { default: html2canvas } = await import('html2canvas');
        const canvas = await html2canvas(node, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: node.scrollWidth });
        canvas.toBlob((blob) => {
          if (!blob) { flash('生成图片失败'); return; }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = '药安心_王秀兰_复诊报告.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, 'image/png');
      } catch (e) {
        flash('生成图片失败：' + (e instanceof Error ? e.message : '未知错误'));
      }
    };
    if (!stateRef.current.report) {
      set({ report: true });
      timers.current.pt = setTimeout(() => { void doExport(); }, 300);
    } else {
      void doExport();
    }
  }, [set, flash]);

  const copyNote = useCallback(() => { set({ note: null }); flash('已复制，可以粘贴到微信发给医生'); }, [set, flash]);

  const act: Ctx['act'] = {
    set,
    applyDemo,
    go: (tab) => set({ tab, sheet: null }),
    toggleDev: () => set({ dev: !stateRef.current.dev }),
    toggleDemo: () => set({ showDemo: !stateRef.current.showDemo }),
    toggleStopped: () => set({ showStopped: !stateRef.current.showStopped }),
    toggleSlot: (id) => set({ openSlot: stateRef.current.openSlot === id ? null : id }),
    openEdit, saveEdit, holdDrug, allowDrug, askStopFromEdit, confirmStop,
    cancelStop: () => set({ stopId: null }),
    openAdd, recognize, manualAdd, onBarcodeDetected, onManualCategory, submitAdd,
    editNew: () => { const id = stateRef.current.addResultId; if (id) openEdit(id); },
    closeSheet: () => { clearTimer('st'); clearTimer('at'); clearTimer('aiT'); set({ sheet: null }); },
    previewVoice, toggleRec, onFile, saveSettings,
    retryAudio: () => {
      const {wav,uploadName}=stateRef.current;
      if (wav && bridgeMode) void sendAudio(wav,uploadName,true);
    },
    onName: (v) => set({ addName: v }),
    onCallName: (v) => set({ callName: v, prefsDirty:true }),
    setWinIn: () => set({ pastWindow: false }),
    setWinPast: () => set({ pastWindow: true }),
    toggleAlertDetail: () => set({ alertDetail: !stateRef.current.alertDetail }),
    callMom, skipTask, snooze: () => set({ alertModal: false }),
    remindCharge, sendVoice,
    openReport: () => set({ report: true }),
    closeReport: () => set({ report: false }),
    printReport,
    openNote, closeNote: () => set({ note: null }), copyNote,
    setLogFilter: (f) => set({ logFilter: f }),
    flash,
    noteText: (kind, id) => noteText(kind, id),
    setMode: (m) => {
      const cur = stateRef.current;
      if (m === 'self' && cur.font === 'normal') set({ mode: m, font: 'large', prevFont: 'normal', prefsDirty:true });
      else if (m === 'family' && cur.prevFont) set({ mode: m, font: cur.prevFont, prevFont: null, prefsDirty:true });
      else set({ mode: m, prefsDirty:true });
    },
    setDraftDose: (v) => { const d = stateRef.current.draft; if (d) set({ draft: { ...d, dose: v as Drug['dose'] } }); },
    toggleDraftSlot: (slot) => {
      const s = stateRef.current;
      if (!s.draft) return;
      const n = { ...s.draft.slots };
      if (slot in n) { if (Object.keys(n).length > 1) delete n[slot]; } else n[slot] = SLOTS.find((x) => x.id === slot)!.def;
      set({ draft: { ...s.draft, slots: n } });
    },
    setDraftTime: (slot, time) => { const d = stateRef.current.draft; if (d) set({ draft: { ...d, slots: { ...d.slots, [slot]: time } } }); },
    reviewNow: () => { const s = stateRef.current; const review = s.drugs.filter((d) => d.status === 'active' && d.needsReview); if (review.length) { set({ tab: 'plan' }); openEdit(review[0].id); } },
  };

  const vals = useMemo(() => deriveVals(state), [state]);

  return <AppCtx.Provider value={{ state, vals, act }}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
