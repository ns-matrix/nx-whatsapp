const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'nx-guide-'))
const guide=require('./electron/guide.cjs')
let runtime
async function test(){
 const {contact,receive,context,defaults,makeTask,audience}=await import('./frontend/src/business.ts')
 const n={name:'Clinic',id:'first',guided:true,brochure:{name:'Services.pdf',type:'application/pdf',data:'data:application/pdf;base64,JVBERg=='}}
 let step=guide(n,{},'Hi','12345')
 assert(!step.text.includes('12345'))
 step=guide(n,{guide:step.state},'START')
 assert.equal(step.state.stage,'name')
 step=guide(n,{guide:step.state},'My name is Priya')
 assert.equal(step.state.name,'Priya')
 step=guide(n,{guide:step.state},'SKIP')
 assert(step.ai&&step.intro)
 assert(guide(n,{guide:step.state},'Brochure').file)
 assert(!guide({...n,brochure:null},{guide:step.state},'Brochure').file)
 assert.equal(guide(n,{guide:step.state},'Hello',null,Date.now()+86400001).state.stage,'start')
 const ev=new EventEmitter(),sent=[]
 const jid='1234567@lid',phone='first/'+jid
 let db={...defaults,accepted:true,start:0,end:24,numbers:[n],info:'Open Monday',contacts:[],messages:[],rules:[],jobs:[]}
 runtime=require('./electron/runtime.cjs')({
   directory,confirm:async()=>({response:1}),load:()=>()=>({}),
   loadWA:async()=>({useMultiFileAuthState:async()=>({}),default:()=>({ev,sendMessage:async(to,payload)=>{sent.push([to,payload]);return {key:{id:'out'}}}})}),
   notify:u=>{
     if(!u.body)return
     db=receive(db,db.contacts[0]||contact(u.name,phone),u.body,u.uid,u.attachment,u.plan)
     save()
   }
 })
 const call=(name,...args)=>runtime.handlers.get('nx:'+name)(...args)
 const save=()=>call('write',JSON.stringify(db))
 function inbound(body,id){
   ev.emit('messages.upsert',{type:'notify',messages:[{key:{remoteJid:jid,id},message:{conversation:body},pushName:'Reena'}]})
 }
 save()
 await call('connect',n.id)
 ev.emit('connection.update',{connection:'open'})
 await call('live',true)
 await call('permit',{enabled:true,replies:true,guided:true})
 inbound('Hello','m1')
 let task=db.queue[0]
 assert.match(task.text,/Hi Reena.*START/)
 const original=task.text
 task.text='substitution';save()
 await assert.rejects(call('send',task.id,null,true))
 task.text=original;save()
 await call('send',task.id,null,true)
 assert.equal(sent.length,1)
 assert.equal(sent[0][0],jid)
 assert(!db.contacts[0].consent)
 assert.equal(audience(db,{group:'All'}).length,0)
 inbound('START','m2')
 assert.match(db.queue[0].text,/city/)
 inbound('From Mumbai','m3')
 const prompt=JSON.parse(context(db,db.contacts[0],true))
 assert.deepEqual(prompt.customer,{name:'Reena',area:'Mumbai'})
 assert.equal(prompt.business,'Open Monday')
 assert(db.messages.at(-1).intro)
 task={...makeTask(phone,'Open Monday','AI',0),replyTo:db.messages.at(-1).uid,guided:true}
 db.queue=[task];save()
 // An authorized send still obeys the per-workspace spacing guard.
 await assert.rejects(call('send',task.id,null,true),/five seconds/)
 inbound('brochure','m4')
 assert.equal(db.queue[0].file.name,'Services.pdf')
 await assert.rejects(call('send',db.queue[0].id,null,true),/five seconds/)
 db.products=[{id:'gift',name:'Gift box',price:950,photo:'data:image/jpeg;base64,AQ==',account:n.id}]
 save()
 inbound('Show me the gift box','media1')
 const product=db.queue[0]
 assert.equal(product.productId,'gift')
 product.photo='data:image/jpeg;base64,Ag==';save()
 await assert.rejects(call('send',product.id,null,true))
 product.photo=db.products[0].photo;save()
 await new Promise(resolve=>setTimeout(resolve,5100))
 await call('send',product.id,null,true)
 assert.equal(sent[1][1].image[0],1)
 assert.equal(sent[1][1].caption,'Gift box · ₹950')
 inbound('HUMAN','m5')
 assert(db.contacts[0].human)
 assert.equal(db.queue.length,0)
 inbound('STOP','m6')
 assert(db.blocked.includes(jid))
 inbound('START','m7')
 assert.equal(db.queue.length,0)
 assert.equal(sent.length,2)
 console.log('PASS inbound greeting, START, names, area, SKIP, AI context, PDF, handover, STOP and campaign isolation')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{runtime?.close();fs.rmSync(directory,{force:true,recursive:true,maxRetries:5})})
