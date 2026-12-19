const key = 'yaoanxin-device-session'
function loadSession() {
  try {
    if (typeof location==='undefined' || new URLSearchParams(location.search).has('demo')) return null
    const s = JSON.parse(sessionStorage.getItem(key))
    return s?.token && ['device','sim'].includes(s.mode) ? s : null
  } catch { return null }
}
export const paired = loadSession()

async function request(path, body) {
  const local = ['127.0.0.1','localhost'].includes(location.hostname)
  const online = location.origin === 'https://n1vhmn9n-web.web.atomhouse.cn'
  if (path==='pair' && !local && !online) throw Error('请在电脑上打开 http://127.0.0.1:4177 配对')
  const base = online ? 'http://127.0.0.1:4177' : ''
  try {
    return await fetch(base+'/api/edgitalk/'+path, {
      method:'POST', body, cache:'no-store', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
      headers:{'X-Peel':'1', ...(paired ? {'X-Device-Session':paired.token} : {})},
      signal:AbortSignal.timeout(path==='song'?105000:30000),
    })
  } catch {
    throw Error('未收到本机服务响应，请检查配对服务和浏览器本地网络权限，重新读取后再操作')
  }
}

export async function pairBoard(address, pin) {
  const response=await request('pair',JSON.stringify({address:address.trim(),pin}))
  const data=await response.json().catch(()=>null)
  if (!response.ok || !data?.token) throw Error({
    400:'请填写开发板末页的局域网 IPv4 地址和六位配对码',
    403:'配对码错误或来源不允许，请核对开发板末页',
    422:'地址可访问，但未识别到兼容的开发板',
    425:'开发板正在校时，请稍后重试',
    429:'请求过于频繁，请稍后再试',
    502:'无法读取开发板，请确认电脑和开发板在同一 Wi-Fi，并核对 IP',
    503:'开发板或 SD 卡暂不可用',
  }[response.status] || '请启动本机配对服务并打开 http://127.0.0.1:4177')
  sessionStorage.setItem(key,JSON.stringify({token:data.token,ip:data.ip,mode:data.mode}))
  location.replace(location.pathname+'?tab=plan')
}

export async function disconnectBoard() {
  try { await request('disconnect','') }
  finally {
    sessionStorage.removeItem(key)
    location.replace(location.pathname+'?tab=settings')
  }
}

// device(pin) 复用已有配对流程。device() 使用本机服务端已配置的配对码。
export const colors = ['#c53238','#ff9138','#ffd54b','#087957','#215fc2','#7545b5','#ffaacd','#ffffff','#00747e']

export function displayMinute(minute) {
  // 开发板已加上东八区偏移，不能用本地时区再次转换。
  return new Date(minute * 60000).toISOString().slice(0,16).replace('T',' ')
}

function ensure(ok, message) {
  if (!ok) throw new Error(message)
}

