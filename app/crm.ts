import type { Store, Ticket } from './core'

export type Task = {
  id:string; name:string; title:string; due:string; done?:string; source?:string
}
export const keyOf=(name:string)=>name.trim().toLowerCase()
export const businessDay=(ms=Date.now())=>new Date(ms+5*3600000).toISOString().slice(0,10)
export function shift(day:string,n:number){
  return new Date(Date.parse(day+'T00:00Z')+n*86400000).toISOString().slice(0,10)
}
export function addContact(w:Store,name:string){
  name=name.trim()
  if(!name||name.length>70)throw Error('Enter a contact name.')
  if(w.leads.some(l=>keyOf(l.name)===keyOf(name)))throw Error('Contact already exists.')
  w.leads.push({name,stage:'New'})
}
export function addTask(w:Store,name:string,title:string,due:string,source?:string){
  const contact=w.leads.find(l=>keyOf(l.name)===keyOf(name))
  if(!contact||!title.trim()||title.trim().length>1200)throw Error('Choose a contact and enter a follow-up.')
  if(!/^\d{4}-\d\d-\d\d$/.test(due)||!Number.isFinite(Date.parse(due))||shift(due,0)!==due)throw Error('Choose a valid date.')
  const list=w.followUps??=[]
  if(list.some(t=>!t.done&&keyOf(t.name)===keyOf(name)&&keyOf(t.title)===keyOf(title)))throw Error('This follow-up is already open.')
  list.unshift({id:crypto.randomUUID(),name:contact.name,title:title.trim(),due,source})
}
export function recordInquiry(w:Store,t:Ticket){
  if(t.review&&t.contactSaved){
    const title='Review inquiry · '+t.question
    const found=w.followUps?.find(f=>!f.done&&keyOf(f.name)===keyOf(t.name)&&keyOf(f.title)===keyOf(title))
    if(!found)addTask(w,t.name,title,businessDay(),t.time)
    t.trace.push(found?'Existing follow-up in Contacts':'Follow-up added to Contacts')
  }
  w.tickets.unshift(t)
}
export function changeTask(w:Store,id:string,action:'Done'|'Reopen'|'Snooze'){
  const t=w.followUps?.find(f=>f.id===id)
  if(!t)throw Error('Follow-up unavailable.')
  if(action==='Done')t.done=new Date().toISOString()
  if(action==='Reopen'){
    if(w.followUps.some(f=>!f.done&&keyOf(f.name)===keyOf(t.name)&&keyOf(f.title)===keyOf(t.title)))throw Error('A matching follow-up is already open.')
    delete t.done
  }
  if(action==='Snooze'&&!t.done)t.due=shift(t.due>businessDay()?t.due:businessDay(),1)
}
export function queue(w:Store){
  return (w.followUps??[]).filter(t=>!t.done).sort((a,b)=>a.due.localeCompare(b.due))
}
