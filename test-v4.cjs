const assert=require('node:assert/strict')
async function run(){
 const {receive,contact,defaults,personalize,context,schedule}=await import('./frontend/src/business.ts')
 const phone='first/123456789@s.whatsapp.net'
 const c={...contact('Leena',phone),profile:'a',consent:true}
 const d={...defaults,contacts:[c],profiles:[{id:'a',instructions:'Reply briefly'}],messages:[],rules:[],jobs:[],scripts:[{enabled:true,trigger:'menu',steps:[
 {id:'s1',text:'Hi {name}',options:[{key:'Prices',to:'s2'},{key:'Team',to:'s3'}]},
 {id:'s2',text:'Plan A',options:[]},{id:'s3',text:'Connect',handover:true,options:[]}
 ]}]}
 const menu=receive(d,c,'MENU','m1')
 assert.equal(menu.contacts[0].cursor,'s1')
 assert.equal(menu.queue[0].text,'Hi Leena\n• Prices\n• Team')
 const price=receive(menu,menu.contacts[0],'prices','m2')
 assert.equal(price.queue.length,1);assert.equal(price.queue[0].text,'Plan A')
 assert.equal(receive(menu,menu.contacts[0],'Team','m3').contacts[0].human,true)
 assert.equal(receive(d,{...c,pauseUntil:Date.now()+86400000},'menu').queue.length,0)
 assert.equal(JSON.parse(context(d,c)).instructions,'Reply briefly')
 assert.match(personalize('{A|B} {name}',c),/^[AB] Leena$/)
 const follow=receive({...d,followHours:1},c,'what is your price?')
 assert.equal(follow.queue.length,1);assert.equal(receive(follow,c,'Thanks').queue.length,0)
 const grants=require('./electron/permissions.cjs')()
 const task=price.queue[0],now=task.due+1
 const db={...price,accepted:true}
 assert(!grants.check(db,task,now))
 grants.grant(phone,now-10000)
 assert(!grants.check(db,task,now))
 grants.remember(phone,'m2',now-9000)
 assert(grants.check(db,task,now))
 assert(!grants.check(receive(db,c,'STOP','m4'),task,now))
 assert(!grants.check(db,task,now+3700000))
 grants.consume(task);assert(!grants.check(db,task,now))
 const batch=schedule({...db,jobs:[{name:'Summer',id:'s',text:'Hi',when:'2026-01-01',group:'All'}],queue:[]},now)
 grants.approve(batch.queue,now)
 const msg=batch.queue[0]
 assert(grants.check(batch,msg,now));assert(!grants.check(batch,{...msg,text:'edited'},now))
 assert(!grants.check(batch,msg,now+3600001))
 assert(!grants.check({...batch,jobs:[{id:'s',paused:true}]},msg,now))
 grants.reset();assert(!grants.check(batch,msg,now))
 const store=require('./electron/store.cjs')(':memory:')
 store.write(JSON.stringify({...batch,mcp:true,mcpDrafts:true}))
 const snap=store.backup()
 store.write(JSON.stringify({...batch,blocked:['123456789']}))
 store.restore(snap)
 const restored=JSON.parse(store.read())
 assert(!restored.mcp&&!restored.accepted&&restored.jobs[0].paused&&!restored.contacts[0].consent)
 assert.deepEqual(restored.blocked,['123456789']);assert.equal(restored.queue.length,0)
 for(let i=0;i<7;i++)store.backup()
 assert.equal(store.backups().length,5)
 console.log('PASS backup rotation, opt-out preservation and safe restore')
 const payload=require('./electron/payload.cjs')
 for(const [type,key] of [['image/png','image'],['video/mp4','video'],['application/pdf','document']]){
  assert.equal(payload({file:{type,name:'sample',data:'data:'+type+';base64,SGk='}})[key].toString(),'Hi')
 }
 await assert.rejects(require('./electron/page.cjs')('https://127.0.0.1/'))
 await assert.rejects(require('./electron/page.cjs')('file:///etc/hosts'))
 console.log('PASS menus, handover, delay, AI profiles, follow-up cancellation, approval scopes, expiry, STOP, changed drafts, media and import guards')
}
run().catch(e=>{console.error(e);process.exitCode=1})
