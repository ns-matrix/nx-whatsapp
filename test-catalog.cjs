const assert=require('node:assert/strict')
const {catalog,matchProduct}=require('./electron/catalog.mjs')
const payload=require('./electron/payload.cjs')
async function test(){
 const {receive,defaults,contact,context}=await import('./frontend/src/business.ts')
 const products=[
   {id:'1',name:'Hamper',price:850,photo:'data:image/png;base64,AQ=='},
   {id:'2',name:'Classic Hamper',price:1499,photo:'data:image/png;base64,Ag=='},
   {id:'3',name:'Classic Hamper',account:'two',price:2000,photo:'',file:{name:'Classic.mp4',type:'video/mp4',data:'data:video/mp4;base64,Aw=='}},
   {id:'4',name:'Red roses',price:600,photo:''}
 ]
 const numbers=[{id:'one'},{id:'two',kb:{}},{id:'three',kb:{}}]
 const a=contact('Anika','one/100@lid'),b=contact('Sam','two/101@lid')
 const db={...defaults,numbers,products,rules:[],jobs:[],messages:[],contacts:[a,b]}
 assert.equal(catalog(products,numbers[2]).length,0)
 assert.equal(matchProduct(catalog(products,{id:'two',shared:true}),'Classic Hamper').id,'3')
 assert.equal(payload({file:{type:'application/pdf',name:'catalog.pdf',data:'data:application/pdf;base64,BA=='}}).document[0],4)
 assert(!matchProduct(products,'Hampers'))
 assert(!matchProduct(products,'Hamper and red roses'))
 const request='Can I see the classic hamper?'
 const first=receive(db,a,request,'m1')
 assert.equal(payload(first.queue[0]).image[0],2)
 assert.equal(payload(receive(db,b,request,'m2').queue[0]).video[0],3)
 assert.equal(receive(first,a,'Hello','m3').queue.length,0)
 assert.deepEqual(JSON.parse(context(db,b)).catalog,[{name:'Classic Hamper',price:2000}])
 assert.equal(receive({...db,blocked:['101@lid']},b,request,'m4').queue.length,0)
 console.log('PASS photo, video, private catalog, stale and ambiguous requests, opt-out')
}
test().catch(e=>{console.error(e);process.exitCode=1})
