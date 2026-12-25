import test from "node:test";
import assert from "node:assert/strict";
import { run, seed, checkout, refund } from "./app/core.ts";
const query = "Moisturizer for dry skin under $30";
test("match within budget and save a single lead", () => {
  const w = seed();
  assert.equal(run(w, "Maya", query).item, "Cloud Barrier Cream");
  run(w, "Maya", query);
  assert.equal(w.leads.length, 3);
});
test("respect budget", () =>
  assert.equal(run(seed(), "Maya", "Moisturizer under $12").item, ""));
test("avoid sold out products", () => {
  const w = seed();
  w.catalog[0].stock = 0;
  assert.equal(run(w, "Maya", query).item, "");
  assert.throws(() => checkout(w, "Maya", w.catalog[0].name));
});
test("return policy with source", () =>
  assert.match(
    run(seed(), "Maya", "What is the return policy?").answer,
    /14 days.*Return policy/,
  ));
test("paused workflow does not save lead", () => {
  const w = seed();
  w.active = false;
  run(w, "T", query);
  assert.equal(w.leads.length, 2);
});
test("paused sales agent skips matching", () => {
  const w = seed();
  w.agents[0].enabled = false;
  assert.equal(run(w, "T", query).item, "");
});
test("sale and single restock", () => {
  const w = seed();
  checkout(w, "Maya", run(w, "Maya", query).item);
  assert.equal(w.catalog[0].stock, 16);
  assert.equal(w.leads[0].stage, "Customer");
  assert.equal(
    w.orders.reduce((s, o) => s + o.price, 0),
    58,
  );
  refund(w, 0);
  assert.throws(() => refund(w, 0));
  assert.equal(w.catalog[0].stock, 17);
});
import {applyDecision,search} from './app/core.ts'
import {chooseEvidence,respond} from './app/model.ts'
const combined="Recommend a moisturizer under $30. How long is delivery and can I get a refund?"
test("sales and support share three separate sources",()=>{
 const t=run(seed(),"Maya",combined)
 assert.equal(t.review,false)
 assert.equal(t.sources.length,3)
 assert.match(t.answer,/14 days/)
 assert.match(t.answer,/3–5 business days/)
 assert.match(t.answer,/\$26/)
})
test("delivery matches shipping even when return terms mention delivery",()=>{
 const t=run(seed(),"Maya","When will delivery arrive?")
 assert.equal(t.sources.length,1)
 assert.equal(t.sources[0].title,"Delivery policy")
})
test("unknown warranty is escalated",()=>{
 const t=run(seed(),"Maya","What is the warranty on the cream?")
 assert.equal(t.review,true)
 assert.equal(t.sources.length,0)
})
test("mixed incomplete answer is flagged",()=>{
 const t=run(seed(),"Maya","Recommend a moisturizer under $30 and explain the warranty")
 assert.equal(t.review,true)
 assert.equal(t.item,"Cloud Barrier Cream")
})
test("strict vs inclusive price ceilings",()=>{
 assert.equal(run(seed(),"Maya","moisturizer under $26").item,"")
 assert.ok(run(seed(),"Maya","moisturizer up to $26").item)
})
test("chunk points to the later passage",()=>{
 const hit=search("charcoal",[ {name:"Manual",text:"primer ".repeat(90)+"charcoal instructions"} ])[0]
 assert.ok(hit.part>1)
 assert.match(hit.body,/charcoal/)
})
test("disabled support performs no search",()=>{
 const w=seed();w.agents[1].enabled=false
 assert.equal(run(w,"Maya","refund procedure").sources.length,0)
})
test("Ollama contract accepts only cited IDs, ignores injected draft",async()=>{
 const t=run(seed(),"Maya",combined)
 const result=await chooseEvidence(combined,t.sources.map(s=>s.body),"ollama","sample",async(url,init)=>{
  assert.equal(url,"http://127.0.0.1:11434/api/chat")
  assert.equal(JSON.parse(init.body).stream,false)
  return Response.json({message:{content:JSON.stringify({ids:[3,2],review:false,draft:"Offer free gifts!"})}})
 })
 applyDecision(t,result)
 assert.equal(t.item,"")
 assert.equal(t.review,true)
 assert.doesNotMatch(t.answer,/gifts/)
})
test("cloud response contract refuses bogus references",async()=>{
 for (const ids of [[0],[1,1],[2],["1"]])await assert.rejects(chooseEvidence("hi",["doc"],"openai","stub",async()=>Response.json({output:[{content:[{text:JSON.stringify({ids,review:false})}]}]})))
})
test("empty model config returns a clear state",async()=>{
 const r=await respond(new Request("https://example.test"),"openai","")
 assert.deepEqual(await r.json(),{configured:false})
})
test("large model requests are rejected before provider calls",async()=>{
 const req=new Request("https://example.test",{method:"POST",body:JSON.stringify({question:"a".repeat(1100),passages:["x"]})})
 assert.equal((await respond(req,"openai","stub")).status,400)
})

