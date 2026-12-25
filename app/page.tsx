"use client";
import { useState, useRef, useEffect } from "react";
import {
  Activity,
  Boxes,
  Workflow,
  Headphones,
  MessageSquare,
  Users,
  BookOpen,
  ShoppingBag,
  Radio,
  ChartColumn,
  Settings,
  Webhook,
  Plus,
  Menu,
  X,
  AudioLines,
  Play,
  Check,
  Package,
  GripVertical,
  Globe,
  Pause,
  Undo2,
  Volume2,
  Orbit,
  Search,
  NotebookPen,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import {Contacts} from "./contacts";
import {recordInquiry,queue,businessDay} from "./crm";
import {status as campaignStatus} from "./marketing";
import {Studio} from "./studio";
import {Insights} from "./insights";
import {Automations} from "./automations";
import {automate,dueJobs,retry} from "./rules";
import {Integrations} from "./integrations";
import {Team,type Account} from "./team";
import {Profile} from "./profile";
import {client} from "./access";
import {Knowledge} from "./knowledge";
import Desk from "./desk";
import Orb from "./orb";
import { Login, Exit, authHeaders, onIdentityChange } from "./access";
import {
  Store,
  seed, applyDecision,
  run,
  money,
  checkout,
  refund,
  steps,
} from "./core";
const pages = [
  "Overview",
  "Inbox",
  "Agents",
  "Voice desk",
  "Contacts",
  "Store",
  "Marketing",
  "Automations",
  "Knowledge",
  "Analytics",
  "Settings",
  "Integrations",
];
const icons = [
  Boxes,
  MessageSquare,
  Orbit,
  Headphones,
  Users,
  ShoppingBag,
  Radio,
  Workflow,
  BookOpen,
  ChartColumn,
  Settings,
  Webhook,
];
const modules = [
  ["Sales inbox", "Find an in-stock product that fits a customer’s budget.", 1],
  ["Voice desk", "Dictate an inquiry and book a time to follow up.", 3],
  ["Store", "Record a sale, update inventory and process a return.", 5],
  ["Marketing", "Turn a product into an email or social draft.", 6],
  ["Automations", "Arrange steps and inspect the results of every run.", 7],
] as const;
const brand = (
  <span className="brand">
    <svg width="37" height="34" viewBox="0 0 40 40">
      <path
        fill="currentColor"
        d="M1 34 18 5h8L10 34zm14 0 13-23 12 23h-9l-4-8-4 8z"
      />
    </svg>
    AURIX
  </span>
);
const sample = "I need a moisturizer for dry skin under $30. What do you have?";
const price = (w: Store) =>
  w.orders.filter((o) => !o.returned).reduce((s, o) => s + o.price, 0);
export default function Page() {
  const [w, set] = useState(seed),
    [page, show] = useState(-1),
    [menu, toggle] = useState(false),
    [name, N] = useState("Maya Noor"),
    [q, Q] = useState(sample),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [db, D] = useState("Loading"),
    [ticket, T] = useState(0),
    [record, R] = useState<string|null>(null), [useModel, enableModel]=useState(false),
    [product, P] = useState(0),
    [drag, G] = useState(-1),
    [light, A] = useState(true);
  const version = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    lock = useRef(false);
  const [,refreshClock]=useState(0);
  useEffect(()=>{
    if(page!==0||!w.drafts.some(d=>d.state==="Scheduled"))return;
    const clock=setInterval(()=>refreshClock(v=>v+1),15000);
    return ()=>clearInterval(clock)
  },[page,w.drafts])
  const dueCampaigns=w.drafts.filter(c=>campaignStatus(w,c)==="Due now").length;
  const current = w.tickets[ticket],
    p = w.catalog[product] || w.catalog[0];
  function note(t: string) {
    M(t);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => M(""), 4200);
  }
  function go(i: number) {
    show(i);
    toggle(false);
    window.scrollTo(0, 0);
  }
  const [account,identify]=useState<Account|null>(null)
  useEffect(()=>account?onIdentityChange(account.owner):undefined,[account])
  async function open(i=0){
    if(lock.current)return
    lock.current=true
    B(true)
    try {
      const headers=await authHeaders()
      if(!headers.Authorization){
        if(account){location.replace("/");return}
        D("Session demo")
        note("Temporary demo · sign in from Home to save a separate workspace.")
        go(i)
        return
      }
      const team=sessionStorage.getItem("aurix-team")
      if(team)headers["x-workspace"]=team
      const res=await fetch("/api/workspace",{headers,cache:"no-store"})
      if(team&&res.status===401){sessionStorage.removeItem("aurix-team");location.replace("/?signedin=1");return}
      if(!res.ok)throw Error()
      const {owner,email,workspace,role,displayName="",version:v,data}=await res.json()
      if(!owner || (account && owner!==account.owner)){location.replace("/");return}
      identify({owner,email,workspace,role,displayName});pending(0)
      set(data??seed())
      version.current=v
      D("Cloud workspace")
      go(i)
    }catch{
      note("Workspace could not open. Check your connection and Supabase setup.")
    }finally{
      lock.current=false
      B(false)
    }
  }
  useEffect(()=>{
    const params=new URLSearchParams(location.search)
    if(params.has("error") || location.hash.includes("error=")){
      history.replaceState(null,"","/")
      note("Sign-in cancelled or expired. Try again.")
    }else if(params.get("signedin")==="1"||params.has("code")){
      authHeaders().then(h=>{
        history.replaceState(null,"","/")
        if(h.Authorization)open()
        else note("Sign-in did not complete. Please try again.")
      }).catch(()=>note("Connection failed. Please try again."))
    }
  },[])
  const [incoming,pending]=useState(0)
  useEffect(()=>{
    if(!client||!account||page<0)return
    const service=client
    const channel=service.channel("updates-"+account.workspace)
      .on("postgres_changes",{event:"*",schema:"public",table:"aurix_workspaces",filter:"owner=eq."+account.workspace},evt=>{
        const n=(evt.new as {version?:number}).version
        if(n&&n>version.current)pending(n)
      }).subscribe()
    return ()=>{void service.removeChannel(channel)}
  },[account,page<0])
  async function commit(text: string, fn: (data: Store) => unknown) {
    if(account?.role==="Viewer"){note("Viewer access is read-only.");return false}
    if (lock.current) return false;
    lock.current = true;
    B(true);
    try {
      const d = structuredClone(w);
      await fn(d);
      automate(w,d);
      d.events.unshift(text);
      d.events.length = Math.min(100, d.events.length);
      if (db === "Cloud workspace") {
        const res = await fetch("/api/workspace", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-aurix": "1",
            "x-workspace":account?.workspace??"",
            "x-aurix-owner":account?.owner??"", ...(await authHeaders()),
          },
          body: JSON.stringify({ version: version.current, data: d }),
        });
        if (!res.ok)
          throw Error(
            res.status === 409
              ? "Changed in another tab. Reopen the workspace."
              : "Unable to save. Check your connection or workspace size.",
          );
        version.current = ((await res.json()) as { version: number }).version;
      }
      set(d);
      note(text);
      return true;
    } catch (e) {
      note((e as Error).message);
      return false;
    } finally {
      lock.current = false;
      B(false);
    }
  }
  useEffect(()=>{
    if(account?.role==="Viewer"||page<0||!w.runs?.some(j=>j.state==="Waiting"))return
    let stopped=false
    const timer=setInterval(async()=>{
      if(stopped||lock.current)return
      const due=dueJobs(w)
      if(!due.length)return
      stopped=true
      const ok=await commit("Automation retry",d=>{for(const job of due)retry(d,job.id)})
      if(!ok)note("Retry could not be saved. Reopen the workspace to resume.")
    },1500)
    return ()=>{stopped=true;clearInterval(timer)}
  },[w,page,db])
  function form(action: (v: Record<string, string>) => Promise<boolean>) {
    return async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = e.currentTarget,
        values = Object.fromEntries(new FormData(f)) as Record<string, string>;
      for (const k of Object.keys(values)) {
        values[k] = values[k].trim();
        if (!values[k]) return note("Fill in all fields.");
      }
      if (await action(values)) f.reset();
    };
  }
  async function processQ() {
    if (!name.trim() || !q.trim()) return note("Enter a name and question.");
    if (
      await commit("Inquiry recorded for " + name, async (d) => {
        const result=run(d,name.trim(),q.trim())
        if(useModel && !result.review && result.sources?.length){
          try{
            const response=await fetch("/api/copilot",{method:"POST",headers:{"Content-Type":"application/json","x-aurix":"1","x-aurix-owner":account?.owner??"",...await authHeaders()},body:JSON.stringify({question:result.question,passages:result.sources.map(s=>s.body)}),signal:AbortSignal.timeout(26000)})
            if(!response.ok)throw Error()
            const choice=await response.json() as Parameters<typeof applyDecision>[1]
            if(!choice.engine)throw Error()
            applyDecision(result,choice)
          }catch{result.trace.push("Model unavailable · kept local evidence");result.review=true}
        }
        recordInquiry(d,result);
      })
    ) {
      T(0);
      R(null);
      go(1);
    }
  }
  async function enhance(text: string, write: (v: string) => void) {
    if (!text) return note("Create a draft first.");
    B(true);
    try {
      const r = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "x-aurix": "1",
          "Content-Type": "application/json",
          "x-aurix-owner":account?.owner??"", ...(await authHeaders()),
        },
        body: JSON.stringify({ text }),
      });
      if (!r.ok) throw Error();
      const a = (await r.json()) as { result?: string };
      if (a.result) {
        write(a.result);
        note("Model draft ready for review");
      } else
        note("No model configured. Your draft is unchanged.");
    } catch {
      note("Model unavailable. The local draft is unchanged.");
    } finally {
      B(false);
    }
  }
  function speak(t: string) {
    if (!window.speechSynthesis) return note("Speech is not supported here.");
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(t));
  }
  const notice = msg && (
    <div role="status" className="toast">
      {msg}
    </div>
  );
  if (page < 0)
    return (
      <div className="landing">
        <header>
          {brand}
          <nav>
            <a href="#platform">Platform</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <Login open={() => open()} />
        </header>
        <section className="hero">
          <div className="pitch">
            <label>
              <span className="dot" /> AI BUSINESS OS
            </label>
            <h1>
              Your business.
              <br />
              <em>In sync.</em>
            </h1>
            <p>
              Turn a customer question into a sale. Aurix brings your agents,
              inbox, store and automations into one workspace.
            </p>
            <div className="line">
              <button className="solid big" onClick={() => open(1)}>
                <Play size={17} fill="currentColor" />
                Try a live workflow
              </button>
              <a className="ghost big" href="#platform">
                Explore platform
              </a>
            </div>
            <small>Sample skincare store included · No card required</small>
          </div>
          <div className="visual">
            <div className="orbit" />
            <Orb />
            <span className="float f1">
              <AudioLines />
              Voice desk
            </span>
            <span className="float f2">
              <Workflow />
              Automation
            </span>
            <span className="float f3">
              <ShoppingBag />
              Sales
            </span>
          </div>
        </section>
        <section id="platform" className="block">
          <label>THE PLATFORM</label>
          <h2>From inbox to checkout.</h2>
          <div className="mods">
            {modules.map(([t, s, i]) => {
              const I = icons[i];
              return (
                <button key={i} onClick={() => open(i)}>
                  <I />
                  <b>{t}</b>
                  <p>{s}</p>
                </button>
              );
            })}
          </div>
        </section>
        <section id="how" className="block halves">
          <div>
            <label>HOW IT WORKS</label>
            <h2>
              See one request
              <br />
              move through Aurix.
            </h2>
            <button className="solid" onClick={() => open(1)}>
              Run the sample
            </button>
          </div>
          <div className="box">
            <p className="bubble">{sample}</p>
            <h3>Atlas · Sales</h3>
            <p>Cloud Barrier Cream is in stock at $26.</p>
            <hr />
            <p>
              Review the draft, confirm a sandbox sale, then check the new stock
              level.
            </p>
          </div>
        </section>
        <section id="faq" className="block">
          <h2>Good to know</h2>
          {[
            [
              "Can I use my own products?",
              "Yes. Add products and search keywords under Store, then test a customer question.",
            ],
            [
              "What runs automatically?",
              "Local search checks products and policies. Optional model review selects relevant sources. You approve each action.",
            ],
            [
              "Will it send messages or take payments?",
              "No. Orders, bookings and campaigns are internal records. No external messages or payments are sent.",
            ],
          ].map(([a, b]) => (
            <details key={a}>
              <summary>{a}</summary>
              <p>{b}</p>
            </details>
          ))}
        </section>
        <footer>
          {brand}
          <span>Built by Arooj Khan</span>
        </footer>
        {notice}
      </div>
    );
  const options = w.catalog.map((x, i) => (
    <option key={i} value={i}>
      {x.name}
    </option>
  ));
  const compose = (
    <section className="box">
      <h3>New inquiry</h3>
      <p>Check inventory and policies, then review the draft before taking action.</p>
      <label>
        Customer name
        <input
          maxLength={70}
          value={name}
          onChange={(e) => N(e.target.value)}
        />
      </label>
      <label>
        Message
        <textarea
          value={q}
          maxLength={1000}
          onChange={(e) => Q(e.target.value)}
        />
      </label>
        <div className="line">
          <button onClick={()=>Q("Recommend a moisturizer under $30. How long is delivery and can I get a refund?")}>Sales + support</button>
          <button onClick={()=>Q("Do you offer a lifetime warranty?")}>Missing info</button>
          <button onClick={() => Q(sample)}>Product example</button>
          <button onClick={() => Q("What is your return policy?")}>
            Policy example
          </button>
        </div>
      <label className="assist"><input type="checkbox" checked={useModel} onChange={e=>enableModel(e.target.checked)}/><span>Model review<small>Share the question and matching excerpts with the configured model to check relevance. Incomplete matches go to human review.</small></span></label>
      <button disabled={busy} className="solid full" onClick={processQ}>
        <Play />
        {busy?"Working…":"Run workflow"}
      </button>
    </section>
  );
  const metrics = [
    ["Net sales", money(price(w)), 5],
    ["Orders", w.orders.length, 5],
    ["Contacts", w.leads.length, 4],
    ["Inquiries", w.tickets.length, 1],
  ] as const;
  const log = (
    <section className="box">
      <h3>Activity</h3>
      {w.events.slice(0, 12).map((x, i) => (
        <div className="row" key={i}>
          <Check />
          {x}
        </div>
      ))}
    </section>
  );
  const metricsView = (
    <div className="metrics">
      {metrics.map(([k, v, i]) => (
        <button key={k} className="box" onClick={() => go(i)}>
          <p>{k}</p>
          <strong>{v}</strong>
        </button>
      ))}
    </div>
  );
  const reorder = (i: number, j: number) => {
    if (i < 0 || j < 0 || j >= w.flow.length || i === j) return;
    commit("Workflow reordered", (d) => {
      d.flow.splice(j, 0, d.flow.splice(i, 1)[0]);
    });
    G(-1);
  };
  return (
    <div className={"work " + (light ? "light" : "")}>
      <aside className={menu ? "visible" : ""}>
        <button className="bare" onClick={() => go(-1)}>
          {brand}
        </button>
        <button className="store" onClick={() => go(10)}>
          <Globe />
          {w.name}
        </button>
        {pages.map((n, i) => {
          const I = icons[i];
          return (
            <button
              key={n}
              onClick={() => go(i)}
              className={page === i ? "on" : ""}
            >
              <I />
              {n}
            </button>
          );
        })}
        <small>{db}</small>
      </aside>
      <main>
        <div className="between top">
          <div className="line">
            <button className="mobile" onClick={() => toggle(!menu)}>
              {menu ? <X /> : <Menu />}
            </button>
            <b>{pages[page]}</b>
          </div>
          <div className="line">
            <button onClick={() => A(!light)}>
              {light ? "Dark" : "Light"} mode
            </button>
            <Exit close={() => go(-1)} />
          </div>
        </div>
        <article>
          {account&&<div className="between teamNotice"><Profile key={account.owner} account={account} saved={displayName=>identify(prev=>prev?.owner===account.owner?{...prev,displayName}:prev)} />
           <small>{account.role} · {account.role==="Owner"?"My workspace":"Shared workspace"}</small>
           {incoming>version.current&&<button disabled={busy} onClick={()=>open(page)}>New changes · Reload data</button>}</div>}
          <div className="between heading">
            <div>
              <label>
                {w.name.toUpperCase()}　/　{busy ? "WORKING…" : "SANDBOX"}
              </label>
              <h2>
                {
                  [
                    "Command center",
                    "Sales inbox",
                    "Your workforce",
                    "Voice & bookings",
                    "Customer pipeline",
                    "Products & orders",
                    "Marketing studio",
                    "Workflow builder",
                    "Knowledge hub",
                    "Store performance",
                    "Workspace settings",
                    "Integrations",
                  ][page]
                }
              </h2>
            </div>
            {page !== 1 && (
              <button className="solid" onClick={() => go(1)}>
                <Plus />
                New inquiry
              </button>
            )}
          </div>
          {page === 0 && (
            <>
              <button className="full" style={{marginBottom:16}} onClick={()=>go(4)}>Follow-ups · {queue(w).filter(f=>f.due<=businessDay()).length} due now · {queue(w).length} open →</button>
              {dueCampaigns>0&&<button className="full" style={{marginBottom:16}} onClick={()=>go(6)}>Campaigns · {dueCampaigns} due now →</button>}
              {metricsView}
              <div className="halves">
                <section className="box focus">
                  <Orb />
                  <label>LIVE WORKFLOW</label>
                  <h2>
                    Make your
                    <br />
                    first sale.
                  </h2>
                  <p>
                    Match a customer with an in-stock product, then approve an
                    order.
                  </p>
                  <button className="solid" onClick={() => go(1)}>
                    Start in inbox
                  </button>
                </section>
                {log}
              </div>
            </>
          )}
          {page === 1 && (
            <>
              <div className="halves">
                {compose}
                <section className="box">
                  <h3>Run details</h3>
                  {current ? (
                    <>
                      <b>{current.name}</b>
                      <p>{current.question}</p>
                      <div className={"verdict "+(current.review?"warn":"")}><span>{current.engine||"Local retrieval"}</span><b>{current.review?"Human review needed":"Draft for approval"}</b></div>
                      {current.review&&<small>Check the request manually before responding. Some details could not be verified.</small>}
                      {!!current.sources?.length&&<div className="proof"><strong>Evidence · {current.sources.length}</strong>{current.sources.map((source,i)=><details key={i}><summary>{source.title} <small>{source.kind==="Catalog"?"Inventory snapshot":"Passage "+source.part}</small></summary><p>{source.body}</p></details>)}</div>}
                      <details><summary>Workflow steps · {current.trace.length}</summary>
                      {current.trace.map((v, i) => (
                        <div className="row" key={i}>
                          <Check />
                          {v}
                        </div>
                      ))}
                      </details>
                      <label>
                        Reply for review
                        <textarea
                          key={current.time}
                          value={record ?? current.answer}
                          onChange={(e) => R(e.target.value)}
                        />
                      </label>
                      <div className="line">
                        <button onClick={() => speak(record ?? current.answer)}>
                          <Volume2 />
                          Listen
                        </button>
                        <button
                          onClick={() =>
                            commit("Reply saved internally", (d) => {
                              d.tickets[ticket].answer =
                                record ?? current.answer;
                            })
                          }
                        >
                          Save reply
                        </button>
                      </div>
                      {current.review&&current.item&&<small>Review this match in Store before creating an order.</small>}
                      <div className="line"><small>Rate this run</small>{(["Useful","Needs work"] as const).map(r=><button key={r} disabled={busy} aria-pressed={current.rating===r} className={current.rating===r?"on":""} onClick={()=>commit("Feedback · "+r,d=>{d.tickets[ticket].rating=r})}>{r}</button>)}</div>
                      {current.item && !current.review && (
                        <button
                          className="solid full"
                          onClick={() => {
                            N(current.name);
                            P(
                              w.catalog.findIndex(
                                (x) => x.name === current.item,
                              ),
                            );
                            go(5);
                          }}
                        >
                          Review order
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <Workflow size={45} />
                      <p>
                        Run an inquiry to see each step and the suggested reply.
                        No customer messages are sent.
                      </p>
                      <button onClick={() => go(7)}>Edit workflow</button>
                    </>
                  )}
                </section>
              </div>
              <section className="box">
                <h3>Recent inquiries</h3>
                {!w.tickets.length && <p>Your first run will appear here.</p>}
                {w.tickets.map((t, i) => (
                  <button
                    className="row full"
                    key={i}
                    disabled={busy}
                    onClick={() => {
                      T(i);
                      R(null);
                      window.scrollTo(0, 0);
                    }}
                  >
                    {t.review?"Review · ":""}{t.name} · {t.question.slice(0, 60)}
                  </button>
                ))}
              </section>
            </>
          )}
          {page === 2 && (
            <div className="halves">
              {w.agents.map((a, i) => (
                <form
                  key={i}
                  className="box"
                  onSubmit={form(async (v) => {
                    await commit("Updated " + a.name, (d) =>
                      Object.assign(d.agents[i], v),
                    );
                    return false;
                  })}
                >
                  <div className="between">
                    <h3>
                      {a.name} · {a.role}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        commit("Changed " + a.name + " availability", (d) => {
                          d.agents[i].enabled = !a.enabled;
                        })
                      }
                    >
                      {a.enabled ? "Enabled" : "Paused"}
                    </button>
                  </div>
                  <label>
                    Agent notes
                    <textarea
                      name="instructions"
                      maxLength={200}
                      defaultValue={a.instructions}
                    />
                  </label>
                  <button>Save instructions</button>
                </form>
              ))}
            </div>
          )}
          {page === 3 && <Desk w={w} busy={busy} name={name} rename={N} speak={speak} commit={commit} inbox={text=>{Q(text);go(1)}}/>}
          {page===4&&<Contacts w={w} busy={busy} commit={commit} open={(customer,to,index)=>{
            N(customer);Q(index===undefined?"":w.tickets[index].question);R(null);T(index??-1);go(to)
          }}/>}

          {page === 5 && (
            <>
              <div className="halves">
                <section className="box">
                  <h3>Sandbox checkout</h3>
                  <label>
                    Customer
                    <input
                      value={name}
                      maxLength={70}
                      onChange={(e) => N(e.target.value)}
                    />
                  </label>
                  <label>
                    Product
                    <select
                      value={product}
                      onChange={(e) => P(+e.target.value)}
                    >
                      {options}
                    </select>
                  </label>
                  <p>{p.stock} in stock · one unit</p>
                  <button
                    className="solid"
                    disabled={busy || !name.trim() || !p.stock}
                    onClick={() =>
                      commit("Sale recorded · " + p.name, (d) =>
                        checkout(d, name.trim(), p.name),
                      )
                    }
                  >
                    <ShoppingCart />
                    Confirm {money(p.price)} sale
                  </button>
                  <small>No money moves. Stock updates immediately.</small>
                </section>
                <section className="box">
                  <h3>Inventory</h3>
                  {w.catalog.map((x, i) => (
                    <div className="between row" key={i}>
                      <span>
                        {x.name} · {money(x.price)}
                      </span>
                      <div className="line">
                        {x.stock} left
                        <button
                          aria-label="Restock one"
                          onClick={() =>
                            commit("Restocked " + x.name, (d) => {
                              d.catalog[i].stock++;
                            })
                          }
                        >
                          <Plus />
                        </button>
                      </div>
                    </div>
                  ))}
                  <details>
                    <summary>Add product</summary>
                    <form
                      onSubmit={form(async (v) =>
                        commit("Added " + v.name, (d) => {
                          if (d.catalog.some((p) => p.name === v.name))
                            throw Error("Use a unique product name");
                          d.catalog.push({
                            name: v.name,
                            price: +v.price,
                            tags: v.tags,
                            stock: +v.stock,
                          });
                        }),
                      )}
                    >
                      <input
                        name="name"
                        placeholder="Product"
                        required
                        maxLength={70}
                      />
                      <input
                        name="price"
                        type="number"
                        placeholder="Price in USD"
                        min=".01"
                        step=".01"
                        required
                      />
                      <input
                        name="stock"
                        type="number"
                        placeholder="Stock"
                        min="0"
                        required
                      />
                      <input
                        name="tags"
                        placeholder="Search keywords"
                        required
                      />
                      <button>Save product</button>
                    </form>
                  </details>
                </section>
              </div>
              <section className="box">
                <h3>Orders</h3>
                {w.orders.map((o, i) => (
                  <div className="between row" key={i}>
                    <span>
                      {o.name} · {o.item} · {money(o.price)}
                    </span>
                    {o.returned ? (
                      "Returned"
                    ) : (
                      <button
                        onClick={() =>
                          commit("Returned " + o.item, (d) => refund(d, i))
                        }
                      >
                        <Undo2 />
                        Restock return
                      </button>
                    )}
                  </div>
                ))}
              </section>
            </>
          )}
          {page===6&&<Studio w={w} busy={busy} commit={commit} enhance={enhance}/>}
          {page===7&&<Automations w={w} busy={busy} commit={commit}/>}
          {page === 7 && (
            <div className="halves">
              <section className="box">
                <div className="between">
                  <h3>Incoming message</h3>
                  <button
                    onClick={() =>
                      commit("Automation status changed", (d) => {
                        d.active = !d.active;
                      })
                    }
                  >
                    {w.active ? "Pause" : "Activate"}
                  </button>
                </div>
                <select
                  value={w.route}
                  onChange={(e) =>
                    commit("Trigger changed", (d) => {
                      d.route = e.target.value;
                    })
                  }
                >
                  <option>All inquiries</option>
                  <option>Product inquiries</option>
                  <option>Policy inquiries</option>
                </select>
                <p>
                  Drag to reorder. Only steps above Draft reply contribute to
                  the response.
                </p>
                {w.flow.map((s, i) => (
                  <div
                    draggable
                    key={s}
                    className="step"
                    onDragStart={() => G(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => reorder(drag, i)}
                  >
                    <GripVertical />
                    {s}
                    <div className="line">
                      {i > 0 && (
                        <button onClick={() => reorder(i, i - 1)}>Up</button>
                      )}
                      <button
                        aria-label={"Remove " + s}
                        onClick={() =>
                          commit("Removed " + s, (d) => d.flow.splice(i, 1))
                        }
                      >
                        <X />
                      </button>
                    </div>
                  </div>
                ))}
                {steps
                  .filter((s) => !w.flow.includes(s))
                  .map((s) => (
                    <button
                      key={s}
                      onClick={() =>
                        commit("Added step", (d) => d.flow.push(s))
                      }
                    >
                      <Plus />
                      {s}
                    </button>
                  ))}
                <button className="solid" onClick={() => go(1)}>
                  Test in inbox
                </button>
              </section>
              <section className="box">
                <h3>Inbox history</h3>
                {!w.tickets.length && <p>Run your first inquiry from Inbox.</p>}
                {w.tickets.map((t, i) => (
                  <details key={i}>
                    <summary>
                      {t.name} · {new Date(t.time).toLocaleString()}
                    </summary>
                    {t.trace.map((x, j) => (
                      <p key={j}>{x}</p>
                    ))}
                  </details>
                ))}
              </section>
            </div>
          )}
          {page===8&&<Knowledge w={w} busy={busy} commit={commit} owner={account?.owner}/>}
          {page === 9 && <>
            <Insights w={w}/>
            <h3 style={{marginTop:30}}>Workspace · All time</h3>
            <div className="halves">
              <section className="box"><h3>Agent quality</h3><div className="line">{[["Runs",w.tickets.length],["With evidence",w.tickets.filter(t=>t.sources?.length).length],["Flagged",w.tickets.filter(t=>t.review).length],["Useful",w.tickets.filter(t=>t.rating==="Useful").length],["Needs work",w.tickets.filter(t=>t.rating==="Needs work").length]].map(([label,count])=><span className="quality" key={label}>{label} <b>{count}</b></span>)}</div><small>Ratings reflect teammate feedback. Flags are automatic review requests.</small></section>
              {log}
            </div>
          </>}
          {page===11&&<Integrations w={w} cloud={db==="Cloud workspace"} busy={busy} commit={commit} refresh={()=>open(11)} inspect={i=>{
            if(i<0){go(4);return}
            T(i);N(w.tickets[i].name);Q(w.tickets[i].question);R(null);go(1)
          }}/>}
          {page===10&&<Team user={account} saved={version.current>0}/>}
          {page === 10 && (
            <div className="halves">
              <form
                className="box"
                onSubmit={form(async (v) => {
                  await commit("Workspace renamed", (d) => {
                    d.name = v.name;
                  });
                  return false;
                })}
              >
                <label>
                  Business name
                  <input
                    name="name"
                    defaultValue={w.name}
                    maxLength={28}
                    required
                  />
                </label>
                <button>Save name</button>
              </form>
              <section className="box">
                <h3>{db}</h3>
                {account?<p>Signed in as <strong>{account.email}</strong> · Access follows the selected workspace role.</p>:<p>Temporary workspace. Sign in from Home for a separate saved workspace. Demo changes will not transfer.</p>}
                <p>
                  Sample records · sandbox orders · internal drafts. Local
                  matching runs without model credentials. Model review shares the question and excerpts. Marketing rewrite sends the
                  selected draft and instructions to the configured model only
                  when requested.
                </p>
                <button onClick={() => go(-1)}>Return home</button>
              </section>
            </div>
          )}
        </article>
      </main>
      {notice}
    </div>
  );
}
