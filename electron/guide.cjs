// One step per incoming direct message. The assistant only sees customer data after START.
function cleanName(value){
 const name=String(value||'').trim().replace(/^(?:my name is|i am|i'm|this is)\s+/i,'')
 if(!/^[\p{L}][\p{L}\p{M} .'’-]{0,47}$/u.test(name)||name.split(/\s+/).length>5||/^(hi+|hello|start|skip|help|none|null|unknown|brochure|yes|no)$/i.test(name))return ''
 return name
}
function guide(account,contact,body,pushName,now=Date.now()){
 const value=body.trim(),start=/^start[.!]?$/i.test(value),skip=/^skip$/i.test(value)
 const previous=contact?.guide||{}
 const prior=previous.started&&now-previous.started>=86400000?{}:previous
 const person=prior.name||cleanName(pushName)||cleanName(contact?.name)
 const state={...prior,name:person}
 const business=account.businessName?.trim()||cleanName(account.name)||'our team'
 const hi=person?'Hi '+person+'!':'Hello!'
 const ask=(stage,text,file)=>({state:{...state,stage},text,file})
 if(!start&&!state.started){
   if(prior.invited&&now-prior.invited<86400000&&prior.sent)return {state}
   state.invited=now
   return ask('start',hi+' I’m the AI assistant for '+business+'. Reply START to get help with products and services. Your replies will be used to assist with this enquiry. Type HUMAN for a person or STOP to opt out.')
 }
 if(start){
   state.started=now
   state.nameSkipped=false
   state.locationSkipped=false
 }else if(state.stage==='name'){
   if(skip)state.nameSkipped=true
   else state.name=cleanName(value)
 }else if(state.stage==='location'){
   if(skip)state.locationSkipped=true
   else if(value.length<=90&&/\p{L}/u.test(value)&&!/[?\n]/.test(value)&&!/^(hi+|hello|yes|no|help|brochure)$/i.test(value))
     state.location=value.replace(/^(?:i am |i'm )?(?:from|in|based in)\s+/i,'')
 }
 if(!state.name&&!state.nameSkipped)return ask('name','What should I call you? You can reply SKIP.')
 if(!state.location&&!state.locationSkipped)return ask('location',(state.name?'Thanks, '+state.name+'! ':'')+'Which city or area do you need help in? Reply SKIP if you prefer.')
 if(/^(?:send |show |share )?(?:me )?(?:the |your )?(?:brochure|catalogue|catalog|pdf)(?: please)?[.!]?$/i.test(value)&&account.brochure){
   return ask('ready','Here is the brochure for '+business+'. Which product or service interests you?',account.brochure)
 }
 const intro=state.stage!=='ready'||start
 state.stage='ready'
 return {state,ai:true,intro}
}
module.exports=guide
