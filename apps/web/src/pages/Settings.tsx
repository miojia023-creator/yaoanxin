import { useApp } from '../state/yaoanxin';
import { C } from '../lib/tokens';
import { IconMic, IconPlay, IconUpload } from '../ui';

function OptRow({ label, options, onPick }: { label: string; options: { label: string; size?: string; on: boolean; value: string | number }[]; onPick: (v: string | number) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 16, color: C.ink2 }}>{label}</div>
      <div role="group" style={{ display: 'flex', gap: 8 }}>
        {options.map((o, i) => (
          <button key={i} type="button" onClick={() => onPick(o.value)} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', flex: '1 1 0', border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: o.on ? C.primaryInk : C.navy, fontWeight: 700, fontSize: o.size || 17, padding: '12px 6px', borderRadius: 16, minHeight: 56, minWidth: 0 }}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export function Settings() {
  const { vals, act } = useApp();
  const s = vals.set;
  const syncSet = (patch: Record<string, unknown>) => { act.set({ ...patch, syncAt: '18:43' }); act.flash('已同步到安心胶囊'); };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 720 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: vals.h1Size, lineHeight: 1.2, fontWeight: 800 }}>设置</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, color: C.doneInk, marginTop: 6 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: C.done }} />{s.sync}</div>
      </div>

      <section aria-label="使用者" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>谁在用这个 App？</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          {s.modeOpts.map((o, i) => (
            <button key={i} type="button" onClick={() => act.setMode(o.value)} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', textAlign: 'left', border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: C.navy, padding: '16px 18px', borderRadius: 20, minHeight: 84, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: o.on ? C.primaryInk : C.navy }}>{o.label}</span>
              <span style={{ fontSize: 15, color: C.ink2 }}>{o.sub}</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-label="称呼" style={{ background: C.surface, borderRadius: 26, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{s.nameTitle}</h2>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 16, color: C.ink2 }}>安心胶囊播报时这样叫</span>
          <input type="text" value={s.callName} onChange={(e) => act.onCallName(e.target.value)} placeholder="如：妈妈" style={{ font: 'inherit', fontSize: 20, fontWeight: 700, border: `2px solid ${C.border}`, borderRadius: 16, padding: '12px 16px', background: C.white, width: '100%', boxSizing: 'border-box', minHeight: 58, color: C.navy }} />
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {s.nameOpts.map((o, i) => (
            <button key={i} type="button" onClick={() => syncSet({ callName: o.label })} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: o.on ? C.primaryInk : C.navy, fontWeight: 700, fontSize: 16, padding: '8px 16px', borderRadius: 999, minHeight: 44 }}>{o.label}</button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: C.white, borderRadius: 18, padding: '14px 16px' }}>
          <IconPlay size={26} style={{ color: C.primary, flex: '0 0 auto' }} />
          <div style={{ flex: '1 1 auto', fontSize: 17, fontWeight: 600 }}>「{s.voicePreview}」</div>
          <button type="button" onClick={() => act.flash('安心胶囊试播：「' + s.voicePreview + '」')} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.primary, color: C.white, fontWeight: 700, fontSize: 16, padding: '10px 16px', borderRadius: 12, minHeight: 46, whiteSpace: 'nowrap' }}>试听</button>
        </div>
      </section>

      <section aria-label="提示语音" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>提示语音</h2>
        <div style={{ fontSize: 15, color: C.ink3 }}>用真人的声音提醒，不是机器音。内容只提醒到时间吃药，比如「{s.voicePreview}」</div>
        <div role="radiogroup" aria-label="提示语音" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {s.voiceCards.map((v, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, border: `2px solid ${v.bd}`, background: v.bg, borderRadius: 20, padding: '8px 10px 8px 8px' }}>
              <button type="button" role="radio" aria-checked={v.on} onClick={() => syncSet({ voice: v.id })} style={{ flex: '1 1 auto', minWidth: 0, border: 0, background: 'transparent', font: 'inherit', color: C.navy, cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: 6, minHeight: 56 }}>
                <span style={{ width: 22, height: 22, borderRadius: '50%', border: `2px solid ${v.radioBd}`, boxShadow: 'inset 0 0 0 4px #FFFFFF', background: v.radioFill, flex: '0 0 auto', boxSizing: 'border-box' }} />
                <span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 17, fontWeight: 800 }}>{v.title}</span><span style={{ display: 'block', fontSize: 14, color: C.ink2 }}>{v.sub}</span></span>
              </button>
              {v.canPlay && <button type="button" onClick={() => act.flash('试听（' + v.title + '）：「' + s.voicePreview + '」')} aria-label={'试听' + v.title} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.white, color: C.primaryInk, fontWeight: 700, fontSize: 15, padding: '10px 14px', borderRadius: 12, minHeight: 44, whiteSpace: 'nowrap', flex: '0 0 auto' }}>试听</button>}
            </div>
          ))}
        </div>
        {s.isRecord && (
          <div style={{ background: C.doneBg, borderRadius: 22, padding: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
            <button type="button" onClick={act.toggleRec} aria-label={s.recLabel} style={{ border: 0, cursor: 'pointer', width: 76, height: 76, borderRadius: '50%', background: s.recBg, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 8px ${s.recGlow}` }}>
              <IconMic size={30} />
            </button>
            <div style={{ fontSize: 18, fontWeight: 800, color: C.doneText }}>{s.recLabel}</div>
            <div style={{ fontSize: 15, color: C.doneBody }}>{s.recHint}</div>
          </div>
        )}
        {s.isUpload && (
          <div style={{ background: C.surface, borderRadius: 22, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: C.primary, color: C.white, fontWeight: 700, fontSize: 17, borderRadius: 16, minHeight: 56, cursor: 'pointer' }}>
              <IconUpload size={20} />
              选择音频文件
              <input type="file" accept="audio/*" onChange={(e) => act.onFile(e.target.files && e.target.files[0])} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
            </label>
            <div style={{ fontSize: 15, color: C.ink2 }}>{s.uploadText}</div>
          </div>
        )}
        <OptRow label="音量" options={s.volOpts} onPick={(v) => syncSet({ volume: v })} />
      </section>

      <section aria-label="提醒时长" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>提醒时长</h2>
        <OptRow label="每次亮灯和语音持续多久" options={s.remindOpts} onPick={(v) => syncSet({ remindMin: v })} />
        <OptRow label="没回应时，隔多久再提醒一次" options={s.repeatOpts} onPick={(v) => syncSet({ repeatMin: v })} />
        <OptRow label={s.notifyTitle} options={s.notifyOpts} onPick={(v) => syncSet({ notifyMin: v })} />
        <div style={{ fontSize: 15, color: C.ink3 }}>高危药（如华法林）最晚 30 分钟一定会通知家人，不能关掉。</div>
      </section>

      <section aria-label="字体大小" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>字体大小</h2>
        <div role="group" aria-label="字体大小" style={{ display: 'flex', gap: 8 }}>
          {s.fontOpts.map((o, i) => (
            <button key={i} type="button" onClick={() => syncSet({ font: o.value })} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', flex: '1 1 0', border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: o.on ? C.primaryInk : C.navy, fontWeight: 700, fontSize: o.size, padding: '12px 6px', borderRadius: 16, minHeight: 64 }}>{o.label}</button>
          ))}
        </div>
      </section>

      <section aria-label="安心胶囊" style={{ background: C.surface, borderRadius: 26, padding: '8px 22px 18px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '14px 0', borderBottom: `1px solid ${C.rowDivider}`, fontSize: 17 }}><span style={{ color: C.ink2 }}>名称</span><strong>{vals.deviceTitle}</strong></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '14px 0', borderBottom: `1px solid ${C.rowDivider}`, fontSize: 17 }}><span style={{ color: C.ink2 }}>电量</span><strong style={{ color: vals.hw.batFg }}>{vals.hw.batText}</strong></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '14px 0', borderBottom: `1px solid ${C.rowDivider}`, fontSize: 17 }}><span style={{ color: C.ink2 }}>连接</span><strong style={{ color: C.doneInk }}>已连接</strong></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '14px 0', fontSize: 17 }}><span style={{ color: C.ink2 }}>固件</span><strong>v0.9.3</strong></div>
        <button type="button" onClick={() => act.flash('请长按安心胶囊底部按钮 3 秒，听到「滴」声后靠近手机')} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.white, color: C.primaryInk, fontWeight: 700, fontSize: 17, padding: 14, borderRadius: 14, minHeight: 52 }}>重新配对安心胶囊</button>
      </section>
      {vals.dev && <code style={{ fontSize: 11, background: C.demoBar, color: C.devTag, padding: '4px 8px', borderRadius: 6, alignSelf: 'flex-start', whiteSpace: 'normal' }}>PATCH /devices/:id/settings {'{'} user_mode, call_name, voice, speech_rate, volume, remind_sec, repeat_min, notify_min, font_scale {'}'}</code>}
    </div>
  );
}
