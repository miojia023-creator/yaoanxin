import { useState } from 'react';
import { useApp } from './state/yaoanxin';
import { C } from './lib/tokens';
import { IconAlert, IconCheck, IconClose, Mascot } from './ui';
import { BarcodeScanner } from './components/BarcodeScanner';
import demoBarcodes from './lib/demoBarcodes.json';

function HighRiskAlertDialog() {
  const { vals, act } = useApp();
  return (
    <>
      <button type="button" aria-label="收起提醒" onClick={act.snooze} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', margin: 0, padding: 0, border: 0, background: C.overlay55, zIndex: 65, cursor: 'pointer' }} />
      <div role="alertdialog" aria-modal="true" aria-label="高危漏服提醒" style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'min(400px, calc(100% - 32px))', maxHeight: 'calc(100% - 40px)', overflow: 'auto', boxSizing: 'border-box', background: C.white, borderRadius: 28, zIndex: 70, padding: '26px 22px 22px', display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center' }}>
        <div style={{ width: 60, height: 60, borderRadius: '50%', background: C.dangerSoft, color: C.danger, display: 'flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}><IconAlert size={30} /></div>
        <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.3 }}>{vals.who}还没吃华法林</div>
        <div style={{ fontSize: 17, color: C.ink2 }}>晚 18:00 的高危药 · {vals.ai.age}</div>
        <div style={{ background: C.dangerBg, borderRadius: 18, padding: '14px 16px', fontSize: 17, fontWeight: 700, color: vals.ai.headFg }}>{vals.ai.head}</div>
        <button type="button" onClick={act.callMom} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.danger, color: C.white, fontWeight: 700, fontSize: 18, padding: 16, borderRadius: 16, minHeight: 58 }}>{vals.callLabel}</button>
        <button type="button" onClick={act.skipTask} style={{ font: 'inherit', cursor: 'pointer', background: C.white, color: C.dangerInk, border: `2px solid ${C.dangerBorder}`, fontWeight: 700, fontSize: 17, padding: 13, borderRadius: 16, minHeight: 54 }}>{vals.skipLabel}</button>
        <button type="button" onClick={act.snooze} style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', color: C.ink2, fontWeight: 600, fontSize: 16, padding: 8, minHeight: 44 }}>查看详情</button>
      </div>
    </>
  );
}

function ReminderTime({ label, time, onChange }: {label:string; time:string; onChange:(time:string)=>void}) {
  function adjust(step: number) {
    const [hour, minute] = time.split(':').map(Number);
    const value = (hour * 60 + minute + step + 1440) % 1440;
    onChange(String(Math.floor(value/60)).padStart(2,'0') + ':' + String(value%60).padStart(2,'0'));
  }
  const button = {font:'inherit', fontSize:24, fontWeight:700, color:C.primaryInk, background:C.white,
    border:'1px solid '+C.border, borderRadius:12, width:44, height:44, cursor:'pointer'};
  return (
    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:8, background:C.surface, borderRadius:16, padding:12, fontSize:17}}>
      <span>{label}的提醒时间</span>
      <div style={{display:'flex', gap:6, alignItems:'center', maxWidth:'100%'}}>
        <button type="button" style={button} disabled={!time} aria-label={label+'减少一分钟'} onClick={()=>adjust(-1)}>−</button>
        <input aria-label={label+'的提醒时间'} required type="time" step={60} value={time} onChange={e=>onChange(e.target.value)}
          style={{font:'inherit', fontSize:18, fontWeight:700, color:C.navy, background:C.white, padding:'8px 6px', border:'1px solid '+C.border, borderRadius:12, minWidth:0, minHeight:44, boxSizing:'border-box'}} />
        <button type="button" style={button} disabled={!time} aria-label={label+'增加一分钟'} onClick={()=>adjust(1)}>+</button>
      </div>
    </div>
  );
}

