"use client";
import {useRef,useState,useEffect} from "react";
import {client} from "./access";
import type {Account} from "./team";

export function Profile({account,saved}:{account:Account;saved:(name:string)=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [value,setValue]=useState(account.displayName);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{
   if(!account.displayName && !dialog.current?.open)dialog.current?.showModal();
 },[account.displayName]);
 const name=value.trim().replace(/\s+/g," ");
 const label=account.displayName||account.email||"My profile";
 const initials=label.split(" ").slice(0,2).map(word=>Array.from(word)[0]).join("").toUpperCase();
 async function save(){
   if(!client||busy||!name)return;
   setBusy(true);setError("");
   try{
     const {data}=await client.auth.getSession();
     if(data.session?.user.id!==account.owner)throw Error();
     const result=await client.auth.updateUser({data:{aurix_display_name:name}});
     if(result.error||result.data.user?.id!==account.owner||result.data.user.user_metadata.aurix_display_name!==name)throw Error();
     saved(name);
     dialog.current?.close();
   }catch{
     setError("Your name could not be saved. Check your connection or sign in again.");
   }finally{setBusy(false)}
 }
 return <>
   <button className="profileChip" title="Edit profile" aria-label={"Edit profile, "+label} onClick={()=>{setValue(account.displayName);setError("");dialog.current?.showModal()}}>
    <span className="profileAvatar">{initials}</span><b dir="auto">{label}</b><small>Edit</small>
   </button>
   <dialog className="profileDialog" ref={dialog} aria-labelledby="profileTitle" onCancel={e=>{if(busy)e.preventDefault()}}>
    <form onSubmit={e=>{e.preventDefault();void save()}}>
     <label>YOUR ACCOUNT</label>
     <h2 id="profileTitle">{account.displayName?"Edit profile":"Welcome to Aurix"}</h2>
     <small>{account.email}</small>
     <label htmlFor="profileName">What should we call you?</label>
     <input id="profileName" dir="auto" autoFocus autoComplete="name" placeholder="Your display name" value={value} maxLength={48} required disabled={busy} onChange={e=>setValue(e.target.value)}/>
     <small>This name appears on your dashboard across workspaces.</small>
     {error&&<p role="alert">{error}</p>}
     <button className="solid" disabled={!name||busy}>{busy?"Saving…":account.displayName?"Save changes":"Save and continue"}</button>
     <button type="button" disabled={busy} onClick={()=>dialog.current?.close()}>{account.displayName?"Cancel":"Maybe later"}</button>
    </form>
   </dialog>
 </>
}
