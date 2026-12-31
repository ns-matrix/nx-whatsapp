const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'nx-multi-'))
let runtime
async function test(){
 const {withoutNumber,context,defaults,receive,makeTask,profile}=await import('./frontend/src/business.ts')
 const accounts=['a','b'],sockets={},sent=[],logout=[]
 const jid='12345678@s.whatsapp.net'
 const addresses=['a/'+jid,'b/'+jid,'b/55112233@lid']
 let db={...defaults,start:0,end:24,accepted:true,contacts:addresses.map(phone=>({phone,consent:true})),
   webPages:[{url:'https://example.org/contact',text:'Available Monday'},{url:'https://example.org/services',text:'Sprinkler maintenance'}],
   messages:[],jobs:[],rules:[],profiles:accounts.map(id=>({id,instructions:'agent '+id})),
   numbers:accounts.map(id=>({id,profile:id}))}
 runtime=require('./electron/runtime.cjs')({directory,load:()=>()=>({}),confirm:async()=>({response:1}),
   notify:event=>{
     if(!event.body)return
     const phone=event.id+'/'+event.jid
     db=receive(db,db.contacts.find(c=>c.phone===phone),event.body,event.uid)
     save()
   },
   loadWA:async()=>({
     useMultiFileAuthState:async folder=>{fs.mkdirSync(folder,{recursive:true});return {state:path.basename(folder)}},
     default:({auth})=>sockets[auth]={ev:new EventEmitter(),logout:async()=>logout.push(auth),end(){},
       sendMessage:async(to,{text})=>{sent.push([auth,to,text]);return {key:{id:'ack'+sent.length}}}}
   })
 })
 const call=(action,...args)=>runtime.handlers.get('nx:'+action)(...args)
 const save=()=>call('write',JSON.stringify(db))
 save()
 for(const name of accounts){await call('connect',name);sockets[name].ev.emit('connection.update',{connection:'open'})}
 await call('live',true)
 await call('permit',{enabled:true,replies:true})
 await assert.rejects(call('remove','a'),/Simulation/)
 for(const [i,address] of addresses.entries()){
   const [name,remoteJid]=address.split('/')
   sockets[name].ev.emit('messages.upsert',{type:'notify',messages:[{key:{remoteJid,id:'id'+i},message:{conversation:'Sprinkler inquiry '+i}}]})
 }
   for(const [i,c] of db.contacts.entries()){
     const info=JSON.parse(context(db,c,true))
     assert.equal(info.history.length,1)
     assert.equal(info.history[0][1],'Sprinkler inquiry '+i)
     assert.equal(info.website[0].excerpt,'Sprinkler maintenance')
     assert.equal(profile(db,c).id,c.phone[0])
     const t={...makeTask(c.phone,'reply '+i,'AI',0),replyTo:db.messages[i].uid}
     db.queue.push(t);save()
     await call('send',t.id,null,true)
     if(i<2)await new Promise(resolve=>setTimeout(resolve,5100))
   }
 assert.deepEqual(sent,addresses.map((address,i)=>[...address.split('/'),'reply '+i]))
 await call('live',false)
 await assert.rejects(call('remove','..'),/Unknown/)
 assert.equal((await call('remove','a')).loggedOut,true)
 assert.deepEqual(logout,['a'])
 assert.equal(fs.existsSync(path.join(directory,'nx-sessions','a')),false)
 assert.equal(fs.existsSync(path.join(directory,'nx-sessions','b')),true)
 db=withoutNumber(db,'a','new')
 assert.equal(db.sender,'b')
 assert.equal(db.queue.length,2)
 assert.equal(db.contacts[0].consent,false)
 assert.equal(db.messages.length,3)
 assert.equal(withoutNumber(db,'b','fresh').numbers[0].id,'fresh')
 console.log('PASS three chats, two senders, private context, web facts, account removal and retained history')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{runtime?.close();fs.rmSync(directory,{force:true,recursive:true,maxRetries:5})})
