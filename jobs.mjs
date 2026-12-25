import {createClient} from '@supabase/supabase-js'
import {dueJobs,retry} from './app/rules.ts'
export function processDue(source,now=Date.now()){
 const work=structuredClone(source)
 const due=dueJobs(work,now)
 if(!due.length)return null
 for(const j of due)retry(work,j.id,now)
 work.events.unshift('Background retries · '+due.length)
 work.events=work.events.slice(0,100)
 return work
}
if(import.meta.main){
 const {NEXT_PUBLIC_SUPABASE_URL:url,SUPABASE_SECRET_KEY:key,AURIX_WORKER_OWNERS:owners}=process.env
 const allowed=owners?.split(',').map(v=>v.trim()).filter(Boolean)
 if(!url||!key||!allowed?.length)throw Error('Configure the worker server and workspace allowlist.')
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
 do{
  for(const owner of allowed)try{
   const {data:row,error}=await db.from('aurix_workspaces').select('data,version').eq('owner',owner).maybeSingle()
   if(error)throw error
   if(!row)continue
   const data=processDue(row.data)
   if(!data)continue
   const saved=await db.from('aurix_workspaces').update({data,version:row.version+1}).eq('owner',owner).eq('version',row.version).select('version').maybeSingle()
   if(saved.error)throw saved.error
   console.log(saved.data?'Updated pending jobs':'Version changed, retrying next cycle')
  }catch{console.error('Worker could not process a workspace. Check database access.')}
  if(process.argv.includes('--once'))break
  await new Promise(r=>setTimeout(r,15000))
 }while(true)
}
