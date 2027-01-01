import {useRef,useState} from 'react'
import {Save,BookOpen,EllipsisVertical,Pencil,Settings2,Trash2,Upload} from 'lucide-react'
import type {DB,Account,Knowledge} from './business'
import {Website} from './Website'

export function Avatar({n}:{n:Account}){
 return n.logo?<img className="accountLogo" src={n.logo} alt=""/>:<b className="accountLogo">{n.name.slice(0,2).toUpperCase()}</b>
}

export function Actions({n,edit,knowledge,settings,remove,locked,live}:{n:Account,edit:()=>void,knowledge:()=>void,settings:()=>void,remove:()=>void,locked:boolean,live:boolean}){
 const ref=useRef<HTMLDetailsElement>(null)
 const close=()=>{if(ref.current)ref.current.open=false}
 return <details className="accountActions" ref={ref} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}} onKeyDown={e=>{if(e.key==='Escape'){close();ref.current?.querySelector('summary')?.focus()}}}>
   <summary aria-label={'Manage '+n.name} title="Manage number"><EllipsisVertical size={20}/></summary>
   <div onClick={close}>
    <button onClick={edit}><Pencil size={16}/>Edit details & logo</button>
    <button onClick={knowledge}><BookOpen size={16}/>Knowledge base</button>
    <button onClick={settings}><Settings2 size={16}/>Reply settings</button>
    <button className="danger" disabled={locked||live} onClick={remove}><Trash2 size={16}/>Remove number</button>
    {live&&<small>Switch to Simulation to remove.</small>}
   </div>
 </details>
}

async function resize(file:File){
 if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>5000000)throw Error('Choose a PNG, JPEG or WebP under 5 MB.')
 const image=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=192
  const ctx=canvas.getContext('2d')!
  const scale=Math.min(192/image.width,192/image.height)
  const w=scale*image.width,h=scale*image.height
  ctx.drawImage(image,(192-w)/2,(192-h)/2,w,h)
  return canvas.toDataURL('image/webp',.9)
 }finally{image.close()}
}

export function Editor({n,profiles,save,cancel}:{n:Account,profiles:DB['profiles'],save:(delta:Partial<Account>)=>void,cancel:()=>void}){
 const [v,change]=useState(n),[busy,wait]=useState(false),[error,warn]=useState('')
 const file=useRef<HTMLInputElement>(null)
 return <article className="accountEditor"><h2>Edit account</h2><p>Names and logos appear only in NX. Your WhatsApp profile stays unchanged.</p>
  <div className="line"><Avatar n={v}/><div className="grow"><button disabled={busy} onClick={()=>file.current?.click()}><Upload size={16}/>{busy?'Reading…':'Choose logo'}</button>
  {v.logo&&<button disabled={busy} onClick={()=>change({...v,logo:undefined})}>Clear logo</button>}</div>
  <input hidden ref={file} type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
   const f=e.target.files?.[0];e.target.value=''
   if(!f)return
   wait(true);warn('')
   try{const logo=await resize(f);change(old=>({...old,logo}))}catch(e){warn(String(e))}finally{wait(false)}
  }}/></div>
  {error&&<p role="alert">{error}</p>}
  <div className="fields">
   <label>Display name<input maxLength={80} value={v.name} onChange={e=>change({...v,name:e.target.value})}/></label>
   <label>Phone label<input type="tel" placeholder="Optional" maxLength={32} value={v.label||''} onChange={e=>change({...v,label:e.target.value})}/></label>
   <label>Default AI agent<select value={v.profile||''} onChange={e=>change({...v,profile:e.target.value})}><option value="">Default agent</option>{profiles?.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
   <label>Internal description<input maxLength={180} value={v.description||''} onChange={e=>change({...v,description:e.target.value})}/></label>
  </div>
  <label><input type="checkbox" checked={!!v.reconnect} onChange={e=>change({...v,reconnect:e.target.checked})}/>Reconnect on startup</label>
  <div className="line"><button onClick={cancel}>Cancel</button><button className="dark" disabled={!v.name.trim()||busy} onClick={()=>save({name:v.name.trim(),description:v.description,label:v.label,logo:v.logo,profile:v.profile,reconnect:v.reconnect})}>Save changes</button></div>
 </article>
}

export function Sources({data,read,save,commit,status,saving}:{commit:()=>void,status:string,saving:boolean,data:Knowledge,read?:(url:string)=>Promise<string>,save:(delta:Partial<Knowledge>)=>void}){
 const [error,warn]=useState('')
 const notes=useRef<HTMLTextAreaElement>(null),instructions=useRef<HTMLTextAreaElement>(null)
 const menu=useRef<HTMLDetailsElement>(null)
 const [editing,edit]=useState(!data.info&&!data.agent)
 const [importing,importFile]=useState(false)
 function focus(field:HTMLTextAreaElement|null){
   if(menu.current)menu.current.open=false
   edit(true)
   field?.focus();requestAnimationFrame(()=>{if(document.activeElement===field)field?.scrollIntoView({block:'center'})})
 }
 const controls=<div className="kbSave">
   <button className="dark" disabled={saving||importing} onClick={()=>{edit(false);commit()}}>
    <Save size={17}/>{saving?'Saving…':status==='Not saved'?'Retry':'Save knowledge'}
   </button>
   <small>{status||'Changes save automatically'}</small>
 </div>
 return <>
  <div className="kbHeader">
   <div role="status" aria-live="polite">{controls}</div>
   <details ref={menu} className="accountActions" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}
     onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus()}}}>
    <summary aria-label="Knowledge options" title="Edit knowledge"><EllipsisVertical size={20}/></summary>
    <div>
     <button onClick={()=>focus(notes.current)}><Pencil size={16}/>Edit business notes</button>
     <button onClick={()=>focus(instructions.current)}><Pencil size={16}/>Edit reply instructions</button>
    </div>
   </details>
  </div>
  <p>Choose ⋮ to edit a section. Save knowledge confirms that your changes are stored on this device.</p>
  <Website d={data} read={read} save={webPages=>save({webPages})}/>
  <h2>Business notes{!editing&&<button onClick={()=>focus(notes.current)}><Pencil size={16}/>Edit</button>}</h2><p>Add personal details or business information the assistant can use.</p>
  <textarea ref={notes} readOnly={!editing||importing} aria-label="Business notes" value={data.info} onChange={e=>save({info:e.target.value})}/>
  <input disabled={importing||saving} type="file" aria-label="Import text" accept=".htm,.html,.txt,.md" onChange={async e=>{
   const f=e.target.files?.[0];e.target.value=''
   if(!f)return
   try{
    importFile(true)
    if(f.size>2000000)throw Error('Choose a text file smaller than 2 MB.')
    const raw=await f.text(),template=document.createElement('template')
    template.innerHTML=raw
    template.content.querySelectorAll('script,style,nav,noscript,iframe,svg').forEach(el=>el.remove())
    const text=/\.html?$/i.test(f.name)?template.content.textContent||'':raw
    if(confirm('Append this file to the selected knowledge base?'))save({info:(data.info+'\n'+text.slice(0,16000)).trim()})
    warn('')
   }catch(e){warn(String(e))}finally{importFile(false)}
  }}/>
  {error&&<small role="alert">{error}</small>}
  <h2>Reply instructions{!editing&&<button onClick={()=>focus(instructions.current)}><Pencil size={16}/>Edit</button>}</h2><textarea ref={instructions} readOnly={!editing} aria-label="Reply instructions"  value={data.agent} onChange={e=>save({agent:e.target.value})}/>
  {controls}
 </>
}
