import type {Store} from './core'
export type Visit = {name:string; slot:string; id?:string; minutes?:number; service?:string; revision?:number}
export const services = {'Consultation':30,'Product demo':60,'Follow-up':15}
export type Service = keyof typeof services
const minute=60000
export const dayPK=(ms=Date.now())=>new Date(ms+300*minute).toISOString().slice(0,10)
const start=(slot:string)=>Date.parse(slot+'+05:00')
const add=(day:string,n:number)=>dayPK(start(day+'T00:00')+n*1440*minute)
export const display=(slot:string)=>new Date(start(slot)).toLocaleString('en-US',{timeZone:'Asia/Karachi',weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const clock=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
export function openings(visits:Visit[],day:string,minutes:number,now=Date.now()){
  if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(start(day+'T00:00'))||add(day,0)!==day||day<dayPK(now)||day>add(dayPK(now),90)||[0,6].includes(new Date(day+'T00:00Z').getUTCDay())) return []
  const times:string[]=[]
  for(let n=540;n+minutes<=1020;n+=30){
    const slot=day+'T'+clock(n), t=start(slot)
    if(t>now && !visits.some(v=>start(v.slot)<t+minutes*minute && start(v.slot)+(v.minutes??30)*minute>t)) times.push(slot)
  }
  return times
}
export function suggest(request:string,visits:Visit[],service:Service,now=Date.now()){
  const words='zero one two three four five six seven eight nine ten eleven twelve'.split(' ')
  const q=request.toLowerCase().replace(/([ap])\.m\.?/g,'$1m')
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?=\s*(?:thirty|am|pm)\b)/g,w=>String(words.indexOf(w)))
    .replace(/(\d) thirty\b/g,'$1:30')
  const kind:Service=/demo/.test(q)?'Product demo':/follow[ -]?up/.test(q)?'Follow-up':/consult/.test(q)?'Consultation':service
  const today=dayPK(now)
  const weekday=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'].findIndex(d=>q.includes(d))
  const explicit=q.match(/\b\d{4}-\d\d-\d\d\b/)?.[0]
  const day=explicit??add(today,weekday>=0?((weekday-new Date(today+'T00:00Z').getUTCDay()+7)%7||7):q.includes('tomorrow')?1:0)
  if(!Number.isFinite(start(day+'T00:00'))||add(day,0)!==day||day<today||day>add(today,90))throw Error('Choose a valid date in the next 90 days.')
  const m=q.match(/\b(\d{1,2})(?::(\d\d))?\s*(am|pm)\b/)??q.match(/\b(\d{1,2}):(\d\d)\b/)
  if(!m&&/\bat\s+(?:\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)/.test(q))throw Error('Include am or pm, or choose a time below.')
  const hour=m?Number(m[1]):0
  if(m && (hour>23||Number(m[2])>=60||(m[3]&&(hour<1||hour>12))))throw Error('Try a time like 2:30 pm.')
  const target=m?clock((m[3]?hour%12+(m[3]==='pm'?12:0):hour)*60+Number(m[2]||0)):q.includes('afternoon')?'13:00':q.includes('noon')?'12:00':'09:00'
  for(let i=0;i<=90 && add(day,i)<=add(today,90);i++){
    const times=openings(visits,add(day,i),services[kind],now)
    const slot=times.find(s=>s.slice(11)>=target)??(i?times[0]:undefined)
    if(slot)return {slot,kind,alternative:i>0||slot.slice(11)!==target}
  }
  throw Error('No openings in the next 90 days.')
}
export function reserve(w:Store,name:string,slot:string,kind:Service,old?:Visit,now=Date.now()){
  name=name.trim()
  if(!name||!w.agents[2].enabled||!Object.hasOwn(services,kind))throw Error('Check the customer name and enable Luna.')
  const idx=old?w.appointments.findIndex(a=>a.slot===old.slot&&a.name===old.name&&a.id===old.id):-1
  if(old&&idx<0)throw Error('Booking changed. Select it again.')
  const minutes=services[kind]
  if(!openings(w.appointments.filter((_,i)=>i!==idx),slot.slice(0,10),minutes,now).includes(slot))throw Error('Time unavailable. Select another slot.')
  const visit={name,slot,minutes,service:kind,id:old?.id??crypto.randomUUID(),revision:old?(old.revision??0)+1:0}
  if(idx<0)w.appointments.push(visit)
  else w.appointments[idx]=visit
  if(!w.leads.some(l=>l.name.toLowerCase()===name.toLowerCase()))w.leads.unshift({name,stage:'New'})
  return visit
}
export function calendar(v:Visit){
  const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  const t=start(v.slot)
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Aurix//Desk//EN','BEGIN:VEVENT',
    'UID:'+(v.id??stamp(t))+'@aurix.local','SEQUENCE:'+(v.revision??0),'DTSTAMP:'+stamp(Date.now()),
    'DTSTART:'+stamp(t),'DTEND:'+stamp(t+(v.minutes??30)*minute),
    'SUMMARY:Aurix '+(v.service??'Follow-up').replace(/[\r\n,;\\]/g,' '),'END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
