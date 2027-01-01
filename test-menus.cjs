const assert=require('node:assert/strict')
const {businessMenu,assignedMenu}=require('./electron/menus.mjs')
async function test(){
 const {receive,defaults,contact,newAccount,withoutNumber,choices}=await import('./frontend/src/business.ts')
 const fire=businessMenu('karma'),shop=businessMenu('gstore')
 const numbers=[newAccount('one','Karma Fire'),newAccount('two','G-store')]
 numbers[0].brochure={name:'services.pdf',type:'application/pdf',data:'data:application/pdf;base64,JVBERg=='}
 const people=numbers.map(n=>({...contact('Riya',n.id+'/1234@lid'),consent:true}))
 const base={...defaults,messages:[],jobs:[],contacts:people,numbers,rules:[],scripts:[fire,shop]}
 for(const [i,m] of base.scripts.entries()){
  assert(!m.enabled)
  assert(!assignedMenu(base,numbers[i],people[i],m.trigger))
  m.enabled=true;m.numberId=numbers[i].id
  for(const step of m.steps)for(const o of step.options)assert(m.steps.some(s=>s.id===o.to))
 }
 let db=base,seq=0
 const say=(i,text)=>{db=receive(db,db.contacts[i],text,'msg'+(++seq));return db.queue.find(t=>t.phone===people[i].phone)}
 assert(!say(0,'gifts'))
 assert(!say(1,'karma'))
 assert.match(say(0,' KARMA ').text,/Karma Fire/)
 assert.match(say(1,'gifts').text,/G-store/)
 assert.match(say(0,'1').text,/Hydrant/)
 assert.match(say(0,'3').text,/sprinkler/)
 assert.match(say(1,'3').text,/PIN/)
 assert.match(say(1,'abc').text,/valid six-digit/)
 assert(!say(0,'Andheri office 500 sq ft'))
 assert(db.contacts[0].human&&db.contacts[0].notes.includes('sprinkler')&&db.contacts[0].stage==='Qualified')
 assert(!say(1,'400050'))
 assert(db.contacts[1].human&&db.contacts[1].notes.includes('400050'))
 assert(!db.contacts[1].notes.includes('Andheri'))
 db=base
 say(0,'karma');assert.deepEqual(say(0,'4').file,numbers[0].brochure)
 say(1,'gifts');assert(!say(1,'5').file)
 say(1,'gifts');say(1,'1');assert.match(say(1,'3').text,/quantity/)
 say(1,'STOP');assert(!say(1,'gifts'))
 db=base
 say(0,'karma')
 assert(!assignedMenu(db,numbers[0],db.contacts[0],'1',Date.now()+1801000))
 assert(!withoutNumber(db,'one','new').scripts[0].enabled)
 assert(!say(0,'human'));assert(db.contacts[0].human)
 assert.equal(choices(shop.steps[0]).split('6 ·').length,2)
 console.log('PASS number-specific menus, notes, handover, opt-out, PIN, expiry and brochure isolation')
}
test().catch(e=>{console.error(e);process.exitCode=1})
