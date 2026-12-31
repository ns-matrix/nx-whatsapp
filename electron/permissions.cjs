module.exports=function permissions(){
 const chats=new Map(),inbound=new Map(),campaigns=new Map()
 let auto=false
 function replies(enabled){auto=enabled;chats.clear();inbound.clear()}
 function clearCampaigns(){campaigns.clear()}
 function reset(){replies(false);clearCampaigns()}
 function grant(phone,now=Date.now()){chats.set(phone,{start:now,until:now+3600000,left:10})}
 function remember(phone,uid,now=Date.now()){inbound.set(phone,{uid,now})}
 function cancel(phone){chats.delete(phone);inbound.delete(phone)}
 function approve(tasks,now=Date.now()){for(const task of tasks)campaigns.set(task.id,{snapshot:JSON.stringify(task),until:now+3600000})}
 function check(db,t,now=Date.now()){
  const c=db.contacts.find(x=>x.phone===t.phone)
  if(!db.accepted||!c?.consent||c.human||c.pauseUntil>now||db.blocked.includes(t.phone.split('/').pop().replace('@s.whatsapp.net',''))||t.due>now)return false
  if(t.job){
   const grant=campaigns.get(t.id)
   return !!grant&&grant.until>now&&grant.snapshot===JSON.stringify(t)&&db.jobs.some(j=>j.id===t.job&&!j.paused)
  }
  const permit=chats.get(t.phone),event=inbound.get(t.phone)
  return !!event&&now-event.now<300000&&
    (auto||!!permit&&permit.left>0&&permit.until>now&&event.now>permit.start)&&
    t.replyTo===event.uid&&['Rule','Flow','Product','AI'].includes(t.source)&&
    db.messages.filter(m=>m.phone===t.phone).at(-1)?.uid===event.uid
 }
 function consume(t){
  if(t.job)campaigns.delete(t.id)
  else{inbound.delete(t.phone);if(!auto)chats.get(t.phone).left--}
 }
 return {reset,replies,clearCampaigns,grant,remember,cancel,approve,check,consume}
}