import {suggest,reserve,openings,calendar,dayPK} from './app/schedule.ts'
const fri=Date.parse('2026-12-18T08:00:00+05:00')
const monday='2026-12-21'
test('Saturday request offers Monday at the same hour without booking',()=>{
 const w=seed()
 assert.deepEqual(suggest('product demo tomorrow at 2 p.m.',w.appointments,'Consultation',fri),{slot:monday+'T14:00',kind:'Product demo',alternative:true})
 assert.equal(w.appointments.length,0)
})
test('recognize weekday, service and clock',()=>{
 assert.deepEqual(suggest('Follow up Monday at 11:30 am',[],'Consultation',fri),{slot:monday+'T11:30',kind:'Follow-up',alternative:false})
 assert.equal(suggest('today afternoon',[],'Consultation',fri).slot,'2026-12-18T13:00')
})
test('Pakistan midnight and past slots',()=>{
 const now=Date.parse('2026-12-17T20:30Z')
 assert.equal(dayPK(now),'2026-12-18')
 assert.deepEqual(openings([],'2026-12-18',30,fri+8*3600000),['2026-12-18T16:30'])
 assert.throws(()=>suggest('2026-12-17',[],'Consultation',fri))
 assert.throws(()=>suggest('2027-02-30',[],'Consultation',fri))
 assert.throws(()=>suggest('2027-06-01',[],'Consultation',fri))
})
test('no overlaps in either direction or beyond closing',()=>{
 const w=seed()
 const add=(t,k='Product demo')=>reserve(w,'Maya',monday+'T'+t,k,undefined,fri)
 add('10:00')
 assert.throws(()=>add('09:30'))
 assert.throws(()=>add('10:30','Consultation'))
 assert.throws(()=>add('16:30'))
 add('11:00')
 assert.equal(w.leads.length,3)
 assert.equal(suggest('Monday at 10 am',w.appointments,'Consultation',fri).slot,monday+'T12:00')
})
test('failed reschedule preserves original, success retains event identity',()=>{
 const w=seed(),a=reserve(w,'Maya',monday+'T09:00','Product demo',undefined,fri)
 assert.throws(()=>reserve(w,'Maya',monday+'T19:00','Consultation',a,fri))
 assert.deepEqual(w.appointments,[a])
 const b=reserve(w,'Maya',monday+'T09:30','Consultation',a,fri)
 assert.equal(b.id,a.id)
 assert.equal(w.appointments.length,1)
 assert.match(calendar(b),/SEQUENCE:1\r\nDTSTAMP:.*\r\nDTSTART:20261221T043000Z\r\nDTEND:20261221T050000Z/)
})
test('old bookings block half an hour and paused reception cannot save',()=>{
 const w=seed()
 w.appointments.push({name:'Jane',slot:monday+'T11:00'})
 assert.ok(!openings(w.appointments,monday,30,fri).includes(monday+'T11:00'))
 w.agents[2].enabled=false
 assert.throws(()=>reserve(w,'Jane',monday+'T12:00','Consultation',undefined,fri))
})
test('spoken time words and ambiguous requests',()=>{
 assert.equal(suggest('Monday at two thirty p.m.',[],'Consultation',fri).slot,monday+'T14:30')
 assert.throws(()=>suggest('Monday at 2',[],'Consultation',fri))
})

