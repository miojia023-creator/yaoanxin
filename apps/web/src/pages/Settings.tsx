import { useEffect, useState } from 'react';
import { paired, pairBoard, disconnectBoard } from '../lib/edgitalk/device.mjs';
import { useApp } from '../state/yaoanxin';
import { C } from '../lib/tokens';
import { IconMic, IconPlay, IconUpload } from '../ui';

function AudioResult() {
  const { vals, act } = useApp();
  const { audioPhase, audioError, wav, uploadName } = vals.set;
  const [url, setUrl] = useState('');
  useEffect(()=>{
    if (!wav) { setUrl(''); return; }
    const src = URL.createObjectURL(wav);
    setUrl(src);
    return ()=>URL.revokeObjectURL(src);
  },[wav]);
  if (!audioPhase || audioPhase==='idle') return null;
  const text = {
    converting:'正在转换为 WAV…',
    sending:'WAV 已生成，正在上传到' + vals.edgeTitle + '…',
    done:vals.edgeTitle + '已接收 song.wav，下次提醒时播放。',
    local:'已在本机转换，未上传。请先配对，再选择文件或重新录音。',
    error:audioError,
  }[audioPhase];
  return (
    <div style={{display:'grid',gap:10,minWidth:0,background:C.surface,borderRadius:18,padding:16,overflowWrap:'anywhere'}}>
      <strong role="status" style={{color:audioPhase==='error'?C.dangerInk:audioPhase==='done'?C.doneInk:C.navy}}>{text}</strong>
      {wav && <>
        <span style={{fontSize:15,color:C.ink2}}>{uploadName || '网页录音'} · {((wav.size-44)/32000).toFixed(1)} 秒 · 16 kHz 单声道</span>
        {url && <audio aria-label="试听转换后的 WAV" controls preload="metadata" src={url} style={{width:'100%',minWidth:0}} />}
        <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center'}}>
          {url && <a style={{color:C.primaryInk}} href={url} download="song.wav">下载 WAV</a>}
          {audioPhase==='error' && vals.edgeMode && <button type="button" onClick={act.retryAudio}
            style={{border:0,borderRadius:12,padding:12,background:C.primary,color:C.white,font:'inherit',cursor:'pointer'}}>重新上传</button>}
        </div>
      </>}
    </div>
  );
}

