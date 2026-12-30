const assert=require('node:assert/strict')
const {createServer}=require('node:http')
const provider=require('./electron/provider.cjs')
async function test(){
 const seen=[]
 const api=createServer(async(req,res)=>{
  const chunks=[]
  for await(const chunk of req)chunks.push(chunk)
  const body=chunks.length?JSON.parse(Buffer.concat(chunks)):null
  seen.push({path:req.url,auth:req.headers.authorization,body})
  if(body?.model==='reject'){res.writeHead(401);res.end('do not display this token');return}
  if(body?.model==='empty'){res.end('{}');return}
  res.setHeader('content-type','application/json')
  res.end(JSON.stringify(body?{choices:[{message:{content:'OK'}}]}:{data:[{id:'b'},{id:'a'},{id:'a'}]}))
 })
 await new Promise(resolve=>api.listen(0,'127.0.0.1',resolve))
 try{
  const base='http://127.0.0.1:'+api.address().port
  assert.deepEqual(await provider.models({base}),['a','b'])
  assert.equal(seen[0].path,'/v1/models')
  assert.equal(seen[0].auth,undefined)
  const req={base:base+'/custom/v1/chat/completions/',model:'b',prompt:'test',key:'fake-session-token'}
  assert.equal(await provider.draft(req),'OK')
  assert.equal(seen[1].auth,'Bearer fake-session-token')
  assert.equal(seen[1].path,'/custom/v1/chat/completions')
  assert.equal(seen[1].body.messages[1].content,'test')
  await assert.rejects(provider.draft({...req,model:'reject'}),/401. Check your API key/)
  await assert.rejects(provider.draft({...req,model:'empty'}),/No text/)
  for(const url of ['http://example.com/v1','https://name:secret@example.com/v1','https://example.com/?key=x'])assert.throws(()=>provider.endpoint(url,'models'))
  console.log('PASS local test provider: discovery, custom URL, key, no key, 401 and empty response')
 }finally{api.close()}
 const {scopeDrafts,simulateTasks,schedule,makeTask}=await import('./frontend/src/business.ts')
 const prior=makeTask('111','Live','Manual'),test=makeTask('222','Test','Manual')
 const d={queue:[prior],jobs:[],messages:[],contacts:[{phone:'222',consent:true}],blocked:[]}
 const sim=scopeDrafts(d,{...d,queue:[prior,test]},false)
 assert.equal(sim.queue[1].simulation,true)
 const after=simulateTasks(sim,[prior.id,test.id])
 assert.equal(after.queue.length,1);assert.equal(after.queue[0].id,prior.id)
 assert.equal(after.messages[0].simulation,true);assert.equal(after.messages[0].live,false)
 assert.equal(simulateTasks(after,[test.id]),after)
 const tasks={...d,jobs:[{id:'demo',group:'All',text:'A',when:'2020-01-01',simulation:true},{id:'real',group:'All',text:'B',when:'2020-01-01',simulation:false}]}
 assert.equal(schedule(tasks,Date.now(),false).queue[1].job,'demo')
 assert.equal(schedule(tasks,Date.now(),true).queue[1].job,'real')
 console.log('PASS mode-specific scheduling, no live draft consumed and no duplicate simulation')
}
test().catch(e=>{console.error(e);process.exitCode=1})
