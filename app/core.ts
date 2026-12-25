export type Product = {
  name: string;
  price: number;
  stock: number;
  tags: string;
};
export const money = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
export type Ticket = {
  contactSaved?: boolean;
  name: string;
  question: string;
  answer: string;
  item: string;
  trace: string[];
  sources?: Source[]; review?:boolean; engine?:string; rating?:"Useful"|"Needs work";
  time: string;
};
export const today = () => new Date(Date.now()+5*3600000).toISOString().slice(0, 10);
export const steps = [
  "Match product",
  "Search knowledge",
  "Draft reply",
  "Save lead",
];
export function seed() {
  return {
    name: "LumiGlow",
    catalog: [
      {
        name: "Cloud Barrier Cream",
        price: 26,
        stock: 17,
        tags: "dry skin hydrating moisturizer daily barrier cream fragrance free",
      },
      {
        name: "Dewdrop Serum",
        price: 32,
        stock: 8,
        tags: "serum hydrating glow hyaluronic",
      },
      {
        name: "Silk Gel Cleanser",
        price: 19,
        stock: 5,
        tags: "cleanser oily skin wash foam gel",
      },
      {
        name: "Solar Veil SPF 50",
        price: 28,
        stock: 13,
        tags: "sunscreen spf solar daily sun",
      },
      {
        name: "Petal Lip Oil",
        price: 15,
        stock: 22,
        tags: "lip tint gloss oil pink",
      },
    ],
    agents: [
      ["Atlas", "Sales", "Match requests to products within budget."],
      ["Zara", "Support", "Find answers in approved store documents."],
      ["Luna", "Reception", "Capture inquiries and appointment requests."],
      ["Nova", "Marketing", "Prepare campaigns for human review."],
    ].map(([name, role, instructions]) => ({
      name,
      role,
      instructions,
      enabled: true,
    })),
    docs: [
      {
        name: "Delivery policy",
        text: "Standard shipping takes 3–5 business days. Delivery is free on orders over $50.",
      },
      {
        name: "Return policy",
        text: "Unopened items can be returned within 14 days of delivery with proof of purchase.",
      },
    ],
    leads: [
      { name: "Noor Ali", stage: "Customer" },
      { name: "Mia Chen", stage: "New" },
    ],
    orders: [
      {
        name: "Noor Ali",
        item: "Dewdrop Serum",
        price: 32,
        date: today(),
        returned: false,
      },
    ],
    tickets: [] as Ticket[],
    followUps: [] as import("./crm").Task[],
    appointments: [] as import("./schedule").Visit[],
    drafts: [] as import("./marketing").Campaign[],
    receipts: [] as import("./incoming").Receipt[],
    webhookEnabled: false,
    rules: [] as import("./rules").Rule[],
    runs: [] as import("./rules").Execution[],
    events: ["Opened LumiGlow sample store"],
    flow: [...steps],
    route: "All inquiries",
    active: true,
  };
}
export type Store = ReturnType<typeof seed>;

