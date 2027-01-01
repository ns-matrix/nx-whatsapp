import {assignedMenu} from '../../electron/menus.mjs'
import {catalog,matchProduct,productReply} from '../../electron/catalog.mjs'
export type Step={capture?:string,pin?:boolean,brochure?:boolean,id:string,x:number,y:number,text:string,options:{key:string,to:string}[],handover?:boolean}
export type Script={numberId?:string,template?:string,id:string,name:string,trigger:string,enabled:boolean,steps:Step[]}
export type Profile={id:string,name:string,instructions:string,model:string}
export type Attachment={name:string,type:string,data:string}
export type WebPage={url:string,text:string}
export type Knowledge={info:string,agent:string,webPages?:WebPage[],sourceURL?:string}
export type GuideState={interest?:string,pin?:string,budget?:string,occasion?:string,sent?:boolean,stage?:string,name?:string,location?:string,started?:number,invited?:number}
export type Plan={quiet?:boolean,silent?:boolean,follow?:boolean,photo?:string,productId?:string,state:GuideState,text?:string,file?:Attachment,ai?:boolean,intro?:boolean}
export type Account={checkIn?:boolean,guided?:boolean,businessName?:string,brochure?:Attachment,reviewOnly?:boolean,name:string,id:string,reconnect?:boolean,profile?:string,aiOff?:boolean,logo?:string,label?:string,description?:string,kb?:Knowledge,shared?:boolean,since?:number}
export const separate=(n?:Account)=>!!n?.kb&&!n.shared
export function newAccount(id:string,name:string):Account{return {id,name,kb:{info:'',agent:defaults.agent}}}
export function accountOf(d:DB,phone:string){
 return d.numbers?.find(n=>phone.includes('/')?phone.startsWith(n.id+'/'):n.id===(d.sender||d.numbers?.[0]?.id))
}
export type Features={webPages?:WebPage[],provider?:string,mcpDrafts?:boolean,scripts?:Script[],profiles?:Profile[],labels?:string[],snippets?:{title:string,body:string}[],staff?:string[],followHours?:number,followText?:string,sourceURL?:string,pace?:number}
export const paused=(c:Contact,now=Date.now())=>!!c.human||(c.pauseUntil||0)>now
export const profile=(d:DB,c:Contact)=>d.profiles?.find(x=>x.id===(c.profile||accountOf(d,c.phone)?.profile))
export function nextStep(flow:Script,step:string|undefined,input:string){
 const current=flow.steps.find(s=>s.id===step)
 if(!current)return flow.steps[0]
 if(current.pin&&!/^[1-9]\d{5}$/.test(input.trim()))return current
 const option=current.options.find(o=>o.key.trim().toLowerCase()===input.trim().toLowerCase())||current.options.find(o=>o.key==='*')
 return flow.steps.find(s=>s.id===option?.to)||current
}
export function choices(step:Step){
 if(step.options.every(o=>o.key==='*'||step.text.includes(o.key+' · ')))return step.text
 return [step.text,...step.options.filter(x=>x.key!=='*').map(o=>'• '+o.key)].join('\n')
}
export type Contact={clientSteps?:number[],menuUntil?:number,archived?:boolean,tags?:string[],followAt?:number,guide?:GuideState,pauseUntil?:number,owner?:string,readAt?:number,profile?:string,cursor?:string,name:string,phone:string,notes:string,stage:string,consent?:boolean,human?:boolean,list?:string,created?:number}
export type Msg={campaignId?:string,interested?:boolean,quiet?:boolean,silent?:boolean,guided?:boolean,intro?:boolean,simulation?:boolean,attachment?:string,analysis?:string,phone:string,text:string,time:number,out:boolean,auto?:boolean,uid?:string,live?:boolean,receipt?:number,sender?:string}
export type Job={selected?:string[],targetTags?:string[],planned?:number,legacy?:boolean,excluded?:string[],simulation?:boolean,file?:Attachment,name:string,text:string,when:string,group:string,paused:boolean,id?:string,repeat?:string,photo?:string,queued?:boolean}
export type Item={account?:string,file?:Attachment,id:string,name:string,price:number,photo:string}
export type Ticket={id:string,kind:string,phone:string,title:string,amount:number,when:string,state:string,time:number}
export type Card={id:string,channel:string,title:string,body:string,when:string,done:boolean}
export type Task={menuId?:string,problem?:string,after?:string,productId?:string,guided?:boolean,simulation?:boolean,ticket?:string,replyTo?:string,file?:Attachment,id:string,phone:string,text:string,due:number,source:string,photo?:string,job?:string}
export type Flow={word:string,reply:string,stage:string,hand:boolean,on:boolean}
export type DB=Features & {voiceModel?:string,mcp?:boolean,sender?:string,numbers:Account[],contacts:Contact[],messages:Msg[],jobs:Job[],rules:{word:string,reply:string,on:boolean}[],base:string,model:string,
  accepted:boolean,info:string,agent:string,limit:number,start:number,end:number,delay:number,products:Item[],tickets:Ticket[],cards:Card[],queue:Task[],blocked:string[],flows:Flow[],audit:string[],autoAI:boolean}
