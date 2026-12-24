import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
for(const policy of ['no-user-gesture-required','document-user-activation-required']){
const browser=await chromium.launch({channel:'msedge',args:['--autoplay-policy='+policy]})
try{
const page=await browser.newPage({viewport:{width:390,height:844}})
page.on('pageerror',e=>console.error(e.message))
page.on('console',m=>console.log(m.text().slice(0,140)))
page.on('response',r=>{if(r.status()>=400||r.url().includes('mp4'))console.log(r.url(),r.status())})
await page.addInitScript(()=>{
document.addEventListener('error',e=>console.log('error',e.target.src,e.target.error?.message),true)
document.addEventListener('canplay',e=>console.log('canplay',e.target.src),true)
window.media=[]
const play=HTMLMediaElement.prototype.play
HTMLMediaElement.prototype.play=function(){
window.media.push(this)
return play.call(this)
}
})
await page.goto('http://127.0.0.1:4311/')
await page.waitForFunction(()=>window.media.length>0)
await page.waitForTimeout(800)
const started=()=>page.evaluate(()=>window.media.some(m=>m.tagName==='AUDIO'&&!m.muted&&m.volume>0&&m.currentTime>0))
if(policy==='document-user-activation-required'&&!await started()){
await page.mouse.click(190,425)
await page.waitForTimeout(900)
}
assert(await started(),policy)
console.log('PASS intro',policy)
await page.waitForTimeout(5300)
await page.screenshot({path:'preview/home-video.png'})
await page.mouse.click(180,560)
await page.waitForTimeout(3000)
await page.screenshot({path:'preview/video-player.png'})
console.log(await page.evaluate(()=>window.media.map(m=>[m.tagName,m.currentTime,m.duration,m.error?.message])))
assert(await page.evaluate(()=>window.media.some(m=>m.tagName==='VIDEO'&&m.currentTime>0)))
}finally{await browser.close()}
}
