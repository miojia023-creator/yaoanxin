// 复用设置页现有的开始/停止操作，页面退出、录音中断时不提交。
export async function record(onTick:(n:number)=>void, onDone:(audio:Blob|null)=>void) {
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    throw Error('浏览器无法录音，请选择音频文件');
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const release=()=>stream.getTracks().forEach(t=>t.stop());
  try {
    const mic=new MediaRecorder(stream);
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
