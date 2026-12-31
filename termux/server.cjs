const http=require('node:http'),path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {randomBytes}=require('node:crypto')
const random=()=>randomBytes(32).toString('hex')
function create(directory){
 fs.mkdirSync(directory,{recursive:true,mode:0o700})
 const token=random(),pending=new Map()
 let session='',last=0,seq=0,events=[]
 const runtime=require('../electron/runtime.cjs')({
   directory,loadWA:()=>import('baileys'),load:require,
   notify:data=>{events.push({n:++seq,data});if(events.length>1000)events.shift()},
   confirm:options=>new Promise(resolve=>{
     const id=random()
     const timer=setTimeout(()=>finish(false),60000)
     function finish(ok){clearTimeout(timer);pending.delete(id);resolve({response:ok===true?1:0})}
     pending.set(id,{options,finish})
   })
 })
 const reset=()=>{runtime.reset();for(const item of pending.values())item.finish(false)}
 const timer=setInterval(()=>{if(last&&Date.now()-last>30000){reset();last=0}},5000)
 timer.unref()
 const files={'/':'index.html','/app.css':'app.css','/app.js':'app.js','/mobile.css':'mobile.css','/client.js':'client.js'}
 const server=http.createServer(async(req,res)=>{
  function json(status,value){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value??null))}
  const host='127.0.0.1:'+server.address().port
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; media-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  if(req.headers.host!==host)return json(403,'Invalid host')
  if(req.method==='GET'&&Object.hasOwn(files,req.url)){
    const file=path.join(__dirname,'public',files[req.url])
    if(!fs.existsSync(file))return json(404,'Run the build first')
    res.setHeader('Content-Type',file.endsWith('html')?'text/html; charset=utf-8':file.endsWith('js')?'text/javascript':'text/css')
    return fs.createReadStream(file).pipe(res)
  }
  if(req.method!=='POST'||req.url!=='/rpc'||req.headers.origin!=='http://'+host||req.headers.authorization!=='Bearer '+token||req.headers['content-type']!=='application/json')return json(403,'Open the latest private Termux link')
  try{
   const parts=[];let size=0
   for await(const chunk of req){size+=chunk.length;if(size>64000000)return json(413,'Workspace exceeds the phone transfer limit');parts.push(chunk)}
   const {action,args=[],client}=JSON.parse(Buffer.concat(parts).toString())
   if(action==='start'){
    reset();session=random();last=Date.now()
    return json(200,{session,db:runtime.handlers.get('nx:read')()})
   }
   if(!session||session!==client)return json(409,'Another tab is active. Reload to reconnect.')
   if(action==='poll'){
     const expired=!last
     last=Date.now()
     events=events.filter(e=>e.n>Number(args[0]||0))
     return json(200,{events,expired,dialogs:[...pending].map(([id,{options}])=>({id,options}))})
   }
   if(action==='decision'){pending.get(args[0])?.finish(args[1]);return json(200,true)}
   const handler=runtime.handlers.get('nx:'+action)
   if(!handler||action==='read'||!Array.isArray(args))return json(400,'Unknown action')
   if(!last&&['live','send','permit','graph'].includes(action))return json(409,'Session paused. Reload first.')
   const value=await handler(...args)
   json(200,value)
  }catch(e){json(400,String(e.message||'Request failed').slice(0,500))}
 })
 server.on('close',()=>{clearInterval(timer);reset();runtime.close()})
 return {server,token}
}
module.exports=create
if(require.main===module){
 process.umask(0o077)
 const port=Number(process.env.NX_PORT||4173)
 const {server,token}=create(path.join(os.homedir(),'.nx-agent-phone'))
 server.on('error',err=>{console.error('Cannot start NX:',err.message);process.exitCode=1})
 server.listen(port,'127.0.0.1',()=>{
   const url='http://127.0.0.1:'+server.address().port+'/#'+token
   console.log('Private local link. Do not share it. Press Ctrl+C to stop.\n'+url)
   if(process.env.PREFIX?.includes('com.termux')){
     require('node:child_process').execFile('termux-open-url',[url],err=>{if(err)console.log('Open the link above manually.')})
   }
 })
}
