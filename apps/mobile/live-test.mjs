import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const url='http://127.0.0.1:4311/api/v1'
async function call(action,props={},token='',admin=false){
 const response=await fetch(admin?'http://127.0.0.1:3107/api/v1':url,{method:'POST',headers:{'content-type':'application/json','x-abkar':'1',authorization:'Bearer '+token},body:JSON.stringify({action,...props})})
 const data=await response.json()
 if(data.error)throw Error(action+' '+data.error)
 return {...data,cookie:response.headers.get('set-cookie')?.split(';')[0].split('=')[1]}
}
const register=(name,email)=>call('register',{name,email})
await assert.rejects(register('No','incorrect'))
const a=await register('Mira','mira@example.test')
const b=await register('Anu','anu@example.test')
const c=await register('Mira','mira@example.test')
const fresh=await call('refresh',{},a.refresh)
assert((await call('refresh',{},a.refresh)).guest)
assert((await call('read',{},a.access)).guest)
const rider=t=>(action,body)=>call(action,body,t.access)
const A=rider(fresh),B=rider(b),C=rider(c)
const id=async f=>(await f('read')).me.id
assert.notEqual(await id(A),await id(C))
const trip={area:'Gachibowli',flight:'AI542',time:Date.now()+3600000,bags:1}
await assert.rejects(A('post',{...trip,women:true}))
await A('post',trip)
await B('post',{...trip,area:'HITEC City'})
assert(!(await C('read')).trip)
const phone='9000000000'
await call('send',{phone},'',true)
const admin=(await call('login',{phone,code:'246810',name:'Reviewer'},'',true)).cookie
const photo='data:image/jpeg;base64,'+readFileSync('public/demo.jpg').toString('base64')
for(const f of [A,B]){
 await f('submit',{photo,ticket:photo,woman:false})
 await call('review',{id:await id(f),result:'approve',woman:false},admin,true)
}
await A('agree',{id:await id(B)})
assert(!JSON.stringify(await A('read')).includes('anu@example.test'))
await B('agree',{id:await id(A)})
const {current}=await A('read')
assert(current.people.some(p=>p.email==='anu@example.test'))
for(const f of [A,B])await f('pin',{pin:current.pin})
await A('fare',{amount:66001,upi:'mira@test'})
assert.equal((await B('read')).current.fare.shares.reduce((a,b)=>a+b),66001)
for(const f of [A,B,C])await f('delete')
assert((await A('read')).guest)
console.log('PASS independent profiles, rotation, review, consent, PIN, split and deletion')
