import {useState} from 'react'
import {search,type Store} from './core'
import {authHeaders} from './access'
type Doc={name:string;text:string}
type Props={w:Store;owner?:string;busy:boolean;commit:(label:string,fn:(w:Store)=>unknown)=>Promise<boolean>}
async function readPDF(file:File){
 if(!(window as any).aurixPDF)await new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');script.src='/pdf/load.js'
  script.onload=()=>resolve();script.onerror=reject;document.head.appendChild(script)
 })
 const lib=await (window as any).aurixPDF
 const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,stopAtErrors:false})
 try{
  const pdf=await task.promise
  if(pdf.numPages>100)throw Error('Choose a PDF of up to 100 pages.')
  const pages:Doc[]=[]
  let length=0
  for(let i=1;i<=pdf.numPages;i++){
   const page=await pdf.getPage(i),content=await page.getTextContent()
   let text=content.items.map((x:any)=>x.str+(x.hasEOL?'\n':' ')).join('').trim()
   const links=(await page.getAnnotations()).map((a:any)=>a.url).filter((s:string)=>/^https?:\/\//i.test(s))
   if(links.length)text+='\n'+[...new Set(links)].join('\n')
   length+=text.length
   if(length>150000)throw Error('Split the PDF into sections of up to 150,000 characters.')
   if(text.trim())pages.push({name:file.name.slice(0,85)+' · Page '+i,text})
   page.cleanup()
  }
  if(!pages.length)throw Error('No selectable text found. Run OCR before importing scanned pages.')
  return pages
 }finally{await task.destroy()}
}
export function Knowledge({w,busy,commit,owner}:Props){
 const [name,title]=useState(''),[text,write]=useState(''),[docs,prepare]=useState<Doc[]>([])
 const [q,ask]=useState(''),[msg,note]=useState(''),[loading,wait]=useState(false)
 const [source,select]=useState<Doc>(),[answer,set]=useState(''),[model,useAI]=useState(false)
 const [hits,show]=useState<ReturnType<typeof search>>([])
 async function load(file:File){
  note('');prepare([]);title('');write('');wait(true)
  try{
   if(file.size>12*1024*1024)throw Error('Choose a file under 12 MB.')
   if(/\.pdf$/i.test(file.name))prepare(await readPDF(file))
   else if(/\.(txt|csv|md)$/i.test(file.name)&&file.size<=150000){title(file.name);write(await file.text())}
   else throw Error('Use a PDF or a text file under 150 KB.')
  }catch(e){note((e as Error).message||'Unable to read this file.')}finally{wait(false)}
 }
 async function query(){
  const found=search(q,w.docs).filter(h=>h.score>=.13).slice(0,4)
  show(found);select(undefined);set('')
  if(!found.length)return set('No matching passage. Try a term from the document.')
  if(!model)return
  wait(true)
  try{
   const res=await fetch('/api/agent',{method:'POST',headers:{'Content-Type':'application/json','x-aurix':'1','x-aurix-owner':owner??'',...await authHeaders()},body:JSON.stringify({mode:'knowledge',text:JSON.stringify({question:q,sources:found.map((x,i)=>({id:i+1,passage:x.body}))})}),signal:AbortSignal.timeout(26000)})
   const data=await res.json() as {result?:string}
   if(!data.result||!res.ok)throw Error()
   set('Model draft · Check against the excerpts below.\n'+data.result)
  }catch{set('Model unavailable. Showing local source matches.')}finally{wait(false)}
 }
 return <div className="halves hub">
 <section className="box">
 <h3>Source library</h3>
 <small>Import selectable text from a PDF, TXT, CSV or Markdown file. Indexed text becomes available to your workspace and support workflow.</small>
 <input disabled={loading||busy} aria-label="Choose document" type="file" accept=".pdf,.txt,.md,.csv" onChange={e=>{const f=e.target.files?.[0];if(f)void load(f);e.target.value=''}}/>
 {docs.length?<><b>{docs.length} pages with text · {docs[0].name}</b><details><summary>Preview first passage</summary><p>{docs[0].text.slice(0,450)}</p></details><button onClick={()=>prepare([])}>Clear selection</button></>:<>
 <input placeholder="Document title" maxLength={100} value={name} onChange={e=>title(e.target.value)}/>
 <textarea placeholder="Paste policy or product notes" value={text} maxLength={150000} onChange={e=>write(e.target.value)}/></>}
 <button className="solid" disabled={loading||busy||(!docs.length&&(!name.trim()||!text.trim()))} onClick={async()=>{
 const add=docs.length?docs:[{name:name.trim(),text:text.trim()}]
 if(await commit('Indexed '+add[0].name,d=>{
 if(add.some(x=>d.docs.some(y=>x.name===y.name)))throw Error('This title already exists. Rename or remove it first.')
 d.docs.unshift(...add)
 })){title('');write('');prepare([]);note('Source indexed');show([]);set('')}
 }}>Index source</button>
 <small role="status">{loading?'Working…':msg}</small>
 <div className="libraryRows">{w.docs.map(d=><details key={d.name}><summary>{d.name}</summary>
 <p>{d.text}</p><button disabled={busy||loading} onClick={async()=>{
 if(confirm('Remove this source from search? Previous inquiry excerpts will remain.')&&await commit('Removed '+d.name,w=>{w.docs=w.docs.filter(x=>x.name!==d.name)})){show([]);set('');select(undefined)}
 }}>Remove source</button></details>)}</div>
 </section>
 <section className="box"><h3>Ask your documents</h3>
 <form onSubmit={e=>{e.preventDefault();void query()}}>
 <input value={q} maxLength={500} required disabled={loading} placeholder="Ask about a policy or product" onChange={e=>{ask(e.target.value);show([]);set('');select(undefined)}}/>
 <label className="assist"><input type="checkbox" checked={model} onChange={e=>useAI(e.target.checked)}/>Send this question and matching passages to the configured AI model</label>
 <button className="solid" disabled={loading||!q.trim()}>Search sources</button></form>
 <small>Local search uses text similarity. Open a citation to see the full source text.</small>
 {answer&&<p role="status">{answer}</p>}
 {hits.map((x,i)=><div key={i}><button className="citation" onClick={()=>select(w.docs.find(d=>d.name===x.title))}>[{i+1}] {x.title} · Part {x.part}</button><p>{x.body}</p></div>)}
 {source&&<dialog ref={d=>{if(d&&!d.open)d.showModal()}} onClose={()=>select(undefined)}><button onClick={()=>select(undefined)}>Close source</button><h3>{source.name}</h3><p>{source.text}</p></dialog>}
 </section></div>
}
