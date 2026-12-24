import {chromium} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage()
await p.setContent("<video muted src=\"data:video/mp4;base64,"+readFileSync("public/demo.mp4").toString("base64")+"\" ></video>")
const v=p.locator('video')
await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2,null,{timeout:15000})
console.log(await v.evaluate(v=>[v.videoWidth,v.videoHeight,v.duration]))
for(const t of [0.5,2,5,10]){
 const data=await v.evaluate(async(v,t)=>{
 v.pause()
 await new Promise(r=>{v.onseeked=r;v.currentTime=Math.min(t,v.duration/2)})
 const c=document.createElement('canvas');c.width=960;c.height=540
 const k=Math.min(960/v.videoWidth,540/v.videoHeight),w=v.videoWidth*k,h=v.videoHeight*k
 const ctx=c.getContext('2d');ctx.fillStyle='#142b43';ctx.fillRect(0,0,960,540);ctx.drawImage(v,(960-w)/2,(540-h)/2,w,h)
 return c.toDataURL('image/jpeg',.84)
 },t)
 writeFileSync('mobile/frame'+t+'.jpg',Buffer.from(data.split(',')[1],'base64'))
}
}finally{await browser.close()}

