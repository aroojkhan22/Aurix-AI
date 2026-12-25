import {useEffect,useState} from 'react'
import {client} from './access'
export type Account={owner:string;workspace:string;role:string;email:string;displayName:string}
type Member={owner:string;member:string;role:string}
export function Team({user,saved}:{user:Account|null;saved:boolean}){
 const [rows,show]=useState<Member[]>([]),[msg,note]=useState(''),[busy,lock]=useState(false)
 const uid=user?.owner
 async function read(){
  if(!client||!uid)return
  const {data,error}=await client.from('aurix_members').select('owner,member,role')
  if(error)note('Unable to load memberships.');else show(data??[])
 }
 useEffect(()=>{void read()},[uid])
 if(!user||!client)return <section className="box">Sign in to manage a cloud team.</section>
 async function update(member:string,role:string,create=false){
  if(!client||!uid||member.trim()===uid)return note('Use a different account ID.')
  lock(true)
  try{
   const table=client.from('aurix_members')
   const q=create?table.insert({owner:uid,member:member.trim(),role}):role?table.update({role}).eq('owner',uid).eq('member',member):table.delete().eq('owner',uid).eq('member',member)
   const result=await q.select('member').single()
   if(result.error)note('Check the account ID and existing memberships.')
   else {note(role?'Access saved.':'Access revoked.');await read()}
  }finally{lock(false)}
 }
 function switchTo(id:string){
   if(id===uid)sessionStorage.removeItem('aurix-team');else sessionStorage.setItem('aurix-team',id)
   location.assign('/?signedin=1')
 }
 return <section className="box team">
 <h3>Team access · {user.role}</h3>
 <small>Your account ID</small><code>{uid}</code>
 <label>Workspace<select value={user.workspace} onChange={e=>switchTo(e.target.value)}>
 <option value={uid}>My workspace</option>{rows.filter(r=>r.member===uid).map(r=><option key={r.owner} value={r.owner}>{r.owner.slice(0,10)} · {r.role}</option>)}</select></label>
 {user.role==='Owner'&&<>
 <p>Access covers the whole workspace, including documents and contacts. Editors can change records and workflows. Viewers can read and export. Only owners manage membership.</p>
 {!saved?<small>Save a workspace change before adding members.</small>:<form onSubmit={e=>{
 e.preventDefault();const d=new FormData(e.currentTarget);void update(String(d.get('id')),String(d.get('role')),true)
 }}>
 <label>Teammate account ID<input name="id" required maxLength={36} placeholder="UUID from their Settings"/></label>
 <label>Permission<select name="role"><option>Viewer</option><option>Editor</option></select></label>
 <button className="solid" disabled={busy}>Grant access</button></form>}
 {rows.filter(r=>r.owner===uid).map(r=><div key={r.member}><code>{r.member}</code>
 <div className="line"><select aria-label="Change permission" disabled={busy} value={r.role} onChange={e=>update(r.member,e.target.value)}><option>Viewer</option><option>Editor</option></select>
 <button disabled={busy} onClick={()=>update(r.member,'')}>Revoke</button></div></div>)}</>}
 <span role="status">{msg}</span><button onClick={read}>Refresh memberships</button></section>
}
