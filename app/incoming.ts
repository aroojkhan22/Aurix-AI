import {run,type Store} from './core.ts'
import {keyOf,recordInquiry,addContact} from './crm.ts'

export type Incoming={id:string;type:'inquiry.created'|'contact.created';name:string;message?:string}
export type Receipt={id:string;type:Incoming['type'];name:string;received:string;mode:'Test'|'Signed';ticket?:string;result:string}
export function parseEvent(value:unknown):Incoming{
 const v=value as Incoming
 if(!v||typeof v.id!=='string'||!/^[-a-zA-Z0-9_.:]{1,100}$/.test(v.id)||
    !['inquiry.created','contact.created'].includes(v.type)||typeof v.name!=='string'||
    !v.name.trim()||v.name.length>70||/[\r\n]/.test(v.name))throw Error('Check event ID, type and customer name.')
 if(v.type==='inquiry.created'&&(typeof v.message!=='string'||!v.message.trim()||v.message.length>1000))throw Error('Enter an inquiry of up to 1,000 characters.')
 return {id:v.id,type:v.type,name:v.name.trim(),message:v.type==='inquiry.created'?v.message!.trim():undefined}
}
export function receive(w:Store,input:Incoming,mode:Receipt['mode']){
 const e=parseEvent(input)
 const log=w.receipts??=[]
 if(log.some(x=>x.id===e.id&&x.mode===mode))return false
 const receipt:Receipt={id:e.id,type:e.type,name:e.name,received:new Date().toISOString(),mode,result:'Contact added'}
 const known=w.leads.some(l=>keyOf(l.name)===keyOf(e.name))
 if(!known)addContact(w,e.name)
 else receipt.result='Existing contact'
 if(e.type==='inquiry.created'){
   const t=run(w,e.name,e.message!)
   t.trace.unshift(mode+' webhook · '+e.id)
   receipt.ticket=t.time
   receipt.result=t.review?'Needs review':'Draft ready'
   recordInquiry(w,t)
 }
 log.unshift(receipt)
 return true
}