function DrugEditorSheet() {
  const { vals, act } = useApp();
  const ed = vals.ed as any;
  return (
    <>
      <button type="button" aria-label="关闭" onClick={act.closeSheet} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', margin: 0, padding: 0, border: 0, background: C.overlay45, zIndex: 55, cursor: 'pointer' }} />
      <div role="dialog" aria-modal="true" aria-label={ed.title} style={vals.sheetBox as React.CSSProperties}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '18px 22px 8px' }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.ink3 }}>{ed.title}</div>
          <button type="button" aria-label="关闭" onClick={act.closeSheet} style={{ border: 0, background: C.surface, width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.navy }}><IconClose size={20} /></button>
        </div>
        <div style={{ flex: '1 1 auto', overflow: 'auto', padding: '8px 22px 20px', display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ width: 40, height: 40, borderRadius: '50%', background: ed.hex, boxShadow: 'inset 0 0 0 2px rgba(0,0,0,0.15)', flex: '0 0 auto' }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.25 }}>{ed.name}</div>
              <div style={{ fontSize: 16, color: C.ink3 }}>{ed.spec} · {ed.colorName}色贴纸 · <span style={{ color: ed.tierFg, fontWeight: 700 }}>{ed.tierLabel}</span></div>
            </div>
          </div>

          {ed.blocked && (
            <>
              <div style={{ background: C.warnBg, border: `2px solid ${C.dangerBorder}`, borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'inline-flex', alignSelf: 'flex-start', background: C.danger, color: C.white, fontSize: 14, fontWeight: 800, padding: '3px 10px', borderRadius: 999 }}>AI 建议暂缓</div>
                <div style={{ fontSize: 19, fontWeight: 800, color: C.dangerSub, lineHeight: 1.4 }}>{ed.blockHead}</div>
                <div style={{ fontSize: 15, color: C.ink2 }}>{ed.blockBody}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 17, fontWeight: 800 }}>发现 {ed.cfCount} 处冲突</div>
                {ed.conflicts.map((cf: any, i: number) => (
                  <div key={i} style={{ border: `1.5px solid ${cf.bd}`, background: cf.bg, borderRadius: 18, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}><span style={{ background: cf.chipBg, color: cf.chipFg, fontSize: 13, fontWeight: 800, padding: '2px 9px', borderRadius: 999, whiteSpace: 'nowrap' }}>{cf.level}</span><span style={{ fontSize: 16, fontWeight: 800 }}>{cf.pair}</span></div>
                    <div style={{ fontSize: 15, color: C.ink2 }}>{cf.detail}</div>
                    <div style={{ fontSize: 15, color: C.navy }}><strong style={{ color: C.primaryInk }}>AI 处理：</strong>{cf.ai}</div>
                  </div>
                ))}
              </div>
            </>
          )}
          {ed.reviewOpen && (
            <div style={{ background: C.amberBg, borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 16, color: C.amberBody }}>
              <div style={{ fontWeight: 800, color: C.amberInk }}>AI 按说明书生成了草案</div>
              <div>说明书：{ed.label}</div>
              <div>建议：{ed.suggest}</div>
              <div style={{ fontSize: 15, color: C.amberSub }}>条形码里没有医生的个体医嘱，请按医生说的确认。</div>
            </div>
          )}
          {ed.hasWarn && <div style={{ background: C.dangerSoft, borderRadius: 18, padding: '14px 16px', fontSize: 16, color: C.dangerSub, fontWeight: 600 }}>{ed.warn}</div>}

          {ed.notBlocked && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>每次吃几片？</div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {ed.doses.map((o: any, i: number) => (
                    <button key={i} type="button" onClick={() => act.setDraftDose(o.value)} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', flex: '1 1 0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: o.on ? C.primaryInk : C.navy, fontWeight: 700, fontSize: 18, padding: '12px 6px', borderRadius: 16, minHeight: 58 }}>
                      {o.half && <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 1.5a6.5 6.5 0 0 0 0 13z" fill="currentColor" /></svg>}
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>什么时候吃？</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
                  {ed.slotOpts.map((o: any, i: number) => (
                    <button key={i} type="button" onClick={() => act.toggleDraftSlot(o.id)} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: o.on ? C.primaryInk : C.navy, fontWeight: 700, fontSize: 18, padding: '12px 4px', borderRadius: 16, minHeight: 58 }}>{o.label}</button>
                  ))}
                </div>
                {ed.times.map((tm: any) => (
                  <ReminderTime key={tm.id} label={tm.label} time={tm.time} onChange={time=>act.setDraftTime(tm.id,time)} />
                ))}
              </div>
            </>
          )}
        </div>
        {ed.blocked ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 22px 18px', borderTop: `1px solid ${C.line}` }}>
            <button type="button" onClick={act.holdDrug} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.danger, color: C.white, fontWeight: 700, fontSize: 18, padding: 16, borderRadius: 16, minHeight: 58 }}>先不吃，提醒{vals.who}问医生</button>
            <button type="button" onClick={() => act.openNote('ibu', ed.id)} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.surface, color: C.navy, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 16, minHeight: 54 }}>给医生的说明</button>
            <button type="button" onClick={act.allowDrug} style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', color: C.primaryInk, fontWeight: 700, fontSize: 16, padding: 10, minHeight: 46 }}>医生已同意，按医嘱加入</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 22px 18px', borderTop: `1px solid ${C.line}` }}>
            <button type="button" onClick={act.saveEdit} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.primary, color: C.white, fontWeight: 700, fontSize: 18, padding: 16, borderRadius: 16, minHeight: 58 }}>{ed.saveLabel}</button>
            <button type="button" onClick={act.askStopFromEdit} style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', color: C.dangerInk, fontWeight: 700, fontSize: 16, padding: 10, minHeight: 46 }}>停用这个药</button>
          </div>
        )}
      </div>
    </>
  );
}

