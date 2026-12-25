import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const url="http://127.0.0.1:3824"
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3824'],{stdio:'inherit',env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:''}})
try{
 for(let i=0;i<60;i++){
   if(server.exitCode!==null)throw Error("Server failed to start")
   try{if((await fetch(url)).ok)break}catch{}
   await new Promise(r=>setTimeout(r,250))
 }
 for(const [path,method] of [['workspace','GET'],['workspace','POST'],['agent','POST'],['copilot','POST']]){
  const r=await fetch(url+'/api/'+path,{method,headers:{'x-aurix':'1'}})
  assert.equal(r.status,401)
  console.log(method,path,'blocked for anonymous visitors')
 }
}finally{if(server.exitCode===null){const ended=once(server,'exit');server.kill();await ended}}
