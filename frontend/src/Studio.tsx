import {businessMenu} from '../../electron/menus.mjs'
import {useState} from 'react'
import {choices,id,nextStep,type DB,type Script,type Step} from './business'
type Props={d:DB,patch:(change:Partial<DB>)=>void}
export function Studio({d,patch}:Props){
 const scripts=d.scripts||[]
 const [selected,select]=useState(''),[focus,inspect]=useState(''),[preview,show]=useState(''),[answer,type]=useState('')
 const current=scripts.find(s=>s.id===selected)||scripts[0]
 const step=current?.steps.find(s=>s.id===focus)||current?.steps[0]
 function openFlow(kind:'karma'|'gstore'){
   const existing=scripts.find(m=>m.template===kind)
   const flow=existing||businessMenu(kind)
   if(!existing)patch({scripts:[...scripts,flow]})
   select(flow.id);inspect('');show('');type('')
 }
 const owner=d.numbers.find(n=>n.id===current?.numberId)
 const conflict=current&&scripts.some(s=>s!==current&&s.enabled&&s.numberId===current.numberId&&s.trigger.trim().toLowerCase()===current.trigger.trim().toLowerCase())
 function cleanup(){
   const ids=new Set(current.steps.map(s=>s.id))
   return {contacts:d.contacts.map(c=>c.cursor&&ids.has(c.cursor)?{...c,cursor:undefined,menuUntil:undefined}:c),
    queue:d.queue.filter(t=>t.menuId!==current.id)}
 }
 function save(delta:Partial<Script>){
   if(current.template&&current.enabled){
     if(delta.enabled!==false)return
     if(!confirm('Pause this flow and clear its queued replies and active menu positions?'))return
     patch({...cleanup(),scripts:scripts.map(m=>m===current?{...m,enabled:false}:m)})
     return
   }
   patch({scripts:scripts.map(s=>s===current?{...current,...delta}:s)})
 }
 function change(delta:Partial<Step>){save({steps:current.steps.map(x=>x===step?{...x,...delta}:x)})}
 function add(){
   const start=id(),prices=id(),agent=id()
   const flow={id:id(),name:'Menu '+(scripts.length+1),trigger:'menu'+(scripts.length||''),enabled:false,steps:[
    {id:start,x:24,y:135,text:'Hi {name}, what do you need?',options:[{key:'Prices',to:prices},{key:'Talk to someone',to:agent}]},
    {id:prices,x:318,y:30,text:'Which item would you like a quote for?',options:[]},
    {id:agent,x:318,y:265,text:'Hand over to staff',options:[],handover:true}]}
   patch({scripts:[...scripts,flow]});select(flow.id);inspect(start);show('')
 }
 const demo=current?.steps.find(s=>s.id===preview)||current?.steps[0]
 return <article className="flowStudio">
 <h2>Business flows</h2>
 <p>Open a template to test it locally. Choose a WhatsApp number before enabling. Customers reply with a number or type HUMAN for help.</p>
 <div className="flowTemplates">{(['karma','gstore'] as const).map(kind=>{
   const m=scripts.find(x=>x.template===kind)
   return <button key={kind} aria-pressed={current?.template===kind} onClick={()=>openFlow(kind)}>
    <strong>{kind==='karma'?'Karma Fire Protection LLP':'G-store'}</strong>
    <span>{kind==='karma'?'Installations, AMC, site visits and brochure':'Gift finder, hampers, PIN checks and order support'}</span>
    <small>{m?.enabled?'Enabled · '+d.numbers.find(n=>n.id===m.numberId)?.name:m?'Paused · Open flow':'Create paused flow'}</small>
   </button>
 })}</div>
 <h2>Chatbot canvas<button className="dark" onClick={add}>+ New menu</button></h2>
 {!current?<p>Create a branching conversation with buttons, answers and human handover. Test locally before enabling.</p>:<>
 <div className="tools"><select aria-label="Menu" value={current.id} onChange={e=>{select(e.target.value);inspect('');show('')}}>{scripts.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select>
 {current.template&&<label>WhatsApp number<select aria-label="Flow number" value={current.numberId} disabled={current.enabled} onChange={e=>save({numberId:e.target.value})}><option value="">Choose a number</option>{d.numbers.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select></label>}
 <button className="dark" onClick={()=>save({enabled:!current.enabled})} disabled={!current.enabled&&(!!current.template&&!owner||conflict||!current.trigger.trim()||current.steps.some(s=>!s.text.trim()||s.options.some(o=>!o.key.trim())))}>{current.enabled?'Pause menu':'Enable menu'}</button>
 <button disabled={!!current.template&&current.enabled} onClick={()=>{const node={id:id(),text:'New answer',options:[],x:40+current.steps.length%3*240,y:460+Math.floor((current.steps.length-3)/3)*170};save({steps:[...current.steps,node]});inspect(node.id)}}>+ Step</button>
 <button onClick={()=>{if(confirm('Delete this menu and cancel its pending menu replies?'))patch({...cleanup(),scripts:scripts.filter(s=>s!==current)})}}>Delete menu</button></div>
 {conflict&&<p role="alert">This trigger is already in use. Choose another word.</p>}
 {current.template&&<div className="flowInfo">
   <strong>Trigger · {current.trigger.toUpperCase()}</strong>
   <p>{current.enabled?'Pause to edit. ':'This menu is paused. '}The menu opens on the exact trigger and expires after 30 minutes of inactivity. Free-text answers marked * are added to contact notes before handover. Live delivery uses your existing consent and reply settings.</p>
   <small>{owner?.brochure?'Attachment · '+owner.brochure.name:'No brochure selected. The brochure step sends text only unless this number has a brochure.'}</small>
 </div>}
 <div className="studio"><div className="board"><div style={{width:Math.max(720,...current.steps.map(s=>s.x+230)),height:Math.max(450,...current.steps.map(s=>s.y+170)),position:'relative'}}>
 <svg width="100%" height="100%" style={{position:'absolute'}}>{current.steps.flatMap(s=>s.options.map((o,i)=>{
 const dest=current.steps.find(x=>x.id===o.to);if(!dest)return null
 return <path key={s.id+i} stroke="#7198ca" fill="none" strokeWidth={2} d={'M '+(s.x+200)+' '+(s.y+52)+' C '+(s.x+260)+' '+(s.y+52)+' '+(dest.x-60)+' '+(dest.y+52)+' '+dest.x+' '+(dest.y+52)}/>
 }))}</svg>
 {current.steps.map((s,i)=><button key={s.id} className={'node '+(s===step?'chosen':'')} style={{top:s.y,left:s.x}} onClick={()=>inspect(s.id)}
 onPointerDown={e=>{if(current.template&&current.enabled)return;const el=e.currentTarget,px=e.clientX,py=e.clientY;el.setPointerCapture(e.pointerId)
 el.onpointermove=v=>{el.style.left=Math.max(0,s.x+v.clientX-px)+'px';el.style.top=Math.max(0,s.y+v.clientY-py)+'px'}
 el.onpointerup=v=>{el.onpointermove=null;save({steps:current.steps.map(n=>n===s?{...s,x:Math.max(0,s.x+v.clientX-px),y:Math.max(0,s.y+v.clientY-py)}:n)})}}}>
 <small>{i+1} · {i===0?'START':s.handover?'HANDOVER':s.options.length?'MENU':'REPLY'}</small><strong>{s.text}</strong><small>{s.options.map(x=>x.key).join(' / ')}</small></button>)}</div></div>
 <fieldset className="inspector" disabled={!!current.template&&current.enabled}><small>Menu name</small><input value={current.name} onChange={e=>save({name:e.target.value})}/><small>Trigger word</small><input value={current.trigger} onChange={e=>save({trigger:e.target.value})}/>
 <small>Selected step</small>{step.capture&&<p>Save reply as {step.capture}</p>}{step.brochure&&<p>Uses the assigned brochure</p>}<textarea value={step.text} onChange={e=>change({text:e.target.value})}/>
 <label><input type="checkbox" checked={!!step.handover} onChange={e=>change({handover:e.target.checked,options:[]})}/>Human handover</label>
 {step.options.map((o,i)=><div className="tools" key={i}><input aria-label="Choice" value={o.key} onChange={e=>change({options:step.options.map(x=>x===o?{...x,key:e.target.value}:x)})}/>
 <select value={o.to} onChange={e=>change({options:step.options.map(x=>x===o?{...x,to:e.target.value}:x)})}>{current.steps.map((s,k)=><option key={s.id} value={s.id}>{k+1} · {s.text.slice(0,14)}</option>)}</select><button onClick={()=>change({options:step.options.filter(x=>x!==o)})}>×</button></div>)}
 {!step.handover&&<button onClick={()=>change({options:[...step.options,{key:'Option '+(step.options.length+1),to:current.steps.at(-1)!.id}]})}>+ Choice</button>}
 {step!==current.steps[0]&&<button onClick={()=>save({steps:current.steps.filter(s=>s!==step).map(s=>({...s,options:s.options.filter(o=>o.to!==step.id)}))})}>Remove step</button>}</fieldset></div>
 <h2>Test conversation<button onClick={()=>{show('');type('')}}>Restart</button></h2><p style={{whiteSpace:'pre-line'}}>{demo.handover?'Handed over to staff':choices(demo).replaceAll('{name}','Priya')}</p>
 <div className="tools">{demo.options.filter(o=>o.key!=='*').map((o,i)=><button key={i} onClick={()=>{show(o.to);type('')}}>{o.key}</button>)}</div>
 <form onSubmit={e=>{e.preventDefault();show(nextStep(current,demo.id,answer).id);type('')}}><input placeholder="Type a choice" value={answer} onChange={e=>type(e.target.value)}/><button disabled={!demo.options.length||!answer.trim()}>Test reply</button></form>
 </>}</article>
}
export function Agents({d,patch}:Props){
 const profiles=d.profiles||[]
 return <article><h2>AI agents<button className="dark" onClick={()=>patch({profiles:[...profiles,{id:id(),name:'New agent',instructions:d.agent,model:d.model}]})}>+ Add agent</button></h2>
 <p>Assign an agent in Chat details. Agents use your configured endpoint and session key.</p>
 {profiles.map(a=>{
 const edit=(values:Partial<typeof a>)=>patch({profiles:profiles.map(x=>x===a?{...a,...values}:x)})
 return <section key={a.id} className="agent"><div className="fields"><input aria-label="Agent name" value={a.name} onChange={e=>edit({name:e.target.value})}/><input placeholder="Model ID" value={a.model} onChange={e=>edit({model:e.target.value})}/></div>
 <textarea aria-label="Agent instructions" value={a.instructions} onChange={e=>edit({instructions:e.target.value})}/><small>{d.contacts.filter(x=>x.profile===a.id).length} assigned chats</small>
 <button onClick={()=>patch({profiles:profiles.filter(x=>x!==a),contacts:d.contacts.map(c=>c.profile===a.id?{...c,profile:undefined}:c)})}>Remove agent</button></section>})}</article>
}
