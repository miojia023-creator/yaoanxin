// pnpm build 后运行 node apps/web/e2e/edgitalk.mjs。只使用回环地址和模拟麦克风。
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const narrow=process.argv.includes('--narrow')
const port=Number(process.env.EDGE_TEST_PORT||(narrow?4289:4288))
const base='http://127.0.0.1:'+port
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const server=spawn(process.execPath,['serve.mjs','--simulate'],{
  cwd:fileURLToPath(new URL('..',import.meta.url)),env:{...process.env,PORT:String(port)},
  stdio:['ignore','pipe','inherit'],windowsHide:true
})
const sim=async(path='state')=>{
  const res=await fetch(base+'/api/edgitalk/sim/'+path,{method:'POST',headers:{'X-Simulator':'1'}})
  assert.equal(res.status,200)
  return res.json()
}
let browser,p
try {
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('模拟服务退出')})])
  browser=await chromium.launch({headless:true,executablePath:existsSync(edge)?edge:undefined,
    args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-background-networking']})
  p=await browser.newPage({viewport:narrow?{width:390,height:844}:{width:1440,height:960}})
  p.setDefaultTimeout(8000)
  const errors=[]
  p.on('pageerror',err=>{console.log(err.message);errors.push(err.message)})
  const tab=t=>p.goto(base+'/?tab='+t)
  const button=name=>p.getByRole('button',{name,exact:true})
  const row=name=>p.locator('button').filter({hasText:name}).first()
  const wait=text=>p.getByText(text,{exact:false}).first().waitFor()
  await tab('plan')
  await row('联调测试药').waitFor()
  await button('扫码录药').last().click()
  await p.getByText('条形码看不清？手动输入药名').click()
  await p.locator('input[placeholder*="硝苯"]').fill('测试胶囊')
  await button('2 片').click()
  await button('确认，交给 AI 排班').click()
  await button('完成').click()
  let board=await sim()
  assert.deepEqual(board.drugs[1],[102,'测试胶囊',0])
  assert.deepEqual(board.items,[['07:30',102,2],['18:00',101,1]])
  console.log('PASS 新增药物、颜色、剂量、时间及保留已有计划')
  await row('测试胶囊').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
  await row('测试胶囊').click({position:{x:52,y:14}})
  const save=button('保存并同步到安心胶囊')
  await button('半片').click()
  await save.click()
  await wait('不支持此颜色或半片剂量')
  assert.equal((await sim()).version,2)
  await button('2 片').click()
  await p.locator('input[type=time]').fill('18:00')
  await save.click()
  await wait('设备不支持同一分钟')
  assert.equal((await sim()).version,2)
  await p.locator('input[type=time]').fill('08:15')
  await save.click()
  await save.waitFor({state:'hidden'})
  assert.deepEqual((await sim()).items,[['08:15',102,2],['18:00',101,1]])
  const stale=await p.evaluate(async()=> {
    const res=await fetch('/api/edgitalk/plan',{method:'POST',headers:{'X-Peel':'1'},body:'2|07:30,102,2'})
    return res.status
  })
  assert.equal(stale,409)
  assert.equal((await sim()).version,3)
  console.log('PASS 半片限制、重复时间、旧版本保护及编辑')
  await tab('report')
  await wait('服药报告')
  await sim('confirm?time=08:15')
  await sim('confirm?time=08:15')
  await wait('计划 08:15 · 2 粒')
  assert.equal((await sim()).records.length,1)
  assert.equal(await p.getByText('计划 08:15 · 2 粒',{exact:false}).count(),1)
  await tab('today')
  await wait('今天吃了 1 / 2')
  console.log('PASS 设备确认回传、刷新、今日计数和去重')
  await tab('settings')
  await p.getByText('自己录一段',{exact:true}).evaluate(el=>el.scrollIntoView({block:'center'}))
  await p.getByText('自己录一段',{exact:true}).click()
  await button('点一下开始录音').evaluate(el=>el.scrollIntoView({block:'center'}))
  await button('点一下开始录音').click()
  await button('正在录音… 点一下停止').waitFor()
  await p.waitForTimeout(2100)
  await button('正在录音… 点一下停止').click()
  await button('重新录一段').waitFor()
  assert((await sim()).audioBytes>32044)
  console.log('PASS 录音及 WAV 传输')
  await tab('plan')
  await row('测试胶囊').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
  await row('测试胶囊').click({position:{x:52,y:14}})
  await button('停用这个药').click()
  await button('确认停药').click()
  await button('确认停药').waitFor({state:'hidden'})
  board=await sim()
  assert.deepEqual(board.items,[['18:00',101,1]])
  assert.equal(board.records.length,1)
  await p.goto(base+'/?demo=normal')
  assert.equal(await p.locator('html').getAttribute('data-edgitalk'),null)
  assert.deepEqual(await sim(),board)
  assert.deepEqual(errors,[])
  console.log('PASS 停药、保留记录、隔离原演示模式')
}catch(e){
  if(p)console.log((await p.locator('body').innerText()).slice(-750))
  throw e
}finally{
  await browser?.close()
  server.kill()
}
