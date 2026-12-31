module.exports=function permissions(){
 const reminders=new Map(),chats=new Map(),inbound=new Map(),campaigns=new Map()
 let auto=false,guide=false
 function replies(enabled,withGuide=false){auto=enabled;guide=enabled&&withGuide;chats.clear();inbound.clear();reminders.clear()}
 function clearCampaigns(){campaigns.clear()}
 function reset(){replies(false);clearCampaigns()}
 function grant(phone,now=Date.now()){chats.set(phone,{start:now,until:now+3600000,left:10})}
 function remember(phone,uid,now=Date.now(),plan){reminders.delete(phone);inbound.set(phone,{uid,now,plan})}
 function guidedReply(db,t){
   const event=inbound.get(t.phone),plan=event?.plan
   if(!guide||!plan||t.job||t.photo!==plan.photo||t.productId!==plan.productId||!t.replyTo||event.uid!==t.replyTo)return false
   const n=db.numbers.find(x=>t.phone.startsWith(x.id+'/'))
   const c=db.contacts.find(x=>x.phone===t.phone)
   if(!n?.guided||n.aiOff||n.reviewOnly||!c||c.consent===false)return false
   if(plan.ai)return !!plan.state.started&&t.source==='AI'&&!t.file
   return !!plan.text&&t.source==='Guide'&&t.text===plan.text&&JSON.stringify(t.file)===JSON.stringify(plan.file)
 }
 function cancel(phone){reminders.delete(phone);chats.delete(phone);inbound.delete(phone)}
 function approve(tasks,now=Date.now()){for(const task of tasks)campaigns.set(task.id,{snapshot:JSON.stringify(task),until:now+3600000})}
 function schedule(db,t,uid,now=Date.now()){
  reminders.delete(t.phone)
  if(!guide||!t.guided||!t.replyTo||t.job||inbound.has(t.phone))return
  const n=db.numbers.find(x=>t.phone.startsWith(x.id+'/'))
  const c=db.contacts.find(x=>x.phone===t.phone)
  if(!n?.guided||!n.checkIn||!c?.consent||c.stage!=='Qualified'||c.human||c.pauseUntil>now)return
  const msg=db.messages.filter(m=>m.phone===t.phone&&!m.quiet).at(-1)
  if(msg?.uid!==t.replyTo||msg.out||!msg.interested)return
  const text=db.followText?.trim()||'Would you like help choosing an option? Reply STOP to opt out.'
  const next={phone:t.phone,id:require('node:crypto').randomUUID(),source:'Enquiry follow-up',due:now+7200000,text,after:uid,simulation:false}
  reminders.set(t.phone,{snapshot:JSON.stringify(next),expires:msg.time+86400000})
  return next
 }
 function check(db,t,now=Date.now()){
  const c=db.contacts.find(x=>x.phone===t.phone)
  if(!db.accepted||!c||(!c.consent&&!guidedReply(db,t))||c.human||c.pauseUntil>now||db.blocked.includes(t.phone.split('/').pop().replace('@s.whatsapp.net',''))||t.due>now)return false
  if(t.after){
   const n=db.numbers.find(x=>t.phone.startsWith(x.id+'/'))
   const r=reminders.get(t.phone)
   const last=db.messages.filter(m=>m.phone===t.phone).at(-1)
   return !!(guide&&n?.guided&&n.checkIn&&!n.aiOff&&!n.reviewOnly&&c.consent&&c.stage==='Qualified'&&last?.out&&last.uid===t.after&&r&&r.expires>now&&r.snapshot===JSON.stringify(t))
  }
  if(t.job){
   const grant=campaigns.get(t.id)
   return !!grant&&grant.until>now&&grant.snapshot===JSON.stringify(t)&&db.jobs.some(j=>j.id===t.job&&!j.paused)
  }
  const permit=chats.get(t.phone),event=inbound.get(t.phone)
  return !!event&&now-event.now<300000&&
    (auto||!!permit&&permit.left>0&&permit.until>now&&event.now>permit.start)&&
    t.replyTo===event.uid&&(event.plan?guidedReply(db,t):['Rule','Flow','Product','AI'].includes(t.source))&&
    db.messages.filter(m=>!m.quiet&&m.phone===t.phone).at(-1)?.uid===event.uid
 }
 function consume(t){
  if(t.after)reminders.delete(t.phone)
  else if(t.job)campaigns.delete(t.id)
  else{inbound.delete(t.phone);if(!auto)chats.get(t.phone).left--}
 }
 return {schedule,reset,guiding:()=>guide,guidedReply,replies,clearCampaigns,grant,remember,cancel,approve,check,consume}
}
