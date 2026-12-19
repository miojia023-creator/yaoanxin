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
    let detector: { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } | null = null;

    const fire = (code: string) => {
      if (firedRef.current) return;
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
        raf = window.setTimeout(tick, 250);
      };
      tick();
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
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
          detector = new BarcodeDetectorCtor({ formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e'] });
          startDetectLoop(video);
        } else {
          // ZXing 回退
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          const reader = new BrowserMultiFormatReader();
          reader.decodeFromVideoDevice(undefined, video, (result) => {
            if (result) fire(result.getText());
          }).catch(() => setError('无法访问摄像头，请手动输入药名'));
        }
      } catch {
        if (!cancelled) setError('摄像头不可用或未授权，请手动输入药名');
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(raf);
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
