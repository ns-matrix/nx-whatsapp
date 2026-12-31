const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const vault=require('./electron/vault.cjs')
const provider=require('./electron/provider.cjs')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nx-key-'))
const values=new Map()
const fake={isAsyncEncryptionAvailable:async()=>true,
 async encryptStringAsync(s){const id='opaque'+values.size;values.set(id,s);return Buffer.from(id)},
 async decryptStringAsync(b){return {result:values.get(b.toString())}}}
async function test(){
 const base='https://example.org/v1',key='fake-test-key'
 const req={base,action:'save',key:' Bearer '+key+' '}
 await assert.rejects(vault(dir,null).manage(req),/unavailable/)
 assert.equal(await vault(dir,fake).manage(req),true)
 const {manage,auth}=vault(dir,fake)
 assert.equal(await manage({base,action:'status'}),true)
 assert.equal(fs.readFileSync(path.join(dir,fs.readdirSync(dir)[0]),'utf8').includes(key),false)
 const saved=await auth({base:base+'/chat/completions',saved:'1'})
 assert.equal(saved.key,key)
 assert.equal((await auth({base,saved:'1',key:'new'})).key,'new')
 for(const other of [base+'/other','https://other.example/v1'])await assert.rejects(auth({base:other,saved:'1'}),/No saved key/)
 global.fetch=async(url,opts)=>{
   assert.equal(url.href,base+'/models')
   assert.equal(opts.headers.Authorization,'Bearer '+key)
   assert.equal(opts.body,undefined)
   return {ok:true,json:async()=>({data:[{id:'test'}]})}
 }
 assert.deepEqual(await provider.models(saved),['test'])
 global.fetch=async()=>({ok:false,status:401})
 await assert.rejects(provider.models({base}),/No API key supplied/)
 await assert.rejects(provider.models(saved),/provider rejected/)
 assert.equal(await manage({base,action:'forget'}),false)
 assert.equal(await manage({base,action:'status'}),false)
 console.log('PASS mock vault save, reload, URL isolation, discovery, 401 diagnostics and removal')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}))
