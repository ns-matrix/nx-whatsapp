// Read ordinary .xlsx workbooks in the renderer. No macro or formula execution.
export async function workbook(file:File){
 if(file.size>10000000)throw Error('Workbook too large. Export a CSV instead.')
 const buf=await file.arrayBuffer(),v=new DataView(buf)
 const n=(i:number)=>v.getUint16(i,true),m=(i:number)=>v.getUint32(i,true)
 const decode=(off:number,len:number)=>new TextDecoder().decode(new Uint8Array(buf,off,len))
 let e=buf.byteLength-22
 while(e>=0&&m(e)!==0x06054b50)e--
 if(e<0)throw Error('Invalid .xlsx file')
 const docs:Record<string,Document>={}
 let offset=m(e+16)
 for(let k=0;k<n(e+10);k++){
  const name=decode(offset+46,n(offset+28))
  if(name==='xl/sharedStrings.xml'||name==='xl/worksheets/sheet1.xml'){
   const loc=m(offset+42),size=m(offset+20),pos=loc+30+n(loc+26)+n(loc+28)
   const input=new Blob([buf.slice(pos,pos+size)])
   const stream=n(offset+10)===0?input.stream():input.stream().pipeThrough(new DecompressionStream('deflate-raw'))
   const reader=stream.getReader(),decoder=new TextDecoder()
   let xml=''
   while(true){const chunk=await reader.read();if(chunk.done)break;xml+=decoder.decode(chunk.value,{stream:true});if(xml.length>12000000){await reader.cancel();throw Error('Worksheet too large')}}
   docs[name]=new DOMParser().parseFromString(xml,'application/xml')
  }
  offset+=46+n(offset+28)+n(offset+30)+n(offset+32)
 }
 const strings=Array.from(docs['xl/sharedStrings.xml']?.getElementsByTagName('si')||[]).map(x=>x.textContent||'')
 const sheet=docs['xl/worksheets/sheet1.xml']
 if(!sheet)throw Error('No first worksheet. Export a CSV instead.')
 return Array.from(sheet.getElementsByTagName('row')).map(row=>{
  const values=['','']
  for(const c of Array.from(row.getElementsByTagName('c'))){
   const col=c.getAttribute('r')?.replace(/\d/g,'')
   if(col!=='A'&&col!=='B')continue
   const raw=c.getElementsByTagName('v')[0]?.textContent||c.textContent||''
   values[col==='A'?0:1]=c.getAttribute('t')==='s'?strings[Number(raw)]||'':raw
  }
  return values
 })
}
