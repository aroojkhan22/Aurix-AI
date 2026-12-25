import type {Store} from './core'
import {parseEvent,receive} from './incoming.ts'
import {automate} from './rules.ts'
type Row={version:number;data:Store}
export type Storage={
 load:()=>Promise<Row|null>
 save:(next:Store,expected:number)=>Promise<boolean>
}
const enc=new TextEncoder()
function reply(status:number,result:string){
 return Response.json({result},{status,headers:{'Cache-Control':'no-store'}})
}
async function readBody(r:Request){
 const reader=r.body?.getReader()
 if(!reader)return ''
 const buf=new Uint8Array(8192)
 let size=0
 for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if(value.length+size>buf.length){await reader.cancel();return null}
   buf.set(value,size);size+=value.length
 }
 return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buf.subarray(0,size))
}
export async function handleWebhook(r:Request,secret:string,storage:Storage,now=Date.now()){
 if(!/^[a-f0-9]{64}$/i.test(secret))return reply(503,'not_configured')
 if(r.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return reply(415,'json_required')
 const ts=r.headers.get('x-aurix-timestamp')??'',sig=r.headers.get('x-aurix-signature')??''
 if(!/^\d{10}$/.test(ts)||Math.abs(Math.floor(now/1000)-Number(ts))>300||!/^v1=[a-f0-9]{64}$/i.test(sig))return reply(401,'invalid_signature')
 let raw:string|null
 try{raw=await readBody(r)}catch{return reply(400,'invalid_body')}
 if(raw===null)return reply(413,'too_large')
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify'])
 const signature=Uint8Array.from(sig.slice(3).match(/../g)!,s=>parseInt(s,16))
 if(!await crypto.subtle.verify('HMAC',key,signature,enc.encode(ts+'.'+raw)))return reply(401,'invalid_signature')
 let event
 try{event=parseEvent(JSON.parse(raw))}catch{return reply(400,'invalid_event')}
 try{
   for(let n=0;n<3;n++){
     const row=await storage.load()
     if(!row)return reply(409,'save_workspace_first')
     if(!row.data.webhookEnabled)return reply(403,'paused')
     const next=structuredClone(row.data)
     if(!receive(next,event,'Signed'))return reply(200,'duplicate')
     automate(row.data,next)
     next.events.unshift('Webhook · '+event.type+' · '+event.id)
     next.events.length=Math.min(next.events.length,100)
     if(enc.encode(JSON.stringify(next)).length>950000)return reply(507,'workspace_full')
     if(await storage.save(next,row.version))return reply(201,'accepted')
   }
   return reply(503,'retry_later')
 }catch{return reply(503,'unavailable')}
}
