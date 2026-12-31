import {useState} from 'react'
import type {Knowledge,WebPage} from './business'

function parse(html:string,url:string){
 const node=document.createElement('template')
 node.innerHTML=html
 const root=node.content
 root.querySelectorAll('style,script,noscript,iframe,svg,form,template').forEach(n=>n.remove())
 const links=new Set<string>()
 for(const a of root.querySelectorAll('a[href]')){
   try{
     const link=new URL(a.getAttribute('href')!,url)
     if(link.origin!==new URL(url).origin||link.username||link.password||link.search||/\.(pdf|zip|jpe?g|png|webp|mp4)$/i.test(link.pathname)||/logout|signout|delete|checkout|cart/i.test(link.pathname))continue
     link.hash=''
     if(link.href!==url)links.add(link.href)
   }catch{continue}
 }
 root.querySelectorAll('nav').forEach(n=>n.remove())
 root.querySelectorAll('p,div,li,br,h1,h2,h3,h4,td,section').forEach(n=>n.after(' '))
 const text=(root.textContent||'').replace(/\s+/g,' ').trim().slice(0,16000)
 if(!text)throw Error('No readable text. Use a static page or import text manually.')
 return {text,links:[...links].sort((a,b)=>Number(/service|product|contact|about|faq|price/i.test(b))-Number(/service|product|contact|about|faq|price/i.test(a)))}
}
export function Website({d,read,save}:{d:Knowledge,read?:(url:string)=>Promise<string>,save:(pages:WebPage[])=>void}){
 const [url,change]=useState(d.webPages?.[0]?.url||d.sourceURL||'')
 const [busy,wait]=useState(false),[progress,report]=useState('')
 const [preview,show]=useState<WebPage[]>([]),[issues,warn]=useState<string[]>([])
 async function load(){
   if(!read||busy)return
   wait(true);show([]);warn([])
   const result:WebPage[]=[],failed:string[]=[]
   try{
     const home=new URL(url.trim())
     if(home.protocol!=='https:'||home.username||home.password||home.search)throw Error('Enter a public HTTPS URL without credentials or query parameters.')
     home.hash=''
     const todo=[home.href]
     for(const target of todo){
       report('Reading '+target)
       try{
         const {text,links}=parse(await read(target),target)
         if(!result.some(x=>x.text===text))result.push({url:target,text})
         if(target===home.href)todo.push(...links.slice(0,7))
       }catch(e){failed.push(target+' · '+String(e).replace(/^.*Error: /,''))}
     }
     show(result);warn(failed);report(result.length+' pages ready for review')
   }catch(e){report(String(e))}finally{wait(false)}
 }
 return <section>
   <p>Read up to eight public pages from one site. Review the text before adding it to AI replies.</p>
   <form onSubmit={e=>{e.preventDefault();void load()}}><input required disabled={busy} type="url" aria-label="Business website" placeholder="https://your-business.com" value={url} onChange={e=>{change(e.target.value);show([]);warn([]);report('')}}/><button disabled={busy||!read}>{busy?'Reading…':'Read website'}</button></form>
   <small role="status">{progress}</small>{issues.map(i=><small key={i}>{i}</small>)}
   {preview.map(x=><details key={x.url}><summary>{x.url}</summary><textarea aria-label={'Review '+x.url} value={x.text} onChange={e=>show(preview.map(p=>p===x?{...p,text:e.target.value}:p))}/><button onClick={()=>show(preview.filter(p=>p!==x))}>Skip page</button></details>)}
   {!!preview.length&&<button className="dark" disabled={preview.some(p=>!p.text.trim())} onClick={()=>{
     const existing=(d.webPages||[]).filter(p=>!preview.some(x=>x.url===p.url))
     save([...existing,...preview]);show([]);change('');report('Pages added to the workspace. Check the save status above.')
   }}>Use {preview.length} reviewed pages</button>}
   {!!d.webPages?.length&&<details><summary>{d.webPages.length} active pages · add another site above</summary>
     {d.webPages.map(x=><details key={x.url}><summary>{x.url}</summary><p>{x.text}</p><button onClick={()=>save(d.webPages!.filter(p=>p!==x))}>Remove page</button></details>)}</details>}
 </section>
}