export function device(pin) {
  ensure(pin === undefined || typeof pin === 'string' && /^\d{6}$/.test(pin), '请输入设备末页的六位配对码')
  async function post(path, payload) {
    const response = await request(path, new Blob([pin===undefined?'':pin+'|',payload], {type:'application/octet-stream'}))
    const status = response.status
    if (!response.ok) {
      const message = {
        401:'连接已过期，请到设置页重新配对',400:'请检查药物、时间、粒数或文件格式', 403:'检查配对码与网页来源',
        408:'上传超时，请检查设备状态',409:path==='drug'?'同名药物已存在':path==='song'?'设备正播放声音':'计划已变化或药物仍在使用，请重读后核对',
        425:'等待设备校时',429:'请等待 30 秒再试',503:'设备或 SD 卡暂不可用',
        507:'检查 SD 卡空间和药物数量',502:'无法确认写入，请先检查网络并重新读取设备'
      }[status] || '未确认设备响应'
      throw Object.assign(new Error(message), {status})
    }
    const data = await response.json()
    if (path==='plan' && !String(payload).startsWith('erase,')) {
      ensure(Number.isInteger(data.version) && [data.drugs,data.items,data.records].every(Array.isArray), '设备数据不完整')
    }
    return data
  }

  function savePlan(snapshot, items, {allowClear=false}={}) {
    ensure(snapshot.sd===1 && Number.isInteger(snapshot.version) && snapshot.version>=0, '请先读取已挂载 SD 卡的设备')
    ensure(Array.isArray(items) && items.length<=9 && (items.length || allowClear), '限 9 条，清空需明确确认')
    const sorted = [...items].sort((a,b)=>String(a[0]).localeCompare(String(b[0])))
    const rows = sorted.map(([time,id,pills],i)=>{
      ensure(typeof time==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time), '时间格式须为 HH:mm')
      ensure(!i || time!==sorted[i-1][0], '同一分钟仅支持一条提醒，请人工处理冲突')
      ensure(Number.isInteger(id) && id>0 && Number.isInteger(pills), '请核对硬件药物 ID 和整数粒数')
      if (id<=9) {
        ensure(pills===0 && snapshot.items.some(([t,d])=>t===time && d===id), '旧药袋仅可原样保留或移除')
      } else {
        ensure(snapshot.drugs.some(([d])=>d===id) && pills>=1 && pills<=99,'请先同步药物，粒数范围 1–99')
      }
      return [time,id,pills].join(',')
    })
    return post('plan',snapshot.version+'|'+rows.join(';'))
  }
  return {
    read:()=>post('plan','read'),
    async savePrefs(prefs) {
      const [revision,...values]=prefs
      const name=prefs[8]
      ensure(typeof name==='string' && name.trim() && new TextEncoder().encode(name).length<=63 &&
        !/["\\\x00-\x1f\x7f]/.test(name),'请填写有效称呼，最多 63 字节，不含双引号或反斜杠')
      const result=await post('plan','prefs,'+prefs.join(','))
      ensure(JSON.stringify(result.prefs)===JSON.stringify([revision+1,...values]),'设置未确认，请重新读取')
      return result
    },
    async addDrug(name,color) {
      name=name.trim()
      ensure(name && Array.from(name).length<=12 && !/["\\\x00-\x1f\x7f]/.test(name),'药名限 1–12 字，不能含双引号、反斜杠或控制字符')
      ensure(Number.isInteger(color) && color>=0 && color<colors.length,'请选择 0–8 的颜色编号')
      const result=await post('drug',drugData(name,color))
      ensure(Number.isInteger(result.id) && result.id>9, '未收到有效硬件药物 ID')
      return result.id
    },
    savePlan,
    addReminder:(snapshot,time,id,pills)=>savePlan(snapshot,[...snapshot.items,[time,id,pills]]),
    removeDrug(id) {
      ensure(Number.isInteger(id) && id>9,'仅可删除自定义药物')
      return post('plan','erase,'+id)
    },
    uploadWav(wav) {
      ensure(wav.type==='audio/wav' && wav.size>=32044 && wav.size<=1920044, '请选择转换后的 WAV 音频')
      return post('song',wav)
    },
    async uploadVoice(blob) {
      return post('song',await toWav(blob))
    }
  }
}

function rgb565(c){
 const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 const out=new DataView(new ArrayBuffer(rgba.length/2))
 for(let i=0;i<rgba.length;i+=4){
  const n=(rgba[i]>>3)<<11|(rgba[i+1]>>2)<<5|rgba[i+2]>>3
  out.setUint16(i/2,n,true)
 }
 return out.buffer
}
function drugData(name,color){
 const header=new Uint8Array(64)
 header.set(new TextEncoder().encode(name));header[63]=color
 const c=document.createElement('canvas');c.width=384;c.height=48
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,384,48)
 ctx.fillStyle='#08152b';ctx.font='bold 38px "Microsoft YaHei",sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(name,192,25,378)
 return new Blob([header,rgb565(c)])
}

export async function toWav(file) {
  const AudioRenderer=window.OfflineAudioContext||window.webkitOfflineAudioContext
  ensure(AudioRenderer,'浏览器不支持离线音频转换')
  ensure(file.size>0,'音频文件为空')
  const rate=16000
  const input=await file.arrayBuffer()
  let pcm
  try {
    pcm = await new AudioRenderer(1,1,rate).decodeAudioData(input)
  } catch {
    throw Error('浏览器无法解码音频，请使用可播放的 MP3、M4A 或 WAV 文件')
  }
  // 离线渲染从开头取最多 59 秒，试听、重试和设备上传共用同一份 WAV。
  const n = Math.min(Math.round(pcm.duration * rate), rate * 59)
  ensure(n>=rate,'音频不足 1 秒')
  const ctx=new AudioRenderer(1,n,rate),source=ctx.createBufferSource()
  source.buffer=pcm;source.connect(ctx.destination);source.start(0)
  const data=(await ctx.startRendering()).getChannelData(0)
  const out=new ArrayBuffer(44+2*n),v=new DataView(out)
  function str(i,s){for(let c of s)v.setUint8(i++,c.charCodeAt(0))}
  function u32(i,x){v.setUint32(i,x,true)}
  function u16(i,x){v.setUint16(i,x,true)}
  str(0,'RIFF');u32(4,out.byteLength-8);str(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,2*rate);u16(32,2);u16(34,16);str(36,'data');u32(40,2*n)
  let peak=0
  for (const x of data)peak=Math.max(peak,Math.abs(x))
  ensure(Number.isFinite(peak) && peak>=0.0001,'音频没有可用声音')
  const gain=Math.min(3,.82/peak)
  for(let i=0;i<n;i++)v.setInt16(44+2*i,Math.round(32767*gain*data[i]*Math.min(1,i/160,(n-i-1)/320)),true)
  return new Blob([out],{type:'audio/wav'})
}

// 新固件直接返回下一次提醒。兼容旧固件时只从真实药物的完整计划推算。
export function nextReminder(snapshot) {
  if(!snapshot.sd || snapshot.now===0)return null
  const now=snapshot.now ?? Math.floor(Date.now()/60000)+480
  const midnight=now-now%1440
  let next=snapshot.next
  if(!next){
    for(const [time,id,pills] of snapshot.items){
      if(id<=9 || !pills || !snapshot.drugs.some(d=>d[0]===id))continue
      const [h,m]=time.split(':').map(Number)
      let due=midnight+h*60+m
      if(due<=now || snapshot.records.some(r=>r[0]===id && r[2]===due))due+=1440
      if(!next || due<next[0])next=[due,id,pills]
    }
  }
  if(!next || !next[0] || next[1]<=9 || !next[2])return null
  const info=snapshot.drugs.find(d=>d[0]===next[1])
  return info ? {name:info[1],hex:colors[info[2]],pills:next[2],time:displayMinute(next[0]).slice(11),tomorrow:next[0]>=midnight+1440} : null
}
