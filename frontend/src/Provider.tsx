import {device,deviceRoot,OnDevice} from './OnDevice'
import {useState,useRef} from 'react'
import {CheckCircle2,AlertCircle,LoaderCircle,Plug} from 'lucide-react'
import type {DB} from './business'

const providers:Record<string,string>={
 'OpenAI compatible':'','Phone AI':'http://127.0.0.1:8081/v1','OpenAI':'https://api.openai.com/v1','Ollama':'http://127.0.0.1:11434/v1','LM Studio':'http://127.0.0.1:1234/v1','Gemini':'https://generativelanguage.googleapis.com/v1beta/openai','Claude':'https://api.anthropic.com/v1','Grok':'https://api.x.ai/v1'
}
export type Connection={type:string,msg:string}
type Props={saved:boolean,models:string[],list:(ids:string[])=>void,status:Connection,setStatus:(x:Connection)=>void,checking:boolean,manage?:(action:string)=>Promise<void>,d:DB,update:(v:Partial<DB>)=>void,token:string,secret:(s:string)=>void,api?:{models:(v:Record<string,string>)=>Promise<string[]>,draft:(v:Record<string,string>)=>Promise<string>}}
export function Provider({d,update,token,secret,api,saved,models,list,status,setStatus,checking,manage}:Props){
 const name=d.provider||Object.keys(providers).find(x=>providers[x]===d.base)||'OpenAI compatible'

 const [op,pending]=useState(''),lock=useRef(false)

 function edit(delta:Partial<DB>){
  setStatus({type:'idle',msg:'Configuration changed. Test the connection.'})
  if('base' in delta){secret('');list([])}
  update(delta)
 }
 async function run(action:string){
  if(!api||lock.current)return
  lock.current=true;pending(action);setStatus({type:'idle',msg:action==='test'?'Sending test prompt…':'Loading available models…'})
  const start=performance.now()
  try{
    if(action==='test'){
     await api.draft({base:d.base,key:token,saved:saved&&!token?'1':'0',model:d.model,prompt:'Connection test. Return just OK.'})
     setStatus({type:'ok',msg:'Connected · '+d.model+' · '+Math.round(performance.now()-start)+' ms'})
    }else{
     const items=await api.models({base:d.base,key:token,saved:saved&&!token?'1':'0'});list(items)
     setStatus({type:'idle',msg:items.length+' models found. Choose one and run the connection test.'})
    }
  }catch(e){setStatus({type:'error',msg:String(e).replace(/^.*Error: /,'')})}
  finally{lock.current=false;pending('')}
 }
 const local=d.base===deviceRoot
 return <>{device&&<OnDevice chosen={local} choose={()=>{edit({provider:'On device',base:deviceRoot,model:'nx-phone'});setStatus({type:'idle',msg:'On-device AI selected'})}}/>}
 {(!device||window.location.hostname!=='nx.invalid')&&<article className="provider">
  {local?<h2>Other providers</h2>:<h2><span><Plug size={19}/> AI connection</span><span className={status.type==='ok'?'green':'amber'}>{status.type==='ok'?'Verified':status.type==='error'?'Failed':'Unverified'}</span></h2>}
  <p>{local?device?'Select another provider to switch away from on-device AI.':'Open the NX Android app to start the on-device model.':'Choose an OpenAI-compatible provider. Both modes can send AI requests.'}</p>
  <fieldset aria-busy={!!op||checking} disabled={!!op||checking}>
   <div className="tools">{Object.entries(providers).filter(([label])=>!device||label!=='Phone AI').map(([label,base])=><button key={label} aria-pressed={name===label} onClick={()=>{if(name!==label)edit({provider:label,base,model:label==='Phone AI'?'nx-phone':''})}}>{label}</button>)}</div>
   {!local&&<>{!device&&name==='Phone AI'&&<p>Run <code>bash termux/local-ai.sh</code> in a second Termux session on this phone. Leave the API key empty. Text only. Replies use shorter chat history and selected knowledge excerpts. Test in Simulation first.</p>}
   <div className="fields">
    <div><p>API base URL</p><input aria-label="API base URL" type="url" spellCheck={false} placeholder="https://provider.example/v1" value={d.base} onChange={e=>{const base=e.target.value.trim();if(/[?#]/.test(base)||base.includes('@')){setStatus({type:'error',msg:'Remove credentials, query strings and fragments from the URL.'});return}edit({provider:'OpenAI compatible',base})}}/></div>
    <div><p>API key · {saved?'saved on this PC':'session only'}</p><input aria-label="API key" type="password" autoComplete="off" placeholder={saved?'Using saved key · type to replace':'Optional for local servers'} value={token} onChange={e=>{secret(e.target.value);list([]);edit({})}}/></div>
    <div><p>Model ID</p><input aria-label="Model ID" placeholder="Select or type a model ID" value={d.model} list="nx-models" onChange={e=>edit({model:e.target.value})}/><datalist id="nx-models">{models.map(x=><option value={x} key={x}/>)}</datalist></div>
    <div><p>Voice transcription model · optional</p><input aria-label="Voice model" value={d.voiceModel||''} onChange={e=>edit({voiceModel:e.target.value})}/></div>
   </div>
   {models.length>0&&<select aria-label="Discovered models" value={models.includes(d.model)?d.model:''} onChange={e=>edit({model:e.target.value})}><option disabled value="">Choose a discovered model</option>{models.map(x=><option key={x}>{x}</option>)}</select>}
   {manage&&<div className="tools">
     <button disabled={!token.trim()||!d.base} onClick={()=>manage('save')}>{saved?'Replace saved key':'Save encrypted key on PC'}</button>
     <button disabled={!d.base} onClick={()=>manage('forget')}>Forget key for this URL</button>
   </div>}
   <small>NX fetches models on startup. {manage?'Saved keys are tied to the exact API root. A typed key overrides the saved key for this session.':'Enter your key each session if required.'}</small>
   <div className="tools"><button disabled={!api||!d.base} onClick={()=>run('models')}>{op==='models'?'Loading…':'Fetch models'}</button>
   <button className="dark" disabled={!api||!d.model.trim()||!d.base} onClick={()=>run('test')}>{op==='test'?'Testing…':'Test connection'}</button></div></>}
  </fieldset>
  {!local&&<><div className={'connection '+status.type} aria-live="polite">{op||checking?<LoaderCircle size={17}/>:status.type==='ok'?<CheckCircle2 size={17}/>:<AlertCircle size={17}/>}{status.msg}</div>
  <small>Settings save locally. A test sends a short prompt without customer data and may use provider credits. If discovery fails, enter your model ID manually.</small></>}
 </article>}</>
}
