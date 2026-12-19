// 从 apps/web 执行 node e2e/demo-barcodes.mjs。需已构建网页及 Poppler 的 pdftoppm。
import { chromium } from 'playwright'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const samples=JSON.parse(readFileSync('src/lib/demoBarcodes.json','utf8'))
// 可选参数指向演示原图，不将用户图片保存到仓库。
const original=process.argv[2] && readFileSync(process.argv[2],'base64')
const sheet=execFileSync('pdftoppm',['-r','144','-singlefile','-png','dist/demo-labels.pdf'],
  {windowsHide:true,maxBuffer:5e6}).toString('base64')
const PORT='4297', base='http://127.0.0.1:'+PORT
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const server=spawn(process.execPath,['serve.mjs','--simulate'],{
  env:{...process.env,PORT},windowsHide:true,stdio:['ignore','pipe','inherit']
})
const state=async()=> (await fetch(base+'/api/edgitalk/sim/state',{method:'POST',headers:{'X-Simulator':'1'}})).json()
let browser,page
try {
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('模拟服务退出')})])
  browser=await chromium.launch({headless:true,executablePath:existsSync(edge)?edge:undefined})
  page=await browser.newPage({viewport:{width:390,height:844}})
  page.setDefaultTimeout(10000)
  await page.route('https://**/*',r=>r.abort())
  await page.route('**/fn/barcode_lookup*',r=>r.abort())
  await page.addInitScript(({data,original})=>{
    Object.defineProperty(window,'BarcodeDetector',{value:undefined})
    const image=new Image()
    image.src='data:image/png;base64,'+data
    const photo=new Image()
    if(original)photo.src='data:image/jpeg;base64,'+original
    const boxes=[[1378,370,171],[1185,835,195],[1390,1135,142],[1190,1628,181],[1364,2093,177]]
    navigator.mediaDevices.getUserMedia=async()=>{
      await image.decode()
      if(original)await photo.decode()
      const canvas=document.createElement('canvas')
      canvas.width=720; canvas.height=360
      const ctx=canvas.getContext('2d')
      const row=window.currentRow
      const draw=()=>{
        ctx.fillStyle='white';ctx.fillRect(0,0,720,360)
        if(row>=0)ctx.drawImage(image,456,216+278*row,656,240,32,60,656,240)
        if(row<=-2){
          const [x,y,w]=boxes[-row-2]
          ctx.drawImage(photo,x-w*0.85,y-w*0.425,w*1.7,w*0.85,0,0,720,360)
        }
      }
      draw()
      const stream=canvas.captureStream(10)
      const timer=setInterval(()=>stream.active?draw():clearInterval(timer),100)
      window.lastCamera=stream
      return stream
    }
  },{data:sheet,original})
  const button=name=>page.getByRole('button',{name,exact:true})
  const dialog=page.getByRole('dialog',{name:'扫码录药'})
  await page.goto(base+'/?tab=plan')
  await page.getByText('联调测试药',{exact:false}).first().waitFor()
  if(original)for(const [i,item] of samples.entries()){
    await page.evaluate(()=>window.currentRow=-1)
    await button('扫码录药').last().click()
    await page.waitForFunction(()=>window.lastCamera?.active)
    await page.evaluate(n=>window.currentRow=-2-n,i)
    await dialog.getByRole('checkbox').check()
    await dialog.getByText(item.name,{exact:true}).waitFor()
    await page.waitForFunction(()=>!window.lastCamera.active)
    await dialog.getByRole('button',{name:'关闭'}).click()
    console.log('PASS 原图演示',item.name)
  }
  for (const [i,item] of samples.entries()){
    await page.evaluate(n=>window.currentRow=n,i)
    const before=await state()
    await button('扫码录药').last().click()
    await dialog.getByText(item.name,{exact:true}).waitFor()
    await dialog.getByText('演示标签 · 条码 '+item.code).waitFor()
    await page.waitForFunction(()=>!window.lastCamera.active)
    assert.deepEqual(await state(),before)
    await button('1 片').click()
    const time='08:0'+i
    await dialog.locator('input[type=time]').fill(time)
    await button('确认并同步到设备').click()
    await button('完成').click()
    const after=await state()
    const id=after.drugs.find(d=>d[1]===item.name)?.[0]
    assert.ok(id && after.items.some(([t,n])=>t===time && n===id))
    console.log('PASS PDF → ZXing → 确认 → 模拟设备',item.code,item.name)
  }
  await page.evaluate(()=>window.currentRow=-1)
  await button('扫码录药').last().click()
  await dialog.locator('summary').click()
  await dialog.getByText('3 · 铝碳酸镁咀嚼片').click()
  await dialog.getByText('铝碳酸镁咀嚼片',{exact:true}).waitFor()
  console.log('PASS 手动选择示例')
} catch (err) {
  if(page)console.log((await page.locator('body').innerText()).slice(-600))
  throw err
} finally {
  await browser?.close()
  server.kill()
}