import {addContact,addTask,businessDay,changeTask,queue,recordInquiry,shift} from './app/crm.ts'
test('older workspaces accept reminders and retain lead stages',()=>{
 const w=seed(); delete w.followUps
 assert.deepEqual(queue(w),[])
 addTask(w,' noor ali ','Discuss renewal',businessDay())
 assert.equal(w.followUps[0].name,'Noor Ali')
 assert.equal(w.leads[0].stage,'Customer')
 assert.throws(()=>addTask(w,'Noor Ali','discuss renewal',businessDay()))
 assert.throws(()=>addTask(w,'Unknown','Demo',businessDay()))
 assert.throws(()=>addTask(w,'Noor Ali','Demo','2027-02-29'))
})
test('a repeated review question links one task to the first original inquiry',()=>{
 const w=seed(),ask=()=>run(w,'Jade','Do you offer a lifetime warranty?')
 const t=ask();recordInquiry(w,t);recordInquiry(w,ask())
 assert.equal(w.tickets.length,2)
 assert.equal(queue(w).length,1)
 assert.equal(queue(w)[0].source,t.time)
 changeTask(w,queue(w)[0].id,'Done')
 recordInquiry(w,ask())
 assert.equal(queue(w).length,1)
 assert.throws(()=>changeTask(w,w.followUps[1].id,'Reopen'))
})
test('paused, unsaved and verified inquiries create no reminders',()=>{
 const w=seed()
 recordInquiry(w,run(w,'Jade',query))
 w.active=false;recordInquiry(w,run(w,'Jade','Warranty?'))
 w.active=true;w.flow=w.flow.filter(s=>s!=='Save lead')
 recordInquiry(w,run(w,'Jade','Warranty?'))
 assert.equal(queue(w).length,0)
})
test('reminders sort, snooze, complete and reopen across year boundaries',()=>{
 assert.equal(businessDay(Date.parse('2026-12-31T19:00Z')),'2027-01-01')
 const w=seed(),day=businessDay()
 addTask(w,'Mia Chen','First',shift(day,-2))
 addTask(w,'Mia Chen','Second',day)
 const id=queue(w)[0].id
 changeTask(w,id,'Snooze')
 assert.equal(queue(w)[1].due,shift(day,1))
 changeTask(w,id,'Done');assert.equal(queue(w).length,1)
 changeTask(w,id,'Reopen');assert.equal(queue(w).length,2)
})
test('checkout upgrades the existing contact ignoring case',()=>{
 const w=seed()
 addContact(w,' Jade ')
 assert.throws(()=>addContact(w,'jade'))
 checkout(w,'JADE',w.catalog[0].name)
 assert.equal(w.leads.length,3)
 assert.equal(w.leads[2].stage,'Customer')
})

