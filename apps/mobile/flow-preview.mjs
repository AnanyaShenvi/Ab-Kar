
import {readFileSync} from 'node:fs'
const url='http://127.0.0.1:4311/api/v1'
async function call(action,props={},token='',admin=false){
 const response=await fetch(admin?'http://127.0.0.1:3107/api/v1':url,{method:'POST',headers:{'content-type':'application/json','x-abkar':'1',authorization:'Bearer '+token},body:JSON.stringify({action,...props})})
 const data=await response.json()
 if(data.error)throw Error(action+' '+data.error)
 return {...data,cookie:response.headers.get('set-cookie')?.split(';')[0].split('=')[1]}
}
const register=(name,email)=>call('register',{name,email})

const rider=t=>(action,body)=>call(action,body,t.access)
const id=async f=>(await f('read')).me.id
async function setup(access) {
const A=rider({access}),B=rider(await register('Anu','anu@example.test'))
const trip={area:'Gachibowli',flight:'AI542',time:Date.now()+3600000,bags:1}
if(!(await A('read')).trip)throw Error('Trip not posted')
await B('post',{...trip,area:'HITEC City'})

const phone='9000000000'
try{ await call('send',{phone},'',true) }catch(e){
if(!e.message.includes('Wait a minute'))throw e
await new Promise(resolve=>setTimeout(resolve,61000))
await call('send',{phone},'',true)
}
const admin=(await call('login',{phone,code:'246810',name:'Reviewer'},'',true)).cookie
const photo='data:image/jpeg;base64,'+readFileSync('public/demo.jpg').toString('base64')
for(const f of [A,B]){
 await f('submit',{photo,ticket:photo,woman:false})
 await call('review',{id:await id(f),result:'approve',woman:false},admin,true)
}

await B('agree',{id:await id(A)})
return {A,B}
}
import { chromium } from '@playwright/test'
const browser=await chromium.launch({channel:'msedge'})
const page=await browser.newPage({recordVideo:{dir:'apps/mobile/build/video',size:{width:390,height:844}},viewport:{width:390,height:844}})
page.on('pageerror',e=>console.log(e.message))
page.on('console',m=>console.log(m.text().slice(0,110)))
const snap=async name=>{await page.waitForTimeout(1200);await page.screenshot({path:'apps/mobile/preview/'+name+'.png'})}
const tap=async(x,y)=>{await page.mouse.click(x,y);await page.waitForTimeout(450)}
let access
page.on('response',async r=>{
 if(r.url().endsWith('/api/v1')){
 const payload=await r.json()
 if(payload.access)access=payload.access
 if(payload.error)console.log(payload.error)
 }
})
const enter=async(y,text)=>{await tap(115,y);await page.keyboard.insertText(text);await page.waitForTimeout(300)}
try{
await page.goto('http://127.0.0.1:4311/')
await page.waitForTimeout(8000)
await snap('live-home')
await tap(195,457)
await enter(368,'Mira')
await enter(440,'mira@example.test')
await snap('live-sign')
await tap(190,590)
await snap('live-post')
await enter(367,'AI542')
await tap(315,486)
await tap(145,484)
await snap('live-details')
await page.mouse.wheel(0,460)
await snap('live-form')
await tap(188,694)
await page.waitForTimeout(1200)
const {A,B}=await setup(access)
try{
await tap(269,30)
await page.waitForTimeout(1000)
await tap(146,795)
await snap('live-matches')
await tap(185,490)
await page.waitForTimeout(1150)
if(!(await A('read')).current)await A('agree',{id:await id(B)})
await tap(269,30)
await snap('live-ride')
const {current}=await A('read')
await B('pin',{pin:current.pin})
await enter(445,current.pin)
await tap(190,512)
await tap(269,30)
await snap('live-fare')
await enter(443,'660.01')
await enter(514,'mira@test')
await tap(180,581)
await tap(269,30)
await snap('live-split')
await tap(190,688)
await tap(269,30)
await snap('live-complete')
if(!(await A('read')).current.home.includes(await id(A)))throw Error('Not finished')
await page.close();await page.video().saveAs('apps/mobile/preview/rider.webm');console.log('UI journey passed')
}finally{await A('delete');await B('delete')}
}finally{await browser.close()}
