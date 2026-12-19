// 复用设置页现有的开始/停止操作，页面退出、录音中断时不提交。
export async function record(onTick:(n:number)=>void, onDone:(audio:Blob|null)=>void) {
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    throw Error('浏览器不支持录音，请改用「上传音频文件」');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio:true});
  } catch (e) {
    const name = (e as DOMException)?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') throw Error('麦克风权限被拒绝：请在浏览器地址栏的站点权限里允许麦克风');
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') throw Error('没有检测到麦克风设备');
    throw Error('无法访问麦克风：' + name);
  }
  const release=()=>stream.getTracks().forEach(t=>t.stop());
  try {
    // 选一个浏览器支持的 MIME（iOS 用 audio/mp4，Chrome 用 audio/webm）
    const mime = (['audio/webm','audio/mp4','audio/aac','audio/ogg'] as const)
      .find((m) => typeof window.MediaRecorder?.isTypeSupported === 'function' && window.MediaRecorder.isTypeSupported(m));
    const mic = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks:Blob[]=[];
    let save=false;
    const finish=(commit:boolean)=>{
      if(mic.state!=='inactive'){
        save=commit;
        mic.stop();
      }
    };
    const discard=()=>finish(false);
    const start=performance.now();
    mic.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    mic.onerror=()=>{save=false};
    mic.onstop=()=>{
      clearInterval(timer);
      window.removeEventListener('pagehide',discard);
      release();
      onDone(save?new Blob(chunks,{type:mic.mimeType}):null);
    };
    mic.start();
    window.addEventListener('pagehide',discard);
    const timer=setInterval(()=>{
      const sec=Math.floor((performance.now()-start)/1000);
      onTick(sec);
      if(sec>=30)finish(true);
    },250);
    return finish;
  } catch (e) {release();throw e}
}
