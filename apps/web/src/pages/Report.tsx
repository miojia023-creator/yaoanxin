import { useApp } from '../state/yaoanxin';
import { C } from '../lib/tokens';

export function Report() {
  const { vals, act } = useApp();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: vals.boardCols, gap: '28px 40px', alignItems: 'start', maxWidth: 1080 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: vals.h1Size, lineHeight: 1.2, fontWeight: 800 }}>服药报告</h1>
          <div style={{ fontSize: 17, color: C.ink3, marginTop: 4 }}>{vals.edgeMode ? vals.edgeTitle + ' · 最近 ' + vals.edgeRecords + ' 条确认' : '近 30 天 · 11 月 18 日 – 12 月 18 日'}</div>
        </div>
        {vals.narrow && (
          <button type="button" onClick={act.openReport} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.primary, color: C.white, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 16, minHeight: 54 }}>预览复诊报告（给医生看）</button>
        )}
        <section aria-label="同时服用时间轴" style={{ background: C.white, border: `1px solid ${C.ganttBorder}`, borderRadius: 26, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: 19, fontWeight: 800 }}>每天什么时候吃 · 哪些药一起吃</div>
            <div style={{ fontSize: 15, color: C.ink3 }}>从上往下是一天的时间，同一条蓝色横带里的药是一起吃的</div>
          </div>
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
                      {c.blocks.map((k, j) => (
                        <div key={j} style={{ position: 'absolute', left: '50%', top: k.top, transform: 'translateX(-50%)', width: 24, height: 22, borderRadius: 7, background: c.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: c.ink }}>{k.dose}</div>
                      ))}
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
          {vals.gNotes.map((n, i) => <div key={i} style={{ fontSize: 15, background: n.bg, color: n.fg, borderRadius: 14, padding: '12px 14px' }}>{n.text}</div>)}
          {vals.dev && <code style={{ fontSize: 11, background: C.demoBar, color: C.devTag, padding: '3px 7px', borderRadius: 6, alignSelf: 'flex-start', whiteSpace: 'normal' }}>GET /reports/co-administration → slots[] {'{'} time, drug_ids[], actual_median {'}'} + interactions[]</code>}
        </section>
        <section style={{ background: C.surfaceBlue, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 64, fontWeight: 800, lineHeight: 1, color: C.primaryInk }}>{vals.edgeMode ? vals.takenCount + '/' + vals.dueTotal : '94%'}</span>
            <span style={{ fontSize: 18, fontWeight: 600 }}>{vals.edgeMode ? '今日确认' : '按时吃药'}</span>
            <span style={{ fontSize: 15, color: C.doneInk, fontWeight: 700 }}>{vals.edgeMode ? vals.edgeTitle : '比上月 +6%'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 96 }}>
            {vals.bars.map((b, i) => <div key={i} style={{ flex: '1 1 0', height: b.h, background: b.bg, borderRadius: 6 }} />)}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: C.ink3 }}><span>{vals.edgeMode ? '已确认' : '12 月 5 日'}</span><span>今天 {vals.todayRate}%</span></div>
        </section>

        <section aria-label="服药记录" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ margin: '8px 0 0', fontSize: 22, fontWeight: 800 }}>服药记录</h2>
          <div role="group" aria-label="记录筛选" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
            {vals.logFilters.map((f, i) => (
              <button key={i} type="button" onClick={() => act.setLogFilter(f.id)} style={{ font: 'inherit', cursor: 'pointer', border: 0, background: f.on ? C.demoBar : C.surface, color: f.on ? C.white : C.navy, fontSize: 15, fontWeight: 600, padding: '9px 16px', borderRadius: 999, minHeight: 42, whiteSpace: 'nowrap' }}>{f.label}</button>
            ))}
          </div>
          {vals.dev && <code style={{ fontSize: 11, background: C.demoBar, color: C.devTag, padding: '3px 7px', borderRadius: 6, alignSelf: 'flex-start', whiteSpace: 'normal' }}>GET /logs?type= → task_confirmed / wrong_drug_blocked / missed / escalated / drug_stopped / plan_updated</code>}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {vals.logs.map((l, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 2px', borderBottom: `1px solid ${C.line}` }}>
                <span style={{ width: 20, height: 20, borderRadius: '50%', background: l.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)', flex: '0 0 auto' }} />
                <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                  <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.35 }}>{l.drug}</div>
                  <div style={{ fontSize: 15, color: C.ink3 }}>{l.t} · {l.short}</div>
                </div>
                <span style={{ fontSize: 14, fontWeight: 700, color: l.fg, background: l.bg, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>{l.ev}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, paddingTop: vals.sideTop }}>
        <section style={{ background: C.surface, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>复诊报告</div>
          <div style={{ fontSize: 16, color: C.ink2 }}>一页纸给医生看：吃了哪些药、每天什么时候吃、哪些药一起吃，最后是按时情况。</div>
          <button type="button" onClick={act.openReport} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.primary, color: C.white, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 14, minHeight: 52 }}>预览报告</button>
          <button type="button" onClick={act.printReport} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.white, color: C.primaryInk, fontWeight: 700, fontSize: 16, padding: 12, borderRadius: 14, minHeight: 48 }}>下载 PDF</button>
        </section>
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
          {vals.metrics.map((m, i) => (
            <div key={i} style={{ background: C.surface, borderRadius: 20, padding: '16px 14px' }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: m.fg, lineHeight: 1.15 }}>{m.v}</div>
              <div style={{ fontSize: 15, color: C.ink2 }}>{m.l}</div>
            </div>
          ))}
        </section>
        <section style={{ background: C.amberBg, borderRadius: 26, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 17, fontWeight: 800 }}>需要留意</div>
          <div style={{ fontSize: 16, color: C.amberBody }}>碳酸钙D3片 按时率 81%，午饭后最容易忘。</div>
        </section>
      </div>
    </div>
  );
}
