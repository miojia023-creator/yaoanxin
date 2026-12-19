import { useEffect, useRef, useState } from 'react';

// 真实相机条码扫描：优先 BarcodeDetector（Chrome/Edge/Android），
// 不可用则回退 @zxing/browser（iOS Safari 等）。
export function BarcodeScanner({ onDetect, active }: { onDetect: (code: string) => void; active: boolean }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onDetectRef = useRef(onDetect);
  onDetectRef.current = onDetect;
  const firedRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    firedRef.current = false;
    setError(null);

    let stream: MediaStream | null = null;
    let raf = 0;
    let cancelled = false;
    let zxingControls: { stop: () => void } | null = null;
    let detector: { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } | null = null;

    const fire = (code: string) => {
      if (firedRef.current) return;
      firedRef.current = true;
      onDetectRef.current(code);
    };

    const startDetectLoop = (video: HTMLVideoElement) => {
      const tick = async () => {
        if (cancelled) return;
        if (detector && video.readyState >= 2 && video.videoWidth > 0) {
          try {
            const results = await detector.detect(video);
            if (results.length && results[0]) fire(results[0].rawValue);
          } catch {
            /* 某些帧未就绪，忽略 */
          }
        }
        raf = window.setTimeout(tick, 200);
      };
      tick();
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const BarcodeDetectorCtor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> } }).BarcodeDetector;
        if (BarcodeDetectorCtor) {
          try {
            detector = new BarcodeDetectorCtor({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'code_93', 'itf'] });
            startDetectLoop(video);
          } catch {
            detector = null;
          }
        }
        if (!detector) {
          // ZXing 回退：复用已有视频流（decodeFromVideoElement），不要再用 decodeFromVideoDevice（会重新要摄像头/默认前置）
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          const reader = new BrowserMultiFormatReader();
          zxingControls = await reader.decodeFromVideoElement(video, (result) => {
            if (result) fire(result.getText());
          });
        }
      } catch {
        if (!cancelled) setError('摄像头不可用或未授权，请在下方手动输入条码');
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(raf);
      try { zxingControls?.stop(); } catch { /* noop */ }
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active]);

  return (
    <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#142036' }}>
      <video ref={videoRef} playsInline muted style={{ width: '100%', height: 260, objectFit: 'cover', display: 'block' }} />
      {/* 取景角标 */}
      <span style={{ position: 'absolute', left: 22, top: 18, width: 34, height: 34, borderLeft: '3px solid #fff', borderTop: '3px solid #fff', borderRadius: '8px 0 0 0' }} />
      <span style={{ position: 'absolute', right: 22, top: 18, width: 34, height: 34, borderRight: '3px solid #fff', borderTop: '3px solid #fff', borderRadius: '0 8px 0 0' }} />
      <span style={{ position: 'absolute', left: 22, bottom: 18, width: 34, height: 34, borderLeft: '3px solid #fff', borderBottom: '3px solid #fff', borderRadius: '0 0 0 8px' }} />
      <span style={{ position: 'absolute', right: 22, bottom: 18, width: 34, height: 34, borderRight: '3px solid #fff', borderBottom: '3px solid #fff', borderRadius: '0 0 8px 0' }} />
      {error && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 15, padding: 20, textAlign: 'center', background: 'rgba(20,32,54,0.9)' }}>{error}</div>}
    </div>
  );
}
