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
 assert(!step.text.includes('START'))
 assert.match(step.text,/1 · Products/)
 assert(!guide(n,{guide:step.state},'Hello').text)
 step=guide(n,{guide:step.state},'My name is Priya')
 assert.equal(step.state.name,'Priya')
 assert(guide(n,{guide:step.state},'3').file)
 assert(guide(n,{},'What are your hours?').ai)
 const items=[{id:'a',name:'Vase',price:480},{id:'b',name:'Bouquet',price:890}]
 const list=guide(n,{},'What are the products','Riya',1000,items)
 assert.match(list.text,/P2 · Bouquet/)
 assert.equal(guide(n,{guide:list.state},'P2','Riya',1200,items.reverse()).productId,'b')
 assert(guide(n,{guide:step.state},'Hello',null,Date.now()+86400001).text)
 const permissions=require('./electron/permissions.cjs')()
 permissions.replies(true,true)
 const customer=contact('Riya','first/100@lid')
 const model={...defaults,accepted:true,numbers:[{...n,checkIn:true}],contacts:[customer],messages:[],rules:[],jobs:[]}
 const asked=receive(model,customer,'What are the products?','question',undefined,list)
 const reply=asked.queue[0]
 assert(!permissions.schedule(asked,reply,'answer'))
 asked.contacts[0].consent=true
 const reminder=permissions.schedule(asked,reply,'answer')
 assert(reminder)
 asked.messages.push({out:true,phone:customer.phone,uid:'answer'})
 const scoped=(await import('./frontend/src/business.ts')).scopeDrafts(asked,{...asked,queue:[reminder]},true)
 assert(!permissions.check(scoped,reminder,reminder.due-1))
 assert(permissions.check(scoped,scoped.queue[0],reminder.due))
 assert(!permissions.check(scoped,{...reminder,text:'modified'},reminder.due))
 assert(!permissions.check(scoped,reminder,reminder.due+86400000))
 assert.equal(receive(scoped,asked.contacts[0],'stop','q2').queue.length,0)
 permissions.remember(customer.phone,'next')
 assert(!permissions.check(scoped,reminder,reminder.due))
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
 assert.match(task.text,/Hi Reena/);assert(!task.text.includes('START'))
 const original=task.text
 task.text='substitution';save()
 await assert.rejects(call('send',task.id,null,true))
 task.text=original;save()
 await call('send',task.id,null,true)
 assert.equal(sent.length,1)
 assert.equal(sent[0][0],jid)
 assert(!db.contacts[0].consent)
 assert.equal(audience(db,{group:'All'}).length,0)
 db.queue=[];save()
 inbound('Your request to STOP receiving updates has been successfully registered. Please reply START if you would like to start receiving important updates on WhatsApp again.','m2')
 assert(!db.queue.length)
 assert.equal(db.blocked.length,0)
 inbound('From Mumbai','m3')
 const prompt=JSON.parse(context(db,db.contacts[0],true))
 assert.deepEqual(prompt.customer,{name:'Reena',area:'Mumbai'})
 assert.equal(prompt.business,'Open Monday')
 inbound('Birthday under 1500','m31')
 assert.equal(db.contacts[0].guide.budget,'1500')
 assert.equal(db.contacts[0].guide.occasion,'Birthday')
 assert.equal(db.contacts[0].stage,'Qualified')
 assert(db.messages.at(-1).guided)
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
 inbound('Call me tomorrow','call')
 assert.equal(db.contacts[0].stage,'Follow-up')
 assert(db.contacts[0].followAt)
 assert.equal(db.contacts[0].guide.name,'Reena')
 inbound('HUMAN','m5')
 assert(db.contacts[0].human)
 assert.equal(db.queue.length,0)
 inbound('Please stop messaging me','m6')
 assert(db.blocked.includes(jid))
 inbound('START','m7')
 assert.equal(db.queue.length,0)
 assert.equal(sent.length,2)
 console.log('PASS inbound direct menu, product codes, notes, stages, AI context, PDF, handover, STOP and campaign isolation')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{runtime?.close();fs.rmSync(directory,{force:true,recursive:true,maxRetries:5})})
