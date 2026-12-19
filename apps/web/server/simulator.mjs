// 本地模拟 EdgiTalk 的 HTTP 协议。所有状态仅在内存中保留到服务退出。
import http from 'node:http'
import { once } from 'node:events'

export async function simulator(ip, pin) {
  const board = {version:1, sd:1, prefs:[0,1,3,5,15,0,0,0,'妈妈'], drugs:[[101,'联调测试药',4]], items:[['18:00',101,1]], records:[]}
  let nextId=102, audioBytes=0
  const names=new Map()
  const error = status => ({status, data:{}})
  const ok = (data={}) => ({status:200,data})
  function dispatch(path,body) {
    if(body.subarray(0,7).toString()!==pin+'|')return error(403)
    const data=body.subarray(7)
    if(path==='/drug') {
      const zero=data.indexOf(0),color=data[63]
      if(data.length!==36928 || zero<1 || zero>62 || color>8)return error(400)
      const name=data.toString('utf8',0,zero)
      if(/["\\\x00-\x1f\x7f]/.test(name))return error(400)
      const match=board.drugs.find(d=>d[1]===name)
      if(match)return names.get(match[0])?.equals(data)?ok({id:match[0]}):error(409)
      if(board.drugs.length>=18)return error(507)
      const id=nextId++
      board.drugs.push([id,name,color])
      names.set(id,data)
      return ok({id})
    }
    if(path==='/song') {
      if(data.length<46 || data.length>1920044 || data.length%2 ||
         data.toString('ascii',0,4)!=='RIFF' || data.readUInt32LE(4)!==data.length-8 ||
         data.toString('ascii',8,16)!=='WAVEfmt ' || data.readUInt32LE(16)!==16 ||
         data.readUInt32LE(20)!==65537 || data.readUInt32LE(24)!==16000 ||
         data.readUInt32LE(28)!==32000 || data.readUInt32LE(32)!==0x00100002 ||
         data.toString('ascii',36,40)!=='data' || data.readUInt32LE(40)!==data.length-44)return error(400)
      audioBytes=data.length
      return ok()
    }
    if(path!=='/plan')return error(404)
    const text=data.toString()
    if(text==='read')return ok(board)
    if(text.startsWith('prefs,')){
      const [,rev,vol,duration,repeat,notify,mode,font,voice,...rest]=text.split(',')
      const name=rest.join(',')
      if(+rev!==board.prefs[0])return error(409)
      if (!name || Buffer.byteLength(name)>63 || ![1,3,5].includes(+duration) ||
          ![5,10].includes(+repeat) || ![15,30].includes(+notify) ||
          !/^[0-2][01][0-2][0-3]$/.test(vol+mode+font+voice))return error(400)
      board.prefs=[+rev+1,+vol,+duration,+repeat,+notify,+mode,+font,+voice,name]
      return ok(board)
    }
    if(/^erase,\d+$/.test(text)){
      const id=Number(text.slice(6))
      if(id<=9)return error(400)
      if(board.items.some(r=>r[1]===id)||board.records.some(r=>r[0]===id))return error(409)
      board.drugs=board.drugs.filter(d=>d[0]!==id)
      names.delete(id)
      return ok()
    }
    const parts=/^(\d+)\|(.*)$/.exec(text)
    if(!parts || body.length>256)return error(400)
    if(Number(parts[1])!==board.version)return error(409)
    const items=[]
    for(const row of parts[2]?parts[2].split(';'):[]){
      const m=/^((?:[01]\d|2[0-3]):[0-5]\d),(\d+),([1-9]\d?)$/.exec(row)
      if(!m || items.length>=9 || items.at(-1)?.[0]>=m[1] || !board.drugs.some(d=>d[0]===+m[2]))return error(400)
      items.push([m[1],+m[2],+m[3]])
    }
    board.items=items
    board.version++
    return ok(board)
  }
  const server=http.createServer(async(req,res)=>{
    const chunks=[]
    if(req.headers.host!==ip || req.method!=='POST'||req.headers['x-peel']!=='1' ||
       req.headers['transfer-encoding'] || !(+req.headers['content-length']<=1920051))return res.writeHead(403).end()
    for await(const chunk of req)chunks.push(chunk)
    const {status,data}=dispatch(req.url,Buffer.concat(chunks))
    res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify(data))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {
    close:()=>server.close(),
    port:server.address().port,
    inspect:()=>({...board,audioBytes}),
    confirm(time) {
      const item=board.items.find(row=>row[0]===time)
      if(!item)return false
      const [h,m]=time.split(':').map(Number)
      const now=Math.floor(Date.now()/60000)+480
      const due=now-now%1440+h*60+m
      if(!board.records.some(([id,,t])=>id===item[1] && t===due)){
        board.records.unshift([item[1],item[2],due,now])
        board.records.length=Math.min(30,board.records.length)
      }
      return true
    }
  }
}
