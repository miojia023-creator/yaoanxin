import { useEffect, useRef, useState } from 'react';
import { demoReader } from '../lib/demoScanner';

// 真实相机条码扫描：优先 BarcodeDetector（Chrome/Edge/Android），
// 不可用则回退 @zxing/browser（iOS Safari 等）。
export function BarcodeScanner({ onDetect, active }: { onDetect: (code: string) => void; active: boolean }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [originalSheet, setOriginalSheet] = useState(false);
  const [diag, setDiag] = useState('');
  const onDetectRef = useRef(onDetect);
  onDetectRef.current = onDetect;
  const firedRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    firedRef.current = false;
    setError(null);

    let stream: MediaStream | null = null;
    let raf = 0;
    let demoRaf = 0;
    let cancelled = false;
    let controls: { stop(): void } | undefined;
    let detector: { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } | null = null;

    const fire = (code: string) => {
      if (cancelled || firedRef.current) return;
      firedRef.current = true;
      onDetectRef.current(code);
    };

    const startDetectLoop = (video: HTMLVideoElement) => {
      const tick = async () => {
        if (cancelled) return;
        if (detector && video.readyState >= 2) {
          try {
            const results = await detector.detect(video);
            if (results.length && results[0]) fire(results[0].rawValue);
          } catch {
            /* 某些帧未就绪，忽略 */
          }
        }
        if (!cancelled && !firedRef.current) raf = window.setTimeout(tick, 250);
      };
      tick();
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          // focusMode 为较新约束（Chrome 支持、iOS 忽略），TS DOM 类型未收录，故整体断言
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, focusMode: { ideal: 'continuous' } } as MediaTrackConstraints,
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) { stream.getTracks().forEach(t=>t.stop()); return; }
        video.srcObject = stream;
        await video.play();
        setDiag('流 ' + video.videoWidth + '×' + video.videoHeight + (video.videoWidth < video.videoHeight ? ' 竖屏' : ' 横屏') + ' · readyState=' + video.readyState);
        if (cancelled) return;

        // ① 图案匹配（始终运行）：应对「药盒条纹与印字不一致」导致标准解码失败的情况
        const read = demoReader();
        let demoPrev: string | undefined;
        const demoTick = () => {
          if (cancelled || firedRef.current) return;
          const code = video.readyState >= 2 ? read(video) : undefined;
          if (code && code === demoPrev) { fire(code); return; }
          demoPrev = code;
          demoRaf = window.setTimeout(demoTick, 200);
        };
        demoRaf = window.setTimeout(demoTick, 800); // 等对焦稳定
        setDiag((d) => d + ' · 图案匹配');

        // ② 标准条码检测（BarcodeDetector / ZXing），与图案匹配并行，谁先命中用谁
        const BarcodeDetectorCtor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> } }).BarcodeDetector;
        if (BarcodeDetectorCtor) {
          try {
            detector = new BarcodeDetectorCtor({ formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e'] });
          } catch { /* 部分浏览器只提供有限的条码格式，改用 ZXing。 */ }
        }
        if (detector) { setDiag((d) => d + ' · BarcodeDetector'); startDetectLoop(video); return; }
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        setDiag((d) => d + ' · ZXing');
        if (cancelled) return;
        // TRY_HARDER=3（DecodeHintType 枚举值）：尝试所有旋转（竖屏流里条码被转了 90°，默认不认）
        const hints = new Map([[3, true]]);
        const reader = new BrowserMultiFormatReader(hints);
        controls = await reader.decodeFromStream(stream, video, result => {
          if (result) fire(result.getText());
        });
        if (cancelled) controls.stop();
      } catch {
        if (!cancelled) setError('摄像头不可用或未授权，请手动输入药名');
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(raf);
      clearTimeout(demoRaf);
      controls?.stop();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active]);

  return (
    <>
    <label style={{display:'flex',alignItems:'center',gap:8,fontSize:16,cursor:'pointer'}}>
      <input type="checkbox" checked={originalSheet} onChange={e=>setOriginalSheet(e.target.checked)}
        style={{width:20,height:20}} />
      扫原图上的 5 个示例（图案匹配）
    </label>
    <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#142036' }}>
      <video ref={videoRef} playsInline muted style={{ width: '100%', height: 240, objectFit: 'contain', display: 'block', background: '#142036' }} />
      {originalSheet && <span style={{position:'absolute',top:'50%',left:'20%',width:'60%',borderTop:'2px solid #00ddbd',pointerEvents:'none'}} />}
      {/* 取景角标 */}
      <span style={{ position: 'absolute', left: 22, top: 18, width: 34, height: 34, borderLeft: '3px solid #fff', borderTop: '3px solid #fff', borderRadius: '8px 0 0 0' }} />
      <span style={{ position: 'absolute', right: 22, top: 18, width: 34, height: 34, borderRight: '3px solid #fff', borderTop: '3px solid #fff', borderRadius: '0 8px 0 0' }} />
      <span style={{ position: 'absolute', left: 22, bottom: 18, width: 34, height: 34, borderLeft: '3px solid #fff', borderBottom: '3px solid #fff', borderRadius: '0 0 0 8px' }} />
      <span style={{ position: 'absolute', right: 22, bottom: 18, width: 34, height: 34, borderRight: '3px solid #fff', borderBottom: '3px solid #fff', borderRadius: '0 0 8px 0' }} />
      {error && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 15, padding: 20, textAlign: 'center', background: 'rgba(20,32,54,0.9)' }}>{error}</div>}
    </div>
    {diag && <div style={{ fontSize: 13, color: '#e6f0ff', background: '#123a7a', borderRadius: 8, padding: '6px 10px', lineHeight: 1.4, wordBreak: 'break-all' }}>调试：{diag}</div>}
    {originalSheet && <div style={{fontSize:15,textAlign:'center'}}>仅匹配原图示例。把条码横放在绿线中间，尽量与绿线等宽。</div>}
    </>
  );
}
