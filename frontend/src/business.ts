export type Contact={name:string,phone:string,notes:string,stage:string,consent?:boolean,human?:boolean,list?:string,created?:number}
export type Msg={attachment?:string,analysis?:string,phone:string,text:string,time:number,out:boolean,auto?:boolean,uid?:string,live?:boolean,receipt?:number,sender?:string}
export type Job={name:string,text:string,when:string,group:string,paused:boolean,id?:string,repeat?:string,photo?:string,queued?:boolean}
export type Item={id:string,name:string,price:number,photo:string}
export type Ticket={id:string,kind:string,phone:string,title:string,amount:number,when:string,state:string,time:number}
export type Card={id:string,channel:string,title:string,body:string,when:string,done:boolean}
export type Task={id:string,phone:string,text:string,due:number,source:string,photo?:string,job?:string}
export type Flow={word:string,reply:string,stage:string,hand:boolean,on:boolean}
export type DB={voiceModel?:string,mcp?:boolean,sender?:string,numbers:{name:string,id:string}[],contacts:Contact[],messages:Msg[],jobs:Job[],rules:{word:string,reply:string,on:boolean}[],base:string,model:string,
  accepted:boolean,info:string,agent:string,limit:number,start:number,end:number,delay:number,products:Item[],tickets:Ticket[],cards:Card[],queue:Task[],blocked:string[],flows:Flow[],audit:string[],autoAI:boolean}
export const defaults={accepted:false,info:'',agent:'Reply in the customer’s language. Ask for missing information. Never invent prices.',limit:20,start:9,end:19,delay:15,products:[],tickets:[],cards:[],queue:[],blocked:[],flows:[],audit:[],autoAI:false}
export const id=()=>crypto.randomUUID()
export const identity=(s:string)=>s.split('/').pop()!.replace('@s.whatsapp.net','')
export const blocked=(d:DB,s:string)=>d.blocked.includes(identity(s))
export const personalize=(s:string,c:Contact)=>s.replaceAll('{name}',()=>c.name)
export function makeTask(phone:string,text:string,source:string,due=Date.now(),photo?:string,job?:string):Task{return {id:id(),phone,text,source,due,photo,job}}
export function contact(name:string,phone:string):Contact{return {name:name||phone,phone,notes:'',stage:'New',created:Date.now()}}
export function optOut(d:DB,phone:string):DB{
 const key=identity(phone)
 return {...d,blocked:[...new Set([...d.blocked,key])],queue:d.queue.filter(t=>identity(t.phone)!==key),contacts:d.contacts.map(c=>identity(c.phone)===key?{...c,consent:false,human:true}:c)}
}
export function receive(d:DB,c:Contact,text:string,uid?:string,attachment?:string):DB{
 if(uid&&d.messages.some(m=>m.uid===uid))return d
 const phone=c.phone,time=Date.now(),word=text.toLowerCase().trim()
 const next={...d,contacts:d.contacts.some(x=>x.phone===phone)?d.contacts:[...d.contacts,c],messages:[...d.messages,{phone,text,time,out:false,uid,attachment}],queue:d.queue.filter(t=>t.phone!==phone||!['Rule','Flow','AI','Price follow-up'].includes(t.source))}
 if(/^(stop|unsubscribe|opt out|cancel subscription|बंद)[.!\s]*$/i.test(word))return optOut(next,phone)
 if(blocked(d,phone)||c.human)return next
 const flow=d.flows.find(f=>f.on&&word.includes(f.word.toLowerCase()))
 const rule=d.rules.find(r=>r.on&&word.includes(r.word.toLowerCase()))
 const hand=flow?.hand||/\b(human|speak to a manager|talk to an agent)\b/.test(word)
 if(hand||flow?.stage)next.contacts=next.contacts.map(x=>x.phone===phone?{...x,human:!!hand,stage:flow?.stage||x.stage}:x)
 if(hand)return next
 const item=d.products.find(x=>word.includes(x.name.toLowerCase()))
 const reply=flow?.reply||rule?.reply||(item?item.name+' · ₹'+item.price:'')
 if(reply)next.queue.push(makeTask(phone,personalize(reply,c),flow?'Flow':rule?'Rule':'Product',time+d.delay*1000,item?.photo))
 return next
}
export function audience(d:DB,j:Job){
 const seen=new Set<string>()
 return d.contacts.filter(c=>{
  const key=identity(c.phone)
  if(!c.consent||blocked(d,c.phone)||c.human||seen.has(key)||!(j.group==='All'||j.group===c.stage||j.group==='List · '+c.list))return false
  seen.add(key);return true
 })
}
export function schedule(d:DB,time=Date.now()):DB{
 let changed=false
 const queue=[...d.queue]
 const jobs=d.jobs.map(j=>{
   if(j.paused||j.queued||!j.when||!(Date.parse(j.when)<=time))return j
   changed=true
   const key=j.id||id()
   for(const c of audience(d,j))if(!queue.some(t=>t.job===key&&t.phone===c.phone))queue.push(makeTask(c.phone,personalize(j.text,c),j.name,time,j.photo,key))
   if(j.repeat==='Weekly'||j.repeat==='Daily'){
    const dt=new Date(j.when)
    do{dt.setDate(dt.getDate()+(j.repeat==='Weekly'?7:1))}while(dt.getTime()<=time)
    return {...j,id:key,when:new Date(dt.getTime()-dt.getTimezoneOffset()*60000).toISOString().slice(0,16)}
   }
   return {...j,id:key,queued:true}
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
export function context(d:DB,c:Contact){
 return JSON.stringify({instructions:d.agent,business:d.info,catalog:d.products.map(({name,price})=>({name,price})),history:d.messages.filter(m=>m.phone===c.phone&&(!m.out||m.live)).slice(-10).map(m=>[m.out?'agent':'customer',m.text,m.analysis||''])})
}
