import { useApp } from '../state/yaoanxin';
import { C } from '../lib/tokens';
import { HalfPill, IconAlert, IconCheck, IconClock, IconChevron, IconPhone } from '../ui';

function DevTag({ children }: { children: React.ReactNode }) {
  return <code style={{ fontSize: 11, background: C.demoBar, color: C.devTag, padding: '3px 7px', borderRadius: 6, alignSelf: 'flex-start', whiteSpace: 'normal' }}>{children}</code>;
}

export function Today() {
  const { vals, act } = useApp();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: vals.boardCols, gap: '28px 40px', alignItems: 'start', maxWidth: 1080 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
        <div>
          <div style={{ fontSize: 16, color: C.ink3 }}>下午好 · 12 月 18 日 周五</div>
          <h1 style={{ margin: '4px 0 0', fontSize: vals.h1Size, lineHeight: 1.2, fontWeight: 800, letterSpacing: '-0.01em' }}>{vals.who}今天吃了 {vals.takenCount} / {vals.dueTotal} 次药</h1>
        </div>

        {vals.lowBat && (
          <section aria-label="安心胶囊低电量" style={{ background: C.amberBg, borderRadius: 22, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <svg width="34" height="20" viewBox="0 0 22 12" aria-hidden="true"><rect x="0.75" y="0.75" width="18" height="10.5" rx="2.5" fill="none" stroke="#9A5B00" strokeWidth="1.5" /><rect x="19.5" y="3.5" width="2" height="5" rx="1" fill="#9A5B00" /><rect x="2.5" y="2.5" width="3" height="7" rx="1.2" fill={C.danger} /></svg>
              <div style={{ fontSize: 19, fontWeight: 700, color: C.amberInk }}>安心胶囊只剩 {vals.hw.batText} 电</div>
            </div>
            <div style={{ fontSize: 16, color: C.amberSub }}>大约还能用 1 天。没电会错过华法林等重要的药。</div>
            <button type="button" onClick={act.remindCharge} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.demoBar, color: C.white, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 14, minHeight: 52 }}>{vals.chargeLabel}</button>
            {vals.dev && <DevTag>event: low_battery · device.battery_pct &lt; 20</DevTag>}
          </section>
        )}

        {vals.alertCard && (
          <section aria-label="高危漏服提醒" style={{ border: `2px solid ${C.alertBorder}`, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 16, background: C.white, boxShadow: C.alertShadow }}>
            <div style={{ display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: 8, background: C.danger, color: C.white, fontSize: 15, fontWeight: 700, padding: '6px 12px', borderRadius: 999 }}>
              <IconAlert size={16} />
              高危药没吃 · {vals.ai.age}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ width: 30, height: 30, borderRadius: '50%', background: '#E5484D', flex: '0 0 auto' }} />
              <div>
                <h2 style={{ margin: 0, fontSize: 26, lineHeight: 1.25, fontWeight: 800 }}>华法林钠片</h2>
                <div style={{ fontSize: 17, color: C.ink2 }}>晚 18:00 · 1 片 · 红色贴纸</div>
              </div>
            </div>
            <div style={{ background: C.dangerBg, borderRadius: 20, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.primaryInk }}>AI 建议</div>
                <div role="group" aria-label="演示时间点" style={{ display: 'inline-flex', background: C.white, borderRadius: 10, padding: 3, gap: 3 }}>
                  <button type="button" onClick={act.setWinIn} style={{ border: 0, font: 'inherit', cursor: 'pointer', fontSize: 13, fontWeight: 600, padding: '5px 10px', borderRadius: 8, background: vals.ai.inBg, color: vals.ai.inFg }}>演示 18:42</button>
                  <button type="button" onClick={act.setWinPast} style={{ border: 0, font: 'inherit', cursor: 'pointer', fontSize: 13, fontWeight: 600, padding: '5px 10px', borderRadius: 8, background: vals.ai.pastBg, color: vals.ai.pastFg }}>演示 22:10</button>
                </div>
              </div>
              <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.35, color: vals.ai.headFg }}>{vals.ai.head}</div>
              <div style={{ fontSize: 16, color: C.ink2 }}>{vals.ai.short}</div>
              <div style={{ background: C.danger, color: C.white, borderRadius: 12, padding: '10px 14px', fontSize: 16, fontWeight: 700 }}>{vals.ai.redline}</div>
              {vals.ai.hasExtra && <div style={{ fontSize: 15, fontWeight: 700, color: C.dangerSub }}>{vals.ai.extra}</div>}
              {vals.dev && <DevTag>ai.missed_eval {'{'} tier: 1, window_end: "22:00", can_make_up: {vals.ai.canMake}, redline: "no_double_dose" {'}'} · event: escalated</DevTag>}
            </div>
            <button type="button" onClick={act.callMom} style={{ border: 0, font: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: C.danger, color: C.white, fontWeight: 700, fontSize: 18, padding: 16, borderRadius: 16, minHeight: 58 }}>
              <IconPhone size={20} />
              {vals.callLabel}
            </button>
            <button type="button" onClick={act.skipTask} style={{ font: 'inherit', cursor: 'pointer', background: C.white, color: C.dangerInk, border: `2px solid ${C.dangerBorder}`, fontWeight: 700, fontSize: 18, padding: 14, borderRadius: 16, minHeight: 58 }}>{vals.skipLabel}</button>
            <button type="button" onClick={act.toggleAlertDetail} aria-expanded={vals.alertDetail} style={{ border: 0, background: 'transparent', font: 'inherit', cursor: 'pointer', color: C.primaryInk, fontSize: 16, fontWeight: 600, padding: '6px 0', alignSelf: 'flex-start', minHeight: 44 }}>{vals.alertDetailLabel}</button>
            {vals.alertDetail && (
              <>
                <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12, fontSize: 16 }}>
                  <li style={{ display: 'flex', gap: 14 }}><strong style={{ width: 52, flex: '0 0 auto' }}>18:00</strong><span style={{ color: C.ink2 }}>安心胶囊亮红灯，提醒{vals.who}扫红色贴纸的药</span></li>
                  <li style={{ display: 'flex', gap: 14 }}><strong style={{ width: 52, flex: '0 0 auto' }}>18:05</strong><span style={{ color: C.ink2 }}>安心胶囊第二次语音提醒，没有回应</span></li>
                  <li style={{ display: 'flex', gap: 14 }}><strong style={{ width: 52, flex: '0 0 auto' }}>18:30</strong><span style={{ color: C.ink2 }}>超过 30 分钟，AI 判定高危，通知你</span></li>
                  <li style={{ display: 'flex', gap: 14 }}><strong style={{ width: 52, flex: '0 0 auto' }}>{vals.now}</strong><span style={{ color: C.ink2 }}>{vals.ai.nowStep}</span></li>
                </ol>
                <div style={{ fontSize: 15, color: C.ink2 }}>{vals.ai.body}</div>
              </>
            )}
            <div style={{ fontSize: 14, color: C.ink3 }}>AI 建议仅供参考，请遵医嘱。{vals.who}如有出血、黑便等不适，请及时就医。</div>
          </section>
        )}

        {vals.resolvedCard && (
          <section style={{ display: 'flex', alignItems: 'flex-start', gap: 14, background: C.surface, borderRadius: 22, padding: '18px 20px' }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: C.done, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' }}><IconCheck size={20} /></div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>已跳过今晚的华法林</div>
              <div style={{ fontSize: 16, color: C.ink2 }}>明晚照常吃 1 片，不要加量。安心胶囊已开始提醒下一种药。</div>
            </div>
          </section>
        )}

        {(vals.nowCard.show as boolean) && (
          <section aria-label="现在" style={{ background: C.surfaceBlue, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.primaryInk }}>{vals.nowCard.eyebrow as string}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span style={{ width: 44, height: 44, borderRadius: '50%', background: vals.nowCard.hex as string, boxShadow: 'inset 0 0 0 2px rgba(0,0,0,0.15)', flex: '0 0 auto' }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.25 }}>{vals.nowCard.name as string}</div>
                <div style={{ fontSize: 17, color: C.ink2 }}>{vals.nowCard.sub as string}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: C.white, borderRadius: 16, padding: '12px 14px', fontSize: 16 }}>
              <span style={{ width: 12, height: 12, borderRadius: '50%', background: vals.nowCard.hex as string, boxShadow: `0 0 0 5px ${vals.nowCard.glow}`, flex: '0 0 auto' }} />
              {vals.nowCard.line as string}
            </div>
            {vals.dev && <DevTag>device.fw_state={vals.hw.fwKey} · current_sub_task_id · led_color</DevTag>}
          </section>
        )}

        {vals.care.show && (
          <section aria-label="疗程加强看护" style={{ background: C.white, border: `2px solid ${C.amberCare}`, borderRadius: 24, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'inline-flex', alignSelf: 'flex-start', background: C.amber, color: C.amberDeep, fontSize: 14, fontWeight: 800, padding: '4px 12px', borderRadius: 999 }}>{vals.care.chip}</div>
            <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.35 }}>{vals.care.title}</div>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 16, color: C.ink2 }}>
              {vals.care.items.map((it: { text: string }, i: number) => <li key={i}>{it.text}</li>)}
            </ul>
            <button type="button" onClick={() => act.openNote('levo', vals.care.id as string)} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.demoBar, color: C.white, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 14, minHeight: 52 }}>给开药医生的说明</button>
            {vals.dev && <DevTag>care_plan {'{'} trigger_drug, watch_drugs[], notify_min: 15, extra_checks[], ends_at {'}'}</DevTag>}
          </section>
        )}

        {vals.hasReview && (
          <button type="button" onClick={act.reviewNow} style={{ font: 'inherit', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 14, background: vals.reviewBg, border: 0, borderRadius: 20, padding: '16px 18px', minHeight: 64, color: C.navy }}>
            <span style={{ width: 12, height: 12, borderRadius: '50%', background: vals.reviewDot, flex: '0 0 auto' }} />
            <span style={{ flex: '1 1 auto', fontSize: 17 }}><strong>{vals.reviewName}</strong> {vals.reviewText}</span>
            <IconChevron size={20} />
          </button>
        )}

        <section aria-label="今天的安排" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h2 style={{ margin: '8px 0 6px', fontSize: 22, fontWeight: 800 }}>今天的安排</h2>
          {vals.slots.map((sl) => (
            <div key={sl.id} style={{ borderBottom: `1px solid ${C.line}` }}>
              <button type="button" onClick={() => act.toggleSlot(sl.id)} aria-expanded={sl.open} style={{ width: '100%', border: 0, background: 'transparent', font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16, padding: '16px 2px', textAlign: 'left', minHeight: 72 }}>
                <div style={{ width: 58, flex: '0 0 auto' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>{sl.label}</div>
                  <div style={{ fontSize: 14, color: C.ink3 }}>{sl.time}</div>
                </div>
                <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                  <div style={{ fontSize: 17, fontWeight: 600, color: sl.sumFg }}>{sl.summary}</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    {sl.tasks.map((t, i) => <span key={i} style={{ width: 14, height: 14, borderRadius: '50%', background: t.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)' }} />)}
                  </div>
                </div>
                <span style={{ width: 38, height: 38, borderRadius: '50%', background: sl.iconBg, color: sl.iconFg, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' }}>
                  {sl.isDone && <IconCheck size={20} />}
                  {sl.isAlert && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 6v8M12 18v.2" /></svg>}
                  {sl.isNow && <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'currentColor' }} />}
                  {sl.isWait && <IconClock size={20} />}
                </span>
              </button>
              {sl.open && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 0 16px 74px' }}>
                  {sl.tasks.map((t, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: t.rowBg, borderRadius: 16, padding: '12px 14px' }}>
                      <span style={{ width: 22, height: 22, borderRadius: '50%', background: t.hex, boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.18)', flex: '0 0 auto' }} />
                      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                        <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.3 }}>{t.name}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, color: C.ink3 }}>
                          {t.half && <HalfPill size={15} />}
                          {t.doseText} · {t.colorName}色贴纸
                        </div>
                      </div>
                      <span style={{ fontSize: 15, fontWeight: 700, color: t.stFg, textAlign: 'right', whiteSpace: 'nowrap' }}>{t.stText}</span>
                    </div>
                  ))}
                  {vals.dev && <DevTag>slot_id: {sl.id} · sub_tasks[] 按队列顺序 · task.status</DevTag>}
                </div>
              )}
            </div>
          ))}
        </section>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, paddingTop: vals.sideTop }}>
        <section aria-label="安心胶囊" style={{ background: C.surface, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ fontSize: 19, fontWeight: 800 }}>{vals.deviceTitle}</div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 15, fontWeight: 600, color: C.doneInk }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: C.done }} />已连接</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 44, fontWeight: 800, lineHeight: 1, color: vals.hw.batFg }}>{vals.hw.batText}</span>
            <span style={{ fontSize: 16, color: C.ink3 }}>{vals.hw.batNote}</span>
          </div>
          <div style={{ height: 10, background: C.progressTrack, borderRadius: 999, overflow: 'hidden' }}><div style={{ height: '100%', width: vals.hw.batPct, background: vals.hw.batColor, borderRadius: 999 }} /></div>
          <div style={{ fontSize: 16, color: C.ink2 }}>{vals.hw.fwText}</div>
          {vals.dev && <DevTag>GET /devices/:id/status → battery_pct, fw_state ({vals.hw.fwKey}), led_color, last_heartbeat 18:41, plan_version v{vals.planVer}</DevTag>}
        </section>

        <section style={{ background: C.doneBg, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>{vals.careTitle}</div>
          <div style={{ fontSize: 16, color: C.doneBody }}>{vals.careText}</div>
          <button type="button" onClick={act.callMom} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.doneInk, color: C.white, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 14, minHeight: 52 }}>{vals.careCall}</button>
          <button type="button" onClick={act.sendVoice} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.white, color: C.doneBtnText, fontWeight: 600, fontSize: 16, padding: 12, borderRadius: 14, minHeight: 48 }}>{vals.careVoice}</button>
        </section>
      </div>
    </div>
  );
}
