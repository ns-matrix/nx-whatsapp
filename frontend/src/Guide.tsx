import {useRef, useState} from 'react'
import {BookOpen, ArrowRight, X, Copy} from 'lucide-react'
import type {Contact} from './business'

const steps = [
 ['Track each enquiry', 'Pipeline', 'Open the client in Chats. In Details, set the lead stage and record the next action in Private notes. Move to Won only after confirmation.',
  'Thanks for reaching out to G-Store! What occasion are you shopping for?'],
 ['Agree on the brief', 'Chats', 'Confirm the scope, collect the required details and record the agreement and any advance before starting. Ask one question at a time.',
  'For the Karma Fire site visit, which area is the property in?'],
 ['Assign the work', 'Orders', 'Give each job one owner in Chat details. Record the deadline on the order. For a hamper, track selection, packing, final check and dispatch.',
  'Could you confirm the date you need the hamper by?'],
 ['Get written approval', 'Chats', 'Share one private review link from your existing portal. Check access first. Record the approved version and date in your notes.',
  'Here’s the latest preview. Could you reply APPROVED or send your changes in one message?'],
 ['Set revision limits', 'Saved replies', 'Agree on included revisions up front. For example, include two rounds and quote the third before starting it. Use the client’s actual agreement.',
  'We’ve completed the included changes. Would you like a quote for another round?'],
 ['Check payment', 'Follow-ups', 'Track invoice sent, paid or overdue in your billing records. Check the balance before scheduling a reminder. Mark done once settled.',
  'Hi, just checking whether the invoice reached you. Would you like me to resend it?']
]
const quick = [
 ['Numbers','Connect your number for WhatsApp delivery. You can try Simulation without linking a phone.'],
 ['Knowledge','Choose Only this number for separate businesses. Edit notes, review website text and save knowledge.'],
 ['AI assistant','Choose a provider. On supported phones, download a local model over Wi-Fi and start it. Test a reply before using Live.'],
 ['Flows','Try the Karma Fire or G-Store menu with sample data. Check the keyword and every handover in Simulation.'],
 ['Settings','Review hours and enabled numbers. Live auto-reply sends eligible replies without review. Standalone Android needs the connected service for live WhatsApp.']
]
const tips:Record<string,string> = {
 Dashboard:'Start with a test chat in Simulation. Check the Outbox before enabling real delivery.',
 Numbers:'Use the three-dot menu to edit a number and manage its knowledge separately.',
 'Facebook & Instagram':'Check the selected account and permissions before publishing.',
 'Content planner':'Review the caption, channel and scheduled time together.',
 Chats:'Open Details to track client steps. Review the conversation before resuming AI after a handover.',
 Pipeline:'Open a client to update the stage in Details. Review Follow-up daily.',
 Comments:'Keep addresses and payment information out of public replies.',
 Contacts:'Label contacts by audience. Importing a number does not establish consent.',
 Grabbers:'Check the source and remove duplicates before adding contacts.',
 Campaigns:'Choose All, labels or individual recipients. Preview names, exclusions and media before saving. Check progress and remaining recipients in saved campaigns.',
 'Group sender':'Check group permission and review the message in Chats.',
 Status:'Check the intended audience before sharing a status.',
 Schedules:'Verify the date and repeat setting. Use Once for a holiday greeting.',
 'Auto-reply':'Test exact keywords first. Check STOP and HUMAN before enabling automation.',
 Flows:'Give each menu a distinct keyword. Test a valid choice, an unexpected reply and a request for a person.',
 'AI assistant':'If you see 401, check the provider URL and key. For local AI, check that the model is running.',
 Activity:'Match the time and recipient to the Outbox. A draft is still waiting for action.',
 Settings:'Simulation keeps delivery local. Review holds drafts for approval. Live automatic replies can send immediately.',
 Outbox:'Check the recipient, sender and attachment. Verify uncertain deliveries in WhatsApp before retrying.',
 Products:'Use a clear photo, current price and specific name. Test a product request in Simulation.',
 Orders:'Record the agreed amount and deadline. Confirm payment separately.',
 'Follow-ups':'Team reminders are internal. Review customer messages in the Outbox and cancel stale reminders.',
 Reports:'Compare the same period across numbers. Sent and read are different outcomes.',
 Knowledge:'Write down service areas, exclusions and prices. Test a question the notes cannot answer.',
 'Opt-outs':'Respect STOP across future campaigns. Only restore permission after a fresh request.',
 'AI dashboard':'Review failed replies in Activity before changing models.',
 'AI agents':'Give each agent a clear role and a rule for when to involve a person.',
 'Saved replies':'Keep each reply focused on one next step. Check names before sending.',
 Bookings:'Confirm the time, location and responsible person with the customer.',
 Leads:'Record what the customer asked for and when to follow up.'
}

