// Pure JS contract checks, no frontend or firmware build required.
import assert from 'node:assert/strict'
import { simulator } from '../server/simulator.mjs'
import { device, nextReminder } from '../src/lib/edgitalk/device.mjs'

const midnight=20000*1440
const plan={sd:1,now:midnight+600,records:[],drugs:[[110,'测试甲',2],[111,'测试乙',4]],
  items:[['06:15',110,1],['10:00',111,3],['10:01',5,0],['16:15',111,3]]}
assert.deepEqual(nextReminder(plan),{time:'16:15',tomorrow:false,name:'测试乙',pills:3,hex:'#215fc2'})
assert.equal(nextReminder({...plan,items:[['10:01',5,0]]}),null)
assert.equal(nextReminder({...plan,sd:0}),null)
assert.equal(nextReminder({...plan,next:[0,0,0]}),null)
assert.equal(nextReminder({...plan,now:midnight+1439}).tomorrow,true)
assert.deepEqual(nextReminder({...plan,next:[midnight+1440+375,110,1]}),
  {time:'06:15',tomorrow:true,name:'测试甲',pills:1,hex:'#ffd54b'})
assert.equal(nextReminder({...plan,records:[[111,3,midnight+975,midnight+976]]}).tomorrow,true)
console.log('PASS 设备时间、跨日、已确认去重、旧编号、空计划与无卡状态')

const mock=await simulator('192.168.0.7','012345')
const original=globalThis.fetch
try {
  globalThis.location=new URL('http://127.0.0.1:4177')
  globalThis.fetch=async(url,opts)=>{
    assert.equal(url,'/api/edgitalk/plan')
    const body=Buffer.from(await opts.body.arrayBuffer())
    return new Promise((resolve,reject)=>{
      import('node:http').then(({request})=>{
        const req=request({hostname:'127.0.0.1',port:mock.port,method:'POST',path:'/plan',
          headers:{Host:'192.168.0.7','Content-Length':body.length,'X-Peel':'1'}},res=>{
            const chunks=[]
            res.on('data',chunk=>chunks.push(chunk))
            res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode})))
          })
        req.on('error',reject)
        req.end(body)
      }).catch(reject)
    })
  }
  const board=device('012345')
  const before=await board.read()
  const prefs=[0,2,3,10,15,1,2,3,'家人,甲']
  await board.savePrefs(prefs)
  const after=await board.read()
  assert.deepEqual(after.prefs,[1,...prefs.slice(1)])
  assert.deepEqual(after.items,before.items)
  assert.equal(after.version,before.version)
  await assert.rejects(board.savePrefs(prefs),e=>e.status===409)
  await assert.rejects(board.savePrefs([1,...prefs.slice(1,-1),'太长'.repeat(11)]))
  assert.deepEqual((await board.read()).prefs,after.prefs)
  console.log('PASS 网页设置写入、中文称呼、回读、版本保护和计划隔离（模拟接口）')
} finally {
  globalThis.fetch=original
  delete globalThis.location
  mock.close()
}
