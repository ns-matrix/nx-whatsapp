import {useState} from 'react'
import {Trash2,Archive,RotateCcw,Tag,UserMinus,X} from 'lucide-react'
import {deleteContacts,archiveContacts,audience,excludeRecipients,identity,personalize,progress,type Contact,type DB,type Job} from './business'

type Common={d:DB,locked:boolean,update:(fn:(old:DB)=>DB)=>void}
export const labels=(d:DB)=>[...new Set(d.contacts.flatMap(c=>c.tags||[]))].sort()
function matches(c:Contact,q:string){
 return [c.name,c.phone,c.list,...(c.tags||[])].join(' ').toLowerCase().includes(q.trim().toLowerCase())
}
function Tags({c}:{c:Contact}){
 return <>{c.tags?.map(t=><span className="tag" key={t}>{t}</span>)}</>
}
export function Directory({d,locked,update,open,check}:{open:(c:Contact)=>void,check:(c:Contact)=>void}&Common){
 const [q,search]=useState(''),[tag,setTag]=useState(''),[filter,select]=useState('')
 const [picked,pick]=useState<string[]>([]),[archived,toggle]=useState(false)
 const visible=d.contacts.filter(c=>!!c.archived===archived&&matches(c,q)&&(!filter||c.tags?.includes(filter)))
 const selected=new Set(picked)
 const names=labels(d)
 function label(value:string,remove=false){
  const text=value.trim()
  if(!text||!picked.length)return
  const name=names.find(n=>n.toLowerCase()===text.toLowerCase())||text
  update(old=>({...old,contacts:old.contacts.map(c=>selected.has(c.phone)?{...c,tags:remove?(c.tags||[]).filter(x=>x!==name):[...new Set([...(c.tags||[]),name])]}:c)}))
  setTag('');pick([]);select('')
 }
 function archive(phones:string[]){
   if(!archived&&!confirm('Archive '+phones.length+' contact(s) and cancel their queued campaign messages in both modes? Chat history stays. Restoring does not requeue messages.'))return
   update(old=>archiveContacts(old,phones,!archived));pick([])
 }
 function erase(phones:string[]){
  if(!confirm('Permanently delete '+phones.length+' contact(s) and their queued drafts in both modes? Chat history, orders and opt-outs stay. This cannot be undone.'))return
  update(old=>deleteContacts(old,phones));pick([])
 }
 return <section className="directory">
  <p>Select contacts to add a label like Family. Archive hides contacts until restored. Delete removes them from this directory permanently.</p>
  <div className="contactFilters">
   <input type="search" aria-label="Search contacts" placeholder="Search name, phone or label" value={q} onChange={e=>{search(e.target.value);pick([])}}/>
   <select aria-label="Filter by label" value={filter} onChange={e=>{select(e.target.value);pick([])}}><option value="">All labels</option>{names.map(t=><option key={t}>{t}</option>)}</select>
   <button onClick={()=>{toggle(!archived);pick([]);search('');select('')}}>{archived?'Active contacts':'Archived ('+d.contacts.filter(c=>c.archived).length+')'}</button>
  </div>
  <div className="tools">
   <label><input type="checkbox" disabled={!visible.length} checked={!!visible.length&&visible.every(c=>selected.has(c.phone))} onChange={e=>pick(e.target.checked?visible.map(c=>c.phone):[])}/>Select all ({visible.length})</label>
   {picked.length>0&&<strong>{picked.length} selected</strong>}
  </div>
  {picked.length>0&&<div className="contactFilters selectedTools">
   {!archived&&<><input aria-label="Label name" placeholder="Label, e.g. Family" list="tags" maxLength={36} value={tag} onChange={e=>setTag(e.target.value)}/>
   <datalist id="tags">{names.map(n=><option key={n} value={n}/>)}</datalist>
   <button className="dark" disabled={!tag.trim()} onClick={()=>label(tag)}><Tag size={16}/>Add label</button>
   {names.some(n=>n.toLowerCase()===tag.trim().toLowerCase())&&<button onClick={()=>label(tag,true)}>Remove label</button>}</>}
   <button disabled={locked} onClick={()=>archive(picked)}>{archived?'Restore selected':'Archive selected'}</button>
   <button className="erase" disabled={locked} onClick={()=>erase(picked)}><Trash2 size={16}/>Delete selected ({picked.length})</button>
  </div>}
  {!visible.length&&<p>No matching contacts.</p>}
  {visible.map(c=><div className="line" key={c.phone}>
   <label><input type="checkbox" aria-label={'Select '+c.name} checked={selected.has(c.phone)} onChange={e=>pick(e.target.checked?[...picked,c.phone]:picked.filter(x=>x!==c.phone))}/></label>
   <div className="grow"><strong>{c.name}</strong> <Tags c={c}/><small>{c.phone} · {c.stage}{c.list?' · '+c.list:''}</small></div>
   {!archived&&<button onClick={()=>open(c)}>Open chat</button>}
   {!archived&&c.consent&&!c.phone.includes('/')&&<button onClick={()=>check(c)}>Check number</button>}
   <button disabled={locked} aria-label={(archived?'Restore ':'Archive ')+c.name} onClick={()=>archive([c.phone])}>{archived?<RotateCcw size={17}/>:<Archive size={17}/>}{archived?'Restore':'Archive'}</button>
   <button className="erase" disabled={locked} aria-label={'Delete '+c.name} onClick={()=>erase([c.phone])}><Trash2 size={16}/>Delete</button>
  </div>)}
 </section>
}

