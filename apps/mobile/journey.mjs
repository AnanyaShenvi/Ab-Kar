import {chromium} from '@playwright/test'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'msedge'})
const size={width:390,height:844}
try{
const p=await browser.newPage({viewport:size,colorScheme:'light',recordVideo:{dir:'build/video',size}})
p.on('pageerror',e=>console.log(e.message))
p.on('console',m=>console.log(m.text().slice(0,140)))
await p.addInitScript(()=>{
 window.cueTimes=[]
 const original=HTMLMediaElement.prototype.play
 HTMLMediaElement.prototype.play=async function(){
 await original.call(this)
 window.cueTimes.push(performance.now())
 console.log("Playing",this.src.slice(-42))
 }
})
await p.goto('http://127.0.0.1:4310/')
await p.locator('flutter-view').waitFor({state:'attached'})
await p.waitForTimeout(7300)
const snap=name=>p.screenshot({path:'preview/'+name+'.png'})
await snap('boarding')
await p.mouse.click(195,812)
await p.waitForTimeout(6900)
for(const [name,ms] of [['landing',2400],['pickup',2750],['drive',2400],['receipt',2900],['stamp',2200]]){
 await p.mouse.click(195,759)
 await p.waitForTimeout(ms);await snap(name)
}
const times=await p.evaluate(()=>window.cueTimes)
writeFileSync('preview/times.json',JSON.stringify(times))
console.log('audio starts',times)
await snap('complete')
const video=p.video()
await p.close()
await video.saveAs('preview/journey.webm')
}finally{await browser.close()}

