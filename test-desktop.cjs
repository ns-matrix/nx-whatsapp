const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'nx-desktop-test-'))
const handlers={},events={}
let view,ready,approved=0,external=0
const fake={app:{requestSingleInstanceLock:()=>true,whenReady:()=>({then:fn=>{ready=fn}}),getPath:()=>folder,on:()=>{}},ipcMain:{handle:(k,f)=>handlers[k]=f,on:(k,f)=>events[k]=f},dialog:{showMessageBox:async()=>({response:approved})},BrowserWindow:class{
 constructor(){view=this.webContents={mainFrame:{},on(name,fn){events[name]=fn},session:{setPermissionRequestHandler(){}},setWindowOpenHandler(){}}}
 async loadURL(url){view.mainFrame.url=url}
}}
const mod=require('node:module'),original=mod._load
mod._load=function(k,...args){return k==='electron'?fake:original.call(this,k,...args)}
require('./electron/main.cjs')
mod._load=original
ready()
const call=(k,...args)=>handlers['nx:'+k]({sender:view,senderFrame:view.mainFrame},...args)
global.fetch=async()=>{external++;return {ok:true,json:async()=>({messages:[{id:'out1'}]})}}
const cloud={version:'v23.0',object:'123',token:'fake'}
async function run(){
 const phone='919999999999'
 const d={accepted:true,start:0,end:24,limit:20,numbers:[{id:'first'}],queue:[{id:'t',phone,due:0,text:'test'}],contacts:[{phone,consent:true}],blocked:[]}
 await call('write',JSON.stringify(d))
 await assert.rejects(call('send','t',cloud))
 assert.equal(await call('live',true),false)
 approved=1
 assert.equal(await call('live',true),true)
 events['did-start-navigation']({isSameDocument:true,isMainFrame:true})
 assert.equal(await call('mode'),true)
 events['did-start-navigation']({},'file:///test',true,true)
 assert.equal(await call('mode'),true)
 events['did-start-navigation']({isSameDocument:false,isMainFrame:false})
 assert.equal(await call('mode'),true)
 events['did-start-navigation']({isSameDocument:false,isMainFrame:true})
 assert.equal(await call('mode'),false)
 assert.equal(await call('live',true),true)
 approved=0
 assert.equal(await call('send','t',cloud),null)
 approved=1
 await call('write',JSON.stringify({...d,blocked:[phone]}))
 await assert.rejects(call('send','t',cloud))
 assert.equal(external,0)
 await call('write',JSON.stringify(d))
 assert.equal((await call('send','t',cloud)).uid,'first:out1')
 await assert.rejects(call('send','t',cloud))
 assert.equal(external,1)
 await call('write',JSON.stringify({...d,queue:[{...d.queue[0],simulation:true}]}))
 await assert.rejects(call('send','t',cloud),/unavailable/)
 await call('live',false)
 await assert.rejects(call('send','t',cloud),/Simulation/)
 await assert.rejects(call('graph',{action:'Facebook post'}),/Enable Live/)
 let resolve
 fake.dialog.showMessageBox=()=>new Promise(done=>{resolve=done})
 const pending=call('live',true)
 await call('live',false)
 resolve({response:1})
 assert.equal(await pending,false)
 assert.equal(external,1)
 console.log('PASS simulation blocks live drafts, social writes and delayed Live confirmations')
 console.log('PASS mocked Electron IPC, protected mode, cancellation, opt-out and single approved send')
}
run().catch(e=>{console.error(e);process.exitCode=1})
