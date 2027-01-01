// Keep the adapter and renderer in agreement about which enquiries use a menu.
export function assignedMenu(db, number, contact, input, now=Date.now()){
 if(!number?.id)return
 const menus=(db.scripts||[]).filter(m=>m.enabled&&m.numberId===number.id)
 const trigger=menus.find(m=>m.trigger.trim().toLowerCase()===input.trim().toLowerCase())
 if(trigger)return trigger
 if(contact?.menuUntil>now)return menus.find(m=>m.steps.some(s=>s.id===contact.cursor))
}

export function businessMenu(kind){
 const fire=kind==='karma'
 if(!fire&&kind!=='gstore')throw Error('Unknown flow')
 const steps=[],ids=new Map()
 const key=name=>{
   if(!ids.has(name))ids.set(name,crypto.randomUUID())
   return ids.get(name)
 }
 function add(name,col,row,text,links={},extra={}){
   steps.push({id:key(name),x:20+col*270,y:20+row*178,text,
     options:Object.entries(links).map(([k,to])=>({key:k,to:key(to)})),...extra})
 }
 const team='team'
 if(fire){
   add('start',0,0,'Hi {name}, welcome to Karma Fire Protection LLP. Reply with a number.\n1 · New installation\n2 · Maintenance or AMC\n3 · Site visit\n4 · Company brochure\n5 · Talk to our team\nFor an active fire, contact emergency services immediately.',{1:'system',2:'service',3:'visit',4:'brochure',5:team})
   add('system',1,0,'Which system do you need?\n1 · Hydrant\n2 · Fire alarm\n3 · Sprinkler\n4 · Suppression\n5 · Help me choose',{1:'hydrant',2:'alarm',3:'sprinkler',4:'suppression',5:'visit'})
   for(const [i,system] of ['hydrant','alarm','sprinkler','suppression'].entries()){
     add(system,2,i,'For your '+system+' enquiry, please send the site area, building type and approximate size in one message.',{'*':team},{capture:'New '+system+' enquiry'})
   }
   add('service',1,1,'Which system needs servicing? Please include the site area and whether you need a one-time visit or an AMC.',{'*':team},{capture:'Maintenance / AMC'})
   add('visit',1,2,'Please send the site area, property type and preferred visit date. Our team will need to confirm availability.',{'*':team},{capture:'Site visit'})
   add('brochure',1,3,'We work with hydrants, fire alarms, sprinklers and suppression systems. Reply KARMA to return to the menu or HUMAN for assistance.',{},{brochure:true})
 }else{
   add('start',0,0,'Hi {name}, welcome to G-store 🎁 What would you like to do?\n1 · Find a gift\n2 · Build a hamper\n3 · Check delivery\n4 · Ask about an order\n5 · Browse the catalogue\n6 · Talk to our team',{1:'occasion',2:'hamper',3:'delivery',4:'order',5:'catalogue',6:team})
   add('occasion',1,0,'What’s the occasion?\n1 · Birthday\n2 · Anniversary\n3 · Corporate gifting\n4 · Something else',{1:'birthday',2:'anniversary',3:'corporate',4:'other'})
   for(const [i,occasion] of ['birthday','anniversary','corporate','other'].entries()){
     add(occasion,2,i,'Please share '+(occasion==='other'?'the occasion, ':'')+'your budget in ₹, delivery PIN and preferred date in one message. '+(occasion==='corporate'?'Include the quantity too. ':'')+'Browse gifts at https://g-store-bice.vercel.app/shop',{'*':team},{capture:'Gift request · '+occasion})
   }
   add('hamper',1,1,'Choose a box or basket and up to four gifts at https://g-store-bice.vercel.app/builder\nWant help? Send your budget, occasion and delivery PIN together.',{'*':team},{capture:'Custom hamper'})
   add('delivery',1,2,'We deliver to eligible areas in Mumbai Suburban. Send the six-digit delivery PIN so our team can check availability.',{'*':team},{capture:'Delivery PIN',pin:true})
   add('order',1,3,'Please send your order reference for our team to check. Never send an OTP or payment details.',{'*':team},{capture:'Order enquiry'})
   add('catalogue',1,4,'Browse personalised gifts at https://g-store-bice.vercel.app/shop\nReply GIFTS to return to the menu or HUMAN for assistance.',{},{brochure:true})
 }
 add(team,3,0,'Review this enquiry in Chats and reply personally.',{},{handover:true})
 return {id:crypto.randomUUID(),name:fire?'Karma Fire Protection LLP':'G-store',trigger:fire?'karma':'gifts',template:kind,numberId:'',enabled:false,steps}
}