export function Preview({d,j,edit}:{d:DB,j:Job,edit:(job:Job)=>void}){
 const [q,search]=useState('')
 const all=audience(d,{...j,excluded:[]})
 const excluded=new Set(j.excluded)
 const count=all.filter(c=>!excluded.has(identity(c.phone))).length
 return <details className="recipientList" open={all.length>0&&all.length<=5}>
  <summary>Preview · {count} eligible · {all.length-count} excluded</summary>
  <div className="contactFilters"><input aria-label="Find recipient" placeholder="Search recipients" value={q} onChange={e=>search(e.target.value)}/>
   {!!excluded.size&&<button type="button" onClick={()=>edit({...j,excluded:[]})}>Restore all</button>}</div>
  <div className="recipientRows">{all.filter(c=>matches(c,q)).map(c=>{
    const key=identity(c.phone),off=excluded.has(key)
    return <div key={key} className="line">
     <div className="grow"><strong>{c.name}</strong> <Tags c={c}/><small>{c.phone}</small>{!off&&<p>{personalize(j.text,c)}</p>}</div>
     <button type="button" onClick={()=>{if(off)excluded.delete(key);else excluded.add(key);edit({...j,excluded:[...excluded]})}}>{off?<RotateCcw size={16}/>:<UserMinus size={16}/>}{off?'Restore':'Exclude'}</button>
    </div>
  })}</div>
 </details>
}

export function CampaignRow({d,j,locked,update,edit,outbox,erase}:{erase:()=>void,j:Job,edit:()=>void,outbox:()=>void}&Common){
 const [q,search]=useState('')
 const {done,left,pending,removed,percent,delivered,read,issues}=progress(d,j)
 const recurring=j.repeat==='Weekly'||j.repeat==='Daily'
 const status=j.paused?'Paused':left?issues?'Needs attention':'In Outbox':recurring||!j.queued?j.when.replace('T',' ')||'Draft':done?'Complete':removed?'All removed':j.legacy?'No pending messages':'No eligible recipients'
 const people=new Map(d.contacts.map(c=>[c.phone,c]))
 return <section className="campaignRow">
  <div className="jobTitle"><strong>{j.name}</strong><span className={status==='Complete'?'green':'tag'}>{status}</span></div>
  <small>{j.simulation?'Simulation':'Live'} · {j.group}{j.group==='Labels'?' · '+j.targetTags?.join(', '):j.group==='Selected'?' · '+j.selected?.length:''}{recurring?' · '+j.repeat+' · All runs':''}</small>
  {(left+done+removed>0)&&<>
   <div className="jobTitle" aria-live="polite"><b>{done} {j.simulation?'simulated':'sent'} · {left} left</b>{left+done>0&&<strong>{percent}%</strong>}</div>
   {left+done>0&&<progress aria-label={j.name+' progress'} value={done} max={left+done}/>}
   <small>{removed} removed{!j.simulation&&' · '+delivered+' delivered · '+read+' read'}{issues>0&&' · '+issues+' need attention'}</small>
  </>}
  {j.legacy&&<small>Tracking from this update. Earlier sends are unknown.</small>}
  {left>0&&<details className="recipientList"><summary>Manage remaining ({left})</summary>
    <p>Removing a recipient keeps their contact and excludes them from future runs of this campaign.</p>
    <input type="search" aria-label="Search remaining" placeholder="Name or number" value={q} onChange={e=>search(e.target.value)}/>
    <div className="recipientRows">{pending.map(t=>{
     const c=people.get(t.phone)
     if(c?!matches(c,q):!t.phone.includes(q))return null
     return <div className="line" key={t.id}><div className="grow"><strong>{c?.name||t.phone}</strong><small>{t.phone}</small>{t.problem&&<small className="danger">{t.problem}</small>}</div>
     <button disabled={locked} onClick={()=>{if(confirm('Remove '+(c?.name||t.phone)+' from '+j.name+'?'))update(old=>excludeRecipients(old,j.id!,[t.phone]))}}><X size={16}/>Remove</button></div>
    })}</div>
  </details>}
  <div className="tools">
   {!!left&&<button onClick={outbox}>Open Outbox</button>}
   {(left>0||!j.queued)&&<button disabled={locked} onClick={()=>update(old=>({...old,jobs:old.jobs.map(x=>x===j?{...x,paused:!x.paused}:x)}))}>{j.paused?'Resume':'Pause'}</button>}
   <button disabled={locked} onClick={edit}>{j.planned!==undefined?'Copy as draft' :'Edit'}</button>
   <button className="erase" disabled={locked||!j.id} onClick={()=>{if(confirm('Delete “'+j.name+'” and cancel '+left+' pending message(s) and all future runs? Contacts and sent history stay.'))erase()}}><Trash2 size={16}/>Delete campaign</button>
  </div>
 </section>
}

