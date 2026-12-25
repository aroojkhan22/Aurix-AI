import {useState} from 'react'
import {money,type Store} from './core'
import {addContact,addTask,businessDay,changeTask,keyOf,queue,type Task} from './crm'
import {display} from './schedule'

type Props={w:Store; busy:boolean; commit:(event:string,fn:(d:Store)=>unknown)=>Promise<boolean>; open:(name:string,page:number,ticket?:number)=>void}
const stages=['New','Qualified','Follow-up','Customer']
export function Contacts({w,busy,commit,open}:Props){
 const [search,filter]=useState(''),[stage,scope]=useState('All stages'),[selected,select]=useState('')
 const [view,tab]=useState('Open')
 const today=businessDay(),tasks=queue(w)
 const visible=w.leads.filter(l=>(stage==='All stages'||stage===l.stage)&&keyOf(l.name).includes(keyOf(search)))
 const person=visible.find(l=>l.name===selected)??visible[0]
 const same=(x:{name:string})=>person&&keyOf(person.name)===keyOf(x.name)
 const orders=w.orders.filter(same),visits=w.appointments.filter(same)
 const list=view==='Completed'?(w.followUps??[]).filter(t=>t.done):view==='Due now'?tasks.filter(t=>t.due<=today):tasks
 function focus(name:string){filter('');scope('All stages');select(name)}
 function row(t:Task){
   const i=w.tickets.findIndex(x=>x.time===t.source&&keyOf(t.name)===keyOf(x.name))
   function act(a:'Done'|'Reopen'|'Snooze'){return commit(a+' · '+t.name+' · '+t.title.slice(0,50),d=>changeTask(d,t.id,a))}
   return <div key={t.id} className="taskrow">
    <div><small>{t.done?'Completed':t.due<today?'Overdue':t.due===today?'Today':'Upcoming'} · {t.due}</small>
    <button className="personLink" onClick={()=>{focus(t.name);document.getElementById('profile')?.scrollIntoView({block:'nearest'})}}>{t.name}</button>
    <div>{t.title}</div></div>
    <div className="line">
     {i>=0&&<button onClick={()=>open(t.name,1,i)}>View inquiry</button>}
     {!t.done&&<button disabled={busy} onClick={()=>act('Snooze')}>Snooze 1 day</button>}
     <button className="solid" disabled={busy} onClick={()=>act(t.done?'Reopen':'Done')}>{t.done?'Reopen':'Done'}</button>
    </div></div>
 }
 return <div className="crm">
 <section className="box">
 <div className="between"><h3>Follow-ups · {tasks.length} open</h3>
 <div className="line">{['Open','Due now','Completed'].map(x=><button key={x} aria-pressed={x===view} className={x===view?'on':''} onClick={()=>tab(x)}>{x}</button>)}</div></div>
 <small>Pakistan time · Review requests from workflows that save contacts appear here. Reminders stay in Aurix.</small>
 {list.length?<div className="taskList">{list.map(row)}</div>:<p>{view==='Open'?'Select a contact below to plan your next conversation.':'No matching follow-ups.'}</p>}
 </section>
 <div className="halves">
 <section className="box">
 <h3>Contacts · {visible.length}</h3>
 <form className="line" onSubmit={async e=>{
   e.preventDefault();const form=e.currentTarget,n=String(new FormData(form).get('person')).trim()
   if(await commit('Added '+n,d=>addContact(d,n))){focus(n);form.reset()}
 }}>
 <input required name="person" maxLength={70} placeholder="Contact name" aria-label="Contact name"/><button disabled={busy}>Add contact</button></form>
 <div className="line"><input type="search" placeholder="Search contacts" aria-label="Search contacts" value={search} onChange={e=>filter(e.target.value)}/>
 <select aria-label="Filter stage" value={stage} onChange={e=>scope(e.target.value)}>{['All stages',...stages].map(x=><option key={x}>{x}</option>)}</select></div>
 {visible.map(l=><button key={l.name} className={'person '+(l===person?'on':'')} onClick={()=>select(l.name)}>{l.name}<span>{l.stage}</span></button>)}
 </section>
 <section className="box" id="profile" key={person?.name}>{person?<>
 <div className="between"><h3>{person.name}</h3><select aria-label="Contact stage" disabled={busy} value={person.stage} onChange={e=>{
 const next=e.target.value;commit(person.name+' · '+next,d=>{d.leads[w.leads.indexOf(person)].stage=next})
 }}>{stages.map(x=><option key={x}>{x}</option>)}</select></div>
 <p>{money(orders.reduce((s,o)=>s+(o.returned?0:o.price),0))} net sales · {visits.length} bookings · {tasks.filter(same).length} open follow-ups</p>
 <div className="line"><button onClick={()=>open(person.name,1)}>New inquiry</button><button onClick={()=>open(person.name,3)}>Book appointment</button></div>
 <form onSubmit={async e=>{
 e.preventDefault();const form=e.currentTarget,data=new FormData(form),due=String(data.get('due'))
 if(await commit('Follow-up · '+person.name+' · '+due,d=>addTask(d,person.name,String(data.get('title')),due))){tab('Open');form.reset()}
 }}>
 <label>Next action<input required maxLength={220} name="title" placeholder="Check in after the product demo"/></label>
 <div className="line"><label>Due date<input required type="date" name="due" min={today} defaultValue={today}/></label><button className="solid" disabled={busy}>Add follow-up</button></div></form>
 <h3>Customer history</h3>
 {w.tickets.map((t,i)=>same(t)&&<button className="history" key={i} onClick={()=>open(person.name,1,i)}>{t.question}</button>)}
 {visits.map(v=><p key={v.slot}>{v.service??'Appointment'} · {display(v.slot)} PKT</p>)}
 {orders.map((o,i)=><p key={i}>{o.date} · {o.item} · {o.returned?'Returned':money(o.price)}</p>)}
 {!orders.length&&!visits.length&&!w.tickets.some(same)&&<small>No inquiries, bookings or orders yet.</small>}
 </>:<p>No matching contacts. Try a different name or stage.</p>}</section>
 </div></div>
}
