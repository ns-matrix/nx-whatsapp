const fs=require('node:fs/promises')
const path=require('node:path')
const {endpoint,normalizeKey}=require('./provider.cjs')

// One encrypted credential per API root, kept outside workspace exports.
module.exports=function vault(directory,storage){
 const root=base=>endpoint(base,'models').href
 const file=url=>path.join(directory,'nx-provider-'+require('node:crypto').createHash('sha256').update(url).digest('hex')+'.bin')
 async function available(){
   if(!await storage?.isAsyncEncryptionAvailable?.())throw Error('Encrypted key storage unavailable. Use a session key.')
 }
 async function read(url){
   let encrypted
   try{encrypted=await fs.readFile(file(url))}catch(e){if(e.code==='ENOENT')return '';throw Error('Cannot read saved key.')}
   await available()
   try{
     const value=JSON.parse((await storage.decryptStringAsync(encrypted)).result)
     if(value.url!==url||!value.key)throw Error()
     return value.key
   }catch{throw Error('Cannot unlock saved key. Replace or forget it.')}
 }
 async function manage({action,base,key}){
   const url=root(base),dest=file(url)
   if(action==='forget'){await fs.rm(dest,{force:true});return false}
   if(action==='status')return !!await read(url)
   if(action!=='save')throw Error('Invalid credential operation.')
   key=normalizeKey(key)
   if(!key)throw Error('Enter a key first.')
   await available()
   const encrypted=await storage.encryptStringAsync(JSON.stringify({url,key}))
   const tmp=dest+'.'+require('node:crypto').randomUUID()
   try{await fs.writeFile(tmp,encrypted,{mode:0o600,flag:'wx'});await fs.rename(tmp,dest)}
   finally{await fs.rm(tmp,{force:true})}
   return true
 }
 async function auth(req){
   if(req.saved!=='1'||req.key)return req
   const key=await read(root(req.base))
   if(!key)throw Error('No saved key for this API URL. Enter a key in AI assistant.')
   return {...req,key}
 }
 return {manage,auth}
}
