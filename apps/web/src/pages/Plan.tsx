import { useApp } from '../state/yaoanxin';
import { C } from '../lib/tokens';
import { IconChevron, IconScan } from '../ui';

export function Plan() {
  const { vals, act } = useApp();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: vals.boardCols, gap: '28px 40px', alignItems: 'start', maxWidth: 1080 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: vals.h1Size, lineHeight: 1.2, fontWeight: 800 }}>服药计划</h1>
          <div style={{ fontSize: 17, color: C.ink3, marginTop: 4 }}>{vals.activeCount} 种药 · {vals.edgeMode ? vals.edgeTitle + ' · ' + vals.edgeStatus : '未连接开发板 · 演示计划'}</div>
        </div>
        {!vals.edgeMode && (<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 15, color: C.ink2 }}>AI 排班会参考{vals.who}的身体情况</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {vals.conds.map((c, i) => <span key={i} style={{ background: c.bg, color: c.fg, fontSize: 15, fontWeight: 600, padding: '5px 12px', borderRadius: 999 }}>{c.text}</span>)}
          </div>
        </div>)}
        <section aria-label="按时段查看" style={{ background: C.surface, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginBottom: 6 }}><div style={{ fontSize: 20, fontWeight: 800 }}>每天 {vals.umsCount} 个时段</div><div style={{ fontSize: 14, color: C.primaryInk, fontWeight: 700 }}>{vals.edgeMode ? '设备计划' : '时间安排'}</div></div>
          {vals.ums.map((u, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderTop: `1px solid ${C.rowDivider}` }}>
              <div style={{ width: 58, flex: '0 0 auto' }}><div style={{ fontSize: 20, fontWeight: 800 }}>{u.label}</div><div style={{ fontSize: 14, color: C.ink3 }}>{u.time}</div></div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, flex: '1 1 auto' }}>
                {u.items.map((it, j) => <span key={j} style={{ width: 22, height: 22, borderRadius: '50%', background: it.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)' }} />)}
                {u.hasSub && <div style={{ flexBasis: '100%', fontSize: 14, color: C.primaryInk, fontWeight: 600 }}>{u.sub}</div>}
              </div>
              <span style={{ fontSize: 16, color: C.ink3, whiteSpace: 'nowrap', flex: '0 0 auto' }}>{u.count}</span>
            </div>
          ))}
          {vals.lockedReminders.map(r=>(
            <div key={r.time} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 0',flexWrap:'wrap'}}>
              <span style={{background:r.hex,width:22,height:22,borderRadius:'50%',border:'1px solid '+C.border}}/>
              <strong>{r.time}　{r.name}</strong>{r.dose ? r.dose+' 粒' : ''}<span style={{color:C.ink3}}>只读 · 保留在设备上</span>
            </div>
          ))}
          <div style={{ fontSize: 14, color: C.ink3, marginTop: 6 }}>{vals.edgeMode ? '每日提醒时间以设备保存的计划为准。' : '这里是演示计划。请先到设置页连接开发板，再编辑设备提醒。'}</div>
        </section>

        {vals.reviewCards.map((d, i) => (
          <section key={i} style={{ background: d.bg, borderRadius: 24, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'inline-flex', alignSelf: 'flex-start', background: d.tagBg, color: d.tagFg, fontSize: 14, fontWeight: 700, padding: '4px 10px', borderRadius: 999 }}>{d.tag}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ width: 32, height: 32, borderRadius: '50%', background: d.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)', flex: '0 0 auto' }} />
              <div>
                <div style={{ fontSize: 21, fontWeight: 800 }}>{d.name}</div>
                <div style={{ fontSize: 16, color: C.amberSub }}>{d.sub}</div>
              </div>
            </div>
            <button type="button" onClick={() => act.openEdit(d.id)} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.demoBar, color: C.white, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 14, minHeight: 52 }}>{d.btn}</button>
          </section>
        ))}

        <section aria-label="在用药品" style={{ display: 'flex', flexDirection: 'column' }}>
          {vals.drugRows.map((d, i) => (
            <button key={i} type="button" onClick={() => act.openEdit(d.id)} style={{ border: 0, borderBottom: `1px solid ${C.line}`, background: 'transparent', font: 'inherit', color: 'inherit', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 16, padding: '16px 2px', minHeight: 76 }}>
              <span style={{ width: 30, height: 30, borderRadius: '50%', background: d.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)', flex: '0 0 auto' }} />
              <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px' }}>
                  <span style={{ fontSize: 18, fontWeight: 700 }}>{d.name}</span>
                  {d.isT1 && <span style={{ background: C.dangerSoft, color: C.dangerInk, fontSize: 13, fontWeight: 700, padding: '1px 8px', borderRadius: 6 }}>高危</span>}
                  {d.isNew && <span style={{ background: C.surfaceBlue2, color: C.primaryInk, fontSize: 13, fontWeight: 700, padding: '1px 8px', borderRadius: 6 }}>新</span>}
                </div>
                <div style={{ fontSize: 16, color: C.ink3 }}>{d.schedText}</div>
              </div>
              <IconChevron size={20} />
            </button>
          ))}
          <button type="button" onClick={act.toggleStopped} aria-expanded={vals.showStopped} style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', color: C.ink3, textAlign: 'left', fontSize: 16, fontWeight: 600, padding: '16px 2px', minHeight: 52 }}>{vals.stoppedLabel}</button>
          {vals.showStopped && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 8 }}>
              {vals.stoppedList.map((x, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, background: C.surface, borderRadius: 16, padding: '14px 16px' }}>
                  <span style={{ width: 20, height: 20, borderRadius: '50%', background: x.hex, opacity: 0.45, flex: '0 0 auto' }} />
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 600, color: C.ink2, textDecoration: 'line-through' }}>{x.name}</div>
                    <div style={{ fontSize: 14, color: C.ink3 }}>{x.line}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, paddingTop: vals.sideTop }}>
        {vals.wide && (
          <button type="button" onClick={() => act.openAdd()} style={{ border: 0, font: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: C.primary, color: C.white, fontWeight: 700, fontSize: 18, padding: 18, borderRadius: 18, minHeight: 60 }}>
            <IconScan size={22} />
            扫码录药
          </button>
        )}
        {!vals.edgeMode && (<section aria-label="AI 怎么排" style={{ background: C.surfaceBlue, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>AI 是这样排的</div>
          <div style={{ display: 'flex', gap: 10, fontSize: 16 }}><span style={{ color: C.primaryInk, fontWeight: 800, flex: '0 0 auto' }}>合并</span><span>{vals.aiTotal} 种药、每天 {vals.naiveTimes} 次服药，合并成 {vals.umsCount} 个时段</span></div>
          <div style={{ display: 'flex', gap: 10, fontSize: 16 }}><span style={{ color: C.primaryInk, fontWeight: 800, flex: '0 0 auto' }}>空腹</span><span>需要空腹的药单独先吃，再吃饭后药</span></div>
          <div style={{ display: 'flex', gap: 10, fontSize: 16 }}><span style={{ color: C.primaryInk, fontWeight: 800, flex: '0 0 auto' }}>错开</span><span>会互相影响的药自动隔开，比如钙片和早晚的药隔 4 小时以上</span></div>
          <div style={{ display: 'flex', gap: 10, fontSize: 16 }}><span style={{ color: C.primaryInk, fontWeight: 800, flex: '0 0 auto' }}>提醒</span><span>同类药或易相互作用的药会标出来，请医生确认</span></div>
        </section>)}
      </div>
    </div>
  );
}
