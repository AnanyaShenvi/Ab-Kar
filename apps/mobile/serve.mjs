import {request,createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {readFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
const root=resolve('build/web')
const types={'.wav':'audio/wav','.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.woff2':'font/woff2','.json':'application/json','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml'}
createServer(async(req,res)=>{
 try{
 const url=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
 if(url==='/api/v1' && req.method==='POST'){
 const upstream=request({hostname:'127.0.0.1',port:3107,path:url,method:'POST',headers:{'content-type':'application/json','x-abkar':req.headers['x-abkar']||'',authorization:req.headers.authorization||''}},reply=>{
 res.writeHead(reply.statusCode,{'content-type':'application/json','cache-control':'no-store'})
 reply.pipe(res)
 })
 upstream.on('error',()=>res.writeHead(502).end())
 req.pipe(upstream)
 return
 }
 const file=resolve(root,'.'+(url==='/'?'/index.html':url))
 if(!file.startsWith(root+sep))throw Error()
 if(extname(file)==='.mp4'){
 const {size}=await stat(file)
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 const start=range?Number(range[1]):0,end=range?.[2]?Math.min(size-1,Number(range[2])):size-1
 if(start>end)return res.writeHead(416,{'content-range':'bytes */'+size}).end()
 res.writeHead(range?206:200,{'content-type':'video/mp4','accept-ranges':'bytes','content-length':end-start+1,...(range?{'content-range':'bytes '+start+'-'+end+'/'+size}:{})})
 createReadStream(file,{start,end}).pipe(res)
 return
 }
 const bytes=await readFile(file)
 res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'})
 res.end(bytes)
 }catch{res.writeHead(404).end()}
}).listen(4311,'127.0.0.1',()=>console.log('Flutter preview http://127.0.0.1:4311'))

