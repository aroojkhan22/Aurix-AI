import {identity} from '../../server'
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
async function scope(req:Request){
 const u=await identity(req)
 if(!u)return null
 const owner=req.headers.get('x-workspace')||u.id
 if(owner===u.id)return {u,owner,role:'Owner'}
 if(!/^[0-9a-f-]{36}$/.test(owner))return null
 const {data}=await u.db.from('aurix_members').select('role').eq('member',u.id).eq('owner',owner).maybeSingle()
 return data?{u,owner,role:data.role}:null
}
export async function GET(req:Request){
 const ctx=await scope(req)
 if(!ctx)return reply({},401)
 const {u,owner,role}=ctx
 const {data,error}=await u.db.from('aurix_workspaces').select('data,version').eq('owner',owner).maybeSingle()
 return error?reply({},503):reply({owner:u.id,workspace:owner,role,email:u.email,displayName:u.displayName,version:data?.version??0,data:data?.data??null})
}
export async function POST(req:Request){
 const ctx=await scope(req)
 if(!ctx)return reply({},401)
 const {u,owner,role}=ctx
 if(!['Owner','Editor'].includes(role)||req.headers.get('x-aurix')!=='1'||req.headers.get('x-aurix-owner')!==u.id)return reply({},403)
 const {version,data}=(await req.json().catch(()=>null))??{}
 if(!data||!Array.isArray(data.catalog)||!Number.isSafeInteger(version)||version<0||new TextEncoder().encode(JSON.stringify(data)).length>950000)return reply({},400)
 const t=u.db.from('aurix_workspaces'),payload={version:version+1,data}
 const q=version===0?t.insert({...payload,owner}):t.update(payload).eq('owner',owner).eq('version',version)
 const result=await q.select('version').maybeSingle()
 if(result.error)return reply({},result.error.code==='23505'?409:503)
 return result.data?reply(result.data):reply({},409)
}
