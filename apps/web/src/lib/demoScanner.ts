import samples from './demoBarcodes.json';

// 原图条纹与印字不完全一致。仅在用户选择原图演示时匹配这五张图案。
// profile 为原图条码区域逐列平均亮度（4 位），不包含包装或摄像头画面。
const patterns = samples.map(({code,profile}) => {
  const pixels = Array.from(profile, hex => parseInt(hex,16));
  const mean = pixels.reduce((a,b)=>a+b,0)/pixels.length;
  const norm = Math.sqrt(pixels.reduce((s,x)=>s+(x-mean)**2,0));
  return {code, weights:pixels.map(x=>(x-mean)/norm)};
});

function matchRow(row: Uint8ClampedArray) {
  const low=Math.min(...row), high=Math.max(...row);
  if (high-low<55) return;
  const starts:number[]=[], ends:number[]=[];
  let last=-row.length;
  for (let x=0;x<row.length;x++) {
    if (row[x]>(low+high)/2) continue;
    if (x-last>row.length*0.03) {
      if (last>=0) ends.push(last);
      starts.push(x);
    }
    last=x;
  }
  if (last>=0) ends.push(last);
  // 只对居中的完整条码做归一化相关匹配，允许边缘有少量模糊。
  let best=0.79, code;
  for (const left of starts) for (const right of ends) {
    if (left>row.length/2 || right<row.length/2 || right-left<175) continue;
    if (Math.abs(left+right-row.length)>row.length*0.28) continue;
    for (const pattern of patterns) {
      const w=pattern.weights;
      const step=(right-left+1)/w.length;
      for (const offset of [-0.4,0,0.4]) {
        let sum=0, squares=0, dot=0;
        for (let i=0;i<w.length;i++) {
          const x=row[left+Math.floor((i+0.5+offset)*step)];
          sum+=x; squares+=x*x; dot+=x*w[i];
        }
        const score=dot/Math.sqrt(squares-sum*sum/w.length);
        if (score>best) { best=score; code=pattern.code; }
      }
    }
  }
  return code;
}

export function demoReader() {
  const canvas=document.createElement('canvas');
  canvas.width=640; canvas.height=100;
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  return (video:HTMLVideoElement)=>{
    const h=video.videoWidth*canvas.height/canvas.width;
    ctx.drawImage(video,0,(video.videoHeight-h)/2,video.videoWidth,h,0,0,640,100);
    const pixels=ctx.getImageData(0,0,640,100).data;
    const votes=new Map<string,number>();
    for (let y=5;y<100;y+=10) {
      const row=new Uint8ClampedArray(640);
      for(let x=0;x<640;x++) row[x]=pixels[(y*640+x)*4+1];
      const code=matchRow(row);
      if (!code) continue;
      votes.set(code,(votes.get(code)??0)+1);
    }
    if (votes.size!==1) return;
    const [code,count]=[...votes][0];
    if (count>=3) return code;
  };
}
