import {chromium} from '@playwright/test'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({channel:'msedge'})
const size={width:390,height:844}
mkdirSync('preview',{recursive:true})
try{
const p=await browser.newPage({viewport:size,deviceScaleFactor:1,colorScheme:'light',recordVideo:{dir:'build/video',size}})
p.on('pageerror',e=>console.log(e.message))
p.on('console',m=>console.log(m.text().slice(0,200)))
await p.addInitScript(()=>{
 const play=HTMLMediaElement.prototype.play
 HTMLMediaElement.prototype.play=async function(){
 await play.call(this)
 console.log("Media playback started",this.duration)
 this.addEventListener("timeupdate",()=>{if(this.currentTime>4.8)console.log("Playback",this.currentTime)})
 }
})
await p.goto('http://127.0.0.1:4310/')
await p.locator('flutter-view').waitFor({state:'attached'})
await p.waitForTimeout(7400)
const snap=name=>p.screenshot({path:'preview/'+name+'.png'})
await snap('light')
await p.mouse.click(344,42)
await p.waitForTimeout(550)
await snap('dark')
await p.mouse.click(344,42)
await p.waitForTimeout(550)
await p.mouse.click(195,550)
await p.waitForTimeout(6750)
const video=p.video()
await p.close()
await video.saveAs('preview/preview.webm')
}finally{await browser.close()}
