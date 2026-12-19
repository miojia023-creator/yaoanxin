// 用本机模拟固件验证 AtomHouse 的预检、配对、会话隔离与断开。
import { pairing } from '../server/pairing.mjs'
import { simulator } from '../server/simulator.mjs'
import http from 'node:http'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const mock=await simulator('192.168.0.7','012345')
const server=http.createServer((req,res)=>handler(req,res,()=>res.writeHead(404).end()))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const site='http://127.0.0.1:'+server.address().port
const remote='https://n1vhmn9n-web.web.atomhouse.cn'
const handler=pairing(site,mock.port,true)
const post=(path,body,token,origin=remote)=>fetch(site+'/api/edgitalk/'+path,{
  method:'POST',body,headers:{Origin:origin,'X-Peel':'1',...(token?{'X-Device-Session':token}:{})}
})
try {
  const opts=await fetch(site+'/api/edgitalk/pair',{method:'OPTIONS',headers:{Origin:remote,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'x-peel'}})
  assert.equal(opts.status,204)
  assert.equal(opts.headers.get('Access-Control-Allow-Origin'),remote)
  const body=JSON.stringify({address:'http://192.168.0.7/',pin:'012345'})
  assert.equal((await post('pair',body,null,'https://other.example')).status,403)
  assert.equal((await post('pair',body.replace('192.168.0.7','127.0.0.1'))).status,400)
  const result=await post('pair',body)
  assert.equal(result.status,200)
  const data=await result.json()
  assert.deepEqual(Object.keys(data).sort(),['ip','mode','token'])
  assert.equal((await post('plan','read',data.token,site)).status,401)
  assert.equal((await post('plan','read',data.token)).status,200)
  assert.equal((await post('disconnect','',data.token)).status,200)
  assert.equal((await post('plan','read',data.token)).status,401)
  assert.equal(mock.inspect().version,1)
  console.log('PASS AtomHouse 预检、来源与地址限制、配对、回读和断开')
} finally {
  server.close()
  mock.close()
}
