// Node.js 18+，Express / Connect 中间件。只从服务器配置读取设备地址。
import http from 'node:http'
import {isIPv4} from 'node:net'

const sizes = new Map([['/plan',256],['/drug',36935],['/song',1920051]])

export function relay(ip, site, localPin, simulatorPort) {
  if (!isIPv4(ip) || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) {
    throw new Error('请传入设备末页的局域网 IPv4 地址，不含 http:// 和端口')
  }
  const origin = new URL(site)
  if (!['http:','https:'].includes(origin.protocol)) throw new Error('网页来源不正确')
  const local = localPin !== undefined
  if (local && (typeof localPin !== 'string' || !/^\d{6}$/.test(localPin))) throw new Error('EDGITALK_PIN 必须为六位数字')
  if (local && !['localhost','127.0.0.1','[::1]'].includes(origin.hostname)) {
    throw new Error('服务端代填配对码只允许本机访问')
  }
  return async (req,res,next)=>{
    const prefix='/api/edgitalk'
    if (!req.url.startsWith(prefix+'/')) return next()
    const path=req.url.slice(prefix.length)
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json; charset=utf-8')
    function reply(code,data='{}') {
      if (res.writableEnded || res.destroyed) return
      res.statusCode=code
      res.end(data)
    }
    if (req.method!=='POST' || !sizes.has(path)) return reply(404)
    if (req.headers.origin!==origin.origin || req.headers.host!==origin.host ||
        req.headers['x-peel']!=='1') return reply(403)
    if (local && !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return reply(403)
    const length=Number(req.headers['content-length'])
    const n=length+(local?7:0)
    if (!Number.isInteger(n) || n<7 || n>sizes.get(path) ||
        (path==='/drug' && n!==36935) || req.headers['transfer-encoding']) return reply(400)
    try {
      const chunks=[]
      for await (const chunk of req) chunks.push(chunk)
      const body=Buffer.concat(local?[Buffer.from(localPin+"|"),...chunks]:chunks)
      if (body.length!==n || !/^\d{6}\|$/.test(body.subarray(0,7).toString('latin1'))) return reply(400)
      // 不向开发板透传网页的 Cookie、令牌或 Host。
      const out=http.request({
        hostname:simulatorPort ? "127.0.0.1" : ip,port:simulatorPort || 80,method:'POST',path,agent:false,
        headers:{Host:ip,'Content-Length':n,'X-Peel':'1',Connection:'close'}
      }, upstream=>{
        const result=[]
        upstream.on('data',c=>result.push(c))
        upstream.on('error',()=>reply(502))
        upstream.on('end',()=>reply(upstream.statusCode,Buffer.concat(result)))
      })
      out.on('error',()=>reply(502))
      const deadline=setTimeout(()=>out.destroy(Error('timeout')),path==='/song'?95000:25000)
      out.on('close',()=>clearTimeout(deadline))
      out.end(body)
    } catch { reply(502) }
  }
}