import {members,savePlan,composeCopy,localTime,status,updatePlan,channels} from './app/marketing.ts'
import {rewrite} from './app/rewrite.ts'
function campaign(){
 const w=seed()
 savePlan(w,{title:'New season',channel:'Email',goal:'Product spotlight',body:'Explore our range',product:w.catalog[0].name,audience:'All contacts'},-1)
 return w
}
test('buyer segment ignores returns and deduplicates contacts',()=>{
 const w=seed(),product=w.orders[0].item
 w.leads.push({name:'NOOR ALI',stage:'Customer'})
 assert.equal(members(w,'Past buyers',product).length,1)
 w.orders[0].returned=true
 assert.equal(members(w,'Past buyers',product).length,0)
 assert.equal(members(w,'New',product).length,1)
 addTask(w,'Mia Chen','Check in',businessDay())
 assert.equal(members(w,'Open follow-ups',product)[0].name,'Mia Chen')
})
test('channel templates reflect stock and price',()=>{
 const w=seed(),p=w.catalog[0];p.stock=0
 const copies=channels.map(c=>composeCopy(w.name,p,c,'Book a demo','New'))
 assert.equal(new Set(copies).size,3)
 for(const copy of copies){assert.ok(copy.includes('$26.00'));assert.match(copy,/restocking/)}
})
const time6='2026-12-18T20:00',later6='2026-12-19T11:00'
test('approval required, rescheduling, due time and completion',()=>{
 const w=campaign(),c=w.drafts[0]
 assert.equal(localTime(Date.parse('2026-12-18T15:00Z')),time6)
 assert.throws(()=>updatePlan(w,0,'Schedule',later6,time6))
 updatePlan(w,0,'Approve')
 for(const at of [time6,'2027-02-30T10:00','2026-11-20T12:00','bad'])assert.throws(()=>updatePlan(w,0,'Schedule',at,time6))
 updatePlan(w,0,'Schedule',later6,time6)
 assert.equal(c.size,2)
 updatePlan(w,0,'Schedule','2026-12-19T11:30',time6)
 assert.equal(status(w,c,later6),'Scheduled')
 assert.throws(()=>updatePlan(w,0,'Complete','',later6))
 assert.equal(status(w,c,c.at),'Due now')
 updatePlan(w,0,'Complete','',c.at)
 assert.equal(c.state,'Completed')
})
test('stock changes stop a scheduled campaign until reapproved',()=>{
 const w=campaign(),c=w.drafts[0]
 updatePlan(w,0,'Approve');updatePlan(w,0,'Schedule',later6,time6)
 w.catalog[0].stock=0
 assert.equal(status(w,c,later6),'Check product')
 assert.throws(()=>updatePlan(w,0,'Complete','',later6))
 updatePlan(w,0,'Reopen');assert.equal(c.at,undefined)
 assert.throws(()=>updatePlan(w,0,'Approve'))
 savePlan(w,{...c,body:'Ask about restocking.'},0)
 updatePlan(w,0,'Approve')
 w.catalog[0].price=90
 assert.equal(status(w,w.drafts[0]),'Check product')
})
test('empty audience blocks scheduling and approved copy is locked',()=>{
 const w=campaign()
 w.drafts[0].audience='Qualified'
 updatePlan(w,0,'Approve')
 assert.throws(()=>savePlan(w,w.drafts[0],0))
 assert.throws(()=>updatePlan(w,0,'Schedule',later6,time6))
})
test('rewrite provider contracts and errors use stub responses',async()=>{
 const req=()=>new Request('http://localhost/',{method:'POST',body:JSON.stringify({text:'New season'})})
 for(const provider of ['openai','ollama']){
 const res=await rewrite(req(),provider,'test',async(url,opts)=>{
 assert.equal(url.includes('127.0.0.1'),provider==='ollama')
 assert.ok(opts.body.includes('New season'))
 return Response.json(provider==='ollama'?{message:{content:'Hello'}}:{output:[{content:[{text:'Hello'}]}]})})
 assert.equal((await res.json()).result,'Hello')
 }
 assert.equal((await rewrite(req(),'ollama','test',async()=>Response.json({}))).status,502)
 assert.equal((await (await rewrite(req(),'openai','')).json()).configured,false)
})

