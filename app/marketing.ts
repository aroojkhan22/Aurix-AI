import type {Store,Product} from './core'

export const segments=['All contacts','New','Qualified','Follow-up','Customer','Past buyers','Open follow-ups']
export const goals=['Product spotlight','Book a demo','Reconnect']
export const channels=['Email','Instagram','SMS']
export type Campaign={
 title:string;body:string;channel:string;state:string;date:string
 product?:string;goal?:string;audience?:string;price?:number;available?:boolean
 at?:string;size?:number
}
export const localTime=(ms=Date.now())=>new Date(ms+18000000).toISOString().slice(0,16)
const key=(s:string)=>s.trim().toLowerCase()
export function members(w:Store,segment:string,product:string){
 const buyers=new Set(w.orders.filter(o=>o.item===product&&!o.returned).map(o=>key(o.name)))
 const pending=new Set((w.followUps??[]).filter(t=>!t.done).map(t=>key(t.name)))
 const seen=new Set<string>()
 return w.leads.filter(l=>{
   const name=key(l.name)
   if(!name||seen.has(name))return false
   const match=segment==='All contacts'||segment===l.stage||
    (segment==='Past buyers'&&buyers.has(name))||(segment==='Open follow-ups'&&pending.has(name))
   if(match)seen.add(name)
   return match
 })
}
export function composeCopy(store:string,p:Product,channel:string,goal:string,segment:string){
 const label=p.name+' ($'+p.price.toFixed(2)+')'
 const intro=goal==='Reconnect'?'Still interested in '+label+'?':goal==='Book a demo'?'Want a closer look at '+label+'?':'Discover '+label+'.'
 const cta=p.stock<=0?'Ask us about restocking.':goal==='Book a demo'?'Reply with a time for a demo.':'Reply for product details.'
 const hello=segment==='Past buyers'?'Thanks for choosing '+p.name+'. ':segment==='Customer'?'Thanks for shopping with us. ':''
 if(channel==='SMS')return store+' — '+intro+' '+cta
 if(channel==='Instagram')return intro+'\n\n'+cta.replace('Reply','DM us')+'\n\n— '+store
 return 'Subject: '+intro+'\n\nHello,\n\n'+hello+intro+' '+cta+'\n\n'+store
}
export function savePlan(w:Store,plan:Campaign,index:number){
 const p=w.catalog.find(x=>x.name===plan.product)
 if(!p||!plan.title.trim()||!plan.body.trim()||plan.body.length>3000||!segments.includes(plan.audience??'')||
   !goals.includes(plan.goal??'')||!channels.includes(plan.channel))throw Error('Check the campaign details and copy.')
 const draft:Campaign={title:plan.title.trim(),product:p.name,body:plan.body.trim(),channel:plan.channel,
   audience:plan.audience,goal:plan.goal,date:localTime().slice(0,10),state:'Draft',price:p.price,available:p.stock>0}
 if(index===-1)w.drafts.unshift(draft)
 else if(w.drafts[index]?.state==='Draft')w.drafts[index]=draft
 else throw Error('Reopen this campaign before editing.')
}
export function changed(w:Store,c:Campaign){
 const p=w.catalog.find(x=>x.name===(c.product??c.title))
 return !p||c.price!==p.price||c.available!==(p.stock>0)
}
export function status(w:Store,c:Campaign,now=localTime()){
 if(c.state==='Completed'||c.state==='Draft')return c.state
 if(changed(w,c))return 'Check product'
 if(c.state==='Scheduled'&&c.at&&c.at<=now)return 'Due now'
 return c.state
}
export function updatePlan(w:Store,index:number,action:string,at='',now=localTime()){
 const c=w.drafts[index]
 if(!c)throw Error('Campaign unavailable.')
 if(action==='Reopen'){
   c.state='Draft';delete c.at;delete c.size;return
 }
 if(changed(w,c))throw Error('Review stock and price, then edit and save a fresh draft.')
 const count=members(w,c.audience??'All contacts',c.product??c.title).length
 if(action==='Approve'&&c.state==='Draft'){c.state='Approved';return}
 if(action==='Schedule'&&['Approved','Scheduled'].includes(c.state)){
   if(!count)throw Error('Choose a segment with at least one contact.')
   const time=Date.parse(at+'+05:00')
   if(!Number.isFinite(time)||localTime(time)!==at||at<=now)throw Error('Choose a future time in Pakistan.')
   c.at=at;c.size=count;c.state='Scheduled';return
 }
 if(action==='Complete'&&status(w,c,now)==='Due now'){c.state='Completed';return}
 throw Error('Check the approval status and schedule.')
}
