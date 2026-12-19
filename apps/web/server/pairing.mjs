import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { isIPv4 } from 'node:net'
import { relay } from './relay.mjs'

function address(input) {
  const ip = typeof input === 'string' && /^(?:http:\/\/)?([\d.]+)(?::80)?\/?$/i.exec(input.trim())?.[1]
  return ip && isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) ? ip : null
}

// 检查固件标志后才把配对码发送给指定的局域网设备。仅 HTTP 80，不跟随重定向。
function probe(ip, mockPort, pin) {
  const data=pin ? Buffer.from(pin+'|read') : null
  return new Promise((resolve,reject)=>{
    const req=http.request({
      host:mockPort?'127.0.0.1':ip, port:mockPort||80, agent:false,
      method:data?'POST':'GET', path:data?'/plan':'/',
      headers:data?{Host:ip,'X-Peel':'1','Content-Length':data.length}:{Host:ip}
    },res=>{
      let body=''
      res.setEncoding('utf8')
      res.on('data',chunk=>{body+=chunk;if(body.length>100000)res.destroy(Error('size'))})
      res.on('error',reject)
      res.on('end',()=>resolve({status:res.statusCode,body}))
    })
    const deadline=setTimeout(()=>req.destroy(Error('timeout')),6500)
    req.on('close',()=>clearTimeout(deadline))
    req.on('error',reject)
    req.end(data)
  })
}

export function pairing(site, mockPort, allowRemote) {
  const local=new URL(site)
  const sessions=new Map()
  const remote='https://n1vhmn9n-web.web.atomhouse.cn'
  const removeExpired=()=>{
    for(const [id,s] of sessions)if(Date.now()-s.last>1800000)sessions.delete(id)
  }
  setInterval(removeExpired,60000).unref()
  return async (req,res,next)=>{
    const path=req.url.slice('/api/edgitalk'.length)
    const origin=req.headers.origin
    const id=req.headers['x-device-session']
    const cross=origin===remote && allowRemote
    if(!id && !cross && req.method!=='OPTIONS' && path!=='/pair' && path!=='/disconnect')return next()
    const reply=(status,result={})=>{
      if(!res.writableEnded)res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(result))
    }
    if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
       ![local.host,'localhost:'+local.port].includes(req.headers.host) ||
       (!cross && origin!=='http://'+req.headers.host))return reply(403)
    if(cross){
      res.setHeader('Access-Control-Allow-Origin',remote)
      res.setHeader('Vary','Origin')
      res.setHeader('Access-Control-Allow-Headers','X-Peel, X-Device-Session, Content-Type')
      res.setHeader('Access-Control-Allow-Methods','POST')
      res.setHeader('Access-Control-Allow-Private-Network','true')
    }
    if(req.method==='OPTIONS')return reply(204)
    if(req.method!=='POST'||req.headers['x-peel']!=='1')return reply(403)
    removeExpired()
    if(path==='/pair'){
      const len=Number(req.headers['content-length'])
      if(!(len>0 && len<=256) || req.headers['transfer-encoding'])return reply(400)
      let info
      try{
        const chunks=[]
        for await(const c of req)chunks.push(c)
        info=JSON.parse(Buffer.concat(chunks).toString())
      }catch{return reply(400)}
      const ip=address(info?.address), pin=info?.pin
      if(!ip || typeof pin!=='string'||!/^\d{6}$/.test(pin))return reply(400)
      if(mockPort && ip!=='192.168.0.7')return reply(400)
      if(sessions.size>=32)return reply(429)
      try{
        if(!mockPort){
          const page=await probe(ip)
          if(page.status!==200 || !['X-Peel','/plan','/drug','/song'].every(s=>page.body.includes(s)))return reply(422)
        }
        const {status,body}=await probe(ip,mockPort,pin)
        if(status!==200)return reply([403,425,429,503].includes(status)?status:502)
        const plan=JSON.parse(body)
        if(!Number.isInteger(plan.version)||![plan.items,plan.drugs,plan.records].every(Array.isArray))return reply(422)
        if(plan.sd!==1)return reply(503)
        const token=randomUUID()
        if(sessions.get(id)?.origin===origin)sessions.delete(id)
        sessions.set(token,{origin,last:Date.now(),send:relay(ip,site,pin,mockPort)})
        return reply(200,{ip,token,mode:mockPort?'sim':'device'})
      }catch{return reply(502)}
    }
    const s=sessions.get(id)
    if(!s || s.origin!==origin)return reply(401)
    if(path==='/disconnect'){sessions.delete(id);return reply(200)}
    s.last=Date.now()
    // 来源与令牌均已校验。复用只向固定开发板发送请求的转发器。
    req.headers.host=local.host
    req.headers.origin=site
    return s.send(req,res,()=>reply(404))
  }
}
