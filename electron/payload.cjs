module.exports=function payload(task){
 const file=task.file
 if(!file)return task.photo?{image:Buffer.from(task.photo.split(',')[1],'base64'),caption:task.text}:{text:task.text}
 if(!['video/mp4','image/png','image/jpeg','image/webp','application/pdf','text/plain'].includes(file.type)||!file.data.startsWith('data:'+file.type+';base64,'))throw Error('Unsupported attachment')
 const content=Buffer.from(file.data.split(',')[1],'base64')
 if(!content.length||content.length>5*1024*1024)throw Error('Attachment size invalid')
 const kind=file.type.startsWith('image/')?'image':file.type==='video/mp4'?'video':'document'
 return {[kind]:content,mimetype:file.type,fileName:file.name,caption:task.text}
}