export type Source={kind:"Catalog"|"Knowledge",title:string,body:string,part:number,score:number}
const aliases:Record<string,string>={delivery:"shipping",deliver:"shipping",deliveries:"shipping",shipped:"shipping",ship:"shipping",arrive:"shipping",arrival:"shipping",dispatch:"shipping",postage:"shipping",returns:"return",returning:"return",returned:"return",refund:"return",refunds:"return",moisturiser:"moisturizer",spf:"sunscreen",lipstick:"lip",cleansing:"cleanser",hydration:"hydrating",shipping:"shipping",warranties:"warranty",fees:"fee",payments:"payment",days:"day"}
const stop=new Set("is the an to and or do does any what how where can when why you it this that of my your its me i want from have under within about please need for with looking like would recommend tell which policy policies cost price are there long much take takes also order orders product products on in as at by if from my we us there available am looking best just get up suggest find buy maximum below less than max".split(" "))
function words(t:string){
 return Array.from(new Set((t.toLowerCase().match(/[\p{L}\p{N}]+/gu)||([] as string[])).filter(w=>w.length>1&&!stop.has(w)&&!/^\d+$/.test(w)).map(w=>Object.hasOwn(aliases,w)?aliases[w]:w)))
}
// Sparse TF-IDF cosine with query coverage. Store each chunk's exact origin.
export function search(text:string,docs:Store["docs"]){
 const query=words(text)
 if(!query.length)return []
 const chunks=docs.flatMap(d=>(d.text.match(/[\s\S]{1,380}(?:\s|$)|[\s\S]{1,380}/g)||[]).map((s,i)=>{
   const body=s.trim(),title=d.name
   return {title,body,part:i+1,v:words(title+" "+body)}
 }))
 const freq=new Map<string,number>()
 for(const c of chunks)for(const t of c.v)freq.set(t,(freq.get(t)||0)+1)
 const weight=(t:string)=>(1+Math.log((chunks.length+1)/((freq.get(t)||0)+1)))**2
 const sum=(a:string[])=>a.reduce((s,t)=>s+weight(t),0)
 const qsum=sum(query)
 return chunks.map(({v,...c})=>{
   const matches=query.filter(t=>v.includes(t))
   const score=.7*sum(matches)/Math.sqrt(qsum*(sum(v)||1))+.3*matches.length/query.length
   return {...c,score}
 }).filter(c=>c.score>0).sort((a,b)=>b.score-a.score)
}
export function run(w:Store,name:string,q:string):Ticket{
 const trace:string[]=[],sources:Source[]=[]
 const support=/\b(return\w*|refund\w*|deliver\w*|ship\w*|policy|exchange\w*|postage|arriv\w*|warranty)\b/i.test(q)
 const cap=q.match(/(?:under|below|less than|up to|at most|budget(?: of)?|maximum|max)\s*(?:is|:)?\s*\$?\s*([\d,]+(?:\.\d+)?)/i) || q.match(/\$\s*([\d,]+(?:\.\d+)?)/)
 const budget=cap?Number(cap[1].replaceAll(",","")):Infinity
 const strict=!!cap && /^(under|below|less than)/i.test(cap[0])
 const matches=search(q,w.catalog.map(p=>({name:p.name,text:p.tags})))
 const policyOnly=support&&!/\b(recommend|buy|find|suggest|price|stock|available|budget|under|need|want|looking)\b/i.test(q)
 let item="",answer="",blocked=false,contactSaved=false
 if(!w.active||w.route==="Product inquiries"&&support||w.route==="Policy inquiries"&&!support)trace.push("Manual inbox · no active matching workflow")
 else for(const step of w.flow){
   if(step==="Match product"){
     if(!w.agents[0].enabled||policyOnly){trace.push("Product lookup skipped");continue}
     const best=matches[0]
     const p=best&&w.catalog.find(p=>p.stock>0&&(strict?p.price<budget:p.price<=budget)&&matches.some(x=>x.title===p.name&&x.score===best.score))
     if(p){
       if(words(q).filter(t=>!["shipping","return","warranty","exchange","day","budget","stock","free"].includes(t)).some(t=>!words(p.name+" "+p.tags).includes(t)))blocked=true
       item=p.name
       sources.push({kind:"Catalog",title:p.name,body:p.name+" is in stock for "+money(p.price)+".",part:1,score:best.score})
     }else if(best){blocked=true}
     trace.push(w.agents[0].name+" · "+(item||"No available match within budget"))
   }else if(step==="Search knowledge"){
     if(!w.agents[1].enabled){trace.push("Support offline");continue}
     const hits=search(q,w.docs)
     const topics=words(q).filter(t=>["return","shipping","exchange","warranty"].includes(t))
     const covered=new Set<string>()
     for(const h of hits){
       const tokens=words(h.title+" "+h.body)
       const matched=(topics.length?topics:words(q)).filter(t=>tokens.includes(t)&&(!hits.some(x=>words(x.title).includes(t))||words(h.title).includes(t)))
       if(h.score<.055||!matched.some(t=>!covered.has(t)))continue
       matched.forEach(t=>covered.add(t))
       sources.push({...h,kind:"Knowledge"})
       if(sources.filter(s=>s.kind==="Knowledge").length>=3)break
     }
     trace.push(w.agents[1].name+" · "+(covered.size?sources.filter(s=>s.kind==="Knowledge").map(s=>s.title).join(", "):"No relevant passage"))
     if(support&&words(q).some(t=>["return","shipping","warranty","exchange"].includes(t)&&!covered.has(t)))blocked=true
   }else if(step==="Draft reply"){
      if(sources.length)answer="Hi "+name.split(" ")[0]+"! "+sources.map(s=>s.body+(s.kind==="Knowledge"?" ["+s.title+", part "+s.part+"]":"")).join(" ")
      trace.push(answer?"Draft prepared":"Needs a human reply")
   }else if(step==="Save lead"){
     if(!w.leads.some(l=>l.name.toLowerCase()===name.toLowerCase()))w.leads.unshift({name,stage:"New"})
     contactSaved=true;trace.push("Contact recorded")
   }
 }
 if(support&&!sources.some(s=>s.kind==="Knowledge"))blocked=true
 const review=blocked||!answer
 return {contactSaved,name,question:q,answer:answer||"Needs review — no automatic reply.",item,trace,time:new Date().toISOString(),sources,review,engine:"Local retrieval"}
}

export function checkout(w: Store, name: string, item: string) {
  name = name.trim(); if(!name)throw Error("Enter a customer name");
  const p = w.catalog.find((x) => x.name === item);
  if (!p || p.stock < 1) throw Error("Out of stock");
  p.stock--;
  w.orders.unshift({
    name,
    item,
    price: p.price,
    date: today(),
    returned: false,
  });
  let lead = w.leads.find((l) => l.name.trim().toLowerCase() === name.trim().toLowerCase());
  if (lead) lead.stage = "Customer";
  else w.leads.unshift({ name, stage: "Customer" });
}
export function refund(w: Store, i: number) {
  const o = w.orders[i];
  if (o.returned) throw Error("Already returned");
  o.returned = true;
  w.catalog.find((p) => p.name === o.item)!.stock++;
}

export function applyDecision(t:Ticket,decision:{ids:number[],review:boolean,engine:string}){
 const evidence=t.sources||[]
 const selected=decision.ids.map(i=>evidence[i-1])
 if(selected.some(s=>!s))throw Error("Unknown citation")
 t.engine=decision.engine+" · evidence selection"
 t.trace.push(decision.engine+" selected "+selected.length+" of "+evidence.length+" sources")
 t.sources=selected
 if(!selected.some(s=>s.kind==="Catalog"))t.item=""
 t.review=!!(t.review||decision.review||selected.length!==evidence.length)
 t.answer=selected.length?"Hi "+t.name.split(" ")[0]+"! "+selected.map(s=>s.body+(s.kind==="Knowledge"?" ["+s.title+", part "+s.part+"]":"")).join(" "):"Needs review — no automatic reply."
}
