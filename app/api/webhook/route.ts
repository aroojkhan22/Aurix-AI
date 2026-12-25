import {createClient} from '@supabase/supabase-js'
import {handleWebhook} from '../../receiver'
import {identity} from '../../server'
function configuration(){
 const {AURIX_WEBHOOK_OWNER:owner,AURIX_WEBHOOK_SECRET:secret,SUPABASE_SECRET_KEY:key,NEXT_PUBLIC_SUPABASE_URL:url}=process.env
 if(!owner||!key||!url||!secret||!/^[a-f0-9]{64}$/i.test(secret))return null
 return {owner,key,url,secret}
}
export async function GET(req:Request){
 const u=await identity(req)
 return Response.json({configured:!!u&&configuration()?.owner===u.id},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 const c=configuration()
 if(!c)return Response.json({result:'not_configured'},{status:503})
 const db=createClient(c.url,c.key,{auth:{persistSession:false,autoRefreshToken:false}})
 return handleWebhook(req,c.secret,{
  async load(){
    const {data,error}=await db.from('aurix_workspaces').select('version,data').eq('owner',c.owner).maybeSingle()
    if(error)throw Error()
    return data
  },
  async save(data,version){
    const res=await db.from('aurix_workspaces').update({data,version:version+1}).eq('owner',c.owner).eq('version',version).select('version').maybeSingle()
    if(res.error)throw Error()
    return !!res.data
  }
 })
}
