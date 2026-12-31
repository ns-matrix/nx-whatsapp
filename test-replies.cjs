const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'nx-replies-'))
let runtime
async function test(){
 const ev=new EventEmitter(),sent=[],dialogs=[]
 const socket={ev,sendMessage:async(...args)=>{sent.push(args);return {key:{id:'sent'}}}}
 runtime=require('./electron/runtime.cjs')({
   directory,notify:()=>{},confirm:async o=>{dialogs.push(o.message);return {response:1}},
   load:()=>()=>({}),loadWA:async()=>({useMultiFileAuthState:async()=>({}),default:()=>socket})
 })
 const call=(name,...args)=>runtime.handlers.get('nx:'+name)(...args)
 const jid='123456789@s.whatsapp.net',phone='first/'+jid
 const contact={phone,consent:true}
 const task={id:'auto',phone,source:'Rule',due:0,text:'Welcome'}
 const db={accepted:true,contacts:[contact],blocked:[],queue:[task],messages:[],start:0,end:24,limit:20,numbers:[{id:'first'}]}
 const save=()=>call('write',JSON.stringify(db))
 function incoming(id,conversation='Hi'){
   ev.emit('messages.upsert',{type:'notify',messages:[{key:{remoteJid:jid,id},message:{conversation}}]})
   task.replyTo='first:'+jid+':'+id
   db.messages.push({phone,uid:task.replyTo,out:false})
   save()
 }
 const auto=enabled=>call('permit',{replies:true,enabled})
 const send=()=>call('send',task.id,null,true)
 save()
 await assert.rejects(auto(true),/Enable Live/)
 await call('connect','first')
 ev.emit('connection.update',{connection:'open'})
 await call('live',true)
 incoming('before')
 await auto(true)
 await assert.rejects(send(),/eligible/)
 incoming('consent')
 contact.consent=false;save();await assert.rejects(send(),/Consent missing/)
 contact.consent=true;contact.human=true;save();await assert.rejects(send(),/Human handover/)
 contact.human=false;contact.pauseUntil=Date.now()+60000;save();await assert.rejects(send(),/Automation paused/)
 contact.pauseUntil=0;db.blocked=['123456789'];save();await assert.rejects(send(),/opted out/)
 db.blocked=[];save()
 incoming('stop','STOP');await assert.rejects(send(),/eligible/)
 incoming('review');await auto(false);await assert.rejects(send(),/eligible/)
 await auto(true)
 incoming('new')
 task.source='Manual';save();await assert.rejects(send(),/eligible/)
 task.source='AI';save()
 assert.equal((await send()).uid,'first:sent')
 await assert.rejects(send(),/eligible/)
 assert.deepEqual(sent,[[jid,{text:'Welcome'}]])
 assert.equal(dialogs.length,1)
 runtime.reset()
 await assert.rejects(send(),/Simulation/)
 console.log('PASS Live replies, stale drafts, consent, handover, pause, STOP, review, single auto-send and reset')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{runtime?.close();fs.rmSync(directory,{force:true,recursive:true,maxRetries:5,retryDelay:120})})
