// Optional read-only local stdio integration. No socket listener.
const {DatabaseSync}=require('node:sqlite')
const path=require('node:path')
const db=new DatabaseSync(process.argv[2]||path.join(process.env.APPDATA,'nx-agent-desktop','nx-workspace.sqlite'),{readOnly:true})
const tools=['list_chats','read_chat','products','orders','campaigns','business_info','summary']
function run(name,a={}){
 const d=JSON.parse(db.prepare('SELECT content FROM workspace WHERE id=1').get().content)
 if(!d.mcp||!d.accepted)throw Error('Enable read-only MCP in NX Settings')
 const allowed={
  list_chats:()=>d.contacts.map(({name,phone,stage})=>({name,phone,stage})),
  read_chat:()=>d.messages.filter(m=>m.phone===a.phone).slice(-30),
  products:()=>d.products.map(({name,price})=>({name,price})),
  orders:()=>d.tickets,
  campaigns:()=>d.jobs.map(({name,group,when,paused})=>({name,group,when,paused})),
  business_info:()=>d.info,
  summary:()=>({contacts:d.contacts.length,messages:d.messages.length,records:d.tickets.length,pending:d.queue.length})
 }
 if(!tools.includes(name))throw Error('Unknown tool')
 return allowed[name]()
}
require('node:readline').createInterface({input:process.stdin}).on('line',line=>{
 let id=null
 try{
  const req=JSON.parse(line);id=req.id;if(id===undefined)return
  let result
  if(req.method==='initialize')result={protocolVersion:'2025-06-18',serverInfo:{name:'nx-local',version:'3.0.0'},capabilities:{tools:{}}}
  else if(req.method==='ping')result={}
  else if(req.method==='tools/list')result={tools:tools.map(name=>({name,description:'Read NX '+name,inputSchema:name==='read_chat'?{type:'object',properties:{phone:{type:'string'}},required:['phone']}:{type:'object',properties:{}}}))}
  else if(req.method==='tools/call')result={content:[{type:'text',text:JSON.stringify(run(req.params.name,req.params.arguments))}]}
  else throw Error('Unsupported method')
  console.log(JSON.stringify({jsonrpc:'2.0',id,result}))
 }catch(e){console.log(JSON.stringify({jsonrpc:'2.0',id,error:{code:-32603,message:e.message}}))}
})
