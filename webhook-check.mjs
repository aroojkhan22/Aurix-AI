import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {seed} from './app/core.ts'
import {deliver} from './send-event.mjs'
const owner=randomUUID(),secret=randomBytes(32).toString('hex')
let row={data:{...seed(),webhookEnabled:true},version:1}
const fake=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost')
 res.setHeader('content-type','application/json')
 if(url.pathname!=='/rest/v1/aurix_workspaces'||url.searchParams.get('owner')!=='eq.'+owner){res.writeHead(403);res.end('{}');return}
 if(req.method==='GET'){res.end(JSON.stringify([row]));return}
 let raw='';for await(const chunk of req)raw+=chunk
 if(req.method==='PATCH'&&url.searchParams.get('version')==='eq.'+row.version){
  row=JSON.parse(raw);res.end(JSON.stringify({version:row.version}));return
 }
 res.writeHead(409);res.end('{}')
})
fake.listen(0,'127.0.0.1');await once(fake,'listening')
const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','31879'],{env:{...process.env,
 NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:'+fake.address().port,SUPABASE_SECRET_KEY:'local-test-only',AURIX_WEBHOOK_SECRET:secret,AURIX_WEBHOOK_OWNER:owner},stdio:'inherit'})
const url='http://127.0.0.1:31879/api/webhook'
try{
 let ok=false
 for(let i=0;i<60;i++){
   try{if((await fetch(url)).ok){ok=true;break}}catch{}
   await new Promise(resolve=>setTimeout(resolve,200))
 }
 assert.ok(ok)
 const input={type:'inquiry.created',id:'demo-test',name:'Sara Malik',message:'What is your return policy?'}
 for(const expected of [201,200]){
  const result=await deliver(url,secret,input)
  console.log(result);assert.equal(result.status,expected)
 }
 assert.equal(row.version,2);assert.equal(row.data.tickets.length,1)
 assert.equal((await deliver(url,randomBytes(32).toString('hex'),input)).status,401)
 console.log('Local HTTP webhook integration passed with simulated database')
}finally{app.kill();fake.closeAllConnections();fake.close()}
