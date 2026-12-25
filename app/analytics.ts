import type {Store} from './core'

type Data = Pick<Store,'orders'|'leads'>
type Orders = Data['orders']
const normalize=(s:string)=>s.trim().toLowerCase()
const cents=(n:number)=>Math.round(n*100)
export const offsetDay=(date:string,n:number)=>new Date(Date.parse(date+'T00:00Z')+n*86400000).toISOString().slice(0,10)

export function totals(orders:Orders){
  let gross=0,refunds=0,returns=0
  for(const o of orders){
    gross+=cents(o.price)
    if(o.returned){refunds+=cents(o.price);returns++}
  }
  const paid=orders.length-returns
  return {gross:gross/100,refunds:refunds/100,net:(gross-refunds)/100,returns,paid,
    average:paid?Math.round((gross-refunds)/paid)/100:0}
}

export function report(data:Data,end:string,days:number,item=''){
  const start=offsetDay(end,1-days),priorStart=offsetDay(start,-days)
  const history=data.orders.filter(o=>!item||o.item===item)
  const orders=history.filter(o=>o.date>=start&&o.date<=end)
  const previous=totals(history.filter(o=>o.date>=priorStart&&o.date<start))
  const daily=Array.from({length:days},(_,i)=>{
    const date=offsetDay(start,i)
    const rows=orders.filter(o=>o.date===date)
    return {date,rows,...totals(rows)}
  })
  const contacts=new Set(data.leads.map(l=>normalize(l.name)).filter(Boolean))
  const buyers=new Map<string,number>()
  for(const o of orders){
    const name=normalize(o.name)
    if(!o.returned&&contacts.has(name))buyers.set(name,(buyers.get(name)??0)+1)
  }
  const current=totals(orders)
  const products=[...new Set(orders.map(o=>o.item))].map(name=>({
    name,...totals(orders.filter(o=>o.item===name))
  })).sort((a,b)=>b.net-a.net)
  return {start,end,orders,previous,daily,products,current,
    priorKnown:history.some(o=>o.date<=priorStart),
    contacts:contacts.size,buyers:buyers.size,repeat:[...buyers.values()].filter(n=>n>1).length,
    conversion:contacts.size?100*buyers.size/contacts.size:null}
}

// A baseline for the next seven full days. Today's partial sales are excluded.
export function forecast(data:Data,today:string,item=''){
  const from=offsetDay(today,-28)
  const history=data.orders.filter(o=>(!item||o.item===item)&&o.date<today)
  const recent=history.filter(o=>o.date>=from)
  const active=new Set(recent.filter(o=>!o.returned).map(o=>o.date)).size
  if(!history.some(o=>o.date<=from)||active<4)return null
  const weeks=Array.from({length:4},(_,i)=>totals(recent.filter(o=>
    o.date>=offsetDay(from,7*i)&&o.date<offsetDay(from,7*(i+1)))).net)
  return {estimate:Math.round(cents(totals(recent).net)/4)/100,weeks,from,active}
}

export function ordersCSV(rows:Orders){
 const quote=(v:string|number)=>'"'+String(v).replace(/^([\s]*[=+@-]|[\t\r\n])/,"'$&").replaceAll('"','""')+'"'
 return ['Date,Customer,Product,USD,Status',...rows.map(o=>[o.date,o.name,o.item,o.price,o.returned?'Returned':'Paid'].map(quote).join(','))].join('\r\n')
}

// Separate read-only examples for exploring charts before building up sales history.
export function exampleData(end:string):Data{
 const leads=Array.from({length:75},(_,i)=>({name:'Example '+(i+1),stage:'New'}))
 const products=['Cloud Cream','Glow Serum','Petal Oil','Silk Cleanser']
 const orders:Orders=[]
 for(let i=0;i<180;i++){
   const count=2+(i*13%7)+(i%7===5?4:0)+Math.floor(i/50)
   for(let j=0;j<count;j++){
     const p=(i+3*j)%4
     orders.push({date:offsetDay(end,i-179),item:products[p],price:[26,32,18,21][p],
       returned:(i+11*j)%17===0,name:leads[(i*7+j*13)%57].name})
   }
 }
 return {leads,orders:orders.reverse()}
}
