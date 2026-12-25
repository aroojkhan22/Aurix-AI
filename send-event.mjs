import {createHmac} from 'node:crypto'
export async function deliver(endpoint,secret,event){
 const url=new URL(endpoint)
 if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('Use HTTPS for remote endpoints.')
 if(!/^[a-f0-9]{64}$/i.test(secret||''))throw Error('Missing signing secret.')
 const raw=JSON.stringify(event)
 const ts=Math.floor(Date.now()/1000).toString()
 const sig=createHmac('sha256',secret).update(ts+'.'+raw).digest('hex')
 const res=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json','X-Aurix-Timestamp':ts,'X-Aurix-Signature':'v1='+sig},body:raw})
 return {status:res.status,result:(await res.json()).result}
}
if(import.meta.main){
 const id=process.argv[2]
 if(!id)throw Error('Provide a stable event ID as the first argument.')
 const result=await deliver(process.env.AURIX_ENDPOINT||'http://localhost:3000/api/webhook',process.env.AURIX_WEBHOOK_SECRET,
   {id,type:'inquiry.created',name:'Sara Malik',message:'Can you recommend a moisturizer under $30?'})
 console.log(result)
 if(result.status>=400)process.exitCode=1
}
