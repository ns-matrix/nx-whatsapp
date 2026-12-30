async function request(url,token,body){
 if(!token)throw Error('Provide a session access token')
 const res=await fetch(url,{method:body?'POST':'GET',signal:AbortSignal.timeout(30000),redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
 if(!res.ok)throw Error('API returned HTTP '+res.status+'. Verify token permissions, ID and API version.')
 return res.json()
}
async function graph({version,token,object,action,text,image}){
 if(!/^v\d+\.\d+$/.test(version)||!/^\d+(?:_\d+)?$/.test(object))throw Error('Check Graph version and object ID')
 const url='https://graph.facebook.com/'+version+'/'+object
 if(action==='Comments'){
   const res=await request(url+'/comments?fields=id,text,message&limit=50',token)
   return (res.data||[]).map(x=>({title:x.id,body:x.text||x.message||''}))
 }
 if(!text.trim())throw Error('Enter post text')
 if(action==='Facebook post')return request(url+'/feed',token,{message:text})
 if(action==='Instagram photo'){
   if(new URL(image).protocol!=='https:')throw Error('Public HTTPS photo required')
   const media=await request(url+'/media',token,{image_url:image,caption:text})
   if(!media.id)throw Error('No media ID')
   return request(url+'/media_publish',token,{creation_id:media.id})
 }
 if(action==='Facebook reply')return request(url+'/comments',token,{message:text})
 if(action==='Instagram reply')return request(url+'/replies',token,{message:text})
 throw Error('Unknown operation')
}
async function sheets({sheet,token,values}){
 if(!/^[a-z0-9_-]+$/i.test(sheet))throw Error('Use a spreadsheet ID only')
 const res=await request('https://sheets.googleapis.com/v4/spreadsheets/'+sheet+'/values/A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',token,{values})
 return res.updates?.updatedRows
}
async function cloud({version,object,token},to,text){
 if(!/^v\d+\.\d+$/.test(version)||!/^\d+$/.test(object)||!/^\d{7,15}$/.test(to))throw Error('Check Cloud API details')
 const res=await request('https://graph.facebook.com/'+version+'/'+object+'/messages',token,{messaging_product:'whatsapp',to,type:'text',text:{body:text}})
 return {key:{id:res.messages?.[0]?.id}}
}
module.exports={graph,sheets,cloud}
