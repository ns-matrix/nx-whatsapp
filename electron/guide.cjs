const {matchProduct,productReply}=require('./catalog.mjs')
function cleanName(value){
 const s=String(value||'').trim()
 return /^[\p{L}][\p{L}\p{M} .'’-]{0,47}$/u.test(s)&&!/^(hi+|hello|skip|start|unknown|human|stop|yes|no|me)$/i.test(s)?s:''
}
const greeting=/^(?:h+i+|hey+|hello+|hui|namaste|good (?:morning|evening)|start)(?: bro)?[\p{Emoji_Presentation}\p{Emoji_Modifier}\s.!]*$/iu
function guide(account,contact,body,pushName,now=Date.now(),items=[]){
 const value=body.trim(),old=contact?.guide||{}
 const active=!!old.started&&now-old.started<86400000
 const state={...(active?old:{}),lastInbound:now,started:active?old.started:now,stage:'ready',
   name:old.name||cleanName(pushName)||cleanName(contact?.name),location:old.location}
 const business=account.businessName?.trim()||cleanName(account.name)||'our team'
 const say=(text,file)=>({state,text,file})
 const hi=state.name?'Hi '+state.name.split(' ')[0]+'!':'Hello!'
 const intro=hi+' I’m the AI assistant for '+business+'.'
 const menu='1 · Products\n2 · Services'+(account.brochure?'\n3 · Brochure':'')+'\nHUMAN · Talk to our team\nSTOP · Opt out'
 const named=value.match(/^(?:my name is|call me|mera naam)\s+([^,!?\n]+)/iu)
 if(named&&!/call me (?:back|later|tomorrow)/i.test(value))state.name=cleanName(named[1])||state.name
 const area=value.match(/^(?:(?:i am|i’m|i'm) )?(?:from|in|based in|location[: ]+|area[: ]+)\s*\b([\p{L}][\p{L}\p{M} .'-]{1,55})[.!]?$/iu)
 if(area)state.location=area[1].replace(/[.!]+$/,'')
 const pin=value.match(/\b[1-9]\d{5}\b/)
 if(pin)state.pin=pin[0]
 const budget=value.match(/(?:budget(?: is| of)?|under|below|₹|rs\.?|inr)\s*[:₹]?\s*([\d,]+(?:\.\d+)?k?)/i)
 if(budget)state.budget=budget[1]
 const occasion=value.match(/\b(birthday|anniversary|wedding|diwali|corporate|valentine'?s?|christmas)\b/i)
 if(occasion)state.occasion=occasion[0]
 const later=/\b(?:call me (?:back|tomorrow|later)|follow[ -]?up|contact me later|remind me)\b/i.test(value)
 if(later){
   state.interest=value.slice(0,120)
   return {...say('I’ve noted your follow-up request for the team.'),follow:true}
 }
 if(/^(?:who (?:are|r) (?:you|u)|who is this)[?!. ]*$/i.test(value))return say(intro+' How can I help?')
 if(/^\[(voice message|image)\]$/i.test(value))return say('Thanks for sending that. Could you type a short description of what you need?')
 const choice=value.match(/^P(\d+)$/i)
 const item=choice?items.find(x=>x.id===state.options?.[Number(choice[1])-1]):matchProduct(items,value)
 if(item){
   state.interest=item.name
   return {state,...productReply(item),productId:item.id}
 }
 if(/^(?:3|(?:(?:send|show|share) )?(?:me )?(?:the |your )?(?:brochure|catalogue|catalog|pdf)(?: please)?)[.! ]*$/i.test(value)&&account.brochure){
   state.interest='Brochure'
   return say('Here’s our brochure. Which option caught your eye?',account.brochure)
 }
 const products=/^(1|3|products?|catalogue|catalog|brochure|pdf|samples?)$/i.test(value)||/\b(?:list|what|show|need|give|send|see|share|have|want)\b.*\b(?:products?|samples?|catalogue|catalog|options|items)\b/i.test(value)
 if(products||choice){
   state.interest='Products'
   if(items.length===1)return {state:{...state,interest:items[0].name},...productReply(items[0]),productId:items[0].id}
   if(items.length){
     const list=items.slice(0,8)
     state.options=list.map(x=>x.id)
     return say('Here are some options. Reply with a code or product name for details.\n'+list.map((x,i)=>'P'+(i+1)+' · '+x.name+' · ₹'+x.price).join('\n'))
   }
   if(account.brochure)return say('Here’s our current brochure. What would you like to know?',account.brochure)
 }
 if(/^(?:2|services?)$/i.test(value))state.interest='Services'
 if(greeting.test(value)||/^menu$/i.test(value)){
   if(active&&((state.lastMenu&&now-state.lastMenu<120000)||(old.lastInbound&&now-old.lastInbound<60000))&&!/^menu$/i.test(value))return {state}
   state.lastMenu=now
   return say((active?'How can I help?':intro+' How can I help?')+'\n\n'+menu)
 }
 if(/^skip$/i.test(value))return say('No problem. What would you like to explore?\n'+menu)
 if(area||named){
   if(!state.interest)return say('Thanks'+(state.name?', '+state.name.split(' ')[0]:'')+'! What are you looking for?\n'+menu)
 }
 return {state,ai:true,intro:!active}
}
module.exports=guide