function BoardSettings() {
  const { vals } = useApp();
  const [address, setAddress] = useState(paired?.ip ?? '');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = { font: 'inherit', color: C.navy, background: C.white, border: '1px solid '+C.border, borderRadius: 12, padding: 12, minWidth: 0 };
  return (
    <form aria-label="配对开发板" style={{display:'grid', gap:12, padding:18, background:C.surfaceBlue, borderRadius:20}}
      onSubmit={async e => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError('');
        try { await pairBoard(address, pin); }
        catch (err) { setError(err instanceof Error ? err.message : '配对未成功'); setBusy(false); }
        finally { setPin(''); }
      }}>
      <h2 style={{margin:0,fontSize:20}}>连接安心胶囊</h2>
      <div style={{color:C.ink2,lineHeight:1.5,fontSize:15}}>
        {paired ? '当前地址 '+paired.ip+'。' : null}
        {vals.edgeMode==='sim' ? '当前使用模拟设备。' : '电脑和开发板需连接同一 Wi-Fi，请填写设备末页的信息。'}
        连接后读取设备计划，演示数据不会上传。
      </div>
      <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,200px),1fr))',gap:12}}>
        <label style={{display:'grid',gap:6}}>开发板地址
          <input required disabled={busy} autoComplete="off" style={input} placeholder="例如 192.168.1.20" value={address} onChange={e=>setAddress(e.target.value)} />
        </label>
        <label style={{display:'grid',gap:6}}>配对码
          <input required disabled={busy} type="password" inputMode="numeric" autoComplete="off" style={input} placeholder="6 位数字" maxLength={6} pattern="[0-9]{6}" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,''))} />
        </label>
      </div>
      {error && <div role="alert" style={{color:C.dangerInk}}>{error}</div>}
      <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
        <button type="submit" disabled={busy} style={{...input,flex:'1 1 auto',background:C.primary,color:C.white,cursor:'pointer',fontWeight:700}}>{busy?'正在读取计划…':paired?'重新配对':'连接开发板'}</button>
        {paired && <button type="button" disabled={busy} style={{...input,cursor:'pointer'}} onClick={()=>{setBusy(true); void disconnectBoard().catch(()=>setBusy(false));}}>断开连接</button>}
      </div>
      <small style={{color:C.ink2}}>需在这台电脑启动本机配对服务。配对码仅供本次连接使用，闲置 30 分钟后需重新配对。</small>
    </form>
  );
}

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
  const syncSet = (patch: Record<string, unknown>) => act.set({ ...patch, prefsDirty:true });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 720 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: vals.h1Size, lineHeight: 1.2, fontWeight: 800 }}>设置</h1>
        <div role="status" style={{fontSize:16,color:vals.edgeMode && vals.edgeStatus.startsWith('已同步') ? C.doneInk : C.ink2,marginTop:6}}>{s.sync}</div>
      </div>

      <BoardSettings />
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
        <div style={{ fontSize: 15, color: C.ink3 }}>{vals.edgeMode ? '录音停止或选好文件后，自动转换为 WAV 并替换设备当前提示音。' : '当前仅在本机转换和试听。请先连接开发板，再录音或选文件上传。'}</div>
        <div role="radiogroup" aria-label="提示语音" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {s.voiceCards.map((v, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, border: `2px solid ${v.bd}`, background: v.bg, borderRadius: 20, padding: '8px 10px 8px 8px' }}>
              <button type="button" role="radio" disabled={s.audioBusy} aria-checked={v.on} onClick={() => syncSet({ voice: v.id })} style={{ flex: '1 1 auto', minWidth: 0, border: 0, background: 'transparent', font: 'inherit', color: C.navy, cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: 6, minHeight: 56 }}>
                <span style={{ width: 22, height: 22, borderRadius: '50%', border: `2px solid ${v.radioBd}`, boxShadow: 'inset 0 0 0 4px #FFFFFF', background: v.radioFill, flex: '0 0 auto', boxSizing: 'border-box' }} />
                <span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 17, fontWeight: 800 }}>{v.title}</span><span style={{ display: 'block', fontSize: 14, color: C.ink2 }}>{v.sub}</span></span>
              </button>
              {v.canPlay && <button type="button" onClick={() => act.flash('试听（' + v.title + '）：「' + s.voicePreview + '」')} aria-label={'试听' + v.title} style={{ border: 0, font: 'inherit', cursor: 'pointer', background: C.white, color: C.primaryInk, fontWeight: 700, fontSize: 15, padding: '10px 14px', borderRadius: 12, minHeight: 44, whiteSpace: 'nowrap', flex: '0 0 auto' }}>试听</button>}
            </div>
          ))}
        </div>
        {s.isRecord && (
          <div style={{ background: C.doneBg, borderRadius: 22, padding: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
            <button type="button" disabled={s.audioBusy || s.savingPrefs} onClick={act.toggleRec} aria-label={s.recLabel} style={{ border: 0, cursor: 'pointer', width: 76, height: 76, borderRadius: '50%', background: s.recBg, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 8px ${s.recGlow}` }}>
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
              <input type="file" disabled={s.audioBusy} accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg,.webm" onChange={e=>{act.onFile(e.currentTarget.files?.[0] ?? null); e.currentTarget.value="";}} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
            </label>
          </div>
        )}
        <AudioResult />
        <OptRow label="音量" options={s.volOpts} onPick={(v) => syncSet({ volume: v })} />
      </section>

      <section aria-label="提醒时长" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>提醒时长</h2>
        <OptRow label="每次亮灯和语音持续多久" options={s.remindOpts} onPick={(v) => syncSet({ remindMin: v })} />
        <OptRow label="没回应时，隔多久再提醒一次" options={s.repeatOpts} onPick={(v) => syncSet({ repeatMin: v })} />
        <OptRow label={s.notifyTitle} options={s.notifyOpts} onPick={(v) => syncSet({ notifyMin: v })} />
        <div style={{ fontSize: 15, color: C.ink3 }}>{vals.edgeMode?'核对时间从原定服药时间开始计算。':'高危药（如华法林）最晚 30 分钟一定会通知家人，不能关掉。'}</div>
      </section>

      <section aria-label="字体大小" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>字体大小</h2>
        <div role="group" aria-label="字体大小" style={{ display: 'flex', gap: 8 }}>
          {s.fontOpts.map((o, i) => (
            <button key={i} type="button" onClick={() => syncSet({ font: o.value })} aria-pressed={o.on} style={{ font: 'inherit', cursor: 'pointer', flex: '1 1 0', border: `2px solid ${o.on ? C.primary : C.border}`, background: o.on ? C.surfaceBlue : C.white, color: o.on ? C.primaryInk : C.navy, fontWeight: 700, fontSize: o.size, padding: '12px 6px', borderRadius: 16, minHeight: 64 }}>{o.label}</button>
          ))}
        </div>
      </section>


      {vals.edgeMode && (
        <section aria-label="保存设备设置" style={{display:'grid',gap:10}}>
          <div style={{fontSize:15,color:C.ink2}}>
            {s.prefsReady ? '保存称呼、模式、音量、提醒时长、间隔、语音选项和网页字体。药物计划和录音分别上传。' : '等待设备设置数据。旧固件需更新后才能保存这些设置。'}
          </div>
          <button type="button" disabled={!s.prefsReady || s.savingPrefs || s.recording || s.audioBusy || !s.prefsDirty}
            onClick={act.saveSettings} style={{font:'inherit',fontWeight:700,border:0,borderRadius:16,
              padding:16,background:s.prefsReady && s.prefsDirty ? C.primary : C.ink3,color:C.white}}>
            {s.savingPrefs?'正在写入 SD 卡…':'保存设置到 SD 卡'}
          </button>
        </section>
      )}
      {vals.dev && <code style={{ fontSize: 11, background: C.demoBar, color: C.devTag, padding: '4px 8px', borderRadius: 6, alignSelf: 'flex-start', whiteSpace: 'normal' }}>PATCH /devices/:id/settings {'{'} user_mode, call_name, voice, speech_rate, volume, remind_sec, repeat_min, notify_min, font_scale {'}'}</code>}
    </div>
  );
}
