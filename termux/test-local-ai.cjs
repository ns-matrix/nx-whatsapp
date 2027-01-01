const assert=require('node:assert/strict')
const provider=require('../electron/provider.cjs')
const request=global.fetch
async function test(){
 const seen=[]
 global.fetch=async (url,init)=>{
  seen.push({url:String(url),body:JSON.parse(init.body),headers:init.headers})
  return {ok:true,json:async()=>({choices:[{message:{content:'Local reply'}}]})}
 }
 const prompt=JSON.stringify({business:'X'.repeat(720)+'hydrant service',history:[...Array(10).fill(['customer','Earlier']),['customer','hydrant']],
  catalog:[...Array(10).fill({name:'Other'}),{name:'Hydrant',price:100}],website:[{excerpt:'Y'.repeat(2000)}]})
 const req={model:'nx-phone',base:'http://127.0.0.1:8081/v1',prompt}
 assert.equal(await provider.draft(req),'Local reply')
 assert.equal(seen[0].url,req.base+'/chat/completions')
 assert(!seen[0].headers.Authorization)
 assert.equal(seen[0].body.max_tokens,160)
 const data=JSON.parse(seen[0].body.messages[1].content)
 assert.equal(data.history.length,4)
 assert.equal(data.catalog[0].name,'Hydrant')
 assert.match(data.business,/hydrant/)
 assert.equal(data.website[0].excerpt.length,480)
 await provider.draft({...req,base:'https://example.invalid/v1'})
 assert.equal(seen[1].body.messages[1].content,prompt)
 await provider.draft({...req,prompt:'Return OK'})
 assert.equal(seen[2].body.messages[1].content,'Return OK')
 console.log('PASS mocked phone AI, local only context limits and cloud compatibility')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{global.fetch=request})