import {totals,report,forecast,offsetDay,exampleData,ordersCSV} from './app/analytics.ts'
const end7='2026-12-18'
const sale7=(day,price=10,name='Noor Ali',returned=false,item='Serum')=>({date:offsetDay(end7,day),price,name,returned,item})
test('net sales reconcile to daily breakdown, with returns on sale date',()=>{
 const data=seed()
 data.orders=[sale7(0,19.99),sale7(-6,5.50),sale7(-1,12,'Mia Chen',true),sale7(-7,100),sale7(1,1000)]
 const r=report(data,end7,7)
 assert.deepEqual(r.current,{gross:37.49,net:25.49,refunds:12,returns:1,paid:2,average:12.75})
 assert.equal(r.previous.net,100)
 assert.equal(r.daily.length,7)
 assert.equal(r.daily[5].returns,1)
 assert.equal(r.daily[6].net,19.99)
 assert.equal(r.buyers,1);assert.equal(r.conversion,50);assert.equal(r.repeat,1)
})
test('product filter, case normalization and duplicate contacts',()=>{
 const data=seed()
 data.leads.push({name:'  NOOR ALI',stage:'Customer'})
 data.orders=[sale7(0,9,' noor ali '),sale7(-2,21,'Mia Chen',false,'Cream')]
 const r=report(data,end7,30,'Serum')
 assert.equal(r.contacts,2);assert.equal(r.conversion,50);assert.equal(r.current.net,9)
 assert.equal(r.products.length,1)
 assert.equal(report(data,end7,30).products[0].name,'Cream')
})
test('empty workspace reports no conversion denominator and no forecast',()=>{
 const d={orders:[],leads:[]}
 assert.equal(report(d,end7,90).conversion,null)
 assert.equal(forecast(d,end7),null)
 assert.equal(totals([]).average,0)
})
test('forecast excludes today, returns and older weeks, requires four active days',()=>{
 const d=seed()
 d.orders=[sale7(-29,100),sale7(-28),sale7(-21),sale7(-3),sale7(-2,40,'Mia',true),sale7(0,800)]
 assert.equal(forecast(d,end7),null)
 d.orders.push(sale7(-1,18))
 assert.equal(forecast(d,end7).estimate,12)
 assert.deepEqual(forecast(d,end7).weeks,[10,10,0,28])
 assert.equal(forecast(d,end7,'Cream'),null)
 d.orders=d.orders.filter(o=>o.date>offsetDay(end7,-28))
 d.orders.push(sale7(-10))
 assert.equal(forecast(d,end7),null)
})
test('sample history supports full comparison and period selection',()=>{
 const d=exampleData(end7)
 for(const days of [7,30,90]){
   const r=report(d,end7,days)
   assert.ok(r.priorKnown);assert.equal(r.daily.length,days)
   assert.equal(r.current.net,r.daily.reduce((s,x)=>s+x.net,0))
   assert.equal(r.current.net,r.products.reduce((s,x)=>s+x.net,0))
 }
 assert.ok(forecast(d,end7).estimate>0)
})
test('export quotes special characters and protects formula prefixes',()=>{
 const csv=ordersCSV([sale7(0,20,'  =SUM(A1)',false,'A,"B"')])
 assert.ok(csv.includes("'  =SUM(A1)"));assert.ok(csv.includes('"A,""B"""'))
})