type Props={pages:string[],page:number,go:(page:number)=>void,client?:Contact,update?:(done:number[])=>void}
export function Guide({pages,page,go,client,update}:Props){
 const ref=useRef<HTMLDialogElement>(null)
 const [open,setOpen]=useState(false)
 const [query,search]=useState('')
 const [feedback,notify]=useState('')
 const done=client?.clientSteps||[]
 const matches=(parts:string[])=>parts.join(' ').toLowerCase().includes(query.trim().toLowerCase())
 const jump=(name:string)=>{
   ref.current?.close()
   if(name!==pages[page])go(pages.indexOf(name))
 }
 const topics=pages.filter(name=>matches([name,tips[name]]))
 const copy=async(message:string)=>{
   try{await navigator.clipboard.writeText(message);notify('Example copied. Personalise it before sending.')}
   catch{notify('Select the example text and copy it manually.')}
 }
 return <>
  <button type="button" className="helpLaunch" aria-haspopup="dialog" onClick={()=>{
    search('');notify('');setOpen(true);ref.current?.showModal()
  }}><BookOpen size={17}/>{client?'Client checklist':'Guide'}</button>
  <dialog onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();ref.current?.close()}}} className="nxHelp" ref={ref} onClose={()=>setOpen(false)} aria-label="Client guide">
   {open&&<>
    <div className="helpTop"><strong>{client?client.name:'Guide & tips'}</strong>
     <button aria-label="Close guide" onClick={()=>ref.current?.close()}><X size={20}/></button></div>
    <div className="helpBody">
     {client?<><p>Client checklist · {done.length} of 6 complete</p><progress max={6} value={done.length}/>
     <p>Ticks update this contact only. They never send messages or change payment status.</p></>:
     <><div className="helpTip"><strong>{pages[page]}</strong><p>{tips[pages[page]]}</p></div>
     <input type="search" aria-label="Search guide" placeholder="Search tips and screens" value={query} onChange={e=>search(e.target.value)}/></>}
     {!client&&!query.trim()&&<details><summary>Quick start</summary>{quick.map(([name,text])=>
       <div key={name}><button onClick={()=>jump(name)}>{name} <ArrowRight size={15}/></button><p>{text}</p></div>)}</details>}
     <h3>From enquiry to payment</h3>
     {!client&&!query.trim()&&<p>Track these steps in Chats → Details → Client checklist.</p>}
     {steps.map(([title,name,text,message],i)=>matches([title,name,text,message])&&
      <details key={title} open={query.trim()?true:undefined}>
       <summary>{done.includes(i)?'✓ ':''}{i+1}. {title}</summary>
       <p>{text}</p><blockquote>{message}</blockquote>
       <button onClick={()=>copy(message)}><Copy size={15}/> Copy example</button>
       <button onClick={()=>jump(name)}>{page===pages.indexOf(name)?'Return to':'Open'} {name} <ArrowRight size={15}/></button>
       {client&&update&&<label><input type="checkbox" checked={done.includes(i)} onChange={e=>update(e.target.checked?[...done,i]:done.filter(n=>n!==i))}/>Completed for this client</label>}
      </details>)}
     {!steps.some(matches)&&<p>No matching steps. Try “payment” or “approval”.</p>}
     {!client&&<details open={query.trim()?true:undefined}><summary>Screen tips ({topics.length})</summary>
      {topics.map(name=><div key={name}><button onClick={()=>jump(name)}>{name} <ArrowRight size={15}/></button><p>{tips[name]}</p></div>)}</details>}
     <small>Six-step guide inspired by @kaka.drops.facts on Instagram.</small>
    </div>
    <div role="status">{feedback}</div>
   </>}
  </dialog>
 </>
}