function AddDrugSheet() {
  const { vals, act } = useApp();
  const a = vals.add as any;
  const [barcodeInput, setBarcodeInput] = useState('');
  return (
    <>
      <button type="button" aria-label="关闭" onClick={act.closeSheet} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', margin: 0, padding: 0, border: 0, background: C.overlay45, zIndex: 55, cursor: 'pointer' }} />
      <div role="dialog" aria-modal="true" aria-label="扫码录药" style={vals.sheetBox as React.CSSProperties}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '18px 22px 8px' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{a.title}</div>
            <div style={{ fontSize: 15, color: C.ink3 }}>第 {a.stepNo} 步，共 3 步</div>
          </div>
          <button type="button" aria-label="关闭" onClick={act.closeSheet} style={{ border: 0, background: C.surface, width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.navy }}><IconClose size={20} /></button>
        </div>
        <div style={{ display: 'flex', gap: 6, padding: '4px 22px 0' }}>
          <span style={{ flex: '1 1 0', height: 5, borderRadius: 999, background: a.p1 }} />
          <span style={{ flex: '1 1 0', height: 5, borderRadius: 999, background: a.p2 }} />
          <span style={{ flex: '1 1 0', height: 5, borderRadius: 999, background: a.p3 }} />
        </div>

        {a.isScan && (
          <>
            <div style={{ flex: '1 1 auto', overflow: 'auto', padding: '18px 22px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {!a.scanMissed ? (
                <>
                  <BarcodeScanner active onDetect={act.onBarcodeDetected} />
                  <div style={{ fontSize: 16, color: C.ink2, textAlign: 'center' }}>一次对准一个条码，保持条码完整、清晰</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="扫不到？手动输入 13 位条码数字"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value.replace(/\D/g, '').slice(0, 13))}
                      style={{ flex: '1 1 auto', minWidth: 0, font: 'inherit', fontSize: 16, border: `2px solid ${C.border}`, borderRadius: 14, padding: '12px 14px', background: C.white, color: C.navy, boxSizing: 'border-box', minHeight: 48 }}
                    />
                    <button
                      type="button"
                      onClick={() => { if (barcodeInput.length >= 12) { act.onBarcodeDetected(barcodeInput, true); } else { act.flash('请输入完整的条码数字'); } }}
                      style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.primary, color: C.white, fontWeight: 700, fontSize: 16, padding: '0 16px', borderRadius: 14, minHeight: 48, whiteSpace: 'nowrap' }}
                    >
                      查询
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ background: C.warnBg, borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 19, fontWeight: 800 }}>没识别出这个条形码</div>
                    <div style={{ fontSize: 15, color: C.ink2 }}>未能匹配条码 {a.scannedCode || ''}，可手动选择类别或使用示例。</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 18, fontWeight: 800 }}>选择药品类别</div>
                    {a.categories.map((cat: { id: string; name: string; timing: string }) => (
                      <button key={cat.id} type="button" onClick={() => act.onManualCategory(cat.id)} style={{ font: 'inherit', cursor: 'pointer', textAlign: 'left', border: `2px solid ${C.border}`, background: C.white, borderRadius: 16, padding: '14px 16px', minHeight: 58, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <span style={{ fontSize: 17, fontWeight: 700 }}>{cat.name}</span>
                        <span style={{ fontSize: 14, color: C.ink3 }}>{cat.timing}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              <details style={{background:C.surfaceBlue,borderRadius:16,padding:14}}>
                <summary style={{cursor:'pointer',fontSize:16,fontWeight:700,color:C.primaryInk}}>扫码示例 · 5 种药品</summary>
                <div style={{display:'grid',gap:8,marginTop:12}}>
                  <a href="./demo-labels.pdf" target="_blank" rel="noopener" style={{color:C.primaryInk,paddingBottom:6}}>查看或打印 A4 条码标签</a>
                  <span style={{fontSize:14,color:C.ink2}}>摄像头扫不出时，可点选示例进入确认页。</span>
                  {demoBarcodes.map((sample,i)=>(
                    <button key={sample.code} type="button" onClick={()=>act.onBarcodeDetected(sample.code)}
                      style={{font:'inherit',cursor:'pointer',background:C.white,color:C.navy,border:0,borderRadius:12,textAlign:'left',padding:12,minHeight:46}}>
                      {i+1} · {sample.name}
                    </button>
                  ))}
                </div>
              </details>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 22px 18px', borderTop: `1px solid ${C.line}` }}>
              {!a.scanMissed && (
                <button type="button" onClick={() => act.set({ scanMissed: true })} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.surface, color: C.primaryInk, fontWeight: 700, fontSize: 16, padding: 12, borderRadius: 14, minHeight: 50 }}>识别不了？手动选择类别</button>
              )}
              <button type="button" onClick={act.manualAdd} style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', color: C.primaryInk, fontWeight: 700, fontSize: 16, padding: 10, minHeight: 46 }}>条形码看不清？手动输入药名</button>
            </div>
          </>
        )}

        {a.isConfirm && (
          <>
            <div style={{ flex: '1 1 auto', overflow: 'auto', padding: '18px 22px 20px', display: 'flex', flexDirection: 'column', gap: 22 }}>
              {a.fromScan && (
                <div style={{ background: C.doneBg, borderRadius: 20, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: C.doneInk, fontSize: 15, fontWeight: 700 }}>
                    <IconCheck size={18} />
                    {a.isSample ? '演示标签' : '识别成功'} · 条码 {a.code}
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.25 }}>{a.name}</div>
                  {a.isSample && <div style={{fontSize:15,color:C.doneBody}}>仅供演示，请核对药名并填写片数和提醒时间。{vals.edgeMode && '确认后会写入设备。'}</div>}
                  {a.specFull && <div style={{ fontSize: 16, color: C.doneBody }}>{a.specFull}</div>}
                  {a.label && <div style={{ fontSize: 16, color: C.doneBody }}>说明书：{a.label}</div>}
                </div>
              )}
              {a.isManual && (
                <label style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span style={{ fontSize: 18, fontWeight: 800 }}>药品名称</span>
                  <input type="text" value={a.name} onChange={(e) => act.onName(e.target.value)} placeholder="如：硝苯地平控释片" style={{ font: 'inherit', fontSize: 18, border: `2px solid ${C.border}`, borderRadius: 16, padding: '14px 16px', background: C.white, width: '100%', boxSizing: 'border-box', minHeight: 58, color: C.navy }} />
                </label>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>每次吃几片？</div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {a.doses.map((o: any, i: number) => (
                    <button key={i} type="button" onClick={() => act.set({ addDose: o.value })} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', flex: '1 1 0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: o.on ? C.primaryInk : C.navy, fontWeight: 700, fontSize: 18, padding: '12px 6px', borderRadius: 16, minHeight: 58 }}>
                      {o.half && <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 1.5a6.5 6.5 0 0 0 0 13z" fill="currentColor" /></svg>}
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>一天吃几次？</div>
                {a.freqs.map((o: any, i: number) => (
                  <button key={i} type="button" onClick={() => act.set({ addFreq: o.id })} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', textAlign: 'left', border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: o.on ? C.primaryInk : C.navy, fontWeight: 700, fontSize: 17, padding: '14px 16px', borderRadius: 16, minHeight: 56 }}>{o.label}</button>
                ))}
              </div>
              {a.times.map((tm: any) => (
                <ReminderTime key={tm.slot} label={tm.label} time={tm.time} onChange={time=>act.set({addTimes:{...a.addTimes,[tm.slot]:time}})} />
              ))}
              <div style={{fontSize:15,color:C.ink3}}>请按医嘱核对时间和剂量。{vals.edgeMode && '同一分钟只能设置一条提醒。'}</div>
            </div>
            <div style={{ padding: '12px 22px 18px', borderTop: `1px solid ${C.line}` }}>
              <button type="button" onClick={act.submitAdd} style={{ border: 0, font: 'inherit', cursor: 'pointer', width: '100%', background: a.submitBg, color: C.white, fontWeight: 700, fontSize: 18, padding: 16, borderRadius: 16, minHeight: 58 }}>{vals.edgeMode ? '确认并同步到设备' : a.isSample ? '保存到当前演示计划' : '确认，交给 AI 排班'}</button>
            </div>
          </>
        )}

        {a.isThinking && (
          <div style={{ flex: '1 1 auto', overflow: 'auto', padding: '18px 22px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Mascot size={58} height={70} />
              <div>
                <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.3 }}>{vals.edgeMode ? '正在保存提醒' : '正在安排提醒'} · {a.name}</div>
                <div style={{ fontSize: 15, color: C.ink3 }}>{a.isSample ? '按你填写的时间和片数保存演示提醒' : <>对照{vals.who}正在吃的 {a.existing} 种药和身体情况，找安全又省心的安排</>}</div>
              </div>
            </div>
            <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {a.steps.map((st: any, i: number) => (
                <li key={i} style={{ display: 'flex', gap: 12, background: st.bg, borderRadius: 16, padding: '12px 14px', opacity: st.op }}>
                  <span style={{ width: 28, height: 28, borderRadius: '50%', background: st.dotBg, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto', fontSize: 14, fontWeight: 800 }}>{st.mark}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 17, fontWeight: 800 }}>{st.title}</div>
                    <div style={{ fontSize: 15, color: C.ink2 }}>{st.detail}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {a.isResult && a.r && (
          <>
            <div style={{ flex: '1 1 auto', overflow: 'auto', padding: '18px 22px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: a.r.headBg, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' }}><IconCheck size={24} /></div>
                <div>
                  <div style={{ fontSize: 21, fontWeight: 800 }}>{a.r.headTitle}</div>
                  <div style={{ fontSize: 15, color: C.ink3 }}>{a.r.headSub}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, background: C.surface, borderRadius: 20, padding: '16px 18px' }}>
                <span style={{ width: 40, height: 40, borderRadius: '50%', background: a.r.hex, boxShadow: 'inset 0 0 0 2px rgba(0,0,0,0.2)', flex: '0 0 auto' }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.25 }}>{a.r.name}</div>
                  <div style={{ fontSize: 16, color: C.ink2 }}>{a.r.slotsText} · 每次 {a.r.dose}{a.r.courseText}</div>
                </div>
              </div>
              {a.r.hasConflicts && (
                <section aria-label="冲突与处理" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>发现 {a.r.cfCount} 处冲突，AI 已逐一处理</div>
                  {a.r.conflicts.map((cf: any, i: number) => (
                    <div key={i} style={{ border: `1.5px solid ${cf.bd}`, background: cf.bg, borderRadius: 18, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}><span style={{ background: cf.chipBg, color: cf.chipFg, fontSize: 13, fontWeight: 800, padding: '2px 9px', borderRadius: 999, whiteSpace: 'nowrap' }}>{cf.level}</span><span style={{ fontSize: 16, fontWeight: 800 }}>{cf.pair}</span></div>
                      <div style={{ fontSize: 15, color: C.ink2 }}>{cf.detail}</div>
                      <div style={{ fontSize: 15, color: C.navy }}><strong style={{ color: C.primaryInk }}>AI 处理：</strong>{cf.ai}</div>
                    </div>
                  ))}
                </section>
              )}
              {!a.isSample && <section aria-label="AI 排班方案" style={{ border: `2px solid ${C.coolBlue}`, borderRadius: 22, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>每日提醒计划</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                  <div style={{ background: C.surface, borderRadius: 14, padding: '10px 12px' }}><div style={{ fontSize: 13, color: C.ink3 }}>照说明书直接加</div><div style={{ fontSize: 16, fontWeight: 700, color: C.ink2 }}>{a.r.before}</div></div>
                  <div style={{ background: C.surfaceBlue, borderRadius: 14, padding: '10px 12px' }}><div style={{ fontSize: 13, color: C.primaryInk }}>AI 排好后</div><div style={{ fontSize: 16, fontWeight: 800, color: C.primaryInk }}>{a.r.after}</div></div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {a.r.plan.map((p: any, i: number) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderTop: `1px solid ${C.line}` }}>
                      <div style={{ width: 52, flex: '0 0 auto' }}><div style={{ fontSize: 17, fontWeight: 800 }}>{p.label}</div><div style={{ fontSize: 13, color: C.ink3 }}>{p.time}</div></div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, flex: '1 1 auto', minWidth: 0 }}>
                        {p.items.map((it: any, j: number) => <span key={j} style={{ width: 18, height: 18, borderRadius: '50%', background: it.hex, boxShadow: it.ring }} />)}
                        {p.hasNote && <span style={{ flexBasis: '100%', fontSize: 14, color: C.primaryInk, fontWeight: 700 }}>{p.note}</span>}
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 15, fontWeight: 800 }}>为什么这样排</div>
                <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 15, color: C.ink2 }}>
                  {a.r.why.map((w: any, i: number) => <li key={i}>{w.text}</li>)}
                </ul>
              </section>}
              {a.r.hasTodo && (
                <section aria-label="需要你做的事" style={{ background: C.amberBg, borderRadius: 22, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: C.amberBtnText }}>需要你做的事</div>
                  {a.r.todo.map((td: any, i: number) => (
                    <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <span style={{ width: 28, height: 28, borderRadius: '50%', background: C.amber, color: C.amberDeep, fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' }}>{td.n}</span>
                      <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ fontSize: 17, fontWeight: 800 }}>{td.t}</div>
                        <div style={{ fontSize: 15, color: C.amberBody }}>{td.d}</div>
                        {td.hasBtn && <button type="button" onClick={() => act.flash(td.act === 'inr' ? '已加入提醒：12-22 上午 9:00 提醒去医院复查 INR' : '')} style={{ alignSelf: 'flex-start', border: 0, font: 'inherit', cursor: 'pointer', background: C.demoBar, color: C.white, fontWeight: 700, fontSize: 15, padding: '10px 14px', borderRadius: 12, minHeight: 44 }}>{td.btn}</button>}
                      </div>
                    </div>
                  ))}
                </section>
              )}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {!a.isSample && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '14px 0', borderBottom: `1px solid ${C.line}`, fontSize: 17 }}><span style={{ color: C.ink3 }}>风险等级</span><strong style={{ color: a.r.tierFg }}>{a.r.tierLabel}</strong></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '14px 0', borderBottom: `1px solid ${C.line}`, fontSize: 17 }}><span style={{ color: C.ink3 }}>贴纸颜色</span><strong>{a.r.colorName}色</strong></div>
              </div>
              <div style={{ background: a.r.noteBg, borderRadius: 18, padding: '14px 16px', fontSize: 16, color: a.r.noteFg }}>{a.r.note}</div>
              <div style={{ background: C.surfaceBlue, borderRadius: 18, padding: 16, fontSize: 16, color: C.navy }}>
                <div style={{ fontWeight: 800, marginBottom: 4 }}>最后一步：贴颜色贴纸</div>
                在药品包装上贴<strong>{a.r.colorName}色</strong> NFC 贴纸，再在安心胶囊感应区碰一下。安心胶囊已亮起{a.r.colorName}灯等待。
              </div>
              <div style={{ fontSize: 14, color: C.ink3 }}>{a.r.coolNote}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 22px 18px', borderTop: `1px solid ${C.line}` }}>
              <button type="button" onClick={act.closeSheet} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.primary, color: C.white, fontWeight: 700, fontSize: 18, padding: 16, borderRadius: 16, minHeight: 58 }}>完成</button>
              <button type="button" onClick={act.editNew} style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', color: C.primaryInk, fontWeight: 700, fontSize: 16, padding: 10, minHeight: 46 }}>调整时间或剂量</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function StopDrugDialog() {
  const { vals, act } = useApp();
  const st = vals.stop as any;
  return (
    <>
      <button type="button" aria-label="取消" onClick={act.cancelStop} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', margin: 0, padding: 0, border: 0, background: C.overlay55, zIndex: 75, cursor: 'pointer' }} />
      <div role="alertdialog" aria-modal="true" aria-label="确认停药" style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'min(400px, calc(100% - 32px))', maxHeight: 'calc(100% - 40px)', overflow: 'auto', boxSizing: 'border-box', background: C.white, borderRadius: 28, zIndex: 80, padding: '26px 22px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <span style={{ width: 44, height: 44, borderRadius: '50%', background: st.hex, boxShadow: 'inset 0 0 0 2px rgba(0,0,0,0.15)' }} />
        <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.3 }}>停用{st.name}？</div>
        <div style={{ fontSize: 17, color: C.ink2 }}>{vals.edgeMode ? '确认后将从设备计划移除此药的所有提醒，保留已有服药记录。' : '仅从当前演示计划移除，设备计划不会改变。'}</div>
        <div style={{ fontSize: 15, color: C.ink3 }}>{st.colorName}色 14 天内（到 {st.cool}）不会分给新药，避免拿错。</div>
        <button type="button" onClick={act.confirmStop} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.danger, color: C.white, fontWeight: 700, fontSize: 18, padding: 16, borderRadius: 16, minHeight: 58 }}>确认停药</button>
        <button type="button" onClick={act.cancelStop} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.surface, color: C.navy, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 16, minHeight: 54 }}>再想想</button>
      </div>
    </>
  );
}

