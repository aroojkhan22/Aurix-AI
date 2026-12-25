import {useState,useEffect} from 'react'
import {money,type Store} from './core'
import {channels,goals,segments,members,composeCopy,localTime,savePlan,updatePlan,changed,status,type Campaign} from './marketing'
import {Sparkles,CalendarDays} from 'lucide-react'

type Props={w:Store;busy:boolean;commit:(text:string,fn:(w:Store)=>unknown)=>Promise<boolean>;enhance:(text:string,write:(v:string)=>void)=>Promise<void>}
export function Studio({w,busy,commit,enhance}:Props){
 const fresh=():Campaign=>({title:'',product:w.catalog[0]?.name,channel:'Email',goal:goals[0],audience:segments[0],state:'Draft',date:'',body:''})
 const [plan,set]=useState(fresh),[editing,edit]=useState(-1),[option,offer]=useState(''),[view,filter]=useState('All')
 const [now,tick]=useState(()=>localTime())
 useEffect(()=>{const id=setInterval(()=>tick(localTime()),15000);return ()=>clearInterval(id)},[])
 const p=w.catalog.find(x=>x.name===plan.product),nova=w.agents[3]
 if(!p)return <section className="box">Add a product in Store to start planning.</section>
 const people=members(w,plan.audience!,p.name)
 function change(values:Partial<Campaign>){offer('');set({...plan,...values})}
 function clear(){edit(-1);set(fresh());offer('')}
 function field(label:string,key:'product'|'goal'|'channel'|'audience',values:string[]){
   return <label>{label}<select value={plan[key]} onChange={e=>change({[key]:e.target.value,body:''})}>{values.map(x=><option key={x}>{x}</option>)}</select></label>
 }
 const list=w.drafts.map((c,i)=>({c,i,state:status(w,c,now)})).filter(x=>view==='All'||view===x.state)
 .sort((a,b)=>(a.c.at??'z').localeCompare(b.c.at??'z'))
 return <div className="studio">
 <div className="halves">
 <section className="box">
 <h3>{editing<0?'Plan a campaign':'Edit draft'}</h3>
 <fieldset disabled={busy}>
 <label>Campaign name<input maxLength={90} placeholder="Weekend product spotlight" value={plan.title} onChange={e=>change({title:e.target.value})}/></label>
 <div className="choices">{field('Product','product',w.catalog.map(x=>x.name))}{field('Goal','goal',goals)}
 {field('Channel','channel',channels)}{field('Audience','audience',segments)}</div>
 <small>Changing the brief clears the current copy. Save your draft first.</small>
 <div className="studioStats"><b>{money(p.price)} · {p.stock} in stock</b>
 <details><summary>{people.length} matching contacts</summary><p>{people.map(x=>x.name).join(' · ')||'Choose another audience to schedule.'}</p></details></div>
 <button disabled={!nova.enabled} onClick={()=>change({body:composeCopy(w.name,p,plan.channel,plan.goal!,plan.audience!)})}><Sparkles size={16}/>{nova.enabled?'Create template':'Nova paused'}</button>
 </fieldset></section>
 <section className="box">
 <h3>Nova · {plan.channel}</h3>
 <fieldset disabled={busy}>
 <label>Campaign copy<textarea value={plan.body} maxLength={3000} placeholder="Use a product template or write your own copy." onChange={e=>change({body:e.target.value})}/></label>
 <small>{plan.body.length} characters · AI rewrite shares the brief and copy with the configured model. Check prices and claims before approval.</small>
 {option&&<div className="studioStats"><b>AI suggestion</b><p>{option}</p><div className="line"><button onClick={()=>change({body:option})}>Use suggestion</button><button onClick={()=>offer('')}>Discard</button></div></div>}
 <div className="line">
 <button disabled={!nova.enabled||!plan.body.trim()} onClick={()=>enhance(JSON.stringify({instructions:nova.instructions,channel:plan.channel,goal:plan.goal,audience:plan.audience,product:p.name,price:money(p.price),available:p.stock>0,copy:plan.body}),offer)}>AI rewrite</button>
 <button className="solid" disabled={!plan.body.trim()||!plan.title.trim()} onClick={async()=>{
 if(await commit('Saved draft · '+plan.title,d=>savePlan(d,plan,editing))){clear();filter('All')}
 }}>{editing<0?'Save draft':'Save changes'}</button>
 {editing!==-1&&<button onClick={clear}>Cancel edit</button>}</div>
 </fieldset></section></div>
 <section className="box">
 <div className="between"><h3><CalendarDays size={19}/> Campaign calendar</h3>
 <select aria-label="Filter campaigns" value={view} onChange={e=>filter(e.target.value)}>{['All','Draft','Approved','Scheduled','Due now','Check product','Completed'].map(s=><option key={s}>{s}</option>)}</select></div>
 <small>Pakistan time · Schedule internal reminders only. No emails, texts or posts are sent. Audience counts reflect CRM matches, not consent.</small>
 {!list.length&&<p>{w.drafts.length?'No campaigns in this view.':'Save a draft to review and schedule it here.'}</p>}
 {list.map(({c,i,state})=>{
 const act=async(action:string,at='')=>{
 if(await commit(action+' · '+c.title,d=>updatePlan(d,i,action,at)))filter('All')
 }
 const count=members(w,c.audience??segments[0],c.product??c.title).length
 return <div className="planCard" key={i+'-'+c.title+'-'+c.state+'-'+c.at}>
 <div className="between"><strong>{c.title}</strong><b>{state}</b></div>
 <small>{c.channel} · {c.product??c.title} · {c.goal??goals[0]} · {c.audience??segments[0]} ({count} now){c.at&&' · '+c.at.replace('T',' ')+' PKT · '+c.size+' when scheduled'}</small>
 <details><summary>Preview copy</summary><p>{c.body}</p></details>
 {changed(w,c)&&state!=='Completed'&&<p>Review product availability and price. Edit the draft and save again before approving.</p>}
 <fieldset disabled={busy||editing!==-1}>
 <div className="line">
 {state==='Draft'?<>
 <button onClick={()=>{edit(i);offer('');set({...fresh(),...c,product:c.product??c.title});document.querySelector('.studio')?.scrollIntoView({block:'start'})}}>Edit</button>
 <button className="solid" disabled={changed(w,c)} onClick={()=>act('Approve')}>Approve</button></>:<button onClick={()=>act('Reopen')}>{c.at&&state!=='Completed'?'Unschedule & reopen':'Reopen'}</button>}
 {state==='Due now'&&<button className="solid" onClick={()=>act('Complete')}>Mark complete</button>}
 {['Approved','Scheduled','Due now'].includes(state)&&<form className="line" onSubmit={e=>{e.preventDefault();act('Schedule',String(new FormData(e.currentTarget).get('at')))}}><input aria-label={'Schedule '+c.title+' in Pakistan time'} type="datetime-local" name="at" required min={now} defaultValue={c.at}/><button className="solid" disabled={!count}>{c.at?'Reschedule':'Schedule'}</button>{!count&&<small>Reopen and select a non-empty audience.</small>}</form>}
 </div></fieldset></div>
 })}
 </section></div>
}
