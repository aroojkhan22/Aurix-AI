import {useState} from 'react'
import type {Store} from './core'
import {triggers,actions,isOrder,saveRule,matches,retry,type Rule,type Signal} from './rules'

type Props={w:Store;busy:boolean;commit:(label:string,fn:(d:Store)=>unknown)=>Promise<boolean>}
const stamp=(n:number)=>new Date(n).toLocaleString('en-GB',{timeZone:'Asia/Karachi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})
const fresh=():Rule=>({id:'',name:'Post-sale check-in',enabled:true,trigger:'Order placed',action:'Add follow-up',minimum:20,contains:'',days:1,reviewOnly:false,text:'Check in about the purchase'})
export function Automations({w,busy,commit}:Props){
 const [r,set]=useState(fresh),[view,filter]=useState('All')
 const [sample,test]=useState({detail:w.catalog[0]?.name??'',amount:26,review:true})
 const patch=(update:Partial<Rule>)=>set({...r,...update})
 const history=(w.runs??[]).filter(j=>view==='All'||j.state===view)
 const event:Signal={...sample,name:'Sample customer',trigger:r.trigger}
 const rules=w.rules??[]
 return <section className="automate">
 <div className="halves">
 <form className="box" onSubmit={async e=>{
  e.preventDefault()
  if(await commit('Saved rule · '+r.name,d=>saveRule(d,r)))set({...fresh(),name:'',text:''})
 }}>
 <div className="between"><h3>{r.id?'Edit rule':'New automation'}</h3><small>Internal actions</small></div>
 <label>Rule name<input required maxLength={60} value={r.name} onChange={e=>patch({name:e.target.value})}/></label>
 <label>When<select value={r.trigger} onChange={e=>{
   const trigger=e.target.value as Rule['trigger']
   patch({trigger,minimum:0,contains:'',reviewOnly:false})
   test({...sample,detail:isOrder(trigger)?w.catalog[0]?.name??'':trigger==='Inquiry received'?'Can I get a refund?':trigger==='Contact created'?'Sara Malik':'Product demo'})
 }}>{triggers.map(t=><option key={t}>{t}</option>)}</select></label>
 <label>{isOrder(r.trigger)?'Product':r.trigger==='Inquiry received'?'Message':r.trigger==='Contact created'?'Contact name':'Booking'} contains<input placeholder="Any text" maxLength={80} value={r.contains} onChange={e=>patch({contains:e.target.value})}/></label>
 {isOrder(r.trigger)&&<label>Minimum amount (USD)<input type="number" min={0} step="0.01" required value={r.minimum} onChange={e=>patch({minimum:Number(e.target.value)})}/></label>}
 {r.trigger==='Inquiry received'&&<label className="assist"><input type="checkbox" checked={r.reviewOnly} onChange={e=>patch({reviewOnly:e.target.checked})}/>Only when human review is needed</label>}
 <label>Then<select value={r.action} onChange={e=>patch({action:e.target.value as Rule['action']})}>{actions.map(a=><option key={a}>{a}</option>)}</select></label>
 {r.action==='Qualify lead'?<small>Only contacts at the New stage will move to Qualified.</small>:<label>Action text<input maxLength={150} required value={r.text} onChange={e=>patch({text:e.target.value})}/></label>}
 {r.action==='Add follow-up'&&<label>Days after event (0 for today)<input required type="number" min={0} max={90} value={r.days} onChange={e=>patch({days:Number(e.target.value)})}/></label>}
 <details className="ruleTest"><summary>Test conditions</summary>
 <label>Sample text<input value={sample.detail} onChange={e=>test({...sample,detail:e.target.value})}/></label>
 {isOrder(r.trigger)&&<label>Sample amount (USD)<input type="number" step="any" value={sample.amount} onChange={e=>test({...sample,amount:Number(e.target.value)})}/></label>}
 {r.trigger==='Inquiry received'&&<label className="assist"><input type="checkbox" checked={sample.review} onChange={e=>test({...sample,review:e.target.checked})}/>Needs review</label>}
 <p role="status">{matches(r,event)?'Matches · '+r.action:'Conditions do not match'}</p><small>Preview only. No records are changed.</small>
 </details>
 <div className="line"><button disabled={busy} className="solid">{r.id?'Save changes':'Create rule'}</button>
 {r.id&&<button type="button" onClick={()=>set(fresh())}>Cancel edit</button>}</div>
 </form>
 <section className="box"><h3>Business rules · {rules.length}</h3>
 <small>Rules run independently of the inbox workflow. Editing applies to future events. Pausing also holds pending retries.</small>
 {!rules.length&&<p>Create a rule, then place a sandbox order to see the result here.</p>}
 {rules.map(rule=><div className="savedRule" key={rule.id}>
 <div className="between"><strong>{rule.name}</strong><small>{rule.enabled?'Active':'Paused'}</small></div>
 <p>{rule.trigger}{isOrder(rule.trigger)&&' · $'+rule.minimum+'+'}{rule.contains&&' · “'+rule.contains+'”'}{rule.reviewOnly&&' · Needs review'} → {rule.action}</p>
 {rule.action!=='Qualify lead'&&<small>{rule.text}{rule.action==='Add follow-up'&&' · +'+rule.days+' days'}</small>}
 <div className="line"><button disabled={busy} onClick={()=>{set({...rule});document.querySelector('.automate')?.scrollIntoView()}}>Edit</button>
 <button disabled={busy||r.id===rule.id} onClick={()=>commit((rule.enabled?'Paused ':'Resumed ')+rule.name,d=>{
   const found=d.rules.find(x=>x.id===rule.id)!
   found.enabled=!found.enabled
 })}>{rule.enabled?'Pause rule':'Resume rule'}</button></div>
 </div>)}
 </section></div>
 <section className="box">
 <div className="between"><h3>Execution history</h3><select aria-label="Filter executions" value={view} onChange={e=>filter(e.target.value)}>{['All','Completed','Waiting','Skipped','Failed','Canceled'].map(x=><option key={x}>{x}</option>)}</select></div>
 <small>Pakistan time · Last 100 finished runs plus pending tasks. Missing contacts retry after 10, 30 and 60 seconds while the workspace is open. Saved pending runs resume when reopened.</small>
 {!history.length&&<p>No runs in this view.</p>}
 <div className="ruleHistory">{history.map(j=>{
 const active=rules.some(x=>x.id===j.rule.id&&x.enabled)
 return <details key={j.id}>
 <summary>{j.state} · {j.rule.name} · {j.input.name} · {stamp(j.created)}</summary>
 <p>{j.input.trigger} · {j.input.detail} {j.input.amount!==undefined&&' · $'+j.input.amount}</p>
 <b>{j.rule.action}</b>
 {j.attempts.map((a,i)=><p key={i}>{stamp(a.at)} · {a.message}</p>)}
 {j.state==='Waiting'&&<div className="line"><small>{active?'Retry due '+stamp(j.next!):'Retries paused'}</small>
 <button disabled={busy} onClick={()=>commit('Retry canceled',d=>{
 const run=d.runs.find(x=>x.id===j.id)!
 run.state='Canceled';delete run.next
 })}>Cancel retry</button></div>}
 {j.state==='Failed'&&j.attempts.length<10&&<button disabled={!active||busy} onClick={()=>commit('Manual retry · '+j.rule.name,d=>retry(d,j.id,Date.now(),true))}>Retry now</button>}
 </details>})}</div>
 </section>
 </section>
}
