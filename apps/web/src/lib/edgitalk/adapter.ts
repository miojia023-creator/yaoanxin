import type { ColorId, Drug, SlotId } from '@yaoanxin/contracts';
import { paired, device, displayMinute, type Reminder, type Snapshot } from './device.mjs';

export const bridgeMode = paired?.mode ?? document.documentElement.dataset.edgitalk;
export const board = device();
export const colorMap: ColorId[] = ['red','orange','yellow','green','blue','purple','pink','white','cyan'];
const key = (id: number) => 'edge:' + id;
export const beijing = () => displayMinute(Math.floor(Date.now()/60000) + 480);

function slotFor(time: string): SlotId {
  return time < '11:00' ? 'morning' : time < '15:00' ? 'noon' : time < '20:00' ? 'evening' : 'bedtime';
}

export function readDrugs(snapshot: Snapshot, previous: Drug[]) {
  const result: Drug[] = [];
  const skipped: string[] = [];
  for (const id of new Set(snapshot.items.map(row=>row[1]))) {
    if (id<=9) continue;
    const info = snapshot.drugs.find(row=>row[0]===id);
    const times = snapshot.items.filter(row=>row[1]===id);
    const n = times[0][2];
    const prev = previous.find(d=>d.id===key(id));
    const schedule = times.map(([time])=>({
      time, slot: prev?.schedule.find(s=>s.time===time)?.slot ?? slotFor(time)
    }));
    // 原有编辑器每时段只有一个时间、每药只有一个剂量。不能无损表示的保留在设备快照。
    if (!info || (n!==1 && n!==2) || times.some(r=>r[2]!==n) ||
        new Set(schedule.map(s=>s.slot)).size!==times.length) {
      skipped.push(info?.[1] ?? '资料缺失');
      continue;
    }
    result.push({
      spec:'', tier:2, drugClass:'', source:'app_manual', needsReview:false, since:'',
      ...prev, id:key(id), name:info[1], colorId:colorMap[info[2]], dose:n, schedule, status:'active'
    });
  }
  return {drugs:result, skipped};
}

export function readConfirmations(snapshot:Snapshot) {
  const seen = new Set<string>();
  return snapshot.records.filter(row=>{
    if (row[0]<=9) return false;
    const k=row.join(',');
    if(seen.has(k))return false;
    seen.add(k);
    return true;
  }).map(([id,pills,due,confirmed])=>{
    const info=snapshot.drugs.find(d=>d[0]===id);
    const planned=displayMinute(due);
    return {id:key(id), at:confirmed, pills, planned, confirmed:displayMinute(confirmed),
      t:displayMinute(confirmed).slice(5), drug:info?.[1] ?? '药物资料缺失',
      color:colorMap[info?.[2] ?? id-1] ?? 'white', type:'taken', ev:'已服',
      short:'计划 '+planned.slice(11)+(pills?' · '+pills+' 粒':''), src:'安心胶囊'};
  }).sort((a,b)=>b.confirmed.localeCompare(a.confirmed));
}

export async function writeDrug(snapshot:Snapshot, drug:Drug, action:'add'|'edit'|'stop') {
  if(!snapshot.sd)throw Error('SD 卡未就绪');
  const color=colorMap.indexOf(drug.colorId);
  let id = Number(drug.id.split(':')[1]);
  if(action==='add'){
    const old=snapshot.drugs.find(row=>row[1]===drug.name);
    if(old && (old[2]!==color || snapshot.items.some(row=>row[1]===old[0])))throw Error('同名药物已存在，请核对原计划');
    id=old?.[0] ?? 0;
  } else if(!snapshot.items.some(row=>row[1]===id))throw Error('药物已变化，请重新读取');
  const remaining=snapshot.items.filter(row=>row[1]!==id);
  const times=new Set(remaining.map(row=>row[0]));
  if(action!=='stop'){
    if(drug.blocked || drug.needsReview || drug.course)throw Error('请先核对用药信息，设备仅支持每日重复计划');
    if(color<0 || !Number.isInteger(drug.dose))throw Error('设备不支持此颜色或半片剂量，未同步');
    if(!drug.schedule.length || remaining.length+drug.schedule.length>9)throw Error('请核对提醒数量，最多 9 条');
    for(const {time} of drug.schedule){
      if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('请核对提醒时间');
      if(times.has(time))throw Error(time+' 已有提醒，设备不支持同一分钟多条提醒');
      times.add(time);
    }
  }
  let base=snapshot;
  if(!id){
    id=await board.addDrug(drug.name,color);
    base=await board.read();
    if(base.version!==snapshot.version)throw Error('药物已保存，计划版本已变化，请重读后核对');
  }
  if(action!=='stop'){
    for(const {time} of drug.schedule)remaining.push([time,id,drug.dose] as Reminder);
  }
  // 只有原有的停药确认操作可移除最后一条计划。
  const saved=await board.savePlan(base,remaining,{allowClear:action==='stop'});
  const verified=await board.read();
  if(!verified.sd || saved.version!==verified.version ||
      JSON.stringify(verified.items)!==JSON.stringify(remaining.sort((a,b)=>a[0].localeCompare(b[0])))){
    throw Error('设备计划发生变化，请重新读取核对');
  }
  return {id:key(id), snapshot:verified};
}
