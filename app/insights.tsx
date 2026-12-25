import {useState,useEffect,useMemo} from 'react'
import {Download,TrendingUp} from 'lucide-react'
import {type Store,money,today} from './core'
import {exampleData,forecast,offsetDay,ordersCSV,report} from './analytics'

const format=(date:string)=>new Date(date+'T00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const series={net:'Net sales',paid:'Paid orders',returns:'Returns'}
type Metric=keyof typeof series
export function Insights({w}:{w:Store}){
 const [demo,sample]=useState(false),[days,range]=useState(7),[item,choose]=useState('')
 const [end,tick]=useState(today),[metric,measure]=useState<Metric>('net'),[date,select]=useState('')
 useEffect(()=>{const t=setInterval(()=>tick(today()),30000);return ()=>clearInterval(t)},[])
 const data=useMemo(()=>demo?exampleData(end):w,[demo,end,w])
 const result=useMemo(()=>report(data,end,days,item),[data,end,days,item])
 const projection=useMemo(()=>forecast(data,end,item),[data,end,item])
 const {current,previous,daily,products,orders,priorKnown}=result
 const chosen=daily.find(x=>x.date===date)
 const rows=chosen?.rows??orders
 const ceiling=Math.max(1,...daily.map(d=>d[metric]))
 const delta=Math.round((current.net-previous.net)*100)/100
 const percent=(n:number)=>Number(n.toFixed(1))+'%'
 const value=(n:number)=>metric==='net'?money(n):String(n)
 const productNames=[...new Set([...(demo?[]:w.catalog.map(p=>p.name)),...data.orders.map(o=>o.item)])]
 function exportRows(){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([ordersCSV(rows)],{type:'text/csv;charset=utf-8'}))
   a.download='aurix-'+(demo?'example-':'')+(chosen?.date??result.start+'_'+end)+'.csv'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 return <div className="insights">
  <div className="between">
   <div className="line">
    <select aria-label="Data source" value={demo?'example':'workspace'} onChange={e=>{sample(e.target.value==='example');choose('');select('')}}>
     <option value="workspace">Workspace orders</option><option value="example">Example data</option>
    </select>
    <select aria-label="Filter product" value={item} onChange={e=>{choose(e.target.value);select('')}}><option value="">All products</option>{productNames.map(n=><option key={n}>{n}</option>)}</select>
   </div>
   <div className="line">{[7,30,90].map(n=><button key={n} aria-pressed={days===n} className={days===n?'on':''} onClick={()=>{range(n);select('')}}>{n} days</button>)}</div>
  </div>
  {demo&&<strong className="exampleNote">Illustrative data only · Workspace records are unchanged.</strong>}
  <div className="statGrid">
   {[
    ['Net sales',money(current.net),priorKnown?(delta>0?'+':'')+money(delta)+' vs prior '+days+' days':'No full comparison period'],
    ['Paid orders',current.paid,money(current.average)+' average per sale'],
    ['Returns',current.returns,money(current.refunds)+' refunded'],
    ['Contact conversion',result.conversion===null?'—':percent(result.conversion),result.buyers+' of '+result.contacts+' contacts bought']
   ].map(([label,total,detail])=><section className="box" key={label}><small>{label}</small><strong>{total}</strong><small>{detail}</small></section>)}
  </div>
  <section className="box">
   <div className="between"><h3>Daily performance</h3>
   <div className="line">{(Object.keys(series) as Metric[]).map(k=><button key={k} aria-pressed={k===metric} className={metric===k?'on':''} onClick={()=>measure(k)}>{series[k]}</button>)}</div></div>
   <small>{result.start} – {end} · PKT · Select a day to inspect its orders.</small>
   <div className="chartScroll" key={days} ref={node=>{if(node&&!node.dataset.init){node.scrollLeft=node.scrollWidth;node.dataset.init='1'}}}>
    <div className="bars" style={{minWidth:daily.length*(days===7?46:36)}}>
     {daily.map((d,i)=>{
       const label=format(d.date)+' · '+series[metric]+' '+value(d[metric])
       return <button key={d.date} className="columnDay" aria-label={label} title={label} aria-pressed={chosen===d} onClick={()=>select(chosen===d?'':d.date)}>
        <small>{days===7?value(d[metric]):''}</small>
        <span><i style={{height:Math.max(2,d[metric]/ceiling*100)+'%',opacity:d[metric]?1:0.22}}/></span>
        <small>{days===7||i===0||d.date.endsWith('-01')?format(d.date):d.date.slice(-2)}</small>
       </button>
     })}
    </div>
   </div>
   <div className="between" aria-live="polite"><b>{chosen?format(chosen.date)+' · '+money(chosen.net)+' net · '+chosen.paid+' paid · '+chosen.returns+' returned':'All days · '+money(current.gross)+' gross − '+money(current.refunds)+' returns'}</b>
   {chosen&&<button onClick={()=>select('')}>Show all days</button>}</div>
   <div className="between"><strong>Order details · {rows.length}</strong><button disabled={!rows.length} onClick={exportRows}><Download size={16}/>Export orders CSV</button></div>
   {rows.length?<div className="ledger"><table><thead><tr>{['Date','Customer','Product','Amount','Status'].map(t=><th key={t}>{t}</th>)}</tr></thead>
    <tbody>{rows.map((o,i)=><tr key={i}><td>{o.date}</td><td>{o.name}</td><td>{o.item}</td><td>{money(o.price)}</td><td>{o.returned?'Returned':'Paid'}</td></tr>)}</tbody>
   </table></div>:<p>No orders for this selection.</p>}
   <small>Returns reduce sales on the original order date. The export follows the product, period and selected day.</small>
  </section>
  <div className="halves">
   <section className="box"><div className="between"><h3>Sales by product</h3>{item&&<button onClick={()=>{choose('');select('')}}>All products</button>}</div>
   {products.map(x=><button className="rank" key={x.name} onClick={()=>{choose(item?'':x.name);select('')}}>
    <span className="between">{x.name}<b>{money(x.net)}</b></span>
    <span className="bar"><i style={{width:(current.net?x.net/current.net*100:0)+'%'}}/></span>
    <small>{x.paid} paid · {x.returns} returned</small></button>)}
   {!products.length&&<small>No products sold in this period.</small>}
   <h3>Customer activity</h3><div>{result.buyers} buyers · {result.repeat} bought more than once</div>
   <small>Conversion counts distinct current CRM names with a paid order in the selected period, divided by all distinct CRM names. People with the same name count as one.</small>
   </section>
   <section className="box outlook"><div className="line"><TrendingUp size={19}/><h3>Next 7 days</h3></div>
    <small>{format(offsetDay(end,1))} – {format(offsetDay(end,7))} · {item||'All products'}</small>
    {projection?<><strong>{money(projection.estimate)}</strong>
     <small>Estimated net sales · {projection.active} selling days in the last 28 full days</small>
     {projection.weeks.map((n,i)=><div className="between" key={i}>{format(offsetDay(projection.from,7*i))} – {format(offsetDay(projection.from,7*i+6))}<b>{money(n)}</b></div>)}
    </>:<p>More history needed. The first recorded order must be at least 28 days old, with paid sales on four or more days in the last 28 full days.</p>}
    <small>The forecast averages four complete weeks, including zero-sales days. It uses the product filter independently of the chart period. It assumes stable demand and does not account for promotions or stock changes.</small>
   </section>
  </div>
 </div>
}
