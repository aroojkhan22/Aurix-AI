import {useEffect,useState} from 'react'
import {Webhook,RefreshCw} from 'lucide-react'
import {authHeaders} from './access'
import {receive,type Incoming} from './incoming'
import type {Store} from './core'
type Props={w:Store;cloud:boolean;busy:boolean;commit:(s:string,fn:(d:Store)=>unknown)=>Promise<boolean>;inspect:(index:number)=>void;refresh:()=>void}
export function Integrations({w,cloud,busy,commit,inspect,refresh}:Props){
 const [type,kind]=useState<Incoming['type']>('inquiry.created')
 const [id,identify]=useState('form-001'),[name,rename]=useState('Sara Malik')
 const [message,write]=useState('Can you recommend a moisturizer under $30?')
 const [configured,ready]=useState(false),[endpoint,link]=useState('/api/webhook')
 const [view,filter]=useState('All')
 useEffect(()=>{
   link(location.origin+'/api/webhook')
   if(!cloud)return
   let stopped=false
   authHeaders().then(headers=>fetch('/api/webhook',{headers,cache:'no-store'})).then(r=>r.json()).then((v:any)=>{if(!stopped)ready(v.configured===true)}).catch(()=>{})
   return ()=>{stopped=true}
 },[cloud])
 const payload:Incoming={id,type,name,message:type==='inquiry.created'?message:undefined}
 const rows=(w.receipts??[]).filter(x=>view==='All'||x.mode===view)
 return <div className="integrations">
 <div className="halves">
 <section className="box">
 <div className="line"><Webhook/><h3>Incoming webhooks</h3></div>
 <strong>{!configured?'Test mode':w.webhookEnabled?'Receiver enabled':'Receiver paused'}</strong>
 <p>Connect a server-side form or automation to Aurix. A new inquiry enters the inbox, updates Contacts and runs matching rules.</p>
 <code>POST {endpoint}</code>
 {!configured&&<small>Signed deliveries require a configured server and a saved cloud workspace. You can use the local event form below without credentials.</small>}
 {(configured||w.webhookEnabled)&&<button disabled={busy||!cloud} onClick={()=>commit(w.webhookEnabled?'Receiver paused':'Receiver enabled',d=>{d.webhookEnabled=!d.webhookEnabled})}>{w.webhookEnabled?'Pause receiver':'Enable receiver'}</button>}
 <details><summary>Request format</summary>
 <p>Send JSON from a trusted server. Keep the same event ID for retries. Sign the timestamp in Unix seconds, a period and the exact JSON body using HMAC-SHA256.</p>
 <pre>Content-Type: application/json{'\n'}X-Aurix-Timestamp: seconds{'\n'}X-Aurix-Signature: v1=hex_digest</pre>
 <p>Sample body</p><pre>{JSON.stringify(payload,null,2)}</pre>
 </details>
 </section>
 <form className="box" onSubmit={async e=>{
 e.preventDefault()
 if(await commit('Test webhook · '+id,d=>{if(!receive(d,payload,'Test'))throw Error('Duplicate event. Use a new ID for another submission.')}))filter('All')
 }}>
 <h3>Test an event</h3>
 <small>Creates workspace records and runs active rules. No HTTP request is sent to an external app.</small>
 <label>Event type<select value={type} onChange={e=>kind(e.target.value as Incoming['type'])}><option>inquiry.created</option><option>contact.created</option></select></label>
 <label>Event ID<input required maxLength={100} value={id} onChange={e=>identify(e.target.value)}/></label>
 <label>Customer name<input required maxLength={70} value={name} onChange={e=>rename(e.target.value)}/></label>
 {type==='inquiry.created'&&<label>Message<textarea value={message} onChange={e=>write(e.target.value)} required maxLength={1000}/></label>}
 <div className="line"><button className="solid" disabled={busy}>Run test event</button><button type="button" disabled={busy} onClick={()=>identify('form-'+crypto.randomUUID().slice(0,12))}>New ID</button></div>
 </form></div>
 <section className="box">
 <div className="between"><h3>Accepted events · {rows.length}</h3><div className="line">
 <select aria-label="Delivery source" value={view} onChange={e=>filter(e.target.value)}>{['All','Signed','Test'].map(v=><option key={v}>{v}</option>)}</select>
 {cloud&&<button disabled={busy} onClick={refresh}><RefreshCw size={16}/>Refresh workspace</button>}</div></div>
 <small>Only accepted events appear here. Test and signed deliveries have separate ID histories.</small>
 {!rows.length&&<p>No events in this view.</p>}
 {rows.map(r=>{
 const i=r.ticket?w.tickets.findIndex(t=>t.time===r.ticket&&t.name===r.name&&t.trace.includes(r.mode+' webhook · '+r.id)):-1
 return <div className="between row" key={r.mode+r.id}><div><strong>{r.name} · {r.result}</strong><p>{r.type} · {r.mode} · {r.id}</p>
 <small>{new Date(r.received).toLocaleString('en-GB',{timeZone:'Asia/Karachi'})} PKT</small></div>
 <button onClick={()=>inspect(i)}>{i>=0?'Open inquiry':'View contacts'}</button></div>
 })}
 </section></div>
}
