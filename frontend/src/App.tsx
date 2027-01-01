import {Guide} from './Guide'
import {device,deviceAPI,deviceRoot,deviceStatus} from './OnDevice'
import {deleteCampaign} from './business'
import {CampaignRow,Directory,Preview,AudiencePicker} from './CampaignTools'
import {Catalog} from './Catalog'
import {catalog,productReply} from '../../electron/catalog.mjs'
import {Actions,Avatar,Editor,Sources} from './Accounts'
import {ArrowLeft,X} from 'lucide-react'
import {Studio,Agents} from './Studio'
import {Provider,type Connection} from './Provider'
import * as React from "react"
import {workbook} from './workbook'
import {useEffect,useRef,useState} from 'react'
import {LayoutDashboard,Smartphone,Share2,CalendarDays,MessageCircle,Columns3,MessagesSquare,Users,Download,Send,UsersRound,CircleDashed,Clock,Reply,Workflow,Sparkles,Settings2,PanelLeft,Search,Eye,Check,ShieldCheck,Paperclip,Layers,History,Box,Notebook,CalendarClock,ChartColumn,BookOpen,Ban} from 'lucide-react'
import './nx.css'

import {type Plan,accountOf,separate,newAccount,type Account,type Knowledge,withoutNumber,scopeDrafts,simulateTasks,paused,profile,personalize,type Attachment,defaults,contact,receive,schedule,optOut,blocked,context,makeTask,id,csv,trackExisting,type Contact,type Job,type DB,type Ticket,type Task} from './business'
type Update={plan?:Plan,attachment?:string,receipt?:number,id:string,status:string,qr?:string,jid?:string,body?:string,name?:string,uid?:string}
type Snapshot={id:number,created:number,bytes:number}
type Proposal={id:string,phone:string,body:string,created:number}
type Bridge={mode?:()=>Promise<boolean>,credential?:(v:Record<string,string>)=>Promise<boolean>,phone?:boolean,models:(v:Record<string,string>)=>Promise<string[]>,backups:()=>Promise<Snapshot[]>,backup:()=>Promise<number>,restore:(id:number)=>Promise<boolean>,proposals:()=>Promise<Proposal[]>,dismiss:(id:string)=>Promise<void>,page:(url:string)=>Promise<string>,health:()=>Promise<Record<string,{sent:number,failed:number,attempts:number}>>,check:(req:unknown)=>Promise<boolean>,media:(req:unknown)=>Promise<string|null>,read:()=>string|null,write:(s:string)=>Promise<void>,live:(b:boolean)=>Promise<boolean>,mcp:()=>Promise<string[]>,export:(req:unknown)=>Promise<number>,graph:(req:unknown)=>Promise<{id:string}|{title:string,body:string}[]|null>,permit:(req:unknown)=>Promise<number>,send:(id:string,cloud?:unknown,automatic?:boolean)=>Promise<{uid:string,sender:string,follow?:Task}|null>,groups:(id:string)=>Promise<{name:string,id:string}[]>,listen:(fn:(u:Update)=>void)=>()=>void,state:()=>Promise<Update[]>,connect:(id:string)=>Promise<void>,remove:(id:string)=>Promise<{loggedOut:boolean}>,stop:(id:string)=>Promise<void>,draft:(req:Record<string,string>)=>Promise<string>}
const bridge=(window as Window & {nxDesktop?:Bridge}).nxDesktop
const pages=['Dashboard','Numbers','Facebook & Instagram','Content planner','Chats','Pipeline','Comments','Contacts','Grabbers','Campaigns','Group sender','Status','Schedules','Auto-reply','Flows','AI assistant','Activity','Settings','Outbox','Products','Orders','Follow-ups','Reports','Knowledge','Opt-outs','AI dashboard','AI agents','Saved replies','Bookings','Leads']
const icons=[LayoutDashboard,Smartphone,Share2,CalendarDays,MessageCircle,Columns3,MessagesSquare,Users,Download,Send,UsersRound,CircleDashed,Clock,Reply,Workflow,Sparkles,History,Settings2,Send,Box,Notebook,CalendarClock,ChartColumn,BookOpen,Ban,Sparkles,UsersRound,Notebook,CalendarDays,Users]
const groups:Record<number,string>={0:'Main',7:'Messaging',12:'Automation',16:'Workspace',18:'Business'}
const stages=['New','Qualified','Follow-up','Won']
const phoneUI=bridge?.phone||window.location?.hostname==="nx.invalid"
const storage='nx.desktop.2'
function initial():DB{
  const saved=bridge?.read()||localStorage.getItem(storage)
  if(saved)return trackExisting({...defaults,...JSON.parse(saved)})
  return {...defaults,numbers:[{name:'Number 1',id:'first'}],contacts:[],messages:[],jobs:[],rules:[],base:'http://127.0.0.1:11434/v1',model:''}
}
const dateKey=(t:number)=>new Date(t).toDateString()
const emptyJob={name:'',text:'',group:'All',when:'',paused:false}
export default function App(){
  const [d,setData]=React.useState<DB>(initial)
  const modeRef=useRef(false)
  function set(action:React.SetStateAction<DB>){
    const liveAtCreation=modeRef.current
    setData(old=>scopeDrafts(old,typeof action==='function'?action(old):action,liveAtCreation))
  }
  const [p,page]=useState(0),[q,search]=useState(''),[wide,expand]=useState(()=>!window.matchMedia?.('(max-width:800px)').matches)
  const [range,period]=useState(7),[now,tick]=useState(Date.now)
  const [status,update]=useState<Record<string,Update>>({})
  const [phone,pick]=useState(''),[query,filter]=useState(''),[drafts,write]=useState<Record<string,string>>({})
  const [job,edit]=useState<Job>(emptyJob),[idx,index]=useState(-1)
  const [key,secret]=useState(''),[busy,wait]=useState(false),[note,notice]=useState(''),[failed,fail]=useState(false)
  const typedKey=useRef('')
  const [savedKey,markSaved]=useState(false),[checking,checkingNow]=useState(false)
  const [models,listModels]=useState<string[]>([])
  const [aiStatus,setStatus]=useState<Connection>({type:'idle',msg:'Waiting for provider settings'})
  const [errors,setErrors]=useState<Record<string,string>>({})
  const checkId=useRef(0),generation=useRef(0)
  const aiApi=d.base===deviceRoot?(device?deviceAPI:undefined):bridge
  const auth={base:d.base,key,saved:savedKey&&!key?'1':'0'}
  function readable(e:unknown){return String(e).replace(/^.*Error: /,'')}
  function aiError(e:unknown,phone:string){
    const msg=readable(e)
    setErrors(old=>({...old,[phone]:msg}))
    notice(msg)
    setStatus({type:'error',msg})
    if(/HTTP (401|403)/.test(msg)){generation.current++;allowAI(false);if(autoSince&&aiAllowed)void replyMode(false)}
    set(old=>({...old,audit:[new Date().toLocaleString()+' · AI failed · '+msg,...old.audit].slice(0,500)}))
  }
  async function syncProvider(action='status'){
    if(d.base===deviceRoot||!bridge||!d.base||(action==='status'&&typedKey.current))return
    const id=++checkId.current
    checkingNow(true)
    setStatus({type:'idle',msg:action==='forget'?'Removing key…':'Checking provider…'})
    let stored=false
    try{
      if(bridge.credential)stored=await bridge.credential({action,base:d.base,key:action==='save'?key:''})
      if(checkId.current!==id)return
      markSaved(stored)
      if(action!=='status'){typedKey.current='';secret('');generation.current++;allowAI(false);if(autoSince&&aiAllowed)void replyMode(false)}
      if(action==='forget'){listModels([]);setStatus({type:'idle',msg:'Key cleared for this URL.'});return}
      if(!stored&&!['localhost','127.0.0.1','[::1]'].includes(new URL(d.base).hostname)){
        setStatus({type:'idle',msg:'No saved API key. Enter your key in AI assistant or use Fetch models for a keyless provider.'})
        return
      }
      const ids=await bridge.models({base:d.base,key:'',saved:stored?'1':'0'})
      if(checkId.current!==id)return
      listModels(ids)
      setStatus({type:'idle',msg:ids.length+' models loaded. '+(d.model&&!ids.includes(d.model)?'Selected model missing from list. ':'')+'Test connection to verify chat access.'})
    }catch(e){if(checkId.current===id)setStatus({type:'error',msg:readable(e)})}
    finally{if(checkId.current===id)checkingNow(false)}
  }
  useEffect(()=>{
    markSaved(false);listModels([]);secret('')
    if(d.accepted&&d.base){
      const scheduled=checkId.current;const timer=setTimeout(()=>{if(scheduled===checkId.current)void syncProvider()},650)
      return ()=>{clearTimeout(timer);checkId.current++;checkingNow(false)}
    }
  },[d.base,d.accepted])
  const ref=useRef<HTMLInputElement>(null),file=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    document.title=phoneUI?'NX Agent Phone':'NX Agent Desktop'
    const timer=setInterval(()=>tick(Date.now()),1000)
    const keydown=(e:KeyboardEvent)=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName||'')){e.preventDefault();expand(true);setTimeout(()=>ref.current?.focus(),50)}}
    document.addEventListener('keydown',keydown)
    function event(u:Update){
      if(u.receipt){set(old=>({...old,messages:old.messages.map(m=>m.uid===u.uid?{...m,receipt:Math.max(m.receipt||0,u.receipt!)}:m)}));return}
      const body=u.body
      if(body&&u.jid){
        const c=contact(u.name||'',u.id+'/'+u.jid)
        set(old=>receive(old,old.contacts.find(x=>x.phone===c.phone)||c,body,u.uid,u.attachment,u.plan))
      }else update(s=>({...s,[u.id]:u}))
    }
    const off=bridge?.listen(event)
    let stopped=false
    bridge?.state().then(arr=>{
      if(stopped)return
      arr.forEach(event)
      if(d.accepted)for(const n of d.numbers){
        if(n.reconnect&&!arr.some(x=>x.id===n.id))bridge.connect(n.id).catch(e=>notice(readable(e)))
      }
    }).catch(e=>notice(readable(e)))
    return ()=>{stopped=true;clearInterval(timer);off?.();document.removeEventListener('keydown',keydown)}
  },[])
  // Acknowledge the exact save request only after its workspace write completes.
  type SaveRequest={scope:string,kind:'auto'|'knowledge'|'number'}
  const [request,requestSave]=useState<SaveRequest>()
  const [ack,acknowledge]=useState<{request:SaveRequest,time:string}>()
  const pendingSave=request&&ack?.request!==request
  const priorProducts=useRef(d.products)
  const savingCatalog=useRef(false)
  useEffect(()=>{
    let current=true
    if(priorProducts.current!==d.products){
      priorProducts.current=d.products
      savingCatalog.current=true
      notice('Saving catalog…')
    }
    async function persist(){
      try{
        if(bridge)await bridge.write(JSON.stringify(d))
        else localStorage.setItem(storage,JSON.stringify(d))
        if(!current)return
        fail(false)
        if(request&&request!==ack?.request){
          acknowledge({request,time:new Date().toLocaleTimeString()})
          if(request.kind==='number')notice('Number details saved')
        }
        if(savingCatalog.current){savingCatalog.current=false;notice('Catalog saved')}
      }catch{if(current){fail(true);notice('')}}
    }
    void persist()
    return ()=>{current=false}
  },[d,request])
  useEffect(()=>{document.querySelector('#nx .thread')?.scrollTo(0,1e8)},[phone,p,d.messages.length])
  const [scope,setScope]=useState(''),[editId,setEditId]=useState('')
  useEffect(()=>{document.querySelector('#nx main')?.scrollTo(0,0)},[p,editId,scope])
  const [depth,setDepth]=useState(0)
  const account=d.numbers.find(n=>n.id===scope)
  const editingAccount=d.numbers.find(n=>n.id===editId)
  const displayChat=(value:string)=>value.includes('/')?(accountOf(d,value)?.name||'Removed number')+' · '+(value.endsWith('@lid')?'Chat '+value.split('@')[0].slice(-4):value.split('/')[1].split('@')[0]):value
  function route(n:number,target='',edit='',level=0){
    if(window.matchMedia?.('(max-width:800px)').matches)expand(false)
    if(n===4)choose('All')
    if([20,28,29].includes(n))category(n===20?'Order':n===28?'Booking':'Lead')
    groupSet([]);page(n);setScope(target);setEditId(edit);setDepth(level);search('');filter('');notice('')
  }
  function go(n:number,target='',edit=''){
    if(n===4&&p===4)pick('')
    if(n===p&&target===scope&&edit===editId){if(window.matchMedia?.('(max-width:800px)').matches)expand(false);return}
    window.history?.pushState({nx:true,n,target,edit,level:depth+1},'')
    route(n,target,edit,depth+1)
  }
  function back(){if(depth)window.history.back();else route(0)}
  useEffect(()=>{
    if(!window.history)return
    window.history.replaceState({nx:true,n:0,level:0},'')
    const pop=(e:PopStateEvent)=>{if(e.state?.nx)route(e.state.n,e.state.target,e.state.edit,e.state.level)}
    const keys=(e:KeyboardEvent)=>{if(e.altKey&&e.key==='ArrowLeft'&&window.history.state?.level){e.preventDefault();window.history.back()}}
    window.addEventListener('popstate',pop);window.addEventListener('keydown',keys)
    return ()=>{window.removeEventListener('popstate',pop);window.removeEventListener('keydown',keys)}
  },[])
  const readyChats=(n:Account)=>contacts.filter(c=>c.consent&&!paused(c)&&!blocked(d,c.phone)&&c.phone.startsWith(n.id+'/')).length
  const backButton=(depth||p!==0)?<button className="nxBack" title="Go back (Alt + Left)" aria-label="Go back" onClick={back}><ArrowLeft size={19}/></button>:null
  function changeNumber(id:string,delta:Partial<Account>){
    set(old=>({...old,numbers:old.numbers.map(n=>n.id===id?{...n,...delta}:n)}))
  }
  function saveKnowledge(delta:Partial<Knowledge>){
    requestSave({scope,kind:'auto'})
    set(old=>scope?{...old,numbers:old.numbers.map(n=>n.id===scope?{...n,kb:{...(n.kb||{info:'',agent:defaults.agent}),...delta}}:n)}:{...old,...delta})
  }
  function switchKnowledge(n:Account,shared:boolean){
    if(!confirm('Change knowledge for '+n.name+'? Pending automatic reply drafts for this number will be removed. Older messages stay in Chats but are excluded from new AI prompts.'))return
    requestSave({scope:n.id,kind:'auto'})
    generation.current++
    const since=Date.now()
    set(old=>({...old,queue:old.queue.filter(t=>!t.replyTo||!t.phone.startsWith(n.id+'/')),numbers:old.numbers.map(x=>x.id===n.id?{...x,shared,since,aiOff:shared?x.aiOff:false,reviewOnly:x.reviewOnly||(!shared&&x.aiOff),kb:x.kb||{info:'',agent:defaults.agent}}:x)}))
  }
  function patch(change:Partial<DB>){set(old=>({...old,...change}))}
  const contacts=d.contacts, active=contacts.find(c=>c.phone===phone)||contacts[0]
  const selected=active?.phone||''
  useEffect(()=>{attach(undefined);detail(false)},[selected])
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
    if(!active||!aiApi||!d.model)return notice('Choose a chat and set your model first.')
    if(!confirm('Share recent messages and business context with '+d.base+' to suggest an order, booking or lead?'))return
    wait(true)
    try{
     const result=await aiApi.draft({...auth,model:d.model,prompt:'Extract a business record. Only return JSON {"kind":"Order|Booking|Lead","title":"description","amount":0,"when":"YYYY-MM-DDTHH:mm or empty"}. Return null for no request. Use only explicit facts. '+context(d,active,live)})
     const value=JSON.parse(result.replace(/^```(json)?/i,'').replace(/```$/,'').trim())
     if(!value||!['Order','Booking','Lead'].includes(value.kind)||typeof value.title!=='string'||!Number.isFinite(value.amount)||value.amount<0)throw Error('No complete suggestion. Use the manual record form.')
     const when=typeof value.when==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value.when)?value.when:''
     if(confirm('Save '+value.kind+' for '+active.name+'?\n'+value.title+' · ₹'+value.amount+' '+when)){
      set(old=>({...old,tickets:[{id:id(),phone:selected,title:value.title,kind:value.kind,when,amount:value.amount,time:Date.now(),state:'New'},...old.tickets]}));go(value.kind==='Booking'?28:value.kind==='Lead'?29:20)
     }
    }catch(e){notice(String(e))}finally{wait(false)}
  }
  async function ai(){
    const prompt=thread.filter(m=>!m.out&&(!live||m.uid)).at(-1)?.text
    if(!aiApi||!prompt||!d.model.trim())return notice('Start a model in AI assistant and add an incoming message first.')
    if(checking)return notice('Wait for the provider check to finish.')
    if(d.base!==deviceRoot&&!window.confirm('Share recent messages, business info and product prices with '+d.base+' for a draft?'))return
    wait(true);notice('')
    try{const result=await aiApi.draft({model:profile(d,active)?.model||d.model,...auth,prompt:context(d,active,live)});if(modeRef.current===live){setDraft(result);setErrors(old=>({...old,[selected]:''}));setStatus({type:'ok',msg:'Chat completion succeeded.'})}}catch(e){aiError(e,selected)}finally{wait(false)}
  }
  const schedules=upcoming.length?upcoming.map(j=><button className="line" key={j.i} onClick={()=>campaign(j.i)}><b>{new Date(j.when).toLocaleString()}</b>{j.name} · {Date.parse(j.when)<=now?'Due for review':'Planned'}</button>):<p>No schedules yet. <button onClick={()=>campaign()}>Plan a campaign</button></p>
  const [tab,choose]=useState('All'),[details,detail]=useState(false),[attachment,attach]=useState<Attachment>(),[health,stats]=useState<Record<string,{sent:number,failed:number,attempts:number}>>({})
  const latest=new Map<string,typeof d.messages[number]>()
  const unread=new Map<string,number>()
  const seen=new Map(d.contacts.map(c=>[c.phone,c.readAt||0]))
  for(const m of d.messages){
    if(!m.quiet)latest.set(m.phone,m)
    if(!m.out&&m.time>(seen.get(m.phone)||0))unread.set(m.phone,(unread.get(m.phone)||0)+1)
  }
  const newest=useRef(latest)
  newest.current=latest
  const canRetry=useRef<(address:string)=>boolean>(()=>false)
  canRetry.current=address=>aiAllowed&&!blocked(d,address)&&d.contacts.some(x=>x.phone===address&&!paused(x)&&x.consent!==false)&&!!accountOf(d,address)&&!accountOf(d,address)?.aiOff
  const pending=unread.size
  const threads=shown.filter(c=>tab==='All'||(tab==='Unread'?unread.has(c.phone):paused(c))).sort((a,b)=>(latest.get(b.phone)?.time||0)-(latest.get(a.phone)?.time||0))
  const lastTime=latest.get(selected)?.time
  useEffect(()=>{
   if(p===4&&(phone||!window.matchMedia?.('(max-width:800px)').matches)&&lastTime&&lastTime>(active?.readAt||0))set(old=>({...old,contacts:old.contacts.map(c=>c.phone===selected?{...c,readAt:lastTime}:c)}))
  },[p,selected,lastTime,phone])
  useEffect(()=>{if(!bridge||!d.accepted||![0,1,22].includes(p))return
    const refresh=()=>bridge.health().then(stats).catch(e=>notice(String(e)))
    refresh();const interval=setInterval(refresh,30000);return ()=>clearInterval(interval)
  },[p,d.accepted])
  async function fileData(f?:File){
   if(!f)return
   if(!['video/mp4','application/pdf','image/jpeg','image/png','image/webp','text/plain'].includes(f.type)||f.size>5*1024*1024){notice('Use an image, PDF, text or MP4 under 5 MB.');return}
   return new Promise<Attachment>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({name:f.name,type:f.type,data:String(reader.result)});reader.onerror=reject;reader.readAsDataURL(f)})
  }
  const [snapshots,showBackups]=useState<Snapshot[]>([]),[proposals,suggest]=useState<Proposal[]>([])
  useEffect(()=>{
   if(!bridge||!d.accepted)return
   if(p===17)bridge.backups().then(showBackups).catch(e=>notice(String(e)))
   if(p===18&&d.mcpDrafts&&d.mcp)bridge.proposals().then(suggest).catch(e=>notice(String(e)))
  },[p,d.accepted,d.mcpDrafts,d.mcp])
  const [removing,removeBusy]=useState('')
  async function removeNumber(id:string,name:string){
    if(!bridge||removing||live||sending||changing)return
    const isDefault=sender===id
    if(!confirm('Remove '+name+'? NX will attempt to log out, delete its local pairing, archive its chats and cancel its queued drafts.'+(isDefault?' Imported-contact drafts will also be cancelled and campaigns paused.':'')+' Chat history will remain.'))return
    removeBusy(id);generation.current++;allowAI(false)
    try{
      const {loggedOut}=await bridge.remove(id)
      const nextId=crypto.randomUUID()
      set(old=>withoutNumber(old,id,nextId))
      update(old=>Object.fromEntries(Object.entries(old).filter(([k])=>k!==id)))
      notice(loggedOut?'Logged out and removed.':'Local pairing deleted. Check WhatsApp → Linked devices and unlink this session there if still listed.')
    }catch(e){notice(readable(e))}finally{removeBusy('')}
  }
  const numbers=()=>d.numbers.map(n=>{
    const h=health[n.id]
    const s=status[n.id]
    const connected=['Connecting','Connected','Scan QR'].includes(s?.status)
    const kb=separate(n)?n.kb!:d
    return <article className="accountCard" key={n.id}><div className="line">
      <Avatar n={n}/>
      <div className="grow"><strong>{n.name}</strong>{n.label&&<small>{n.label}</small>}{n.description&&<small>{n.description}</small>}
        <small>{h?.sent||0} sent today · {h?.failed||0} unconfirmed · {d.messages.filter(m=>m.phone.startsWith(n.id+'/')&&!m.out).length} received</small></div>
      <span className={s?.status==='Connected'?'green':'amber'}>{s?.status||'Not connected'}</span>
      {p===1&&<button className="dark" disabled={!bridge||!!removing} onClick={()=>{if(connected&&n.reconnect)changeNumber(n.id,{reconnect:false});(connected?bridge?.stop:bridge?.connect)?.(n.id).catch(e=>notice(readable(e)))}}>{connected?'Disconnect':'Link number'}</button>}
      {p===1&&<Actions n={n} edit={()=>go(1,'',n.id)} knowledge={()=>go(23,n.id)} settings={()=>go(17,n.id)} remove={()=>removeNumber(n.id,n.name)} locked={!bridge||!!removing||sending||changing} live={live}/>}
      </div>
      {p===1&&<div className="accountLinks"><button onClick={()=>go(23,n.id)}><BookOpen size={15}/>{separate(n)?'Own knowledge':'Shared knowledge'} · {kb.webPages?.length||0} pages</button>
      <button onClick={()=>go(17,n.id)}>{n.reviewOnly?'Review only':n.aiOff?'Rules only':d.profiles?.find(a=>a.id===n.profile)?.name||'Default AI'} · Reply settings</button></div>}
      {p===1&&s?.qr&&<img width="260" src={s.qr} alt="WhatsApp pairing QR"/>}</article>
  })
  const nav=(i:number)=>{const Icon=icons[i];return <button key={i} aria-label={pages[i]} aria-current={p===i?'page':undefined} title={pages[i]} className={p===i?'on':''} onClick={()=>go(i)}><Icon size={18}/><span>{pages[i]}{i===4&&pending>0&&<b className="count">{pending}</b>}</span></button>}
  const [agreed,agree]=useState(false),[live,arm]=useState(false),[sending,lock]=useState(false)
  const [groupList,groupSet]=useState<{name:string,id:string}[]>([])
  const [sample,test]=useState(''),[kind,category]=useState('Order')
  const [aiAllowed,allowAI]=useState(false)
  const requests=useRef(new Set<string>())
  const aiStart=useRef(Infinity)
  const sender=d.sender||d.numbers[0].id
  const who=(s:string)=>contacts.find(c=>c.phone===s)?.name||s
  function queue(t:Task){set(old=>({...old,queue:[...old.queue.filter(x=>t.source!=='Manual'||x.phone!==t.phone||!x.replyTo||!!x.simulation===live),t]}));notice(live?'':'Simulation draft queued. No message sent.')}
  function cancel(t:Task){set(old=>({...old,queue:old.queue.filter(x=>x.id!==t.id)}))}
  const [changing,switching]=useState(false),transition=useRef(false)
  async function changeMode(target:boolean){
    if(!bridge||removing||transition.current||target===live)return
    if(target&&(attachment||Object.values(drafts).some(t=>t.trim()))&&!confirm('Discard unsaved chat drafts and attachments before entering Live mode?'))return
    transition.current=true;switching(true)
    try{
      const enabled=await bridge.live(target)
      generation.current++;modeRef.current=enabled
      setAutoSince(0);arm(enabled);authorize({});allowAI(false);attempted.current.clear()
      if(enabled!==live){write({});attach(undefined);edit(emptyJob);index(-1)}
      notice(enabled?'Live mode enabled. Choose Auto-reply in Settings or review each reply.':target?'Live activation cancelled. Simulation remains active.':'Simulation enabled. Prior permissions cleared.')
    }catch(e){notice(String(e))}
    finally{transition.current=false;switching(false)}
  }
  const modePicker=<div className="modePicker" role="group" aria-label="Delivery mode">
    <button aria-pressed={!live} disabled={changing||sending||!live} onClick={()=>changeMode(false)}>Simulation</button>
    <button aria-pressed={live} disabled={changing||sending||live||failed||!bridge} onClick={()=>changeMode(true)}>Live</button>
  </div>
  function simulate(tasks:Task[]){
    if(live||changing||!tasks.length)return
    set(old=>simulateTasks(old,tasks.map(x=>x.id)))
    notice('Simulation recorded locally. No customer message sent.')
  }
  const [cloud,setCloud]=useState({object:'',token:'',version:''})
  const [autoSince,setAutoSince]=useState(0)
  useEffect(()=>{
    if(!live||!bridge?.mode||changing)return
    let active=true
    const sync=()=>bridge.mode!().then(on=>{
      if(active&&!on&&!transition.current){
        generation.current++;modeRef.current=false;arm(false);setAutoSince(0);allowAI(false);authorize({})
        notice('Live session ended. Start Live auto-reply again to resume.')
      }
    }).catch(()=>{})
    sync()
    const interval=setInterval(sync,5000)
    return ()=>{active=false;clearInterval(interval)}
  },[live,changing,p])
  async function replyMode(enabled:boolean,withAI=false){
    if(!bridge||(!live&&!withAI)||transition.current||sending||removing)return
    transition.current=true;switching(true)
    try{
      if(withAI){
        if(!linked||!d.numbers.some(n=>status[n.id]?.status==='Connected'&&!n.aiOff&&!n.reviewOnly))return notice('Link a number with AI enabled in Numbers.')
        if(!aiApi||!d.model.trim()||!d.base)return notice('Choose an AI provider and model first.')
        if(!d.limit||d.start>=d.end)return notice('Choose valid sending hours and a positive daily limit.')
        if(!confirm('Start Live auto-reply on enabled numbers? Direct messages will receive real replies without review. Guided accounts answer incoming enquiries immediately, including first-time customers. The AI receives recent chat context, business knowledge and collected answers at '+d.base+'. Provider charges may apply.'+(!live?' Switching to Live clears unsaved chat text and attachments.':'')))return
        notice('Verifying chat access…')
        await aiApi.draft({...auth,model:d.model,prompt:'Connection test. Return just OK.'})
        setStatus({type:'ok',msg:'Chat access verified for '+d.model})
      }
      if(enabled&&(!live||(bridge.mode&&!await bridge.mode()))){
        const approved=await bridge.live(true)
        arm(approved);modeRef.current=approved;setAutoSince(0);authorize({});allowAI(false)
        if(!approved)return notice('Live activation cancelled. No messages sent.')
        write({});attach(undefined);edit(emptyJob);index(-1);attempted.current.clear()
      }
      const start=Date.now()
      const on=await bridge.permit({replies:true,enabled,guided:withAI})
      if(on&&withAI){aiStart.current=start;allowAI(true)}
      setAutoSince(on?start:0)
      authorize(old=>Object.fromEntries(Object.entries(old).filter(([id])=>d.jobs.some(j=>j.id===id))))
      notice(on?'Auto-reply enabled for new eligible chats.':'Replies now wait for review.')
    }catch(e){notice(readable(e));if(withAI)setStatus({type:'error',msg:readable(e)})}finally{transition.current=false;switching(false)}
  }
  function eligible(t:Task){
    if(t.after){
      const last=latest.get(t.phone)
      return !!(autoSince&&aiAllowed&&last?.out&&last.uid===t.after&&last.time>=autoSince&&now-last.time<86400000&&accountOf(d,t.phone)?.checkIn&&d.contacts.some(c=>c.phone===t.phone&&c.stage==='Qualified'&&c.consent))
    }
    if(t.guided&&(!aiAllowed||!accountOf(d,t.phone)?.guided))return false
    if(!t.job&&accountOf(d,t.phone)?.reviewOnly)return false
    if(t.source==='AI'&&d.numbers.find(n=>t.phone.startsWith(n.id+'/'))?.aiOff)return false
    if(t.job)return permits[t.job]>now&&!d.jobs.find(j=>j.id===t.job)?.paused
    const m=latest.get(t.phone)
    return !!t.replyTo&&!!m&&!m.out&&m.uid===t.replyTo&&now-m.time<300000&&
      (autoSince>0?m.time>=autoSince:permits[t.phone]>now)
  }
  const [permits,authorize]=useState<Record<string,number>>({})
  const attempted=useRef(new Set<string>()),nextTry=useRef(0)
  async function approve(scope:string,job=false){
    if(!bridge)return
    const enabled=!(permits[scope]>Date.now())
    try{
     const expires=await bridge.permit(job?{job:scope,enabled}:{phone:scope,enabled})
     authorize(old=>!enabled&&job?Object.fromEntries(Object.entries(old).filter(([id])=>id.includes('/'))):{...old,[scope]:expires})
    }catch(e){notice(String(e))}
  }
  useEffect(()=>{
    if(!live){authorize({});return}
  },[live])
  useEffect(()=>{
    if(!live||changing||failed||sending||!d.accepted||nextTry.current>now)return
    const hour=new Date(now).getHours()
    if(hour<d.start||hour>=d.end)return
    const task=d.queue.find(t=>!t.simulation&&t.due<=now&&!attempted.current.has(t.id)&&eligible(t)&&status[t.phone.includes('/')?t.phone.split('/')[0]:sender]?.status==='Connected'&&d.contacts.some(c=>c.phone===t.phone&&(c.consent||t.guided&&c.consent!==false)&&!paused(c))&&!blocked(d,t.phone))
    if(task){
      attempted.current.add(task.id);nextTry.current=now+Math.max(6,d.pace||0)*1000
      void deliver(task,false,true)
    }
  },[now,live,sending,failed,d.queue,permits,autoSince,changing])
  async function deliver(t:Task,official=false,automatic=false){
    if(!bridge||sending||changing||!live||t.simulation)return
    lock(true)
    try{
      const result=await bridge.send(t.id,official?cloud:undefined,automatic)
      if(!result)return
      const {follow,...receipt}=result
      set(old=>{
        const queue=old.queue.filter(x=>x.id!==t.id&&(x.phone!==t.phone||!x.after&&(t.source!=='Manual'||!x.replyTo||!!x.simulation===live)))
        if(follow&&old.messages.filter(m=>m.phone===t.phone&&!m.quiet).at(-1)?.uid===t.replyTo)queue.push(follow)
        return {...old,queue,contacts:t.after?old.contacts.map(c=>c.phone===t.phone&&c.stage==='Qualified'?{...c,stage:'Follow-up'}:c):old.contacts,
          messages:[...old.messages,{campaignId:t.job,phone:t.phone,out:true,text:t.text||t.file?.name||'Attachment',time:Date.now(),live:true,auto:automatic,...receipt}]}
      })
      if(!automatic)notice('Accepted by WhatsApp. Receipts update separately.')
    }catch(e){const msg=readable(e);notice(msg);set(old=>({...old,queue:t.job?old.queue.map(x=>x.id===t.id?{...x,problem:msg}:x):old.queue,audit:[new Date().toLocaleString()+' · Send failed · '+who(t.phone)+' · '+msg,...old.audit].slice(0,500)}))}finally{lock(false)}
  }
  function download(name:string,body:string){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  function exportRows(rows:(string|number)[][]){
    download('nx-export.csv','\ufeff'+rows.map(r=>r.map(x=>'"'+String(x).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'))
  }
  function record(ticket:Ticket,state:string){
    const next={...ticket,state}
    const tasks=d.queue.filter(t=>t.ticket!==ticket.id)
    if(!blocked(d,ticket.phone)&&state!==ticket.state){
      tasks.push({...makeTask(ticket.phone,ticket.title+' — '+state,'Status update'),ticket:ticket.id})
      if(state==='Delivered')tasks.push({...makeTask(ticket.phone,'How was your experience with '+ticket.title+'?','Review request',Date.now()+86400000),ticket:ticket.id})
    }
    patch({tickets:d.tickets.map(x=>x===ticket?next:x),queue:tasks})
  }
  const reports=Array.from({length:30},(_,i)=>{
    const dt=new Date(now);dt.setDate(dt.getDate()-i)
    const match=(n:number)=>dateKey(n)===dt.toDateString()
    const msgs=d.messages.filter(m=>match(m.time)),orders=d.tickets.filter(t=>t.kind==='Order'&&match(t.time))
    return [dt.toLocaleDateString('en-GB'),msgs.filter(m=>!m.out&&m.uid).length,msgs.filter(m=>m.live).length,contacts.filter(c=>c.created&&match(c.created)).length,orders.length,orders.filter(t=>t.state==='Delivered').reduce((s,t)=>s+t.amount,0)]
  })
  const chatOverride=Object.keys(permits).some(k=>k.includes('/')&&permits[k]>now)
  const aiButton=<button disabled={!!autoSince||checking&&!aiAllowed} onClick={()=>{if(aiAllowed){generation.current++;return allowAI(false)}if(!d.model||!d.base)return notice('Set the model and URL first.');if(confirm('Automatically share recent incoming chats, product prices and business info with '+d.base+' for drafts this session?')){aiStart.current=Date.now();allowAI(true)}}}>{aiAllowed?'Stop AI drafting':'Prepare drafts for review'}</button>
  const reportHead=['Date','Incoming','Sent','Contacts','Orders','Delivered ₹']
  function reason(t:Task){
    if(t.simulation)return ''
    const c=d.contacts.find(x=>x.phone===t.phone)
    if(blocked(d,t.phone))return 'Opted out · sending blocked'
    if(!c)return 'Contact missing'
    if(!c.consent&&!t.guided)return 'Consent missing · record only if the contact agreed'
    if(t.phone.includes('/')&&!d.numbers.some(n=>t.phone.startsWith(n.id+'/')))return 'Sender removed'
    if(t.after&&!eligible(t))return "Follow-up inactive. Cancel this reminder."
    if(t.guided&&!eligible(t))return 'Guided reply expired or paused. Wait for a new customer message.'
    if(t.source==='Manual'&&!t.job)return ''
    if(c.human)return 'Human handover · reply manually or resume rules'
    if(paused(c))return 'Automation paused · resume AI in Chats'
    return ''
  }
  function autoPending(t:Task){return live&&!t.simulation&&eligible(t)&&!reason(t)&&!attempted.current.has(t.id)}
  const outbox=(list:Task[])=>list.length?list.slice().sort((a,b)=>a.due-b.due).map(t=><div className="line task" key={t.id}>
    {t.file&&<small>{t.file.name}</small>}{t.photo&&<img src={t.photo} width="60" alt="Attachment"/>}
    <div className="grow">{autoPending(t)&&<b className="green">Automatic delivery</b>}<strong>{who(t.phone)} · {t.source}</strong><small>{displayChat(t.phone)} · {autoPending(t)?'Queued for automatic delivery':t.guided?'Awaiting a new message':t.due>now+60000?new Date(t.due).toLocaleString():t.due>now?Math.ceil((t.due-now)/1000)+'s to review':'Ready for review'}</small><p>{t.text}</p>{p!==4&&live&&reason(t)&&<small role="status">{reason(t)} {contacts.some(c=>c.phone===t.phone)&&<button onClick={()=>{pick(t.phone);go(4);detail(true)}}>Chat details</button>}</small>}</div>
    <button disabled={sending} onClick={()=>cancel(t)}>Cancel</button>
    {live&&!t.simulation&&cloud.token&&!t.file&&!t.photo&&!t.phone.includes('/')&&<button disabled={!!reason(t)||!live||failed||sending||t.due>now} onClick={()=>deliver(t,true)}>Review Cloud send</button>}
    {t.simulation?(live?<span className="amber">Simulation only</span>:<button disabled={changing} onClick={()=>simulate([t])}>Simulate send</button>):!live?<span className="amber">Live draft · paused</span>:autoPending(t)||t.guided?null:t.due>now?<button onClick={()=>patch({queue:d.queue.map(x=>x===t?{...x,due:Date.now()}:x)})}>Review now</button>:<button className="dark" disabled={!!reason(t)||!live||sending||failed} onClick={()=>deliver(t)}>Review & send</button>}
  </div>):<p>Nothing waiting for review.</p>
  const channel=p===2?'Social':p===6?'Comments':p===11?'Status':'Planner'
  const liveMessages=today.filter(m=>m.live)
  const rate=(min:number)=>liveMessages.length?(100*liveMessages.filter(m=>(m.receipt||0)>=min).length/liveMessages.length).toFixed(1)+'%':'—'
  useEffect(()=>{
    if(!d.accepted)return
    set(old=>schedule(old,Date.now(),live))
  },[now,d.accepted,live])
  useEffect(()=>{
    if(!aiAllowed||!bridge||!aiApi||!d.model.trim()||!d.accepted)return
    const seen=new Set<string>()
    const timers:ReturnType<typeof setTimeout>[]=[]
    for(const m of [...d.messages].reverse()){
    if(m.time<aiStart.current||Date.now()-m.time>60000)break
    if(m.quiet||seen.has(m.phone))continue
    seen.add(m.phone)
    if(m.out||m.silent||!m.uid||requests.current.has(m.uid))continue
    const c=d.contacts.find(x=>x.phone===m.phone)
    const account=d.numbers.find(n=>m.phone.startsWith(n.id+'/'))
    if(!account||account.aiOff||!c||(live&&!c.consent&&!m.guided)||(live&&account.guided&&autoSince&&!m.guided)||blocked(d,m.phone)||paused(c)||d.queue.some(x=>x.phone===c.phone&&!!x.simulation!==live&&(x.replyTo===m.uid||x.source==='Manual'&&!x.job)))continue
    const uid=m.uid
    const inSimulation=!modeRef.current
    const timer=setTimeout(()=>{
      const run=generation.current
      if(requests.current.has(uid))return
      requests.current.add(uid)
      const request=()=>aiApi.draft({...auth,model:profile(d,c)?.model||d.model,prompt:context(d,c,live)})
      request().catch(e=>{
        if(!/timed out/i.test(readable(e))||generation.current!==run||newest.current.get(c.phone)?.uid!==uid||!canRetry.current(c.phone))throw e
        return request()
      }).then(text=>{
        if(generation.current!==run)return
        text=text.replace(/\*\*/g,'').replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'$1 $2').trim()
        setErrors(old=>({...old,[c.phone]:''}))
        setStatus({type:'ok',msg:'Chat completion succeeded.'})
        set(old=>(live&&!old.contacts.some(person=>person.phone===c.phone&&(person.consent||m.guided&&person.consent!==false)))||!old.numbers.some(n=>n.id===account.id&&!n.aiOff)||old.messages.filter(x=>!x.quiet&&x.phone===c.phone).at(-1)?.uid!==uid||blocked(old,c.phone)||paused(old.contacts.find(x=>x.phone===c.phone)||c)||old.queue.some(t=>t.phone===c.phone&&!!t.simulation!==live&&(t.replyTo===uid||t.source==='Manual'&&!t.job))?old:{...old,queue:[...old.queue,{...makeTask(c.phone,text,'AI',Date.now()+(autoSince?0:Math.max(5,old.delay)*1000)),guided:m.guided,replyTo:uid,simulation:inSimulation}],audit:[new Date().toLocaleString()+' · AI draft · '+c.name,...old.audit]})
      }).catch(e=>{if(generation.current===run&&newest.current.get(c.phone)?.uid===uid)aiError(e,c.phone)})
    },Math.max(0,m.time+1800-Date.now()))
    timers.push(timer)
    }
    return ()=>timers.forEach(clearTimeout)
  },[aiAllowed,d.messages,d.model,d.base,d.contacts,d.queue,key,live,savedKey,d.numbers])
  const jobs=d.jobs.length?d.jobs.map((j,i)=><CampaignRow key={j.id||i} j={j} d={d} locked={sending||changing} update={set} outbox={()=>go(18)} erase={()=>{
    set(old=>deleteCampaign(old,j.id!))
    if(idx===i){index(-1);edit(emptyJob)}else if(idx>i)index(idx-1)
    notice('Campaign removed. Sent history kept.')
  }} edit={()=>{
    if(j.planned===undefined)campaign(i)
    else{
      edit({...j,planned:undefined,id:undefined,legacy:false,queued:false,paused:false,when:'',repeat:'Once',name:j.name+' (copy)'})
      index(-1);go(9)
    }
    document.querySelector('#nx main')?.scrollTo(0,0)
  }}/>):<p>No campaigns yet.</p>
  if(!d.accepted)return <div id="nx" className="welcome"><section>
    <div className="intro"><h2><Layers color="#0753aa"/> NX Agent {phoneUI?'Phone':'Desktop'}</h2><div><b className="flag">Safety note</b><h1>Before you start</h1><p>Review these settings before connecting your business number.</p></div>
    <div><strong>Included protections</strong>{['Review before sending','Daily attempt limit','Sending hours','Opt-out list'].map(s=><p key={s}><Check size={16} color="#007958"/> {s}</p>)}</div></div>
    <div className="guide">{[Smartphone,ShieldCheck,Users,Clock,Settings2].map((Icon,i)=><div className="line" key={i}><b className="tile"><Icon size={19}/></b><div className="grow"><strong>{['Connect your own account','Start in Simulation','Respect customer consent','Choose your sending hours','Keep local data private'][i]}</strong><p>{['Scan a QR code from Linked devices. NX uses an unofficial WhatsApp connection.','New messages can arrive. Switch to Live for delivery. Optional one-hour approvals allow automatic sends.','Only mark consent when a customer has agreed. STOP blocks drafts for that address.','The default window is 09:00–19:00 local time, with 20 attempts a day. Change it in Settings.','Chats and linked device sessions remain on this device. AI requests share context with your chosen provider.'][i]}</p></div></div>)}
    <div className="line"><label><input type="checkbox" checked={agreed} onChange={e=>agree(e.target.checked)}/>I will contact people with permission and respect opt-outs.</label><button className="dark" disabled={!agreed} onClick={()=>patch({accepted:true})}>Continue</button></div></div>
  </section></div>
  return <div id="nx" className={wide?'':'compact'}>
    <div className="rail"><button aria-label="Toggle navigation" aria-expanded={wide} onClick={()=>expand(!wide)}><Layers color="#0655b7" size={26}/></button>{[0,1,4,7,9].map(nav)}<div className="grow"/><button className={live?'liveDot':'simDot'} onClick={()=>go(17)} title={live?'Live delivery settings':'Simulation settings'}>{live?'LIVE':'SIM'}</button>{[15,17].map(nav)}</div>
    {wide&&<aside><div className="brand"><div><strong>NX Agent</strong><small>{phoneUI?'Phone':'Desktop'} workspace</small></div><button aria-label="Collapse navigation" onClick={()=>expand(false)}><PanelLeft size={18}/></button></div>
    <label><Search size={17}/><input ref={ref} value={q} placeholder="Search" onChange={e=>search(e.target.value)}/>/</label>
    <nav>{[0,1,2,3,4,5,6,7,8,9,10,11,27,12,13,14,15,25,26,23,18,19,20,28,29,21,22,24,16,17].map(i=>pages[i].toLowerCase().includes(q.toLowerCase())&&<div key={i}>{groups[i]&&!q&&<h4>{groups[i]}</h4>}{nav(i)}</div>)}</nav>
    <footer><strong><ShieldCheck size={17}/> {changing?'Switching…':'Delivery mode'}</strong>{modePicker}<button onClick={()=>go(18)}>{d.queue.length} in Outbox</button><button onClick={()=>go(1)}>{linked} linked · Manage numbers</button></footer></aside>}
    <main className={p===4?'inboxMain':''}><header>{backButton}<div><h1>{editingAccount?'Edit number':pages[p]}</h1><p>{new Date(now).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p></div>
      {p!==4&&<Guide pages={pages} page={p} go={go}/>}{[0,7,9].includes(p)&&<><button className="outline" onClick={()=>file.current?.click()}>Import contacts</button><button className="dark" onClick={()=>campaign()}>New campaign</button></>}
      <input hidden type="file" ref={file} accept=".csv,.xlsx" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f){try{add(f.name.toLowerCase().endsWith('.xlsx')?await workbook(f):csv(await f.text()))}catch(e){notice(String(e))}}}}/></header>
    {failed&&<p role="alert">Couldn’t save changes. Keep this screen open and check storage or your connection. <button onClick={()=>set(old=>({...old}))}>Retry save</button></p>}
    {note&&<div className="feedback" role="status">{note}<button aria-label="Dismiss notification" onClick={()=>notice('')}><X size={18}/></button></div>}
    {p===0&&<>
      {(d.queue.length>0||contacts.some(c=>c.human))&&<article><h2>Needs review<button onClick={()=>go(18)}>{d.queue.length} drafts →</button></h2>{contacts.filter(c=>c.human).map(c=><button key={c.phone} onClick={()=>open(c)}>{c.name} · Human handover</button>)}</article>}
      <div className="line providerSummary"><button onClick={()=>go(15)}>AI assistant</button><small role="status" className={aiStatus.type}>{d.base===deviceRoot?deviceStatus():aiStatus.msg}</small><button onClick={()=>go(1)}>{linked} linked</button></div>
      <section className="cards">{['Sent today','Delivered','Read','Auto-replies today'].map((name,i)=>{const Icon=[Send,Check,Eye,Reply][i];return <button key={name} onClick={()=>go([16,16,16,13][i])}>
      <div>{name}<b><Icon size={18}/></b></div><strong>{[liveMessages.length,rate(3),rate(4),liveMessages.filter(m=>m.auto).length][i]}</strong><hr/><small>{['Across '+linked+' linked numbers','Confirmed delivery receipts','Confirmed read receipts',d.rules.filter(r=>r.on).length+' active rules · review required'][i]}</small></button>})}</section>
      <section className="pair">
        <article><div className="heading"><div className="grow"><h2>Messages sent</h2><small>Last {range} days · {total} sent</small></div><span className="legend">■ Sent</span>{[7,30].map(v=><button key={v} className={range===v?'on':''} onClick={()=>period(v)}>{v} days</button>)}</div>
        <div className="plot">{[max,Math.round(max/2),0].map(v=><div key={v}>{v}<hr/></div>)}{!total&&<p>No messages in this period yet.</p>}<section>{chart.map(({day,count},i)=><div title={day.toDateString()+' · '+count} key={i} style={{height:count/max*100+'%'}}><small>{i===range-1?'Today':range===7?day.toLocaleDateString('en',{weekday:'short'}):i%5===0?day.getDate():''}</small></div>)}</section></div></article>
        <article><h2>Up next<button onClick={()=>go(12)}>Schedules</button></h2>{schedules}</article>
      </section>
      <h2>Number health<button onClick={()=>go(1)}>Manage numbers</button></h2>{numbers()}
      <section className="pair"><article><h2>Campaigns<button onClick={()=>go(9)}>All campaigns</button></h2>{jobs}</article><article><h2>Scheduled<button onClick={()=>campaign()}>New schedule</button></h2>{schedules}</article></section>
    </>}
    {p===1&&editingAccount&&<Editor key={editingAccount.id} n={editingAccount} profiles={d.profiles} save={delta=>{requestSave({scope:editingAccount.id,kind:'number'});changeNumber(editingAccount.id,delta);back()}} cancel={back}/>}
    {p===1&&!editingAccount&&<><article><h2>Linked accounts<button onClick={()=>patch({numbers:[...d.numbers,newAccount(crypto.randomUUID(),'Number '+(d.numbers.length+1))]})}>Add number</button></h2>
    <p>{bridge?'Open ⋮ to change the logo, name, knowledge or reply settings for a number.':'Open with the updated Electron launcher to link a number.'}</p></article>{numbers()}</>}
    {p===7&&<article><h2>Contacts · {contacts.filter(c=>!c.archived).length}</h2><p>Import CSV or .xlsx with name in column A and phone in column B of the first sheet. Use text cells with country codes.</p><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);add([[String(f.get('name')),String(f.get('phone'))]]);e.currentTarget.reset()}}><input required name="name" placeholder="Full name"/><input required name="phone" placeholder="Phone with country code"/><button className="dark">Add contact</button></form>
      <Directory d={d} locked={sending||changing} update={set} open={open} check={async c=>{try{notice(c.name+((await bridge?.check({sender,phone:c.phone}))?' · WhatsApp account found':' · No match'))}catch(e){notice(String(e))}}}/></article>}
    {p===5&&<section className="cards">{stages.map(stage=><article key={stage}><h2>{stage}</h2>{contacts.filter(c=>c.stage===stage).map(c=><button className="line" key={c.phone} onClick={()=>open(c)}>{c.name}</button>)}</article>)}</section>}
    {p===4&&<section className={'inbox4 '+(active&&phone?'reading':'listing')}>
     <section className="roster"><h2>{backButton}Chats<Guide pages={pages} page={p} go={go}/><button onClick={()=>go(7)}>New chat</button></h2>
      <label><Search size={17}/><input aria-label="Search chats" placeholder="Search name or number" value={query} onChange={e=>filter(e.target.value)}/></label>
      <div className="tabs">{['All','Unread','AI paused'].map(x=><button key={x} aria-pressed={tab===x} className={tab===x?'on':''} onClick={()=>choose(x)}>{x}{x==='Unread'?' '+pending:''}</button>)}</div>
      <div className="scroll">{threads.map(c=>{const m=latest.get(c.phone);return <button key={c.phone} className={'threadLink '+(c===active?'on':'')} onClick={()=>{pick(c.phone);detail(false);attach(undefined)}}>
       <b className="initial">{c.name[0]?.toUpperCase()}</b><div className="grow"><strong>{c.name}</strong><small>{c.phone.includes('/')?displayChat(c.phone).split(' · ')[0]+' · ':''}{m?.out?'✓ ':''}{m?.text||displayChat(c.phone)}</small></div>
       <div><small>{m?new Date(m.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):''}</small>{unread.has(c.phone)&&<b className="count">{unread.get(c.phone)}</b>}</div></button>})}
       {!threads.length&&<p>No matching chats.</p>}</div>
     </section>
     <section className="conversation">{active?<><div className="peer"><button className="listBack" aria-label="Back to chats" onClick={()=>pick('')}><ArrowLeft size={19}/></button><b className="initial">{active.name[0]}</b><div className="grow"><strong>{active.name}</strong><small>{displayChat(selected)} · {active.stage} {active.owner?' · '+active.owner:''}</small></div>
       <button className="outline" onClick={()=>{if(!paused(active)&&permits[selected]>now)void approve(selected);change(active,{pauseUntil:paused(active)?0:Date.now()+86400000,human:false,cursor:undefined})}}>{paused(active)?'Resume AI':'Pause AI 24 h'}</button><button onClick={()=>detail(!details)}>{details?'Close':'Details'}</button></div>
       {live&&<div className="chatState"><span>{blocked(d,selected)?'Opted out':active.guide&&accountOf(d,selected)?.guided&&autoSince&&aiAllowed&&!paused(active)?'Direct replies on · '+active.stage:!active.consent?'Consent needed before sending':paused(active)?'Automation paused':!selected.includes('/')?'Imported contact':status[selected.split('/')[0]]?.status!=='Connected'?'Sender offline':accountOf(d,selected)?.aiOff?'AI disabled for this number':accountOf(d,selected)?.reviewOnly||!autoSince&&!(permits[selected]>now)?'Review replies':aiAllowed?'AI auto-reply on':'Rules only'}</span>
       {!blocked(d,selected)&&!active.consent&&!active.guide?<button onClick={()=>{if(confirm('Has this customer agreed to receive messages from this business?'))change(active,{consent:true})}}>Record consent</button>:<button onClick={()=>go(17,accountOf(d,selected)?.id)}>Reply settings</button>}
       {active.consent&&!paused(active)&&!autoSince&&!accountOf(d,selected)?.reviewOnly&&selected.includes('/')&&!selected.endsWith('@g.us')&&<button onClick={()=>approve(selected)}>{permits[selected]>now?'Stop auto-reply':'Allow for 1 hour'}</button>}</div>}
       {details&&<div className="customer"><Guide key={active.phone} pages={pages} page={p} go={go} client={active} update={clientSteps=>change(active,{clientSteps})}/>{active.guide&&<p>Enquiry notes · {[active.guide.location,active.guide.pin,active.guide.occasion,active.guide.budget&&'Budget ₹'+active.guide.budget,active.guide.interest].filter(Boolean).join(' · ')||'No details shared yet'}</p>}<div className="fields"><select aria-label="Lead stage" value={active.stage} onChange={e=>change(active,{stage:e.target.value,followAt:e.target.value==='Won'?undefined:active.followAt})}>{stages.map(s=><option key={s}>{s}</option>)}</select>
       <select aria-label="AI agent" value={active.profile||''} onChange={e=>change(active,{profile:e.target.value})}><option value="">Default agent</option>{d.profiles?.map(a=><option value={a.id} key={a.id}>{a.name}</option>)}</select>
       <input placeholder="Private notes" value={active.notes} onChange={e=>change(active,{notes:e.target.value})}/><input placeholder="Contact list" value={active.list||''} onChange={e=>change(active,{list:e.target.value})}/>
       <input placeholder="Assign staff member" value={active.owner||''} onChange={e=>change(active,{owner:e.target.value})}/></div>
       <div className="tools"><button disabled={blocked(d,selected)} onClick={()=>{if(confirm(active.consent?'Withdraw consent and stop automation?':'Has the customer agreed to outbound messages?'))change(active,{consent:!active.consent})}}>{blocked(d,selected)?'Opted out':active.consent?'Consent recorded ✓':'Record campaign consent'}</button><button onClick={()=>change(active,{human:!active.human,pauseUntil:0})}>{active.human?'Resume rules':'Human handover'}</button><button onClick={()=>go(20)}>New order</button><button disabled={busy} onClick={extract}>Extract with AI</button><button onClick={()=>go(21)}>Follow up</button></div>
       {catalog(d.products,accountOf(d,selected)).map(x=><button key={x.id} disabled={blocked(d,selected)} onClick={()=>queue({...makeTask(selected,'','Product'),...productReply(x),productId:x.id,simulation:!live})}>{x.name} · ₹{x.price}</button>)}</div>}
      <div className="thread">{thread.map((m,i)=><div key={i} className={m.out?'out':''}>{m.auto&&<small>Automated reply</small>}{m.text}{m.attachment&&<button disabled={busy} onClick={async()=>{wait(true);try{const analysis=await bridge?.media({uid:m.uid,...auth,model:m.attachment==='voice'?d.voiceModel:d.model});if(analysis===null)notice('This attachment is no longer cached. Ask the sender to resend it, then analyze the new message.')
        else if(analysis)set(old=>({...old,messages:old.messages.map(x=>x.uid===m.uid?{...x,analysis}:x)}))}catch(e){notice(readable(e))}finally{wait(false)}}}>{busy?'Please wait…':m.analysis?'Analyze again':'Analyze '+m.attachment}</button>}{m.analysis&&<p>{m.analysis}</p>}<small>{m.live?(m.receipt||0)>=4?'Read':(m.receipt||0)>=3?'Delivered':'Sent':m.out?m.auto?'Rule preview':'Simulated':m.uid?'Received':'Test input'} · {new Date(m.time).toLocaleTimeString()}</small></div>)}</div>
      {d.queue.some(t=>t.phone===selected)&&<div className="pending">{outbox(d.queue.filter(t=>t.phone===selected))}</div>}
      {errors[selected]&&<div role="alert" className="line"><small>{errors[selected]}</small><button onClick={()=>go(15)}>Fix AI settings</button><button disabled={busy||paused(active)||checking||!!draft.trim()} onClick={ai}>Retry draft</button></div>}
      <div className="composer">
       <div className="tools"><button disabled={busy||paused(active)} onClick={ai}>{busy?'Drafting…':'AI draft'}</button>
       {!live&&<button disabled={changing||!draft.trim()} onClick={()=>{set(receive(d,active,draft));setDraft('')}}>Test incoming</button>}

       <select aria-label="Saved replies" value="" onChange={e=>setDraft(personalize(e.target.value,active))}><option value="">Saved replies</option>{d.snippets?.map((x,i)=><option key={i} value={x.body}>{x.title}</option>)}</select>
       {attachment&&<button onClick={()=>attach(undefined)}>{attachment.name} ×</button>}</div>
       <div className="peer"><label className="clip" title="Attach a file"><Paperclip size={19}/><input aria-label="Attach a file" type="file" accept=".jpg,.jpeg,.webp,.png,.mp4,.txt,.pdf" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';attach(await fileData(f))}}/></label>
       <textarea rows={2} aria-label="Message" placeholder={live?"Write a reply…":"Type a test message…"} value={draft} onChange={e=>setDraft(e.target.value)}/>
       <button aria-label={live?'Queue live reply':'Simulate reply'} className="dark sendButton" disabled={(!draft.trim()&&!attachment)||blocked(d,selected)} onClick={()=>{if(changing)return;if(live)queue({...makeTask(selected,draft,'Manual'),file:attachment});else{patch({messages:[...d.messages,{phone:selected,text:draft||attachment?.name||'Attachment',time:Date.now(),out:true,simulation:true}]});notice('Simulated locally. No customer message sent.')}setDraft('');attach(undefined)}}><Send size={18}/><span>{live?'Queue live reply':'Simulate reply'}</span></button></div></div>
     </>:<div className="emptyChat"><MessageCircle size={42}/><h2>Your chats will appear here</h2><p>Connect a number or add a contact to start.</p><button onClick={()=>go(1)}>Manage numbers</button><button onClick={()=>go(7)}>Add contact</button></div>}</section></section>}
    {p===25&&<><section className="cards">{['AI drafts','In review','AI paused','Assigned agents'].map((x,i)=><button key={x} onClick={()=>go([16,18,4,26][i])}>{x}<strong>{[d.audit.length,d.queue.filter(t=>t.source==='AI').length,contacts.filter(c=>paused(c)).length,d.profiles?.length||0][i]}</strong></button>)}</section>
      <article><h2>AI activity<button onClick={()=>go(15)}>Provider settings</button></h2><p>{aiAllowed?'Generating drafts for new messages':'Manual drafts only'} · {d.model||'Choose a model'}</p>{d.audit.slice(0,30).map((x,i)=><div key={i} className="line">{x}</div>)}</article></>}
    {p===26&&<Agents d={d} patch={patch}/>}
    {p===27&&<article><h2>Saved replies</h2><p>Insert a reply in Chats. Use {'{name}'} to personalize.</p>
      <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);patch({snippets:[...d.snippets||[],{title:String(f.get('title')),body:String(f.get('body'))}]});e.currentTarget.reset()}}>
      <input required name="title" placeholder="Title"/><textarea required name="body" placeholder="Message"/><button className="dark">Save reply</button></form>
      {d.snippets?.map((x,i)=><div className="line" key={i}><b>{x.title}</b><p className="grow">{x.body}</p><button onClick={()=>patch({snippets:d.snippets?.filter(s=>s!==x)})}>Remove</button></div>)}</article>}
    {p===21&&<article><h2>Team follow-ups</h2>
     <p>Internal reminders only. Requests appear immediately. Other qualified enquiries use the delay below.</p>
     {contacts.filter(c=>c.followAt&&!blocked(d,c.phone)&&c.stage!=='Won').sort((a,b)=>a.followAt!-b.followAt!).map(c=><div key={c.phone} className="line">
      <div className="grow"><strong>{c.name} · {c.followAt!<=now?'Due now':new Date(c.followAt!).toLocaleString()}</strong><small>{c.guide?.interest} · {displayChat(c.phone)}</small></div>
      <button onClick={()=>open(c)}>Open chat</button><button onClick={()=>change(c,{followAt:undefined,stage:c.stage==='Follow-up'?'Qualified':c.stage})}>Done</button>
     </div>)}
     {!contacts.some(c=>c.followAt&&!blocked(d,c.phone)&&c.stage!=='Won')&&<small>No follow-ups pending.</small>}
    </article>}
    {p===21&&<article><h2>Automatic price reminder</h2><p>Hours after a price enquiry, for consenting contacts. Zero disables new reminders. A new reply clears the pending reminder.</p>
    <input type="number" min="0" max="720" value={d.followHours||0} onChange={e=>patch({followHours:Math.max(0,Math.min(720,+e.target.value))})}/><textarea value={d.followText||''} aria-label="Follow-up message" placeholder="Would you like help choosing an option?" onChange={e=>patch({followText:e.target.value})}/></article>}
    {p===14&&<Studio d={d} patch={patch}/>}
    {p===9&&<><article><h2>{idx<0?'New campaign':'Edit campaign'}</h2><form onSubmit={e=>{e.preventDefault();if(idx>=0&&live===!!job.simulation&&!confirm('Save a separate campaign for this mode? The original campaign will remain unchanged.'))return;if(idx>=0&&d.jobs[idx]?.planned!==undefined)return notice('This campaign has already queued. Use Copy as draft to start another.')
    if(idx>=0&&d.jobs[idx]?.id!==job.id)return notice('Reopen the campaign before saving.')
    if(job.group==='Selected'&&!job.selected?.length||job.group==='Labels'&&!job.targetTags?.length)return notice('Choose at least one contact or label.')
    const copy=idx>=0&&live===!!job.simulation;const saved={...job,simulation:!live,id:copy?id():job.id||id(),queued:false};patch({jobs:idx<0||copy?[...d.jobs,saved]:d.jobs.map((x,i)=>i===idx?saved:x),queue:d.queue.filter(t=>t.job!==saved.id)});campaign();notice('Saved. Set a date to queue for review automatically.')}}>
    <input required placeholder="Campaign name" value={job.name} onChange={e=>edit({...job,name:e.target.value})}/>
    <AudiencePicker d={d} j={job} edit={edit} stages={stages}/>
    <strong className="fullLine">Schedule for review</strong>
    <small className="fullLine">Leave the date blank to save a draft. At the selected time, NX queues messages for Outbox review while open. Repeats use the latest eligible audience.</small>
    <input aria-label="Optional review date" type="datetime-local" value={job.when} onChange={e=>edit({...job,when:e.target.value})}/>
    <textarea aria-label="Campaign message" required placeholder="Hi {name}, …" value={job.text} onChange={e=>edit({...job,text:e.target.value})}/>
    <select aria-label="Repeat campaign" value={job.repeat||'Once'} onChange={e=>edit({...job,repeat:e.target.value})}><option>Once</option><option>Daily</option><option>Weekly</option></select>
    <input type="file" accept=".jpg,.jpeg,.webp,.png,.mp4,.txt,.pdf" onChange={async e=>{const file=await fileData(e.target.files?.[0]);edit(old=>({...old,file,photo:undefined}))}}/>
    {(job.file||job.photo)&&<button type="button" onClick={()=>edit({...job,file:undefined,photo:undefined})}>Remove {job.file?.name||'photo'}</button>}
    <button type="button" onClick={()=>{const dt=new Date();edit({...job,when:new Date(+dt-dt.getTimezoneOffset()*60000).toISOString().slice(0,16)})}}>Set time to now</button>
    <button disabled={sending||changing} className="dark">{live?'Save live draft':'Save simulation'}</button></form>
    <p>Use {'{name}'} and {'{Hello|Hi}'} for variations. Queue spacing applies across campaigns.</p><strong>Seconds between messages</strong><input aria-label="Seconds between messages" type="number" min="0" value={d.pace||0} onChange={e=>patch({pace:Math.max(0,Number(e.target.value))})}/>
    <Preview d={d} j={job} edit={edit}/></article><article><h2>Saved campaigns</h2>{jobs}</article></>}
    {(p===12)&&<article><h2>Campaign review calendar<button onClick={()=>campaign()}>New schedule</button></h2><p>Due campaigns enter the Outbox when NX is open. Review individual drafts or approve a batch in Outbox.</p>{schedules}</article>}
    {p===13&&<article><h2>Keyword rules</h2><p>First matching rule creates a draft in the Outbox. Use {'{name}'} for the contact name.</p>
      <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),word=String(f.get('word')).trim(),reply=String(f.get('reply')).trim();if(word&&reply){patch({rules:[...d.rules,{word,reply,on:true}]});e.currentTarget.reset()}}}><input required name="word" placeholder="Keyword"/><input required name="reply" placeholder="Reply"/><button className="dark">Add rule</button></form>
      {d.rules.map((r,i)=><div key={i} className="line"><b>{r.word}</b><span className="grow">{r.reply}</span><button onClick={()=>patch({rules:d.rules.map(x=>x===r?{...r,on:!r.on}:x)})}>{r.on?'Pause':'Enable'}</button><button onClick={()=>patch({rules:d.rules.filter(x=>x!==r)})}>Delete</button></div>)}</article>}

    {p===15&&<Provider d={d} api={aiApi} token={key} secret={v=>{typedKey.current=v;secret(v)}} saved={savedKey} checking={checking} manage={bridge?.credential?syncProvider:undefined} models={models} list={listModels} status={aiStatus} setStatus={value=>{checkId.current++;setStatus(value)}} update={delta=>{generation.current++;allowAI(false);patch(delta)}}/>}
    {p===16&&<article>{d.audit.map((a,i)=><p key={i}>{a}</p>)}<h2>Message activity</h2>{!d.messages.length&&<p>No activity recorded.</p>}{[...d.messages].reverse().map((m,i)=><div className="line" key={i}><small>{new Date(m.time).toLocaleString()}</small><b>{m.live?(m.receipt||0)>=4?'Read':(m.receipt||0)>=3?'Delivered':'Sent':m.live?'Sent':m.out?m.auto?'Rule preview':'Simulated':m.uid?'Incoming':'Test'}</b>{m.text}</div>)}</article>}
    {p===1&&!editingAccount&&<details className="settingGroup"><summary>Optional · WhatsApp Cloud API</summary><article><p>Optional outbound text for eligible conversations in your service window. No inbound webhook. Use the Cloud button on a numeric contact’s draft. Keep the access token private.</p>
    <form onSubmit={e=>e.preventDefault()}><input value={cloud.version} placeholder="Graph version e.g. v23.0" onChange={e=>setCloud({...cloud,version:e.target.value})}/><input placeholder="Phone number ID" value={cloud.object} onChange={e=>setCloud({...cloud,object:e.target.value})}/><input type="password" value={cloud.token} placeholder="Cloud access token" onChange={e=>setCloud({...cloud,token:e.target.value})}/><button onClick={()=>setCloud({version:'',object:'',token:''})}>Clear</button></form></article></details>}
    {(p===2||p===6)&&<article><h2>Meta Graph API</h2><p>Use an authorized page or business account. Enter a page ID for Facebook posts, account ID for Instagram, post ID for reading comments, or comment ID to reply. Publishing requires Live mode and confirmation.</p>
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
      <article className="replyHome">
       <h2>Message delivery <span className={live?'amber':'green'}>{live?'Live':'Simulation'}</span></h2>
       {modePicker}
       <p>{live?'Live sends real messages. New sessions start in Simulation.':'Simulation keeps messages local. AI and websites can still connect.'}</p>
       <h2>Choose numbers <button onClick={()=>go(1)}>Manage numbers</button></h2>
       {[...d.numbers].sort((a,b)=>Number(b.id===scope)-Number(a.id===scope)).map(n=><div key={n.id} className={'line replyNumber '+(n.id===scope?'current':'')}>
        <Avatar n={n}/><div className="grow"><strong>{n.name}</strong>
        <small>{status[n.id]?.status||'Offline'} · {n.guided?'Direct enquiries':readyChats(n)+' consenting chats'} · {separate(n)?'Own knowledge':'Shared knowledge'}</small></div>
        <button onClick={()=>go(23,n.id)}>Knowledge</button>
        <select aria-label={'Replies for '+n.name} value={n.reviewOnly?'review':n.aiOff?'rules':'ai'} onChange={e=>{
          const v=e.target.value
          if(live&&!!autoSince&&v!=='review'&&!confirm('Enable automatic replies on '+n.name+' in this Live session?'))return
          changeNumber(n.id,{reviewOnly:v==='review',aiOff:v==='rules'})
        }}>
          <option value="ai">{separate(n)?'AI replies':'AI + matching rules'}</option>
          {!separate(n)&&<option value="rules">Rules only</option>}
          <option value="review">Review only</option>
        </select>
        {!n.reviewOnly&&!n.aiOff&&<details className="guideOptions"><summary>Direct enquiries · {n.guided?'On':'Off'}</summary>
          <label><input type="checkbox" checked={!!n.guided} disabled={!!autoSince} onChange={e=>changeNumber(n.id,{guided:e.target.checked})}/>Answer incoming enquiries immediately</label>
          <p>{autoSince?'Stop auto-reply to edit this option. ':''}Customers can ask directly or type MENU for numbered choices. HUMAN pauses automation. STOP opts out.</p>
          {n.guided&&<label><input type="checkbox" checked={!!n.checkIn} disabled={!!autoSince} onChange={e=>changeNumber(n.id,{checkIn:e.target.checked})}/>One follow-up after two hours for qualified contacts with recorded consent. A new reply cancels it.</label>}
          <label>Business name<input maxLength={70} placeholder="Name shown in the greeting" value={n.businessName||''} onChange={e=>changeNumber(n.id,{businessName:e.target.value})}/></label>
          <label>Brochure PDF<input type="file" disabled={!!autoSince} accept="application/pdf" onChange={async e=>{
            const f=e.target.files?.[0];e.target.value=''
            if(!f)return
            if(f.type!=='application/pdf')return notice('Choose a PDF up to 5 MB.')
            try{const brochure=await fileData(f);if(brochure)changeNumber(n.id,{brochure})}catch(e){notice(readable(e))}
          }}/></label>
          {n.brochure&&<p>{n.brochure.name} · Send with BROCHURE or option 3. <button disabled={!!autoSince} onClick={()=>changeNumber(n.id,{brochure:undefined})}>Remove PDF</button></p>}
        </details>}
       </div>)}
       <h2>Live auto-reply <span className={autoSince?'green':'amber'}>{autoSince?aiAllowed?'AI enabled':'Rules enabled':chatOverride?'Selected chats':'Off'}</span></h2>
       <p>{live?'New direct messages on enabled numbers can receive replies without individual review.':'Start Live auto-reply verifies your model and asks to enable real delivery.'} Campaigns need separate approval.</p>
       <div className="accountLinks">
        <button className="dark" disabled={!bridge||changing||checking||sending||failed||!!autoSince&&aiAllowed} onClick={()=>replyMode(true,true)}>{changing?'Please wait…':autoSince&&aiAllowed?'Live auto-reply active':'Start Live auto-reply'}</button>
        <button disabled={!live||changing||sending||(!autoSince&&!chatOverride&&!aiAllowed)} onClick={()=>{generation.current++;allowAI(false);void replyMode(false)}}>Stop auto-reply</button>
        <button onClick={()=>go(15)}>AI provider</button>
        <button onClick={()=>go(18)}>Outbox ({d.queue.length})</button>
       </div>
       <small>{d.model||'Choose a model'} · {aiStatus.msg}</small>
       <small>{new Date(now).getHours()<d.start||new Date(now).getHours()>=d.end?'Outside sending hours. Check limits below.':'Within sending hours.'} {d.delay>=300?'Reduce delay below 300 seconds.':''}</small>
       <details><summary>Rules and draft options</summary><p>Automatic drafts prepare responses in the Outbox for your review. Live auto-reply sends new eligible replies directly. Stopping auto-reply does not cancel a message already submitted.</p>
        <button disabled={!live||changing||sending||failed||!!autoSince||!d.numbers.some(n=>!separate(n)&&!n.reviewOnly)} onClick={()=>{generation.current++;allowAI(false);void replyMode(true)}}>Start rules only</button>
        <button onClick={()=>go(13)}>Edit shared rules</button>{aiButton}
       </details>
      </article>
      <details className="settingGroup"><summary>Hours, daily limits and default sender</summary><article>
      <div className="fields">{(['limit','start','end','delay'] as const).map((k,i)=><div key={k}><p>{['Daily attempts','From hour','Until hour','Review timer · seconds'][i]}</p><input type="number" min={0} max={[500,23,24,3600][i]} value={d[k]} onChange={e=>patch({[k]:Math.min([500,23,24,3600][i],Math.max(0,Math.floor(+e.target.value)))})}/></div>)}</div>
      {d.start>=d.end&&<p>Sending paused. End hour must be later than start hour.</p>}
      <p>Sender for imported contacts</p><select value={sender} onChange={e=>patch({sender:e.target.value})}>{d.numbers.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select></article>
      </details><details className="settingGroup"><summary>Workspace, snapshots and backups</summary><article><h2>Workspace</h2><p>Local database · {contacts.length} contacts · {d.messages.length} messages</p>{[1,15,19,20,23,24].map(i=><button key={i} className="line" onClick={()=>go(i)}>{pages[i]} →</button>)}<button onClick={()=>{agree(false);patch({accepted:false});allowAI(false);go(0);arm(false);modeRef.current=false;bridge?.live(false)}}>Review safety note</button></article>
      <article><h2>Local snapshots<button disabled={!bridge||busy||failed} onClick={async()=>{if(!bridge)return;wait(true);try{await bridge.backup();showBackups(await bridge.backups());notice('Snapshot created')}catch(e){notice(String(e))}finally{wait(false)}}}>Create backup</button></h2><p>The latest five are kept inside the workspace database. Export a separate copy for device recovery.</p>
      {snapshots.map(x=><div className="line" key={x.id}><strong>{new Date(x.created).toLocaleString()}</strong>{Math.ceil(x.bytes/1024)} KB<button disabled={live||busy||aiAllowed||linked>0} onClick={async()=>{wait(true);try{if(await bridge?.restore(x.id))window.location.reload()}catch(e){notice(String(e))}finally{wait(false)}}}>Restore</button></div>)}</article>
      <article><h2>Data and backups</h2><p>Exports contain private conversations and images. Store them securely.</p><button onClick={()=>download('nx-workspace.json',JSON.stringify(d))}>Export workspace JSON</button><button onClick={()=>exportRows([['Name','Phone','Stage','List'],...contacts.map(c=>[c.name,c.phone,c.stage,c.list||''])])}>Export contacts CSV</button><button onClick={()=>exportRows([reportHead,...reports])}>Export reports</button></article>
    </details>
    </>}
    {p===18&&d.mcp&&d.mcpDrafts&&<article><h2>Agent proposals<button onClick={()=>bridge?.proposals().then(suggest)}>Refresh</button></h2>
     {proposals.map(x=><div className="line" key={x.id}><b>{who(x.phone)}</b><span className="grow">{x.body}</span><button onClick={()=>{pick(x.phone);write(old=>({...old,[x.phone]:x.body}));go(4)}}>Edit in chat</button><button onClick={async()=>{await bridge?.dismiss(x.id);suggest(old=>old.filter(y=>y.id!==x.id))}}>Dismiss</button></div>)}</article>}
    {p===18&&!live&&<article><h2>Simulation · {d.messages.filter(m=>m.simulation).length} completed<button disabled={changing||!d.queue.some(t=>t.simulation)} onClick={()=>simulate(d.queue.filter(t=>t.simulation))}>Simulate all test drafts</button></h2><p>Runs locally, including future test drafts. Existing live drafts stay paused. Simulations never count as deliveries.</p></article>}
    {p===18&&<article><h2>Review queue · {d.queue.length}<button onClick={()=>go(17)}>Delivery settings</button></h2><p>{live?autoSince?'Auto-reply is on for eligible new messages. Other drafts wait for review.':'Confirm the exact recipient and text in the send dialog.':'Simulation mode. No messages leave the outbox.'}</p>{live&&d.jobs.filter(j=>j.id&&!j.paused&&d.queue.some(t=>t.job===j.id&&!t.simulation)).map(j=><button key={j.id} onClick={()=>approve(j.id!,true)}>{permits[j.id!]>now?'Revoke all approvals':'Review batch'} · {j.name}</button>)}{outbox(d.queue)}</article>}
    {p===17&&<>
      <details className="settingGroup"><summary>Google Sheets and MCP connections</summary><article><h2>Google Sheets · append export</h2><p>Use a dedicated sheet. Rows append to the first tab and repeated exports create duplicates. The OAuth access token stays in memory.</p>
      <form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const type=String(f.get('data'))
      const values=type==='Reports'?[reportHead,...reports]:type==='Contacts'?[['Name','Phone','Stage'],...contacts.map(c=>[c.name,c.phone,c.stage])]:type==='AI activity'?[['AI history'],...d.audit.map(a=>[a])]:[['Type','Customer','Details','Amount','Status','When'],...d.tickets.map(t=>[t.kind,who(t.phone),t.title,t.amount,t.state,t.when])]
      try{const count=await bridge?.export({sheet:String(f.get('sheet')),token:String(f.get('token')),values});notice(count?count+' rows appended':'Cancelled')}catch(e){notice(String(e))}}}>
      <input required placeholder="Spreadsheet ID" name="sheet"/><input required name="token" type="password" placeholder="Google access token"/><select name="data">{['Reports','Contacts','Business records','AI activity'].map(x=><option key={x}>{x}</option>)}</select><button className="dark">Review export</button></form></article>
      <article><h2>Local MCP · permissions</h2><p>Allows a local MCP client to read conversation history, records, business info and campaign summaries. Your client may share this data with its AI provider. No remote listener.</p>
      <button onClick={()=>{if(d.mcp||confirm('Allow your local agent to read business and chat data?'))patch({mcp:!d.mcp,mcpDrafts:false})}}>{d.mcp?'Disable agent access':'Enable read access'}</button>
       {d.mcp&&<button onClick={()=>patch({mcpDrafts:!d.mcpDrafts})}>{d.mcpDrafts?'Stop draft proposals':'Allow draft proposals'}</button>}
      {d.mcp&&<button onClick={async()=>{const args=await bridge?.mcp();if(args){await navigator.clipboard.writeText(JSON.stringify({mcpServers:{nx:{command:'node',args}}},null,2));notice('MCP JSON copied.')}}}>Copy MCP configuration</button>}</article>
    </details>
    </>}
    {p===19&&<Catalog d={d} read={fileData} save={products=>patch({products})}/>}
    {([20,21,28,29].includes(p))&&<article><h2>{p===21?'Follow-up reminders':pages[p]}<button onClick={()=>go(4)}>Open chats</button></h2>
    {!active?<p>Add a contact first.</p>:<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),when=String(f.get('when')),title=String(f.get('title'))
      if(p===21){if(blocked(d,selected))return notice('Opted out');queue(makeTask(selected,title,'Price follow-up',Date.parse(when)));go(18)}
      else patch({tickets:[{id:id(),kind,phone:selected,title,amount:Number(f.get('amount')),when,state:'New',time:Date.now()},...d.tickets]})
      e.currentTarget.reset()}}>
      <select value={selected} onChange={e=>pick(e.target.value)}>{contacts.map(c=><option key={c.phone} value={c.phone}>{c.name}</option>)}</select>
      {p!==21&&<select value={kind} onChange={e=>go(e.target.value==='Booking'?28:e.target.value==='Lead'?29:20)}>{['Order','Booking','Lead'].map(s=><option key={s}>{s}</option>)}</select>}
      <input name="title" required placeholder={p===21?'Reminder text':'Description'}/>{p!==21&&<input type="number" min="0" step=".01" name="amount" placeholder="Amount ₹"/>}
      <input type="datetime-local" required={p===21||kind==='Booking'} name="when"/><button className="dark">Save</button></form>}
      {p===21?outbox(d.queue.filter(t=>['Price follow-up','Review request','Enquiry follow-up'].includes(t.source))):d.tickets.filter(t=>t.kind===kind).map(t=><div key={t.id} className="line"><b>{t.kind} · {who(t.phone)}</b><span className="grow">{t.title} · ₹{t.amount}<small>{t.when.replace('T',' ')}</small></span><select value={t.state} onChange={e=>record(t,e.target.value)}>{['New','Confirmed','Qualified','Packed','Shipped','Delivered','Completed','Cancelled'].map(x=><option key={x}>{x}</option>)}</select></div>)}</article>}
    {p===22&&<article><h2>Last 30 days<button onClick={()=>exportRows([reportHead,...reports])}>Export CSV</button></h2><p>Delivered revenue is grouped by order creation date.</p><table><thead><tr>{reportHead.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{reports.map(r=><tr key={r[0]}>{r.map((x,i)=><td key={i}>{x}</td>)}</tr>)}</tbody></table></article>}
    {p===15&&<article><h2>Business knowledge<button onClick={()=>go(23)}>Manage sources →</button></h2>{aiButton}</article>}
    {p===23&&<article className="knowledge"><h2>Knowledge base</h2>
     <label>Choose a number<select value={scope} onChange={e=>go(23,e.target.value)}><option value="">Shared workspace</option>{d.numbers.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select></label>
     {account&&<div className="modePicker"><button aria-pressed={!separate(account)} disabled={!separate(account)} onClick={()=>switchKnowledge(account,true)}>Shared workspace</button><button aria-pressed={separate(account)} disabled={separate(account)} onClick={()=>switchKnowledge(account,false)}>Only this number</button></div>}
     {scope&&!account?<p>Number removed.</p>:account&&!separate(account)?<><p>This number uses shared notes, websites, products and rules. Choose Only this number for a separate business.</p><button onClick={()=>go(23)}>Edit shared knowledge</button></>:<>
      <p>{account?'Only '+account.name+' uses these notes and websites. Shared rules and products are excluded.':'Used by accounts set to Shared workspace.'}</p>
      <Sources key={scope} data={account?.kb||d} read={bridge?.page} save={saveKnowledge}
        commit={()=>requestSave({scope,kind:'knowledge'})}
        saving={!!pendingSave&&request.scope===scope&&!failed&&request.kind==='knowledge'}
        status={failed?'Not saved':request?.scope!==scope||request.kind==='number'?'':pendingSave?'Saving…':
          (request.kind==='auto'?'Autosaved at ':'Knowledge saved at ')+ack?.time}/></>}
    </article>}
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
