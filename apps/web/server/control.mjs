// 从命令行读取模拟板，或模拟老人按下确认键。真机模式不提供此接口。
const time=process.argv[2]
const path=time?'confirm?time='+encodeURIComponent(time):'state'
const r=await fetch('http://127.0.0.1:'+(process.env.PORT||4173)+'/api/edgitalk/sim/'+path,{
  method:'POST',headers:{'X-Simulator':'1'}
})
if(!r.ok)throw Error('请确认服务已用 --simulate 启动，且传入时间与计划相符')
console.log(JSON.stringify(await r.json(),null,2))