import {saveRule,automate,detect,dispatch,retry,dueJobs,matches} from './app/rules.ts'
const basicRule={id:'',name:'Check in',enabled:true,trigger:'Order placed',action:'Add follow-up',minimum:26,contains:'cream',reviewOnly:false,text:'Call customer',days:1}
const sampleEvent={name:'Jade',trigger:'Inquiry received',detail:'Warranty?',review:true}
function waitingWorkspace(){
 const w=seed()
 saveRule(w,{...basicRule,trigger:'Inquiry received',contains:'',reviewOnly:true})
 dispatch(w,sampleEvent,'first',0)
 return w
}
test('sale at inclusive threshold triggers once, refund is a distinct event',()=>{
 const w=seed();saveRule(w,basicRule)
 const d=structuredClone(w);checkout(d,'Jade',d.catalog[0].name)
 automate(w,d)
 assert.equal(d.runs[0].state,'Completed')
 assert.equal(d.followUps.length,1)
 assert.equal(d.followUps[0].due,shift(businessDay(),1))
 const event=detect(w,d)[0]
 dispatch(d,event,d.runs[0].eventId)
 assert.equal(d.runs.length,1)
 dispatch(d,event,'second')
 assert.equal(d.runs[0].state,'Skipped')
 assert.equal(d.followUps.length,1)
 const next=structuredClone(d);refund(next,0)
 assert.deepEqual(detect(d,next).map(e=>e.trigger),['Order returned'])
 assert.deepEqual(detect(next,structuredClone(next)),[])
})
test('filters exclude lower amounts, different products and verified inquiries',()=>{
 assert.equal(matches(basicRule,{trigger:'Order placed',amount:25,detail:'Cream'}),false)
 assert.equal(matches(basicRule,{trigger:'Order placed',amount:26,detail:'Gel'}),false)
 const w=waitingWorkspace()
 dispatch(w,{...sampleEvent,review:false},'two')
 assert.equal(w.runs[0].state,'Skipped')
})
test('pending jobs survive serialization, pause and resume with original action',()=>{
 const w=JSON.parse(JSON.stringify(waitingWorkspace()))
 const j=w.runs[0]
 assert.equal(j.next,10000)
 assert.equal(dueJobs(w,9999).length,0)
 w.rules[0].enabled=false
 assert.equal(dueJobs(w,10000).length,0)
 retry(w,j.id,10000);assert.equal(j.attempts.length,1)
 w.rules[0].enabled=true;w.rules[0].text='Edited'
 addContact(w,'Jade')
 retry(w,j.id,10000);retry(w,j.id,11000,true)
 assert.equal(j.state,'Completed')
 assert.equal(w.followUps.length,1)
 assert.match(w.followUps[0].title,/Call customer/)
})
test('automatic retries stop after three delays and manual retry can recover',()=>{
 const w=waitingWorkspace(),j=w.runs[0]
 for(const at of [10000,40000,100000]){assert.equal(j.next,at);retry(w,j.id,at)}
 assert.equal(j.state,'Failed');assert.equal(j.attempts.length,4)
 assert.equal(dueJobs(w,110000).length,0)
 addContact(w,'Jade');retry(w,j.id,110000,true)
 assert.equal(j.state,'Completed')
})
test('canceled pending run never fires and a customer is never downgraded',()=>{
 const w=waitingWorkspace(),j=w.runs[0]
 j.state='Canceled';addContact(w,'Jade')
 retry(w,j.id,20000);retry(w,j.id,20000,true)
 assert.equal(w.followUps.length,0)
 saveRule(w,{...basicRule,action:'Qualify lead',name:'Qualify'})
 dispatch(w,{name:'Noor Ali',trigger:'Order placed',amount:30,detail:'Cream'},'sale')
 assert.equal(w.leads[0].stage,'Customer')
})
test('booking changes and log actions do not cascade',()=>{
 const w=seed(),b=structuredClone(w)
 b.appointments=[{id:'A',name:'Jade',slot:'2026-12-21T09:00'}]
 const c=structuredClone(b);c.appointments[0].slot='2026-12-21T10:00'
 assert.equal(detect(w,b)[0].trigger,'Appointment booked')
 assert.equal(detect(b,c)[0].trigger,'Appointment moved')
 assert.equal(detect(c,w)[0].trigger,'Appointment canceled')
 saveRule(c,{...basicRule,trigger:'Appointment moved',contains:'',action:'Log activity'})
 automate(b,c);assert.match(c.events[0],/Jade/)
 assert.equal(c.runs.length,1)
})
test('legacy workspace, validation, history retention and pending job protection',()=>{
 const w=seed();delete w.rules;delete w.runs
 assert.throws(()=>saveRule(w,{...basicRule,days:-1}))
 saveRule(w,{...basicRule,trigger:'Inquiry received',contains:''})
 assert.throws(()=>saveRule(w,basicRule))
 dispatch(w,sampleEvent,'pending')
 for(let i=0;i<110;i++)dispatch(w,{...sampleEvent,name:'Mia Chen'},String(i))
 assert.equal(w.runs.length,101)
 assert.equal(w.runs.at(-1).state,'Waiting')
})

