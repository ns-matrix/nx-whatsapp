import * as React from "react"
import {workbook} from './workbook'
import {useEffect,useRef,useState} from 'react'
import {LayoutDashboard,Smartphone,Share2,CalendarDays,MessageCircle,Columns3,MessagesSquare,Users,Download,Send,UsersRound,CircleDashed,Clock,Reply,Workflow,Sparkles,Settings2,PanelLeft,Search,Eye,Check,ShieldCheck,Layers,History,Box,Notebook,CalendarClock,ChartColumn,BookOpen,Ban} from 'lucide-react'
import './nx.css'

import {defaults,contact,receive,schedule,optOut,blocked,context,makeTask,id,csv,audience,type Contact,type Job,type DB,type Ticket,type Task} from './business'
type Update={attachment?:string,receipt?:number,id:string,status:string,qr?:string,jid?:string,body?:string,name?:string,uid?:string}
type Bridge={check:(req:unknown)=>Promise<boolean>,media:(req:unknown)=>Promise<string>,read:()=>string|null,write:(s:string)=>Promise<void>,live:(b:boolean)=>Promise<boolean>,mcp:()=>Promise<string[]>,export:(req:unknown)=>Promise<number>,graph:(req:unknown)=>Promise<{id:string}|{title:string,body:string}[]|null>,send:(id:string,cloud?:unknown)=>Promise<{uid:string,sender:string}|null>,groups:(id:string)=>Promise<{name:string,id:string}[]>,listen:(fn:(u:Update)=>void)=>()=>void,state:()=>Promise<Update[]>,connect:(id:string)=>Promise<void>,stop:(id:string)=>Promise<void>,draft:(req:Record<string,string>)=>Promise<string>}
const bridge=(window as Window & {nxDesktop?:Bridge}).nxDesktop
const pages=['Dashboard','Numbers','Facebook & Instagram','Content planner','Chats','Pipeline','Comments','Contacts','Grabbers','Campaigns','Group sender','Status','Schedules','Auto-reply','Flows','AI assistant','Activity','Settings','Outbox','Products','Orders & bookings','Follow-ups','Reports','Knowledge','Opt-outs']
const icons=[LayoutDashboard,Smartphone,Share2,CalendarDays,MessageCircle,Columns3,MessagesSquare,Users,Download,Send,UsersRound,CircleDashed,Clock,Reply,Workflow,Sparkles,History,Settings2,Send,Box,Notebook,CalendarClock,ChartColumn,BookOpen,Ban]
const groups:Record<number,string>={0:'Main',7:'Messaging',12:'Automation',16:'Workspace',18:'Business'}
const stages=['New','Qualified','Follow-up','Won']
const storage='nx.desktop.2'
function initial():DB{
  const saved=bridge?.read()||localStorage.getItem(storage)
  if(saved)return {...defaults,...JSON.parse(saved)}
  return {...defaults,numbers:[{name:'Number 1',id:'first'}],contacts:[],messages:[],jobs:[],rules:[],base:'http://127.0.0.1:11434/v1',model:''}
}
const dateKey=(t:number)=>new Date(t).toDateString()
const emptyJob={name:'',text:'',group:'All',when:'',paused:false}
export default function App(){
  const [d,set]=React.useState<DB>(initial)
  const [p,page]=useState(0),[q,search]=useState(''),[wide,expand]=useState(true)
  const [range,period]=useState(7),[now,tick]=useState(Date.now)
  const [status,update]=useState<Record<string,Update>>({})
  const [phone,pick]=useState(''),[query,filter]=useState(''),[drafts,write]=useState<Record<string,string>>({})
  const [job,edit]=useState<Job>(emptyJob),[idx,index]=useState(-1)
  const [key,secret]=useState(''),[busy,wait]=useState(false),[note,notice]=useState(''),[failed,fail]=useState(false)
  const ref=useRef<HTMLInputElement>(null),file=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    document.title='NX Agent Desktop'
    const timer=setInterval(()=>tick(Date.now()),1000)
    const keydown=(e:KeyboardEvent)=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName||'')){e.preventDefault();expand(true);setTimeout(()=>ref.current?.focus(),50)}}
    document.addEventListener('keydown',keydown)
    function event(u:Update){
      if(u.receipt){set(old=>({...old,messages:old.messages.map(m=>m.uid===u.uid?{...m,receipt:Math.max(m.receipt||0,u.receipt!)}:m)}));return}
      const body=u.body
      if(body&&u.jid){
        const c=contact(u.name||'',u.id+'/'+u.jid)
        set(old=>receive(old,old.contacts.find(x=>x.phone===c.phone)||c,body,u.uid,u.attachment))
      }else update(s=>({...s,[u.id]:u}))
    }
    const off=bridge?.listen(event)
    bridge?.state().then(arr=>arr.forEach(event)).catch(e=>notice(String(e)))
    return ()=>{clearInterval(timer);off?.();document.removeEventListener('keydown',keydown)}
  },[])
  useEffect(()=>{try{if(bridge)bridge.write(JSON.stringify(d)).then(()=>fail(false)).catch(()=>fail(true));else localStorage.setItem(storage,JSON.stringify(d))}catch{fail(true)}},[d])
  useEffect(()=>{document.querySelector('#nx main')?.scrollTo(0,0)},[p])
  useEffect(()=>{document.querySelector('#nx .thread')?.scrollTo(0,1e8)},[phone,p,d.messages.length])
  function go(n:number){groupSet([]);page(n);search('');filter('');notice('')}
  function patch(change:Partial<DB>){set(old=>({...old,...change}))}
  const contacts=d.contacts, active=contacts.find(c=>c.phone===phone)||contacts[0]
  const selected=active?.phone||''
  const draft=drafts[selected]||''
  function setDraft(text:string){write(old=>({...old,[selected]:text}))}
  function change(c:Contact,values:Partial<Contact>){patch({contacts:contacts.map(x=>x===c?{...c,...values}:x)})}
  function open(c:Contact){pick(c.phone);go(4)}
  function add(rows:string[][]){
    const list=[...contacts]
    for(const [name,num] of rows){
      const number=(num||'').replace(/[\s()+-]/g,'')
      if(/^\d{7,15}$/.test(number)&&!list.some(c=>c.phone===number))list.push(contact(name.trim(),number))
    }
    patch({contacts:list});go(7);notice((list.length-contacts.length)+' contacts added. Invalid or duplicate numbers skipped.')
  }
  function campaign(i=-1){edit(d.jobs[i]||emptyJob);index(i);go(9)}
  const upcoming=d.jobs.map((j,i)=>({...j,i})).filter(j=>j.when&&!j.paused&&!j.queued).sort((a,b)=>a.when.localeCompare(b.when))
  const linked=d.numbers.filter(n=>status[n.id]?.status==='Connected').length
  const today=d.messages.filter(m=>m.out&&dateKey(m.time)===dateKey(now))
  const chart=Array.from({length:range},(_,i)=>{
    const day=new Date(now);day.setDate(day.getDate()-range+i+1)
    return {day,count:d.messages.filter(m=>m.out&&m.live&&dateKey(m.time)===day.toDateString()).length}
  })
  const total=chart.reduce((s,x)=>s+x.count,0), max=Math.max(20,...chart.map(x=>x.count))
  const shown=contacts.filter(c=>(c.name+' '+c.phone).toLowerCase().includes(query.toLowerCase()))
  const thread=d.messages.filter(m=>m.phone===selected)
  async function extract(){
    if(!active||!bridge||!d.model)return notice('Choose a chat and set your model first.')
    if(!confirm('Share recent messages and business context with '+d.base+' to suggest an order, booking or lead?'))return
    wait(true)
    try{
     const result=await bridge.draft({base:d.base,key,model:d.model,prompt:'Extract a business record. Only return JSON {"kind":"Order|Booking|Lead","title":"description","amount":0,"when":"YYYY-MM-DDTHH:mm or empty"}. Return null for no request. Use only explicit facts. '+context(d,active)})
     const value=JSON.parse(result.replace(/^```(json)?/i,'').replace(/```$/,'').trim())
     if(!value||!['Order','Booking','Lead'].includes(value.kind)||typeof value.title!=='string'||!Number.isFinite(value.amount)||value.amount<0)throw Error('No complete suggestion. Use the manual record form.')
     const when=typeof value.when==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value.when)?value.when:''
     if(confirm('Save '+value.kind+' for '+active.name+'?\n'+value.title+' · ₹'+value.amount+' '+when)){
      set(old=>({...old,tickets:[{id:id(),phone:selected,title:value.title,kind:value.kind,when,amount:value.amount,time:Date.now(),state:'New'},...old.tickets]}));go(20)
     }
    }catch(e){notice(String(e))}finally{wait(false)}
  }
  async function ai(){
    const prompt=thread.filter(m=>!m.out).at(-1)?.text
    if(!bridge||!prompt||!d.model.trim())return notice('Open in Electron, set an AI model and add an incoming message first.')
    if(!window.confirm('Share recent messages, business info and product prices with '+d.base+' for a draft?'))return
    wait(true);notice('')
    try{setDraft(await bridge.draft({model:d.model,base:d.base,key,prompt:context(d,active)}))}catch(e){notice(String(e))}finally{wait(false)}
  }
  const schedules=upcoming.length?upcoming.map(j=><button className="line" key={j.i} onClick={()=>campaign(j.i)}><b>{new Date(j.when).toLocaleString()}</b>{j.name} · {Date.parse(j.when)<=now?'Due for review':'Planned'}</button>):<p>No schedules yet. <button onClick={()=>campaign()}>Plan a campaign</button></p>
  const jobs=d.jobs.length?d.jobs.map((j,i)=><div className="line" key={i}><button onClick={()=>campaign(i)}>{j.name}</button><small>{j.paused?'Paused':j.queued?'Queued':j.when.replace('T',' ')||'Draft'}</small><button onClick={()=>patch({jobs:d.jobs.map(x=>x===j?{...x,paused:!x.paused}:x)})}>{j.paused?'Resume':'Pause'}</button></div>):<p>No campaigns yet.</p>
  const numbers=d.numbers.map(n=>{
    const s=status[n.id]
    return <article key={n.id}><div className="line"><b className="ring">{d.messages.filter(m=>m.phone.startsWith(n.id+'/')&&!m.out).length}</b>
      <div className="grow"><strong>{n.name}</strong><p>{today.filter(m=>m.sender===n.id).length} sent today · Ring counts incoming texts</p><small>{s?.status==='Connected'?'Receiving direct messages.':'Link from WhatsApp → Linked devices.'}</small></div>
      <span className={s?.status==='Connected'?'green':'amber'}>{s?.status||'Not connected'}</span>
      {p===1&&<button className="dark" disabled={!bridge} onClick={()=>{const action=['Connecting','Connected','Scan QR'].includes(s?.status)?bridge?.stop:bridge?.connect;action?.(n.id).catch(e=>notice(String(e)))}}>{['Connecting','Connected','Scan QR'].includes(s?.status)?'Disconnect':'Link number'}</button>}</div>
      {p===1&&s?.qr&&<img width="260" src={s.qr} alt="WhatsApp pairing QR"/>}</article>
  })
  const nav=(i:number)=>{const Icon=icons[i];return <button key={i} title={pages[i]} className={p===i?'on':''} onClick={()=>go(i)}><Icon size={18}/><span>{pages[i]}</span></button>}
  const [agreed,agree]=useState(false),[live,arm]=useState(false),[sending,lock]=useState(false)
  const [photo,image]=useState(''),[groupList,groupSet]=useState<{name:string,id:string}[]>([])
  const [sample,test]=useState(''),[kind,category]=useState('Order')
  const [aiAllowed,allowAI]=useState(false)
  const requests=useRef(new Set<string>())
  const aiStart=useRef(Infinity)
  const sender=d.sender||d.numbers[0].id
  const who=(s:string)=>contacts.find(c=>c.phone===s)?.name||s
  function queue(t:Task){set(old=>({...old,queue:[...old.queue,t]}));notice('Draft added to Outbox. Nothing sent.')}
  function cancel(t:Task){set(old=>({...old,queue:old.queue.filter(x=>x.id!==t.id)}))}
  const [cloud,setCloud]=useState({object:'',token:'',version:''})
  async function deliver(t:Task,official=false){
    if(!bridge||sending)return
    lock(true)
    try{
      const result=await bridge.send(t.id,official?cloud:undefined)
      if(!result)return
      set(old=>({...old,queue:old.queue.filter(x=>x.id!==t.id),messages:[...old.messages,{phone:t.phone,out:true,text:t.text,time:Date.now(),live:true,auto:['Rule','AI','Flow'].includes(t.source),...result}]}))
      notice('Accepted by WhatsApp. Receipts update separately.')
    }catch(e){notice(String(e))}finally{lock(false)}
  }
  async function picture(f?:File){
    if(!f)return ''
    if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>1500000){notice('Choose a PNG, JPEG or WebP under 1.5 MB.');return ''}
    return new Promise<string>(resolve=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.readAsDataURL(f)})
  }
  function download(name:string,body:string){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  function exportRows(rows:(string|number)[][]){
    download('nx-export.csv','\ufeff'+rows.map(r=>r.map(x=>'"'+String(x).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'))
  }
  function record(ticket:Ticket,state:string){
    const next={...ticket,state}
    const tasks=[...d.queue]
    if(!blocked(d,ticket.phone)&&state!==ticket.state){
      tasks.push(makeTask(ticket.phone,ticket.title+' — '+state,'Status update'))
      if(state==='Delivered')tasks.push(makeTask(ticket.phone,'How was your experience with '+ticket.title+'?','Review request',Date.now()+86400000))
    }
    patch({tickets:d.tickets.map(x=>x===ticket?next:x),queue:tasks})
  }
  const reports=Array.from({length:30},(_,i)=>{
    const dt=new Date(now);dt.setDate(dt.getDate()-i)
    const match=(n:number)=>dateKey(n)===dt.toDateString()
    const msgs=d.messages.filter(m=>match(m.time)),orders=d.tickets.filter(t=>t.kind==='Order'&&match(t.time))
    return [dt.toLocaleDateString('en-GB'),msgs.filter(m=>!m.out&&m.uid).length,msgs.filter(m=>m.live).length,contacts.filter(c=>c.created&&match(c.created)).length,orders.length,orders.filter(t=>t.state==='Delivered').reduce((s,t)=>s+t.amount,0)]
  })
  const reportHead=['Date','Incoming','Sent','Contacts','Orders','Delivered ₹']
  const outbox=(list:Task[])=>list.length?list.slice().sort((a,b)=>a.due-b.due).map(t=><div className="line task" key={t.id}>
    {t.photo&&<img src={t.photo} width="60" alt="Attachment"/>}
    <div className="grow"><strong>{who(t.phone)} · {t.source}</strong><small>{t.phone} · {t.due>now+60000?new Date(t.due).toLocaleString():t.due>now?Math.ceil((t.due-now)/1000)+'s to review':'Ready for review'}</small><p>{t.text}</p></div>
    <button onClick={()=>cancel(t)}>Cancel</button>
    {cloud.token&&!t.photo&&!t.phone.includes('/')&&<button disabled={!live||failed||sending||t.due>now} onClick={()=>deliver(t,true)}>Review Cloud send</button>}
    {t.due>now?<button onClick={()=>patch({queue:d.queue.map(x=>x===t?{...x,due:Date.now()}:x)})}>Review now</button>:<button className="dark" disabled={!live||sending||failed} onClick={()=>deliver(t)}>Review & send</button>}
  </div>):<p>Nothing waiting for review.</p>
  const channel=p===2?'Social':p===6?'Comments':p===11?'Status':'Planner'
  const liveMessages=today.filter(m=>m.live)
  const rate=(min:number)=>liveMessages.length?(100*liveMessages.filter(m=>(m.receipt||0)>=min).length/liveMessages.length).toFixed(1)+'%':'—'
  useEffect(()=>{
    if(!d.accepted)return
    set(old=>schedule(old))
  },[now,d.accepted])
  useEffect(()=>{
    if(!aiAllowed||!bridge||!d.model.trim()||!d.accepted)return
    const seen=new Set<string>()
    const timers:ReturnType<typeof setTimeout>[]=[]
    for(const m of [...d.messages].reverse()){
    if(m.time<aiStart.current||Date.now()-m.time>60000)break
    if(seen.has(m.phone))continue
    seen.add(m.phone)
    if(m.out||!m.uid||requests.current.has(m.uid))continue
    const c=d.contacts.find(x=>x.phone===m.phone)
    if(!c||blocked(d,m.phone)||c.human||d.queue.some(x=>x.phone===c.phone))continue
    const uid=m.uid
    const timer=setTimeout(()=>{
      requests.current.add(uid)
      bridge.draft({base:d.base,key,model:d.model,prompt:context(d,c)}).then(text=>{
        set(old=>old.messages.filter(x=>x.phone===c.phone).at(-1)?.uid!==uid||blocked(old,c.phone)||old.contacts.find(x=>x.phone===c.phone)?.human||old.queue.some(t=>t.phone===c.phone)?old:{...old,queue:[...old.queue,makeTask(c.phone,text,'AI',Date.now()+old.delay*1000)],audit:[new Date().toLocaleString()+' · AI draft · '+c.name,...old.audit]})
      }).catch(e=>notice(String(e)))
    },1800)
    timers.push(timer)
    }
    return ()=>timers.forEach(clearTimeout)
  },[aiAllowed,d.messages,d.model,d.base,d.contacts,d.queue,key])
  if(!d.accepted)return <div id="nx" className="welcome"><section>
    <div className="intro"><h2><Layers color="#0753aa"/> NX Agent Desktop</h2><div><b className="flag">Safety note</b><h1>Before you start</h1><p>Review these settings before connecting your business number.</p></div>
    <div><strong>Included protections</strong>{['Review before sending','Daily attempt limit','Sending hours','Opt-out list'].map(s=><p key={s}><Check size={16} color="#007958"/> {s}</p>)}</div></div>
    <div className="guide">{[Smartphone,ShieldCheck,Users,Clock,Settings2].map((Icon,i)=><div className="line" key={i}><b className="tile"><Icon size={19}/></b><div className="grow"><strong>{['Connect your own account','Start in protected mode','Respect customer consent','Choose your sending hours','Keep local data private'][i]}</strong><p>{['Scan a QR code from Linked devices. NX uses an unofficial WhatsApp connection.','New messages can arrive. Outgoing messages need live review and individual confirmation.','Only mark consent when a customer has agreed. STOP blocks drafts for that address.','The default window is 09:00–19:00 local time, with 20 attempts a day. Change it in Settings.','Chats and linked device sessions remain on this PC. AI requests share context with your chosen provider.'][i]}</p></div></div>)}
    <div className="line"><label><input type="checkbox" checked={agreed} onChange={e=>agree(e.target.checked)}/>I will contact people with permission and respect opt-outs.</label><button className="dark" disabled={!agreed} onClick={()=>patch({accepted:true})}>Continue</button></div></div>
  </section></div>
  return <div id="nx" className={wide?'':'compact'}>
    <div className="rail"><button aria-label="Toggle navigation" onClick={()=>expand(!wide)}><Layers color="#0655b7" size={26}/></button>{[0,1,4,7,9].map(nav)}<div className="grow"/>{[15,17].map(nav)}</div>
    {wide&&<aside><div className="brand"><div><strong>NX Agent</strong><small>Desktop workspace</small></div><button aria-label="Collapse navigation" onClick={()=>expand(false)}><PanelLeft size={18}/></button></div>
    <label><Search size={17}/><input ref={ref} value={q} placeholder="Search" onChange={e=>search(e.target.value)}/>/</label>
    <nav>{pages.map((name,i)=>name.toLowerCase().includes(q.toLowerCase())&&<div key={i}>{groups[i]&&!q&&<h4>{groups[i]}</h4>}{nav(i)}</div>)}</nav>
    <footer><strong><ShieldCheck size={17}/> {live?'Live review':'Protected mode'}</strong><button onClick={()=>go(18)}>{d.queue.length} in Outbox</button><button onClick={()=>go(1)}>{linked} linked · Manage numbers</button></footer></aside>}
    <main><header><div><h1>{pages[p]}</h1><p>{new Date(now).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p></div>
      <button className="outline" onClick={()=>file.current?.click()}>Import contacts</button><button className="dark" onClick={()=>campaign()}>New campaign</button>
      <input hidden type="file" ref={file} accept=".csv,.xlsx" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f){try{add(f.name.toLowerCase().endsWith('.xlsx')?await workbook(f):csv(await f.text()))}catch(e){notice(String(e))}}}}/></header>
    {failed&&<p role="alert">Local storage full or blocked. Changes may be lost.</p>}
    {note&&<p role="status">{note}</p>}
    {p===0&&<>
      {(d.queue.length>0||contacts.some(c=>c.human))&&<article><h2>Needs review<button onClick={()=>go(18)}>{d.queue.length} drafts →</button></h2>{contacts.filter(c=>c.human).map(c=><button key={c.phone} onClick={()=>open(c)}>{c.name} · Human handover</button>)}</article>}
      <section className="cards">{['Sent today','Delivered','Read','Auto-replies today'].map((name,i)=>{const Icon=[Send,Check,Eye,Reply][i];return <button key={name} onClick={()=>go([16,16,16,13][i])}>
      <div>{name}<b><Icon size={18}/></b></div><strong>{[liveMessages.length,rate(3),rate(4),liveMessages.filter(m=>m.auto).length][i]}</strong><hr/><small>{['Across '+linked+' linked numbers','Confirmed delivery receipts','Confirmed read receipts',d.rules.filter(r=>r.on).length+' active rules · review required'][i]}</small></button>})}</section>
      <section className="pair">
        <article><div className="heading"><div className="grow"><h2>Messages sent</h2><small>Last {range} days · {total} sent</small></div><span className="legend">■ Sent</span>{[7,30].map(v=><button key={v} className={range===v?'on':''} onClick={()=>period(v)}>{v} days</button>)}</div>
        <div className="plot">{[max,Math.round(max/2),0].map(v=><div key={v}>{v}<hr/></div>)}{!total&&<p>No messages in this period yet.</p>}<section>{chart.map(({day,count},i)=><div title={day.toDateString()+' · '+count} key={i} style={{height:count/max*100+'%'}}><small>{i===range-1?'Today':range===7?day.toLocaleDateString('en',{weekday:'short'}):i%5===0?day.getDate():''}</small></div>)}</section></div></article>
        <article><h2>Up next<button onClick={()=>go(12)}>Schedules</button></h2>{schedules}</article>
      </section>
      <h2>Number health<button onClick={()=>go(1)}>Manage numbers</button></h2>{numbers}
      <section className="pair"><article><h2>Campaigns<button onClick={()=>go(9)}>All campaigns</button></h2>{jobs}</article><article><h2>Scheduled<button onClick={()=>campaign()}>New schedule</button></h2>{schedules}</article></section>
    </>}
    {p===1&&<><article><h2>WhatsApp accounts<button onClick={()=>patch({numbers:[...d.numbers,{id:crypto.randomUUID(),name:'Number '+(d.numbers.length+1)}]})}>Add number</button></h2>
    <p>{bridge?'Link a test account only. New direct texts and session files are stored locally. Disconnect pauses the socket. To revoke access, unlink from your phone.':'Open with the updated Electron launcher to link a number.'}</p></article>{numbers}</>}
    {p===7&&<article><h2>Contacts · {contacts.length}</h2><p>Import CSV or .xlsx with name in column A and phone in column B of the first sheet. Use text cells with country codes.</p><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);add([[String(f.get('name')),String(f.get('phone'))]]);e.currentTarget.reset()}}><input required name="name" placeholder="Full name"/><input required name="phone" placeholder="Phone with country code"/><button className="dark">Add contact</button></form>
      <input placeholder="Search contacts" value={query} onChange={e=>filter(e.target.value)}/>
      {shown.map(c=><div key={c.phone} className="line"><button onClick={()=>open(c)}>{c.name}</button><span>{c.phone}</span><span>{c.stage}</span><button onClick={()=>open(c)}>Open chat</button>{c.consent&&!c.phone.includes('/')&&<button onClick={async()=>{try{notice(c.name+((await bridge?.check({sender,phone:c.phone}))?' · WhatsApp account found':' · No match'))}catch(e){notice(String(e))}}}>Check number</button>}</div>)}</article>}
    {p===5&&<section className="cards">{stages.map(stage=><article key={stage}><h2>{stage}</h2>{contacts.filter(c=>c.stage===stage).map(c=><button className="line" key={c.phone} onClick={()=>open(c)}>{c.name}</button>)}</article>)}</section>}
    {p===4&&<section className="pair chat"><article><h2>Chats<button onClick={()=>go(7)}>Add contact</button></h2><input placeholder="Search chats" value={query} onChange={e=>filter(e.target.value)}/>{shown.map(c=><button key={c.phone} className={'line '+(c===active?'on':'')} onClick={()=>pick(c.phone)}>{c.name}</button>)}</article>
    <article>{active?<><h2>{active.name}<select value={active.stage} onChange={e=>change(active,{stage:e.target.value})}>{stages.map(s=><option key={s}>{s}</option>)}</select></h2>
      <input placeholder="Private notes" value={active.notes} onChange={e=>change(active,{notes:e.target.value})}/>
      <div className="tools"><button disabled={blocked(d,selected)} onClick={()=>change(active,{consent:!active.consent})}>{blocked(d,selected)?'Opted out':active.consent?'Consent recorded ✓':'Record consent'}</button><button onClick={()=>change(active,{human:!active.human})}>{active.human?'Resume rules':'Human handover'}</button><button onClick={()=>go(20)}>New order / lead</button><button disabled={busy} onClick={extract}>Extract with AI</button><button onClick={()=>go(21)}>Follow up</button></div>
      <input placeholder="Contact list" value={active.list||''} onChange={e=>change(active,{list:e.target.value})}/>
      {d.queue.some(t=>t.phone===selected)&&outbox(d.queue.filter(t=>t.phone===selected))}
      <div className="thread">{thread.map((m,i)=><div key={i} className={m.out?'out':''}>{m.text}{m.attachment&&<button disabled={busy} onClick={async()=>{wait(true);try{const analysis=await bridge?.media({uid:m.uid,base:d.base,key,model:m.attachment==='voice'?d.voiceModel:d.model});if(analysis)set(old=>({...old,messages:old.messages.map(x=>x.uid===m.uid?{...x,analysis}:x)}))}catch(e){notice(String(e))}finally{wait(false)}}}>Analyze {m.attachment}</button>}{m.analysis&&<p>{m.analysis}</p>}<small>{m.live?(m.receipt||0)>=4?'Read':(m.receipt||0)>=3?'Delivered':'Sent':m.out?m.auto?'Rule preview':'Simulated':m.uid?'Received':'Test input'} · {new Date(m.time).toLocaleTimeString()}</small></div>)}</div>
      <textarea placeholder="Type a test message or draft…" value={draft} onChange={e=>setDraft(e.target.value)}/>
      <div className="tools"><button className="dark" disabled={!draft.trim()||blocked(d,selected)} onClick={()=>{queue(makeTask(selected,draft,'Manual'));setDraft('')}}>Queue reply</button>
      {d.products.map(x=><button key={x.id} disabled={blocked(d,selected)} onClick={()=>queue(makeTask(selected,x.name+' · ₹'+x.price,'Product',Date.now(),x.photo))}>{x.name} · ₹{x.price}</button>)}</div>
      <form onSubmit={e=>e.preventDefault()}><button disabled={!draft.trim()} onClick={()=>{set(receive(d,active,draft));setDraft('')}}>Test incoming</button>
      <button disabled={busy} onClick={ai}>{busy?'Drafting…':'AI draft'}</button><button className="dark" disabled={!draft.trim()} onClick={()=>{patch({messages:[...d.messages,{phone:selected,text:draft,time:Date.now(),out:true}]});setDraft('')}}>Simulate reply</button></form></>:<p>Add a contact or link a test number to start.</p>}</article></section>}
    {p===9&&<><article><h2>{idx<0?'New campaign':'Edit campaign'}</h2><form onSubmit={e=>{e.preventDefault();const saved={...job,id:job.id||id(),queued:false};patch({jobs:idx<0?[...d.jobs,saved]:d.jobs.map((x,i)=>i===idx?saved:x),queue:d.queue.filter(t=>t.job!==saved.id)});campaign();notice('Saved. Set a date to queue for review automatically.')}}>
    <input required placeholder="Campaign name" value={job.name} onChange={e=>edit({...job,name:e.target.value})}/>
    <select aria-label="Audience" value={job.group} onChange={e=>edit({...job,group:e.target.value})}>{['All',...stages,...new Set(contacts.filter(c=>c.list).map(c=>'List · '+c.list))].map(s=><option key={s}>{s}</option>)}</select>
    <input aria-label="Optional review date" type="datetime-local" value={job.when} onChange={e=>edit({...job,when:e.target.value})}/>
    <textarea required placeholder="Hi {name}, …" value={job.text} onChange={e=>edit({...job,text:e.target.value})}/>
    <select value={job.repeat||'Once'} onChange={e=>edit({...job,repeat:e.target.value})}><option>Once</option><option>Daily</option><option>Weekly</option></select>
    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const photo=await picture(e.target.files?.[0]);edit(old=>({...old,photo}))}}/>
    <button type="button" onClick={()=>{const dt=new Date();edit({...job,when:new Date(+dt-dt.getTimezoneOffset()*60000).toISOString().slice(0,16)})}}>Set time to now</button>
    <button className="dark">Save draft</button></form>
    <p>Preview · {audience(d,job).length} consenting contacts · queues for review</p>
    {audience(d,job).slice(0,3).map(c=><p key={c.phone}>{c.name} — {job.text.replaceAll('{name}',()=>c.name)}</p>)}</article><article><h2>Saved campaigns</h2>{jobs}</article></>}
    {(p===12)&&<article><h2>Campaign review calendar<button onClick={()=>campaign()}>New schedule</button></h2><p>Due campaigns enter the Outbox when NX is open. Each delivery requires confirmation.</p>{schedules}</article>}
    {p===13&&<article><h2>Keyword rules</h2><p>First matching rule creates a draft in the Outbox. Use {'{name}'} for the contact name.</p>
      <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),word=String(f.get('word')).trim(),reply=String(f.get('reply')).trim();if(word&&reply){patch({rules:[...d.rules,{word,reply,on:true}]});e.currentTarget.reset()}}}><input required name="word" placeholder="Keyword"/><input required name="reply" placeholder="Reply"/><button className="dark">Add rule</button></form>
      {d.rules.map((r,i)=><div key={i} className="line"><b>{r.word}</b><span className="grow">{r.reply}</span><button onClick={()=>patch({rules:d.rules.map(x=>x===r?{...r,on:!r.on}:x)})}>{r.on?'Pause':'Enable'}</button><button onClick={()=>patch({rules:d.rules.filter(x=>x!==r)})}>Delete</button></div>)}</article>}
    {p===15&&<article><h2>AI assistant<button onClick={()=>go(4)}>Open chats</button></h2><p>Use an OpenAI-compatible Chat Completions endpoint. Recent conversation context and business details are shared after confirmation. Drafts stay in the composer.</p>
    <button onClick={()=>{allowAI(false);secret('');patch({base:'http://127.0.0.1:11434/v1'})}}>Use local Ollama</button>
    <p>Base URL including /v1</p><input value={d.base} onChange={e=>{allowAI(false);secret('');patch({base:e.target.value})}}/><p>Model ID</p><input value={d.model} onChange={e=>patch({model:e.target.value})}/><p>Voice transcription model · optional</p><input value={d.voiceModel||''} onChange={e=>patch({voiceModel:e.target.value})}/><p>API key · memory only</p><input type="password" autoComplete="off" value={key} onChange={e=>secret(e.target.value)}/></article>}
    {p===16&&<article>{d.audit.map((a,i)=><p key={i}>{a}</p>)}<h2>Message activity</h2>{!d.messages.length&&<p>No activity recorded.</p>}{[...d.messages].reverse().map((m,i)=><div className="line" key={i}><small>{new Date(m.time).toLocaleString()}</small><b>{m.live?(m.receipt||0)>=4?'Read':(m.receipt||0)>=3?'Delivered':'Sent':m.live?'Sent':m.out?m.auto?'Rule preview':'Simulated':m.uid?'Incoming':'Test'}</b>{m.text}</div>)}</article>}
    {p===1&&<article><h2>Official WhatsApp Cloud API · session</h2><p>Optional outbound text for eligible conversations in your service window. No inbound webhook. Use the Cloud button on a numeric contact’s draft. Keep the access token private.</p>
    <form onSubmit={e=>e.preventDefault()}><input value={cloud.version} placeholder="Graph version e.g. v23.0" onChange={e=>setCloud({...cloud,version:e.target.value})}/><input placeholder="Phone number ID" value={cloud.object} onChange={e=>setCloud({...cloud,object:e.target.value})}/><input type="password" value={cloud.token} placeholder="Cloud access token" onChange={e=>setCloud({...cloud,token:e.target.value})}/><button onClick={()=>setCloud({version:'',object:'',token:''})}>Clear</button></form></article>}
    {(p===2||p===6)&&<article><h2>Meta Graph API</h2><p>Use an authorized page or business account. Enter a page ID for Facebook posts, account ID for Instagram, post ID for reading comments, or comment ID to reply. Publishing requires live review.</p>
    <form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const req=Object.fromEntries([...['version','object','action','token','text','image']].map(x=>[x,String(f.get(x))]))
    try{
      const result=await bridge?.graph(req)
      if(Array.isArray(result)){
       const rows=result.filter(x=>!d.cards.some(c=>c.channel==='Comments'&&c.title===x.title))
       set(old=>({...old,cards:[...old.cards,...rows.map(x=>({...x,id:id(),channel:'Comments',when:'',done:false}))]}));go(6);notice(rows.length+' new comments')
      }else notice(result?'Published · '+result.id:'Cancelled')
    }catch(e){notice(String(e))}}}>
    <input name="version" placeholder="Graph version" required/><input name="object" placeholder="Object ID" required/><input type="password" name="token" placeholder="Access token" required/>
    <select name="action">{(p===6?['Comments','Facebook reply','Instagram reply']:['Facebook post','Instagram photo','Comments']).map(x=><option key={x}>{x}</option>)}</select>
    <textarea name="text" placeholder="Post or reply text"/><input placeholder="Public HTTPS image URL for Instagram" name="image"/><button className="dark">Review request</button></form></article>}
    {p===17&&<>
      <section className="pair"><article><h2>Delivery controls <span className={live?'amber':'green'}>{live?'Live review':'Protected'}</span></h2>
      <p>Live review resets on restart. Each message requires your approval, consent and a connected sender.</p>
      <form onSubmit={e=>e.preventDefault()}><button className="dark" disabled={!bridge||failed} onClick={()=>bridge?.live(!live).then(arm).catch(e=>notice(String(e)))}>{live?'Return to protected mode':'Enable live review'}</button><button onClick={()=>go(18)}>Outbox ({d.queue.length})</button></form>
      <div className="fields">{(['limit','start','end','delay'] as const).map((k,i)=><div key={k}><p>{['Daily attempts','From hour','Until hour','Review timer · seconds'][i]}</p><input type="number" min={0} max={[500,23,24,3600][i]} value={d[k]} onChange={e=>patch({[k]:Math.min([500,23,24,3600][i],Math.max(0,Math.floor(+e.target.value)))})}/></div>)}</div>
      {d.start>=d.end&&<p>Sending paused. End hour must be later than start hour.</p>}
      <p>Sender for imported contacts</p><select value={sender} onChange={e=>patch({sender:e.target.value})}>{d.numbers.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select></article>
      <article><h2>Workspace</h2><p>Local database · {contacts.length} contacts · {d.messages.length} messages</p>{[1,15,19,20,23,24].map(i=><button key={i} className="line" onClick={()=>go(i)}>{pages[i]} →</button>)}<button onClick={()=>{agree(false);patch({accepted:false});go(0);arm(false);bridge?.live(false)}}>Review safety note</button></article></section>
      <article><h2>Data and backups</h2><p>Exports contain private conversations and images. Store them securely.</p><button onClick={()=>download('nx-workspace.json',JSON.stringify(d))}>Export workspace JSON</button><button onClick={()=>exportRows([['Name','Phone','Stage','List'],...contacts.map(c=>[c.name,c.phone,c.stage,c.list||''])])}>Export contacts CSV</button><button onClick={()=>exportRows([reportHead,...reports])}>Export reports</button></article>
    </>}
    {p===18&&<article><h2>Review queue · {d.queue.length}<button onClick={()=>go(17)}>Delivery settings</button></h2><p>{live?'Confirm the exact recipient and text in the desktop dialog.':'Protected mode. No messages leave the outbox.'}</p>{outbox(d.queue)}</article>}
    {p===17&&<>
      <article><h2>Google Sheets · append export</h2><p>Use a dedicated sheet. Rows append to the first tab and repeated exports create duplicates. The OAuth access token stays in memory.</p>
      <form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const type=String(f.get('data'))
      const values=type==='Reports'?[reportHead,...reports]:type==='Contacts'?[['Name','Phone','Stage'],...contacts.map(c=>[c.name,c.phone,c.stage])]:type==='AI activity'?[['AI history'],...d.audit.map(a=>[a])]:[['Type','Customer','Details','Amount','Status','When'],...d.tickets.map(t=>[t.kind,who(t.phone),t.title,t.amount,t.state,t.when])]
      try{const count=await bridge?.export({sheet:String(f.get('sheet')),token:String(f.get('token')),values});notice(count?count+' rows appended':'Cancelled')}catch(e){notice(String(e))}}}>
      <input required placeholder="Spreadsheet ID" name="sheet"/><input required name="token" type="password" placeholder="Google access token"/><select name="data">{['Reports','Contacts','Business records','AI activity'].map(x=><option key={x}>{x}</option>)}</select><button className="dark">Review export</button></form></article>
      <article><h2>Local MCP · read only</h2><p>Allows a local MCP client to read conversation history, records, business info and campaign summaries. Your client may share this data with its AI provider. No remote listener.</p>
      <button onClick={()=>{if(d.mcp||confirm('Allow your local agent to read business and chat data?'))patch({mcp:!d.mcp})}}>{d.mcp?'Disable agent access':'Enable read access'}</button>
      {d.mcp&&<button onClick={async()=>{const args=await bridge?.mcp();if(args){await navigator.clipboard.writeText(JSON.stringify({mcpServers:{nx:{command:'node',args}}},null,2));notice('MCP JSON copied.')}}}>Copy MCP configuration</button>}</article>
    </>}
    {p===19&&<><article><h2>Product library</h2><p>Type a product name in an incoming message to prepare its photo and price.</p>
    <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);patch({products:[...d.products,{id:id(),name:String(f.get('name')),price:Number(f.get('price')),photo}]});image('');e.currentTarget.reset()}}>
      <input required name="name" placeholder="Product or service"/><input name="price" required type="number" step=".01" min="0" placeholder="Price ₹"/>
      <input type="file" accept="image/png,image/webp,image/jpeg" onChange={async e=>image(await picture(e.target.files?.[0]))}/><button className="dark">Add product</button></form></article>
    <section className="cards">{d.products.map(x=><article key={x.id}>{x.photo&&<img className="product" src={x.photo} alt={x.name}/>}<h2>{x.name}</h2><p>₹{x.price}</p><button onClick={()=>patch({products:d.products.filter(y=>x!==y)})}>Remove</button></article>)}</section></>}
    {(p===20||p===21)&&<article><h2>{p===21?'Follow-up reminders':'Business records'}<button onClick={()=>go(4)}>Open chats</button></h2>
    {!active?<p>Add a contact first.</p>:<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),when=String(f.get('when')),title=String(f.get('title'))
      if(p===21){if(blocked(d,selected))return notice('Opted out');queue(makeTask(selected,title,'Price follow-up',Date.parse(when)));go(18)}
      else patch({tickets:[{id:id(),kind,phone:selected,title,amount:Number(f.get('amount')),when,state:'New',time:Date.now()},...d.tickets]})
      e.currentTarget.reset()}}>
      <select value={selected} onChange={e=>pick(e.target.value)}>{contacts.map(c=><option key={c.phone} value={c.phone}>{c.name}</option>)}</select>
      {p===20&&<select value={kind} onChange={e=>category(e.target.value)}>{['Order','Booking','Lead'].map(s=><option key={s}>{s}</option>)}</select>}
      <input name="title" required placeholder={p===21?'Reminder text':'Description'}/>{p===20&&<input type="number" min="0" step=".01" name="amount" placeholder="Amount ₹"/>}
      <input type="datetime-local" required={p===21||kind==='Booking'} name="when"/><button className="dark">Save</button></form>}
      {p===21?outbox(d.queue.filter(t=>['Price follow-up','Review request'].includes(t.source))):d.tickets.map(t=><div key={t.id} className="line"><b>{t.kind} · {who(t.phone)}</b><span className="grow">{t.title} · ₹{t.amount}<small>{t.when.replace('T',' ')}</small></span><select value={t.state} onChange={e=>record(t,e.target.value)}>{['New','Confirmed','Qualified','Packed','Shipped','Delivered','Completed','Cancelled'].map(x=><option key={x}>{x}</option>)}</select></div>)}</article>}
    {p===22&&<article><h2>Last 30 days<button onClick={()=>exportRows([reportHead,...reports])}>Export CSV</button></h2><p>Delivered revenue is grouped by order creation date.</p><table><thead><tr>{reportHead.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{reports.map(r=><tr key={r[0]}>{r.map((x,i)=><td key={i}>{x}</td>)}</tr>)}</tbody></table></article>}
    {(p===23||p===15)&&<article><h2>Business knowledge</h2><p>Import a saved web page or text file. Check the content before requesting drafts.</p>
    <input type="file" accept=".htm,.html,.txt,.md" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;const raw=await f.text();const template=document.createElement('template');template.innerHTML=raw;template.content.querySelectorAll('script,style,nav,noscript,iframe,svg').forEach(el=>el.remove());const text=/\.html?$/i.test(f.name)?template.content.textContent||'':raw;patch({info:(d.info+'\n'+text.replace(/\s+/g,' ').slice(0,16000)).trim()})}}/><p>Prices, service area, policies and hours used by AI drafts.</p><textarea value={d.info} onChange={e=>patch({info:e.target.value})}/><p>Agent instructions</p><textarea value={d.agent} onChange={e=>patch({agent:e.target.value})}/>
      <button onClick={()=>{if(aiAllowed)return allowAI(false);if(!d.model||!d.base)return notice('Set the model and URL first.');if(confirm('Automatically share recent incoming chats, product prices and business info with '+d.base+' for drafts this session?')){aiStart.current=Date.now();allowAI(true)}}}>{aiAllowed?'Stop automatic drafts':'Enable AI drafts for this session'}</button><button onClick={()=>go(15)}>Provider settings</button></article>}
    {p===24&&<article><h2>Opt-out list</h2><p>Exact identifiers are blocked across linked senders. WhatsApp privacy IDs and phone numbers may differ.</p><form onSubmit={e=>{e.preventDefault();const val=String(new FormData(e.currentTarget).get('num')).trim();if(val)set(optOut(d,val));e.currentTarget.reset()}}><input name="num" required pattern="[0-9]{7,15}" placeholder="Country code + digits only"/><button className="dark">Block</button></form>
    {d.blocked.map(s=><div className="line" key={s}>{s}<button onClick={()=>{if(confirm('Has this contact explicitly opted back in?'))patch({blocked:d.blocked.filter(b=>b!==s)})}}>Remove block</button></div>)}</article>}
    {p===14&&<article><h2>Chatbot flows</h2><p>Drag rows to reorder. First matching flow takes priority over keyword rules. Test below without sending.</p><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);patch({flows:[...d.flows,{word:String(f.get('word')),reply:String(f.get('reply')),stage:String(f.get('stage')),hand:f.has('hand'),on:true}]});e.currentTarget.reset()}}>
    <input name="word" required placeholder="If message contains"/><input name="reply" required placeholder="Reply with…"/><select name="stage"><option value="">Keep stage</option>{stages.map(x=><option key={x}>{x}</option>)}</select><label><input type="checkbox" name="hand"/>Handover instead</label><button className="dark">Add flow</button></form>
    {d.flows.map((f,i)=><div className="line flow" draggable onDragStart={e=>e.dataTransfer.setData('text/plain',String(i))} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const j=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(j)&&j>=0&&j<d.flows.length){const flows=[...d.flows];flows.splice(i,0,flows.splice(j,1)[0]);patch({flows})}}} key={i}><b className="flag">{f.word}</b>→<span className="grow">{f.hand?'Human handover':f.reply}</span>→ {f.stage||'No change'}<button onClick={()=>patch({flows:d.flows.filter(x=>x!==f)})}>Delete</button></div>)}
    <input placeholder="Test input" value={sample} onChange={e=>test(e.target.value)}/>{sample&&<p>{(()=>{const f=d.flows.find(x=>sample.toLowerCase().includes(x.word.toLowerCase()));return f?.hand?'Human handover':f?.reply||'No match'})()}</p>}</article>}
    {p===8&&<article><h2>Chat contacts<button onClick={()=>exportRows([['Name','Chat ID'],...contacts.filter(c=>c.phone.includes('/')).map(c=>[c.name,c.phone])])}>Export chat list</button></h2><p>Contacts from incoming conversations are saved automatically. You can also import your own contact CSV.</p>{contacts.filter(c=>c.phone.includes('/')).map(c=><button key={c.phone} className="line" onClick={()=>open(c)}>{c.name} · {c.phone}</button>)}</article>}
    {p===10&&<article><h2>My WhatsApp groups</h2><p>Choose a connected number. Open a group in Chats to prepare an individually reviewed message with permission.</p><select value={sender} onChange={e=>{groupSet([]);patch({sender:e.target.value})}}>{d.numbers.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select><button onClick={()=>bridge?.groups(sender).then(groupSet).catch(e=>notice(String(e)))}>Load groups</button>
    {groupList.map(g=><button className="line" key={g.id} onClick={()=>{const c=contact(g.name,sender+'/'+g.id);if(!contacts.some(x=>x.phone===c.phone))patch({contacts:[...contacts,c]});open(c)}}>{g.name}</button>)}</article>}
    {[2,3,6,11].includes(p)&&<article><h2>{channel} · local planner</h2><p>Prepare content and track manual posting. For Meta posts, copy into the API form. WhatsApp status requires manual publishing.</p>
    <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);patch({cards:[...d.cards,{id:id(),channel,title:String(f.get('title')),body:String(f.get('body')),when:String(f.get('when')),done:false}]});e.currentTarget.reset()}}><input name="title" required placeholder={p===6?'Comment from':'Channel and title'}/><input type="datetime-local" name="when"/><textarea required name="body" placeholder={p===6?'Comment and response':'Post text'}/><button className="dark">Save locally</button></form>
    {d.cards.filter(x=>p===3||x.channel===channel).sort((a,b)=>a.when.localeCompare(b.when)).map(x=><div className="line" key={x.id}><div className="grow"><strong>{x.title}</strong><small>{x.when.replace('T',' ')}</small><p>{x.body}</p></div><button onClick={()=>navigator.clipboard.writeText(x.body)}>Copy</button><button onClick={()=>patch({cards:d.cards.map(y=>x===y?{...y,done:!y.done}:y)})}>{x.done?'Reopen':'Mark done'}</button></div>)}</article>}
    </main></div>
}
