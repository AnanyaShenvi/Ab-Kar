export async function api(action:string,data:Record<string,unknown>={}){
 const r=await fetch('/api/v1',{method:'POST',headers:{'Content-Type':'application/json','x-abkar':'1'},body:JSON.stringify({...data,action})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Could not connect. Please try again.')
 const v=await r.json()
 if(v.error||!r.ok)throw Error(v.error||'Request failed')
 return v
}
