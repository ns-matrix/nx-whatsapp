import {useState} from 'react'
import {Box, FileText, Pencil, Trash2, Paperclip} from 'lucide-react'
import {id, type DB, type Item, type Attachment} from './business'

function Preview({photo,file,name}:Pick<Item,'photo'|'name'|'file'>){
  if(photo)return <img className="product" src={photo} alt={name} loading="lazy"/>
  if(file?.type==='video/mp4')return <video className="product" controls playsInline preload="metadata" aria-label={name} src={file.data}/>
  return <div className="product">{file?<><FileText/>{file.name}</>:<><Box/>Text only</>}</div>
}

export function Catalog({d,save,read}:{d:DB,save:(products:Item[])=>void,read:(f:File)=>Promise<Attachment|undefined>}){
  const [item,edit]=useState<Item>()
  const [media,setMedia]=useState<{photo:string,file?:Attachment}>({photo:''})
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  const [revision,bump]=useState(0)
  function reset(next?:Item){
    edit(next)
    setMedia({photo:next?.photo||'',file:next?.file})
    fail('')
    bump(r=>r+1)
    document.querySelector('#nx main')?.scrollTo(0,0)
  }
  async function upload(f:File){
    wait(true)
    fail('')
    try{
      if(!['image/png','image/jpeg','image/webp','application/pdf','video/mp4'].includes(f.type)||f.size>5242880||!f.size)
        throw Error('Choose a nonempty image, MP4 or PDF up to 5 MB.')
      if(f.type.startsWith('image/')){
        const check=await createImageBitmap(f)
        check.close()
      }
      const file=await read(f)
      if(!file)throw Error('Could not read the attachment.')
      setMedia(f.type.startsWith('image/')?{photo:file.data}:{photo:'',file})
    }catch(e){fail(e instanceof Error?e.message:'Could not read this file. Try another.')}
    finally{wait(false)}
  }
  const label=(account?:string)=>account?d.numbers.find(n=>n.id===account)?.name||'Number removed':'Shared catalog'
  return <>
    <article className="library"><h2>{item?'Edit product':'Add product'}</h2>
    <p>When a customer names a product, NX can reply with its price and attachment.</p>
    <form key={revision} aria-busy={busy} onSubmit={e=>{
      e.preventDefault()
      if(busy)return
      const form=new FormData(e.currentTarget)
      const name=String(form.get('name')).trim()
      const account=String(form.get('account'))||undefined
      if(!name)return fail('Enter a product name.')
      if(d.products.some(x=>x.id!==item?.id&&x.account===account&&x.name.toLowerCase()===name.toLowerCase()))return fail('That name already exists in this catalog.')
      const updated={...item,id:item?.id||id(),name,price:Number(form.get('price')),account,photo:media.photo,file:media.file}
      save(item?d.products.map(x=>x.id===item.id?updated:x):[...d.products,updated])
      reset()
    }}>
      <label>Product or service<input required name="name" maxLength={100} defaultValue={item?.name} placeholder="Classic gift hamper"/></label>
      <label>Price (₹)<input defaultValue={item?.price} name="price" required type="number" inputMode="decimal" step=".01" min="0" placeholder="1499"/></label>
      <label>Available to<select name="account" defaultValue={item?.account||''}>
        <option value="">Shared catalog</option>
        {item?.account&&!d.numbers.some(n=>n.id===item.account)&&<option value={item.account}>Number removed</option>}
        {d.numbers.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}
      </select></label>
      <label className="upload"><span><Paperclip size={16}/> Image, MP4 or PDF · 5 MB max</span>
       <input type="file" disabled={busy} accept="image/png,image/webp,image/jpeg,application/pdf,video/mp4" onChange={e=>{
         const f=e.target.files?.[0];e.target.value=''
         if(f)void upload(f)
       }}/></label>
      {(media.photo||media.file)&&<div className="preview"><Preview {...media} name="Attachment preview"/>
        <button type="button" disabled={busy} onClick={()=>{setMedia({photo:''});fail('')}}>Remove attachment</button></div>}
      {error&&<div role="alert">{error}</div>}
      <div className="tools"><button disabled={busy} className="dark">{busy?'Reading file…':item?'Save changes':'Add product'}</button>
      {item&&<button type="button" disabled={busy} onClick={()=>reset()}>Cancel</button>}</div>
    </form></article>
    <h2>Catalog · {d.products.length}</h2>
    <section className="catalogGrid">{d.products.map(x=><article key={x.id}>
      <Preview {...x}/><small>{label(x.account)}</small><h2>{x.name}</h2>
      <strong>₹{x.price.toLocaleString('en-IN')}</strong>
      <div className="tools"><button disabled={busy} onClick={()=>reset(x)}><Pencil/>Edit</button>
      <button className="danger" disabled={busy} onClick={()=>{if(confirm('Remove '+x.name+' from the catalog?')){
        save(d.products.filter(y=>x.id!==y.id));if(x.id===item?.id)reset()
      }}}><Trash2/>Remove</button></div>
    </article>)}</section>
  </>
}
