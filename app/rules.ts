import type {Store} from './core'
import {addTask,keyOf,businessDay,shift} from './crm.ts'

export const triggers=['Inquiry received','Order placed','Order returned','Appointment booked','Appointment moved','Appointment canceled','Contact created'] as const
export const actions=['Add follow-up','Qualify lead','Log activity'] as const
export type Rule={
 id:string;name:string;enabled:boolean;trigger:typeof triggers[number];action:typeof actions[number]
 contains:string;minimum:number;reviewOnly:boolean;text:string;days:number
}
export type Signal={trigger:Rule['trigger'];name:string;detail:string;amount?:number;review?:boolean;source?:string}
export type Execution={
 id:string;eventId:string;rule:Rule;input:Signal;created:number;next?:number
 state:'Waiting'|'Failed'|'Completed'|'Skipped'|'Canceled'
 attempts:{at:number;message:string}[]
}
export const isOrder=(t:string)=>t==='Order placed'||t==='Order returned'
export function saveRule(w:Store,r:Rule){
 const rules=w.rules??=[]
 if(!r.name.trim()||r.name.length>60||!triggers.includes(r.trigger)||!actions.includes(r.action)||
   !Number.isFinite(r.minimum)||r.minimum<0||!Number.isInteger(r.days)||r.days<0||r.days>90||
   r.contains.length>80||r.text.length>150||(r.action!=='Qualify lead'&&!r.text.trim()))throw Error('Check the rule name, conditions and action.')
 if(rules.some(x=>keyOf(x.name)===keyOf(r.name)&&x.id!==r.id))throw Error('Choose a unique rule name.')
 const index=rules.findIndex(x=>x.id===r.id)
 if(index<0&&rules.length>=25)throw Error('Limit reached. Edit an existing rule.')
 const rule={...r,name:r.name.trim(),text:r.text.trim(),contains:r.contains.trim(),id:r.id||crypto.randomUUID()}
 if(index<0)rules.unshift(rule)
 else rules[index]=rule
}
export function detect(before:Store,after:Store):Signal[]{
 const signals:Signal[]=[]
 for(const t of after.tickets.slice(0,Math.max(0,after.tickets.length-before.tickets.length))){
   signals.push({trigger:'Inquiry received',name:t.name,detail:t.question,source:t.time,review:!!t.review})
 }
 const added=after.orders.length-before.orders.length
 after.orders.forEach((o,i)=>{
   const previous=before.orders[i-added]
   if(i<added||o.returned&&previous&&!previous.returned)
     signals.push({trigger:i<added?'Order placed':'Order returned',name:o.name,detail:o.item,amount:o.price})
 })
 const id=(v:Store['appointments'][number])=>v.id||v.name+'@'+v.slot
 const old=new Map(before.appointments.map(v=>[id(v),v]))
 const appointment=(v:Store['appointments'][number],trigger:Signal['trigger'])=>{
   signals.push({trigger,name:v.name,detail:(v.service??'Consultation')+' · '+v.slot.replace('T',' ')+' PKT'})
 }
 after.appointments.forEach((v,i)=>{
   const legacy=before.appointments[i]
   const prior=old.get(id(v))??(legacy&&!legacy.id&&legacy.name===v.name&&v.revision===1&&after.appointments.length===before.appointments.length?legacy:undefined)
   if(!prior)appointment(v,'Appointment booked')
   else{
     if(prior.slot!==v.slot||prior.service!==v.service)appointment(v,'Appointment moved')
     old.delete(id(prior))
   }
 })
 old.forEach(v=>appointment(v,'Appointment canceled'))
 if(after.leads.length>before.leads.length){
   const known=new Set(before.leads.map(l=>keyOf(l.name)))
   for(const lead of after.leads)if(!known.has(keyOf(lead.name)))signals.push({trigger:'Contact created',name:lead.name,detail:lead.name})
 }
 return signals
}
export function matches(rule:Rule,event:Signal){
 return rule.trigger===event.trigger&&keyOf(event.detail).includes(keyOf(rule.contains))&&
 (!isOrder(rule.trigger)||(event.amount??0)>=rule.minimum)&&
 (rule.trigger!=='Inquiry received'||!rule.reviewOnly||!!event.review)
}
function execute(w:Store,job:Execution,now:number){
 const {input:e,rule:r}=job
 const record=(state:Execution['state'],message:string)=>{
   job.state=state
   job.attempts.push({at:now,message})
   delete job.next
 }
 const lead=w.leads.find(l=>keyOf(l.name)===keyOf(e.name))
 if(r.action!=='Log activity'&&!lead){
   const retries=job.attempts.length
   record(retries<3?'Waiting':'Failed','Contact missing. Add the contact in CRM.')
   if(retries<3)job.next=now+[10000,30000,60000][retries]
   return
 }
 if(r.action==='Qualify lead'&&lead){
   if(lead.stage!=='New')return record('Skipped','Only new leads can be qualified.')
   lead.stage='Qualified'
   return record('Completed','Lead qualified')
 }
 const title=r.text+' · '+e.detail.slice(0,1000)
 if(r.action==='Add follow-up'){
   if(w.followUps?.some(t=>!t.done&&keyOf(t.name)===keyOf(e.name)&&keyOf(t.title)===keyOf(title)))
     return record('Skipped','Matching follow-up already open')
   const due=shift(businessDay(job.created),r.days)
   addTask(w,e.name,title,due,e.source)
   return record('Completed','Follow-up due '+due)
 }
 if(r.action!=='Log activity')throw Error('Unknown action')
 w.events.unshift(r.name+' · '+e.name+' · '+title.slice(0,200))
 return record('Completed','Added to activity')
}
function attempt(w:Store,job:Execution,now:number){
 try{execute(w,job,now)}
 catch{job.state='Failed';delete job.next;job.attempts.push({at:now,message:'Action unavailable. Check the rule and contact.'})}
}
export function dispatch(w:Store,event:Signal,eventId:string,now=Date.now()){
 const history=w.runs??=[]
 for(const r of w.rules??[]){
   if(!r.enabled||r.trigger!==event.trigger||history.some(x=>x.eventId===eventId&&x.rule.id===r.id))continue
   const job:Execution={id:crypto.randomUUID(),eventId,rule:{...r},input:{...event},created:now,state:'Waiting',attempts:[]}
   history.unshift(job)
   if(!matches(r,event)){
     job.state='Skipped';job.attempts.push({at:now,message:'Conditions not met'})
   }else attempt(w,job,now)
 }
 let finished=0
 w.runs=history.filter(j=>j.state==='Waiting'||++finished<=100)
}
export function retry(w:Store,id:string,now=Date.now(),manual=false){
 const job=w.runs?.find(x=>x.id===id)
 if(!job||!w.rules?.some(r=>r.id===job.rule.id&&r.enabled))return
 if(manual?job.state!=='Failed':job.state!=='Waiting'||(job.next??Infinity)>now)return
 if(job.attempts.length>=10)throw Error('Attempt limit reached.')
 attempt(w,job,now)
}
export function dueJobs(w:Store,now=Date.now()){
 return (w.runs??[]).filter(j=>j.state==='Waiting'&&(j.next??Infinity)<=now&&w.rules?.some(r=>r.id===j.rule.id&&r.enabled))
}
export function automate(before:Store,after:Store){
 if(!after.rules?.some(r=>r.enabled))return
 for(const event of detect(before,after))dispatch(after,event,crypto.randomUUID())
}