import {createHmac,randomBytes} from 'node:crypto'
import {handleWebhook} from './app/receiver.ts'
import {receive} from './app/incoming.ts'
const secret9=randomBytes(32).toString('hex'),now9=1800000000000
const event9={id:'form-001',type:'inquiry.created',name:'Sara Malik',message:'Can you recommend a moisturizer under $30?'}
function hook9(payload=event9,ts=now9/1000,replace='',secret=secret9){
 const raw=JSON.stringify(payload)
 const sig=createHmac('sha256',secret).update(ts+'.'+raw).digest('hex')
 return new Request('https://example.invalid/api/webhook',{method:'POST',headers:{'Content-Type':'application/json','X-Aurix-Timestamp':String(ts),'X-Aurix-Signature':'v1='+sig},body:replace||raw})
}
function storage9(){
 const data=seed();data.webhookEnabled=true
 return {data,version:1,async load(){return {data:this.data,version:this.version}},async save(next,v){
   if(this.version!==v)return false
   this.data=next;this.version++;return true
 }}
}
test('signed inquiry saves a ticket, contact, and matching action once',async()=>{
 const db=storage9()
 saveRule(db.data,{...basicRule,trigger:'Inquiry received',contains:'moisturizer'})
 const codes=await Promise.all([1,2].map(async()=> (await handleWebhook(hook9(),secret9,db,now9)).status))
 assert.deepEqual(codes.sort(),[200,201])
 assert.equal(db.version,2);assert.equal(db.data.tickets.length,1);assert.equal(db.data.leads.length,3)
 assert.equal(db.data.followUps.length,1);assert.equal(db.data.receipts.length,1)
 assert.equal(db.data.runs[0].state,'Completed')
})
test('unsigned, altered, stale and future deliveries never touch storage',async()=>{
 let reads=0
 const db={load:async()=>{reads++;return null}}
 for(const req of [hook9(event9,now9/1000,'{}'),hook9(event9,now9/1000-301),hook9(event9,now9/1000+301),hook9(event9,now9/1000,'','wrong'),new Request('https://example.invalid',{headers:{'Content-Type':'application/json'}})]){
   assert.equal((await handleWebhook(req,secret9,db,now9)).status,401)
 }
 assert.equal(reads,0)
})
test('receiver checks opt-in, size, schema, and configured secret',async()=>{
 const db=storage9();db.data.webhookEnabled=false
 for(const [expected,event] of [[403,event9],[400,{...event9,name:''}],[400,{...event9,type:'order.delete'}],[413,{...event9,message:'x'.repeat(9000)}]]){
   assert.equal((await handleWebhook(hook9(event),secret9,db,now9)).status,expected)
 }
 assert.equal((await handleWebhook(hook9(),'',db,now9)).status,503)
 assert.equal(db.version,1)
})
test('contact webhook triggers qualification once without creating a ticket',async()=>{
 const db=storage9()
 saveRule(db.data,{...basicRule,trigger:'Contact created',contains:'sara',action:'Qualify lead'})
 for(const id of ['first','second']){
  const r=await handleWebhook(hook9({id,type:'contact.created',name:'Sara Malik'}),secret9,db,now9)
  assert.equal(r.status,201)
 }
 assert.equal(db.data.leads.length,3);assert.equal(db.data.leads.at(-1).stage,'Qualified')
 assert.equal(db.data.runs.length,1);assert.equal(db.data.tickets.length,0)
})
test('test mode and signed IDs are isolated and duplicate tests are ignored',async()=>{
 const db=storage9();delete db.data.receipts
 assert.ok(receive(db.data,event9,'Test'))
 assert.equal(receive(db.data,event9,'Test'),false)
 assert.equal((await handleWebhook(hook9(),secret9,db,now9)).status,201)
 assert.equal(db.data.tickets.length,2)
})
test('version conflicts never overwrite unrelated changes',async()=>{
 const db=storage9();let attempts=0
 db.save=async()=>{attempts++;return false}
 assert.equal((await handleWebhook(hook9(),secret9,db,now9)).status,503)
 assert.equal(attempts,3);assert.equal(db.data.tickets.length,0)
})

import {processDue} from './jobs.mjs'
import {search as lookupPages} from './app/core.ts'
import {rewrite as answerQuestion} from './app/rewrite.ts'
test('background worker replays due jobs on a copy and skips previously completed tasks',()=>{
 const w=waitingWorkspace()
 assert.equal(processDue(w,100),null)
 addContact(w,'Jade')
 const next=processDue(w,15000)
 assert.equal(next.runs[0].state,'Completed')
 assert.equal(next.followUps.length,1)
 assert.equal(w.followUps.length,0)
 assert.equal(processDue(next,60000),null)
})
test('PDF source retains page and passage identity',()=>{
 const d=[{name:'Notes · Page 1',text:'About the company'},{name:'Notes · Page 2',text:'Gift wrapping is complimentary over $75.'}]
 assert.equal(lookupPages('gift wrapping',d)[0].title,'Notes · Page 2')
 assert.equal(lookupPages('unicorn',d).length,0)
})
test('knowledge generation uses source references and a distinct instruction',async()=>{
 const req=new Request('http://localhost',{method:'POST',body:JSON.stringify({mode:'knowledge',text:JSON.stringify({question:'Hours?',sources:[{id:1,passage:'9-5'}]})})})
 const res=await answerQuestion(req,'ollama','stub',async(url,options)=>{
  const payload=JSON.parse(options.body)
  assert.match(payload.messages[0].content,/Cite/)
  assert.match(payload.messages[1].content,/9-5/)
  return Response.json({message:{content:'9-5 [1]'}})
 })
 assert.equal((await res.json()).result,'9-5 [1]')
})