function ReportPreview() {
  const { vals, act } = useApp();
  return (
    <div role="dialog" aria-modal="true" aria-label="复诊报告预览" style={{ position: 'fixed', inset: 0, zIndex: 85, background: C.overlay65, overflow: 'auto', padding: '16px 10px 40px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, color: C.white }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>复诊报告 · 一页纸预览</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={act.printReport} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.white, color: C.primaryInk, fontWeight: 700, fontSize: 15, padding: '10px 16px', borderRadius: 12, minHeight: 44 }}>下载 / 打印 PDF</button>
            <button type="button" onClick={act.closeReport} style={{ border: `1px solid ${C.white50}`, background: 'transparent', color: C.white, font: 'inherit', cursor: 'pointer', fontWeight: 600, fontSize: 15, padding: '10px 16px', borderRadius: 12, minHeight: 44 }}>关闭</button>
          </div>
        </div>
        <article id="report-print" style={{ background: C.white, borderRadius: 8, padding: '26px 20px 20px', display: 'flex', flexDirection: 'column', gap: 18, fontSize: '13.5px', color: C.navy, boxShadow: C.reportShadow }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8, borderBottom: `2px solid ${C.navy}`, paddingBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Mascot size={37} height={44} />
              <div>
                <div style={{ fontSize: 12, color: C.ink3 }}>药安心 · 居家服药记录报告</div>
                <h2 style={{ margin: 0, fontSize: 22 }}>王秀兰　女　78 岁</h2>
                <div style={{ fontSize: 12, color: C.ink2 }}>房颤 · 2 型糖尿病 · 高血压 · 甲减 · 骨质疏松 · 慢性肾病 3a 期（eGFR 48） · 最近 INR 2.4（12-05）</div>
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12, color: C.ink2 }}>统计周期 2026-11-18 至 2026-12-18（30 天）<br />生成于 2026-12-18 · 照护人：女儿</div>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14.5px', marginBottom: 6 }}>一、在用药物（吃了哪些药）</div>
            <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', minWidth: 560, borderCollapse: 'separate', borderSpacing: 0, overflow: 'clip', fontSize: 13 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '27%', textAlign: 'left', padding: '7px 8px', borderBottom: `1.5px solid ${C.navy}` }}>药品 / 规格</th>
                  <th scope="col" style={{ width: '33%', textAlign: 'left', padding: '7px 8px', borderBottom: `1.5px solid ${C.navy}` }}>用法用量（时段）</th>
                  <th scope="col" style={{ width: '16%', textAlign: 'left', padding: '7px 8px', borderBottom: `1.5px solid ${C.navy}` }}>风险分级</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'left', padding: '7px 8px', borderBottom: `1.5px solid ${C.navy}` }}>起始</th>
                  <th scope="col" style={{ width: '12%', textAlign: 'right', padding: '7px 8px', borderBottom: `1.5px solid ${C.navy}` }}>依从率</th>
                </tr>
              </thead>
              <tbody>
                {vals.reportRows.map((r, i) => (
                  <tr key={i}>
                    <td style={{ padding: '7px 8px', borderBottom: `1px solid ${C.line}` }}><strong>{r.name}</strong> {r.spec}</td>
                    <td style={{ padding: '7px 8px', borderBottom: `1px solid ${C.line}` }}>{r.usage}</td>
                    <td style={{ padding: '7px 8px', borderBottom: `1px solid ${C.line}` }}>{r.tier}</td>
                    <td style={{ padding: '7px 8px', borderBottom: `1px solid ${C.line}` }}>{r.since}</td>
                    <td style={{ padding: '7px 8px', borderBottom: `1px solid ${C.line}`, textAlign: 'right', fontWeight: 700 }}>{r.adh}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14.5px', marginBottom: 6 }}>二、每天什么时候吃 · 哪些药一起吃（纵向时间轴）</div>
            <div style={{ border: `1px solid ${C.ganttBorder}`, borderRadius: 10, padding: '12px 10px 8px', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start' }}>
                <div style={{ width: 46, flex: '0 0 auto', paddingTop: 84 }}>
                  <div style={{ position: 'relative', height: vals.gH }}>
                    {vals.gHours.map((h, i) => <span key={i} style={{ position: 'absolute', left: 0, top: h.top, transform: 'translateY(-50%)', fontSize: 12, color: C.ink3 }}>{h.label}</span>)}
                  </div>
                </div>
                <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                  <div style={{ display: 'flex', height: 84, alignItems: 'flex-end', paddingBottom: 6, boxSizing: 'border-box' }}>
                    {vals.gCols.map((c, i) => (
                      <div key={i} style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                        <span style={{ writingMode: 'vertical-rl', fontSize: 13, fontWeight: 700, color: C.navy, lineHeight: 1.1, maxHeight: 60, overflow: 'hidden' }}>{c.short}</span>
                        <span style={{ width: 12, height: 12, borderRadius: '50%', background: c.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.2)' }} />
                      </div>
                    ))}
                  </div>
                  <div style={{ position: 'relative', height: vals.gH, borderTop: `1px solid ${C.ganttBorder}`, borderBottom: `1px solid ${C.ganttBorder}` }}>
                    {vals.gHours.map((h, i) => <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: h.top, borderTop: `1px dashed ${C.ganttBorder}` }} />)}
                    {vals.gBands.map((b, i) => <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: b.top, height: 30, background: b.bg, borderRadius: 8 }} />)}
                    <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
                      {vals.gCols.map((c, i) => (
                        <div key={i} style={{ flex: '1 1 0', minWidth: 0, position: 'relative' }}>
                          <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, borderLeft: `1px solid ${C.ganttGrid}` }} />
                          {c.blocks.map((k, j) => <div key={j} style={{ position: 'absolute', left: '50%', top: k.top, transform: 'translateX(-50%)', width: 24, height: 22, borderRadius: 7, background: c.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: c.ink }}>{k.dose}</div>)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div style={{ width: 64, flex: '0 0 auto', paddingTop: 84 }}>
                  <div style={{ position: 'relative', height: vals.gH }}>
                    {vals.gBands.map((b, i) => <div key={i} style={{ position: 'absolute', left: 8, top: b.mid, transform: 'translateY(-50%)', fontSize: 12, lineHeight: 1.3, color: C.primaryInk, fontWeight: 800, whiteSpace: 'nowrap' }}>{b.label}<br /><span style={{ fontWeight: 600, color: C.ink3 }}>{b.count}</span></div>)}
                  </div>
                </div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
              {vals.combos.map((c, i) => (
                <div key={i} style={{ background: C.surface, borderRadius: 8, padding: '9px 11px' }}>
                  <div style={{ fontWeight: 700 }}>{c.label} · 计划 {c.time} · 实际中位 {c.actual}</div>
                  <div style={{ color: C.ink2 }}>{c.names}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14.5px', marginBottom: 6 }}>三、按时服药情况</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
              <div style={{ background: C.surfaceBlue, borderRadius: 8, padding: 10 }}><div style={{ fontSize: 22, fontWeight: 800, color: C.primaryInk }}>94%</div><div style={{ fontSize: '11.5px', color: C.ink2 }}>总体依从率</div></div>
              <div style={{ background: C.surface, borderRadius: 8, padding: 10 }}><div style={{ fontSize: 22, fontWeight: 800 }}>88%</div><div style={{ fontSize: '11.5px', color: C.ink2 }}>按时率（±30 分钟）</div></div>
              <div style={{ background: C.surface, borderRadius: 8, padding: 10 }}><div style={{ fontSize: 22, fontWeight: 800 }}>{vals.missedCount}</div><div style={{ fontSize: '11.5px', color: C.ink2 }}>漏服次数</div></div>
              <div style={{ background: C.surface, borderRadius: 8, padding: 10 }}><div style={{ fontSize: 22, fontWeight: 800 }}>3</div><div style={{ fontSize: '11.5px', color: C.ink2 }}>拿错药被拦截</div></div>
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14.5px', marginBottom: 6 }}>四、请医生关注</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <li><strong>{vals.reportWarf}</strong></li>
              {vals.gNotes.map((n, i) => <li key={i}>{n.text}</li>)}
              <li>碳酸钙D3片 午间漏服 4 次，依从率 81%，均为 Tier 3 静默记录。</li>
              <li>12-07、12-18 早间各 1 次先扫错蓝色贴纸的药，已被安心胶囊语音拦截，无误服。</li>
              <li>甲钴胺片 12-16 停用（App 操作），停用后无误扫记录。</li>
            </ul>
          </div>
          <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 8, fontSize: '11.5px', color: C.ink3, display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <span>本报告根据药安心安心胶囊 NFC 核销与按键确认记录自动生成，<strong style={{ color: C.navy }}>仅供参考，请遵医嘱</strong>。</span>
            <span>第 1 页 / 共 1 页</span>
          </div>
        </article>
      </div>
    </div>
  );
}

function DoctorNoteDialog() {
  const { vals, act } = useApp();
  const text = act.noteText(vals.note.kind as string, vals.note.id as string);
  return (
    <>
      <button type="button" aria-label="关闭" onClick={act.closeNote} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', margin: 0, padding: 0, border: 0, background: C.overlayNavy55, zIndex: 88, cursor: 'pointer' }} />
      <div role="dialog" aria-modal="true" aria-label="给医生的说明" style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'min(460px, calc(100% - 28px))', maxHeight: 'calc(100% - 40px)', overflow: 'auto', boxSizing: 'border-box', background: C.white, borderRadius: 26, zIndex: 90, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>给医生看的用药说明</div>
          <div style={{ fontSize: 15, color: C.ink3 }}>AI 根据计划和设备记录整理，可直接发给医生或门诊时出示</div>
        </div>
        <div style={{ background: C.surface, borderRadius: 16, padding: '14px 16px', fontSize: 15, lineHeight: 1.75, whiteSpace: 'pre-line', color: C.navy }}>{text}</div>
        <div style={{ fontSize: 13, color: C.ink3 }}>AI 只整理事实和问题，不修改剂量、不替代医生判断。</div>
        <button type="button" onClick={act.copyNote} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.primary, color: C.white, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 14, minHeight: 52 }}>复制，发给医生</button>
        <button type="button" onClick={act.closeNote} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.surface, color: C.navy, fontWeight: 700, fontSize: 16, padding: 12, borderRadius: 14, minHeight: 48 }}>关闭</button>
      </div>
    </>
  );
}

function Toast() {
  const { vals } = useApp();
  return <div role="status" style={{ position: 'fixed', left: '50%', bottom: vals.toastBottom, transform: 'translateX(-50%)', zIndex: 95, background: C.demoBar, color: C.white, fontSize: 16, fontWeight: 600, padding: '14px 18px', borderRadius: 16, boxShadow: C.toastShadow, width: 'max-content', maxWidth: 'calc(100% - 32px)', boxSizing: 'border-box' }}>{vals.toast}</div>;
}

export function Overlays() {
  const { vals } = useApp();
  return (
    <>
      {vals.alertModal && <HighRiskAlertDialog />}
      {vals.showEdit && <DrugEditorSheet />}
      {vals.showAdd && <AddDrugSheet />}
      {vals.showStop && <StopDrugDialog />}
      {vals.reportOpen && <ReportPreview />}
      {vals.note.show && <DoctorNoteDialog />}
      {vals.hasToast && <Toast />}
    </>
  );
}