export function AudiencePicker({d,j,edit,stages}:{d:DB,j:Job,edit:(job:Job)=>void,stages:string[]}){
 const [q,search]=useState('')
 const manual=j.group==='Selected',byTag=j.group==='Labels'
 const choices=new Set(manual?j.selected:j.targetTags)
 const count=audience(d,j).length
 const available=manual?audience(d,{...j,group:'All',excluded:[]}).filter(c=>matches(c,q)):[]
 const groups=new Set(['All','Selected','Labels',...stages,...d.contacts.filter(c=>c.list).map(c=>'List · '+c.list),j.group])
 function save(){
  edit({...j,...(manual?{selected:[...choices]}:{targetTags:[...choices]})})
 }
 function toggle(value:string){
  if(choices.has(value))choices.delete(value)
  else choices.add(value)
  save()
 }
 return <div className="pickAudience fullLine">
  <div className="tools"><strong>Audience</strong>
   <select aria-label="Audience" value={j.group} onChange={e=>{search('');edit({...j,group:e.target.value,selected:[],targetTags:[],excluded:[]})}}>
    {[...groups].map(g=><option key={g} value={g}>{g==='All'?'All eligible contacts':g==='Selected'?'Selected contacts':g==='Labels'?'By label':g}</option>)}
   </select><strong role="status">{count} {count===1?'recipient':'recipients'}</strong>
  </div>
  <small>Only consenting contacts can receive this campaign. Paused, archived and opted-out contacts are skipped. Use Preview to exclude people from this campaign only.</small>
  {byTag&&<><p>Choose one or more labels. A contact matching any of them is included once. Create labels in Contacts.</p>
   <div className="tools">{[...new Set([...labels(d),...choices])].map(t=><label key={t}><input type="checkbox" checked={choices.has(t)} onChange={()=>toggle(t)}/>{t}</label>)}</div></>}
  {manual&&<>
   <div className="tools"><input type="search" placeholder="Find name, number or label" aria-label="Search eligible contacts" value={q} onChange={e=>search(e.target.value)}/>
   <button type="button" disabled={!available.length} onClick={()=>{available.forEach(c=>choices.add(c.phone));save()}}>Select matching ({available.length})</button>
   <button type="button" disabled={!choices.size} onClick={()=>{choices.clear();save()}}>Clear selection</button></div>
   <div className="recipientRows">{!available.length&&<p>No eligible contacts match.</p>}{available.map(c=><label key={c.phone}><input type="checkbox" checked={choices.has(c.phone)} onChange={()=>toggle(c.phone)}/><span>{c.name} <Tags c={c}/><small>{c.phone}</small></span></label>)}</div>
  </>}
 </div>
}
