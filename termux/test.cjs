const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nx-phone-'))
const {server,token}=require('./server.cjs')(dir)
server.listen(0,'127.0.0.1',async()=>{
 const origin='http://127.0.0.1:'+server.address().port
 let client=''
 async function call(action,args=[],status=200,key=token,site=origin){
   const response=await fetch(origin+'/rpc',{method:'POST',headers:{Origin:site,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({client,action,args})})
   const data=await response.json()
   assert.equal(response.status,status,action+' '+JSON.stringify(data))
   return data
 }
 try{
   for(const name of ['/','/app.js','/app.css','/client.js','/mobile.css']){
     const response=await fetch(origin+name)
     assert.equal(response.status,200);assert.ok((await response.text()).length)
   }
   await call('start',[],403,'bad')
   await call('start',[],403,token,'https://example.org')
   client=(await call('start')).session
   const db=JSON.stringify({accepted:true,contacts:[],info:'Shared facts',numbers:[{id:'fixture',kb:{info:'Private facts',agent:'Test replies'}}]})
   await call('write',[db])
   for(const answer of [false,true]){
     const operation=call('live',[true])
     let dialog
     for(let i=0;i<20&&!dialog;i++){
       await new Promise(resolve=>setTimeout(resolve,15))
       dialog=(await call('poll')).dialogs[0]
     }
     assert.ok(dialog)
     await call('decision',[dialog.id,answer])
     assert.equal(await operation,answer)
   }
   const next=await call('start')
   assert.equal(next.db,db)
   await call('poll',[],409)
   client=next.session
   assert.match(await call('send',['test'],400),/Simulation/)
   console.log('Phone assets, access, saves, Live confirmations and Simulation reset passed')
 }catch(e){console.error(e);process.exitCode=1}
 finally{server.close(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:5}))}
})
