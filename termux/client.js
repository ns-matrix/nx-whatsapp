;(async()=>{
 const key=location.hash.slice(1)||sessionStorage.getItem('nxPhoneKey')
 if(key){sessionStorage.setItem('nxPhoneKey',key);history.replaceState(null,'','/')}
 let client='',cursor=0,halt=false
 const boot=document.querySelector('#boot')
 const listeners=new Set()
 async function rpc(action,...args){
  const response=await fetch('/rpc',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({client,action,args})})
  const value=await response.json()
  if(!response.ok){
    if([403,409].includes(response.status)){halt=true;document.body.dataset.offline=String(value)}
    throw Error(value)
  }
  return value
 }
 try{
  if(!key)throw Error('Open the private address printed by NX in Termux.')
  const start=await rpc('start')
  client=start.session
  let writes=Promise.resolve()
  const api={
    phone:true,read:()=>start.db,
    listen:fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},
    write:s=>{writes=writes.catch(()=>{}).then(()=>rpc('write',s));return writes}
  }
  for(const name of ['page','backup','backups','restore','proposals','dismiss','health','check','media','groups','mode','live','permit','send','export','graph','mcp','connect','remove','stop','state','models','draft']){
   api[name]=async(...args)=>{
    if(['send','permit','live','backup','restore','remove'].includes(name))await writes
    return rpc(name,...args)
   }
  }
  window.nxDesktop=api
  const script=document.createElement('script');script.src='/app.js'
  script.onerror=()=>{boot.textContent='Failed to load app. Rebuild NX in Termux.'}
  document.head.append(script)
  async function poll(){
   if(halt)return
   try{
    const result=await rpc('poll',cursor)
    if(result.expired){location.reload();return}
    delete document.body.dataset.offline
    for(const event of result.events){
     if(!listeners.size)break
     for(const fn of listeners)fn(event.data)
     cursor=event.n
    }
    for(const {id,options} of result.dialogs){
     const ok=confirm([options.message,options.detail,'OK = '+options.buttons[1]].join('\n\n'))
     await rpc('decision',id,ok)
    }
   }catch(e){if(!halt)document.body.dataset.offline='Connection lost. Check Termux before continuing.'}
   if(!halt)setTimeout(poll,1000)
  }
  poll()
 }catch(e){boot.textContent=e.message}
})()
