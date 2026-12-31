const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'nx-media-'))
let runtime
const ev=new EventEmitter()
let downloaded=0
const init=()=>require('./electron/runtime.cjs')({directory,notify:()=>{},confirm:async()=>({response:1}),load:()=>()=>({}),
 loadWA:async()=>({useMultiFileAuthState:async()=>({}),default:()=>({ev}),downloadMediaMessage:async m=>{
   assert.equal(m.key.id,'voice0')
   assert(Buffer.isBuffer(m.message.audioMessage.mediaKey))
   downloaded++
   return [Buffer.from('mock')]
 }})})
const call=(name,...args)=>runtime.handlers.get('nx:'+name)(...args)
async function test(){
 runtime=init()
 call('write',JSON.stringify({numbers:[{id:'store'}],messages:[]}))
 await call('connect','store')
 for(let i=0;i<45;i++)ev.emit('messages.upsert',{type:'notify',messages:[{key:{remoteJid:'100@lid',id:'voice'+i},message:{audioMessage:{mediaKey:Buffer.from('sample')}}}]})
 runtime.close()
 runtime=init()
 const req={uid:'store:100@lid:voice0',base:'https://example.invalid/v1',model:'voice'}
 global.fetch=async()=>({ok:true,json:async()=>({text:'hello'})})
 assert.equal(await call('media',req),'hello')
 assert.equal(await call('media',{...req,uid:'old'}),null)
 await call('remove','store')
 assert.equal(await call('media',req),null)
 assert.equal(downloaded,1)
 console.log('PASS voice lookup after 45 items and restart, unavailable media and removal')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{runtime?.close();fs.rmSync(directory,{force:true,recursive:true,maxRetries:5})})
