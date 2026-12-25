import {useEffect,useState,useRef} from 'react'
import {CalendarDays,Mic,Volume2} from 'lucide-react'
import type { Store } from './core'
import {calendar,dayPK,display,openings,reserve,services,suggest,type Visit,type Service} from './schedule'

type Props={
 w:Store;busy:boolean;name:string;rename:(s:string)=>void
 speak:(s:string)=>void;inbox:(s:string)=>void
 commit:(msg:string,fn:(w:Store)=>unknown)=>Promise<boolean>
}
export default function Desk({w,busy,name,rename,speak,inbox,commit}:Props){
 const [request,write]=useState('Book a product demo tomorrow at 2 pm')
 const [kind,choose]=useState<Service>('Product demo')
 const [date,day]=useState(()=>suggest('',[],kind).slot.slice(0,10))
 const [slot,pick]=useState(''),[old,edit]=useState<Visit>(),[cancel,ask]=useState<Visit>()
 const [status,tell]=useState(''),[listening,listen]=useState(false)
 const mic=useRef<any>(null)
 useEffect(()=>()=>{const rec=mic.current;mic.current=null;rec?.abort();window.speechSynthesis?.cancel()},[])
 const enabled=w.agents[2].enabled
 const other=w.appointments.filter(v=>v!==old)
 const times=openings(other,date,services[kind])
 const preview=slot?kind+' for '+name.trim()+' · '+display(slot)+' PKT · '+services[kind]+' min':''
 function reset(){pick('');tell('');ask(undefined)}
 function find(text:string){
   reset()
   try{
     const match=suggest(text,other,kind)
     choose(match.kind);day(match.slot.slice(0,10));pick(match.slot)
     tell((match.alternative?'Alternative opening. ':'Suggested time. ')+'Check the date and time before confirming.')
   }catch(e){tell((e as Error).message)}
 }
 function dictate(){
   if(mic.current){mic.current.stop();return}
   const Rec=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition
   reset()
   const fail=()=>{listen(false);mic.current=null;tell('Voice unavailable. Type the request and select Find a time.')}
   if(!Rec)return fail()
   try{
    const rec=mic.current=new Rec()
    rec.lang='en-US'
    rec.onresult=(e:any)=>{if(mic.current===rec){const text=e.results[0][0].transcript;write(text);find(text)}}
    rec.onerror=()=>{if(mic.current===rec)fail()}
    rec.onend=()=>{if(mic.current===rec){listen(false);mic.current=null}}
    window.speechSynthesis?.cancel();rec.start();listen(true)
   }catch{fail()}
 }
 async function book(){
   if(await commit((old?'Rescheduled ':'Booked ')+preview,d=>reserve(d,name,slot,kind,old))){
    reset();edit(undefined);tell('Confirmed · '+preview)
   }
 }
 return <div className="desk">
 <div className="halves">
 <section className="box">
 <h3>Luna · Reception</h3>
 <p>Speak or type a request. Luna suggests a time and waits for confirmation.</p>
 {!enabled&&<p role="alert">Enable Luna in Agents to accept bookings.</p>}
 <label>Customer name<input value={name} disabled={!!old||busy} maxLength={70} onChange={e=>{rename(e.target.value);tell('')}}/></label>
 <label>Request<textarea maxLength={1000} disabled={listening} value={request} onChange={e=>{write(e.target.value);reset()}}/></label>
 <div className="line"><button disabled={!enabled||busy} onClick={dictate}><Mic size={16}/>{listening?'Stop listening':'Dictate in English'}</button>
 <button className="solid" disabled={!enabled||busy||listening||!request.trim()} onClick={()=>find(request)}>Find a time</button></div>
 <small>Try “Friday at 11 am” or “tomorrow afternoon”. Voice may use your browser provider. Suggestions use date and time rules.</small>
 {!old&&<button disabled={listening||!request.trim()} onClick={()=>inbox(request)}>Use as a sales or support inquiry →</button>}
 </section>
 <section className="box">
 <h3>{old?'Reschedule · '+display(old.slot):'Available times'}</h3>
 <small>Mon–Fri · 9 am–5 pm · Pakistan time (UTC+5) · 90 days ahead</small>
 <div className="line"><label>Service<select value={kind} onChange={e=>{choose(e.target.value as Service);reset()}}>{Object.entries(services).map(([k,v])=><option key={k} value={k}>{k} · {v} min</option>)}</select></label>
 <label>Date<input type="date" value={date} min={dayPK()} max={dayPK(Date.now()+90*86400000)} onChange={e=>{day(e.target.value);reset()}}/></label></div>
 <div className="slotGrid">{times.map(t=><button key={t} aria-pressed={slot===t} className={t===slot?'on':''} onClick={()=>{reset();pick(t)}}>{t.slice(11)}</button>)}</div>
 {!times.length&&<button onClick={()=>find(date)}>Find next opening</button>}
 <div role="status">{status&&<p>{status}</p>}{preview&&<strong>{preview}</strong>}</div>
 <div className="line">
 <button className="solid" disabled={!enabled||busy||listening||!name.trim()||!times.includes(slot)} onClick={book}><CalendarDays size={17}/>{old?'Confirm change':'Confirm booking'}</button>
 {(preview||status.startsWith('Confirmed'))&&<button disabled={listening} onClick={()=>speak(preview||status)}><Volume2 size={17}/>Read aloud</button>}
 {old&&<button onClick={()=>{reset();edit(undefined)}}>Keep original</button>}
 </div></section></div>
 <section className="box"><h3>Agenda · {w.appointments.length}</h3>
 <small>Workspace bookings only. Calendar downloads are snapshots. Changes do not sync or notify customers.</small>
 {!w.appointments.length&&<p>Confirmed bookings will appear here.</p>}
 {[...w.appointments].sort((a,b)=>a.slot.localeCompare(b.slot)).map(v=>
 <div className="row" key={v.id??v.slot}><div><strong>{v.name} · {v.service??'Follow-up'}</strong><p>{display(v.slot)} PKT · {v.minutes??30} min</p></div>
 <div className="line">{cancel===v?<>
 <button disabled={busy} onClick={async()=>{if(await commit('Canceled '+v.name+' · '+display(v.slot),d=>{d.appointments.splice(w.appointments.indexOf(v),1)}))reset()}}>Confirm cancellation</button>
 <button onClick={()=>ask(undefined)}>Keep booking</button></>:<>
 <a download="Aurix.ics" href={'data:text/calendar;charset=utf-8,'+encodeURIComponent(calendar(v))}>Calendar ↓</a>
 <button disabled={busy||!!old||!enabled||listening} onClick={()=>{reset();edit(v);rename(v.name);choose((v.service??'Consultation') as Service);day(v.slot.slice(0,10));write('');document.querySelector('.desk')?.scrollIntoView()}}>Reschedule</button>
 <button disabled={busy||!!old||listening} onClick={()=>ask(v)}>Cancel</button></>}</div></div>)}
 </section></div>
}