export const defaults={accepted:false,info:'',agent:'Reply in the customer’s language. Ask for missing information. Never invent prices.',limit:20,start:9,end:19,delay:15,products:[],tickets:[],cards:[],queue:[],blocked:[],flows:[],audit:[],autoAI:false}
export const id=()=>crypto.randomUUID()
export const identity=(s:string)=>s.split('/').pop()!.replace('@s.whatsapp.net','')
export const blocked=(d:DB,s:string)=>d.blocked.includes(identity(s))
export const personalize=(s:string,c:Contact)=>s.replace(/\{([^{}]*\|[^{}]*)\}/g,(_,v:string)=>{const opts=v.split('|');return opts[Array.from(c.phone).reduce((n,x)=>n+x.charCodeAt(0),0)%opts.length]}).replaceAll('{name}',()=>c.name)
export function makeTask(phone:string,text:string,source:string,due=Date.now(),photo?:string,job?:string):Task{return {id:id(),phone,text,source,due,photo,job}}
export function contact(name:string,phone:string):Contact{return {name:name||phone,phone,notes:'',stage:'New',created:Date.now()}}
export function optOut(d:DB,phone:string):DB{
 const key=identity(phone)
 return {...d,blocked:[...new Set([...d.blocked,key])],queue:d.queue.filter(t=>identity(t.phone)!==key),contacts:d.contacts.map(c=>identity(c.phone)===key?{...c,consent:false,human:true,followAt:undefined,guide:undefined}:c)}
}
export function receive(d:DB,c:Contact,text:string,uid?:string,attachment?:string,plan?:Plan):DB{
 if(uid&&d.messages.some(m=>m.uid===uid))return d
 const phone=c.phone,time=Date.now(),word=text.toLowerCase().trim()
 const next:DB={...d,contacts:d.contacts.some(x=>x.phone===phone)?d.contacts:[...d.contacts,c],messages:[...d.messages,{phone,text,time,out:false,uid,attachment,quiet:plan?.quiet,silent:plan?.silent,simulation:!uid,guided:!!plan?.ai,intro:plan?.intro}],queue:d.queue.filter(t=>t.phone!==phone||!!t.job||(!t.after&&!['Guide','Rule','Flow','AI','Price follow-up'].includes(t.source)&&!(t.source==='Product'&&t.replyTo)))}
 if(plan?.quiet)return {...next,queue:d.queue}
 if(plan?.silent)return next
 if(/^(?:please )?(?:stop(?: messages| messaging me| sending messages| updates)?|unsubscribe|opt out|cancel subscription|बंद)(?: please)?[.!\s]*$/i.test(word))return optOut(next,phone)
 if(blocked(d,phone)||paused(c))return next
 if(/^(human|representative|agent|speak to a manager|talk to an agent)[.!\s]*$/i.test(word)){
   next.contacts=next.contacts.map(x=>x.phone===phone?{...x,human:true,cursor:undefined}:x)
   return next
 }
 if(uid&&plan){
   const g=plan.state
   const buying=!!(g.interest||g.budget||g.occasion||/\b(price|order|quote|buy|purchase|cost|budget)\b/i.test(text))
   next.messages.at(-1)!.interested=!!plan.productId||/\b(price|order|quote|buy|purchase|cost|budget|products?|samples?)\b/i.test(text)
   next.contacts=next.contacts.map(x=>{
     if(x.phone!==phone)return x
     const stage=x.stage==='Won'?'Won':plan.follow?'Follow-up':x.stage==='New'&&buying?'Qualified':x.stage
     const followAt=stage==='Won'?undefined:plan.follow?time:buying&&d.followHours?time+d.followHours*3600000:x.followAt
     return {...x,name:g.name||x.name,guide:g,stage,followAt}
   })
   if(plan.follow||plan.productId)next.audit=[new Date(time).toLocaleString()+' · '+(plan.follow?'Follow-up requested':'Product selected')+' · '+c.name,...d.audit].slice(0,500)
   if(plan.text)next.queue.push({...makeTask(phone,plan.text,'Guide',time,plan.photo),productId:plan.productId,replyTo:uid,guided:true,file:plan.file})
   return next
 }
 // Dedicated businesses must never send the workspace's shared rules or catalog.
 const account=accountOf(d,phone)
 const item=matchProduct(catalog(d.products,account),text)
 const assigned=assignedMenu(d,account,c,text,time)
 if(!assigned&&separate(account)){
   if(item)next.queue.push({...makeTask(phone,'','Product',time+Math.max(5,d.delay)*1000),...productReply(item),replyTo:uid})
   return next
 }
 const shared=d.scripts?.filter(x=>x.enabled&&x.numberId===undefined&&!x.template)
 const menu=assigned||shared?.find(x=>x.trigger.trim().toLowerCase()===word)||
    shared?.find(x=>x.steps.some(s=>s.id===c.cursor))
 if(menu){
   const cursor=menu.trigger.trim().toLowerCase()===word?undefined:c.cursor
   const prior=menu.steps.find(s=>s.id===cursor)
   const step=nextStep(menu,cursor,text)
   if(step){
     const more=step.options.length&&!step.handover
     const capture=prior?.capture&&step!==prior&&!attachment?prior.capture:''
     if(attachment&&prior?.capture)return {...next,queue:d.queue}
     next.contacts=next.contacts.map(x=>x.phone===phone?{...x,human:!!step.handover,
       cursor:more?step.id:undefined,menuUntil:assigned&&more?time+30*60000:undefined,
       notes:capture?[x.notes,menu.name+' · '+capture+' — '+text.trim().slice(0,600)].filter(Boolean).join('\n'):x.notes,
       stage:capture&&x.stage==='New'?'Qualified':x.stage}:x)
     if(!step.handover){
       const file=assigned&&step.brochure?account?.brochure:undefined
       const prefix=prior?.pin&&step===prior?'Please enter a valid six-digit PIN.\n':''
       next.queue.push({...makeTask(phone,prefix+personalize(choices(step),c),'Flow',time+Math.max(5,d.delay)*1000),replyTo:uid,menuId:assigned?.id,file})
     }
     return next
   }
 }
 const flow=d.flows.find(f=>f.on&&word.includes(f.word.toLowerCase()))
 const rule=d.rules.find(r=>r.on&&word.includes(r.word.toLowerCase()))
 const hand=flow?.hand||/\b(human|speak to a manager|talk to an agent)\b/.test(word)
 if(hand||flow?.stage)next.contacts=next.contacts.map(x=>x.phone===phone?{...x,human:!!hand,stage:flow?.stage||x.stage}:x)
 if(hand)return next

 const reply=flow?.reply||rule?.reply||(item?item.name+' · ₹'+item.price:'')
 if(d.followHours&&d.followHours>0&&c.consent&&/price|cost|quote|कीमत|दाम/i.test(text)&&!d.messages.some(x=>x.phone===phone&&x.out&&x.text===personalize(d.followText||'Do you have any questions about the quote?',c))){
  next.queue.push(makeTask(phone,personalize(d.followText||'Do you have any questions about the quote?',c),'Price follow-up',time+d.followHours*3600000))
 }
 if(reply)next.queue.push({...makeTask(phone,personalize(reply,c),flow?'Flow':rule?'Rule':'Product',time+Math.max(5,d.delay)*1000,item?.file?undefined:item?.photo),file:item?.file,productId:item?.id,replyTo:uid})
 return next
}
export function trackExisting(d:DB):DB{
 return {...d,jobs:d.jobs.map(j=>{
   if(!j.id)j={...j,id:id()}
   const count=d.queue.filter(t=>t.job&&t.job===j.id).length
   return j.planned===undefined&&(count||j.queued)?{...j,planned:count,legacy:true}:j
 })}
}
export function progress(d:DB,j:Job){
 const pending=d.queue.filter(t=>!!j.id&&t.job===j.id)
 const sent=d.messages.filter(m=>!!j.id&&m.campaignId===j.id&&m.out)
 const done=sent.length,left=pending.length
 const total=Math.max(done+left,j.planned||0)
 const removed=total-done-left
 return {pending,done,left,removed,total,percent:done+left?Math.floor(100*done/(done+left)):0,
  issues:pending.filter(t=>t.problem).length,delivered:sent.filter(m=>(m.receipt||0)>=3).length,read:sent.filter(m=>(m.receipt||0)>=4).length}
}
export function excludeRecipients(d:DB,key:string,phones:string[]):DB{
 const omit=new Set(phones.map(identity))
 return {...d,jobs:d.jobs.map(j=>j.id===key?{...j,excluded:[...new Set([...(j.excluded||[]),...omit])]}:j),
   queue:d.queue.filter(t=>t.job!==key||!omit.has(identity(t.phone)))}
}
export function archiveContacts(d:DB,phones:string[],archived:boolean):DB{
 const selected=new Set(phones)
 return {...d,contacts:d.contacts.map(c=>selected.has(c.phone)?{...c,archived}:c),
  queue:archived?d.queue.filter(t=>!t.job||!selected.has(t.phone)):d.queue}
}
export function deleteCampaign(d:DB,id:string):DB{
 if(!id)return d
 return {...d,jobs:d.jobs.filter(j=>j.id!==id),queue:d.queue.filter(t=>t.job!==id)}
}
export function deleteContacts(d:DB,phones:string[]):DB{
 const gone=new Set(phones)
 return {...d,contacts:d.contacts.filter(c=>!gone.has(c.phone)),queue:d.queue.filter(t=>!gone.has(t.phone)),
  jobs:d.jobs.map(j=>j.selected?{...j,selected:j.selected.filter(p=>!gone.has(p))}:j)}
}
export function audience(d:DB,j:Job){
 const picked=new Set(j.selected),tags=new Set(j.targetTags)
 const excluded=new Set(j.excluded)
 const seen=new Set<string>()
 return d.contacts.filter(c=>{
  const key=identity(c.phone)
  if(c.archived||!c.consent||blocked(d,c.phone)||paused(c)||seen.has(key)||excluded.has(key)||!(j.group==='Selected'?picked.has(c.phone):j.group==='Labels'?c.tags?.some(tag=>tags.has(tag)):j.group==='All'||j.group===c.stage||j.group==='List · '+c.list||c.tags?.some(tag=>j.group==='Label · '+tag)))return false
  seen.add(key);return true
 })
}
export function schedule(d:DB,time=Date.now(),live?:boolean):DB{
 let changed=false
 const queue=[...d.queue]
 const jobs=d.jobs.map(j=>{
   if(live!==undefined&&live===!!j.simulation)return j
   if(j.paused||j.queued||!j.when||!(Date.parse(j.when)<=time))return j
   changed=true
   const key=j.id||id()
   const before=queue.length
   for(const [index,c] of audience(d,j).entries()){
     if(!queue.some(t=>t.job===key&&t.phone===c.phone))queue.push({...makeTask(c.phone,personalize(j.text,c),j.name,time+index*(d.pace||0)*1000,j.photo,key),file:j.file})
   }
   const planned=(j.planned||0)+queue.length-before
   if(j.repeat==='Weekly'||j.repeat==='Daily'){
    const dt=new Date(j.when)
    do{dt.setDate(dt.getDate()+(j.repeat==='Weekly'?7:1))}while(dt.getTime()<=time)
    return {...j,id:key,planned,when:new Date(dt.getTime()-dt.getTimezoneOffset()*60000).toISOString().slice(0,16)}
   }
   return {...j,id:key,planned,queued:true}
 })
 return changed?{...d,queue,jobs}:d
}
export function csv(text:string){
 const lines:string[][]=[]
 let quoted=false,r:string[]=[],v=''
 for(let i=0;i<=text.length;i++){
  const ch=text[i]??'\n'
  if(ch==='"'){if(quoted&&text[i+1]==='"'){v+='"';i++}else quoted=!quoted}
  else if(!quoted&&(ch===','||ch==='\n')){r.push(v.trim());v='';if(ch==='\n'){if(r.length>=2)lines.push(r);r=[]}}
  else if(ch!=='\r')v+=ch
 }
 return lines
}
export function websiteFacts(pages:WebPage[],question:string){
 const terms=new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[])
 const snippets=pages.flatMap(({url,text})=>(text.match(/[\s\S]{1,800}/g)||[]).map((excerpt,i)=>{
   const lower=excerpt.toLowerCase()
   return {url,excerpt,rank:[...terms].filter(t=>lower.includes(t)).length*100-i}
 }))
 return snippets.sort((a,b)=>b.rank-a.rank).slice(0,5).map(({url,excerpt})=>({url,excerpt}))
}
export function withoutNumber(d:DB,id:string,nextId:string):DB{
 const left=d.numbers.filter(n=>n.id!==id)
 if(!left.length)left.push(newAccount(nextId,'Number 1'))
 const owns=(s:string)=>s.startsWith(id+'/')
 const defaultRemoved=(d.sender||d.numbers[0]?.id)===id
 return {...d,scripts:d.scripts?.map(m=>m.numberId===id?{...m,numberId:'',enabled:false}:m),numbers:left,sender:defaultRemoved?left[0].id:d.sender,
  queue:d.queue.filter(t=>!owns(t.phone)&&!(defaultRemoved&&!t.phone.includes('/'))),
  jobs:defaultRemoved?d.jobs.map(j=>({...j,paused:true})):d.jobs,
  contacts:d.contacts.map(c=>owns(c.phone)?{...c,human:true,consent:false}:c)}
}
export function context(d:DB,c:Contact,live=false){
 const n=accountOf(d,c.phone)
 const isolated=separate(n)
 const kb=isolated?n!.kb!:d
 const history=d.messages.filter(m=>m.phone===c.phone&&m.time>=(n?.since||0)&&(!live||m.live||(!m.out&&!!m.uid))).slice(-10)
 const query=history.filter(m=>!m.out).slice(-2).map(m=>m.text).join(' ')
 return JSON.stringify({
   instructions:profile(d,c)?.instructions||kb.agent,
   customer:n?.guided&&c.guide?.started?{name:c.guide.name,area:c.guide.location,interest:c.guide.interest,budget:c.guide.budget,occasion:c.guide.occasion,pin:c.guide.pin}:undefined,
   businessName:n?.businessName||n?.name,
   step:(history.at(-1)?.intro?'Briefly identify yourself as the business AI assistant. ':'')+(history.at(-1)?.text.trim()==='2'?'Describe available services. ':'')+'Answer the most recent substantive question, even if followed by a greeting. Use known answers. One question at most. Never ask for START.',
   brochure:n?.brochure&&n.guided?'Only mention BROCHURE when relevant. Never claim to have sent it.':undefined,
   business:kb.info,website:websiteFacts(kb.webPages||[],query),
   catalog:catalog(d.products,n).map(({name,price})=>({name,price})),
   history:history.map(m=>[m.out?'agent':'customer',m.text,m.analysis||''])
 })
}

export function scopeDrafts(old:DB,next:DB,live:boolean):DB{
 if(next.queue===old.queue&&next.jobs===old.jobs)return next
 const known=new Set(old.queue.map(t=>t.id))
 const jobs=next.jobs===old.jobs?old.jobs:next.jobs.map(j=>old.jobs.some(x=>x.id===j.id)?j:{...j,simulation:!live||j.simulation})
 return {...next,jobs,queue:next.queue.map(t=>known.has(t.id)?t:{...t,simulation:!!(t.simulation||!live||jobs.some(j=>t.job&&j.id===t.job&&j.simulation))})}
}
export function simulateTasks(d:DB,ids:string[]):DB{
 const wanted=new Set(ids)
 const selected=d.queue.filter(x=>wanted.has(x.id)&&x.simulation)
 if(!selected.length)return d
 const time=Date.now()
 const messages=selected.map(t=>({campaignId:t.job,phone:t.phone,text:t.text||t.file?.name||'Attachment',time,out:true,live:false,simulation:true,auto:!!t.replyTo}))
 return {...d,queue:d.queue.filter(t=>!selected.includes(t)),messages:[...d.messages,...messages]}
}
