const {DatabaseSync}=require('node:sqlite')
module.exports=function(file){
 const db=new DatabaseSync(file)
 db.exec("CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY, content TEXT);CREATE TABLE IF NOT EXISTS dispatch(id TEXT PRIMARY KEY, time INTEGER, state TEXT, sender TEXT);")
 db.exec("CREATE TABLE IF NOT EXISTS snapshots(id INTEGER PRIMARY KEY,created INTEGER,content TEXT);CREATE TABLE IF NOT EXISTS proposals(id TEXT PRIMARY KEY,phone TEXT,body TEXT,created INTEGER)")
 // Keep only WhatsApp download descriptors, outside CRM exports and snapshots.
 db.exec('CREATE TABLE IF NOT EXISTS media_refs(uid TEXT PRIMARY KEY, sender TEXT, created INTEGER, body BLOB)')
 const prune=()=>db.prepare('DELETE FROM media_refs WHERE created<? OR uid NOT IN (SELECT uid FROM media_refs ORDER BY created DESC,rowid DESC LIMIT 500)').run(Date.now()-7*86400000)
 prune()
 const read=()=>db.prepare('SELECT content FROM workspace WHERE id=1').get()?.content
 return {read,
 rememberMedia(uid,sender,item){
  const bytes=require('node:v8').serialize(item)
  if(bytes.length>262144)return
  db.prepare('INSERT OR REPLACE INTO media_refs VALUES(?,?,?,?)').run(uid,sender,Date.now(),bytes)
  prune()
 },
 media(uid){
  prune()
  const row=db.prepare('SELECT body FROM media_refs WHERE uid=?').get(uid)
  return row&&require('node:v8').deserialize(row.body)
 },
 clearMedia(sender){db.prepare('DELETE FROM media_refs WHERE sender=?').run(sender)},
 close(){db.close()},health(){
  const day=new Date();day.setHours(0,0,0,0)
  const rows=db.prepare("SELECT sender,count(*) attempts,sum(state='sent') sent,sum(state!='sent') failed FROM dispatch WHERE time>=? GROUP BY sender").all(+day)
  return Object.fromEntries(rows.map(row=>[row.sender,row]))
 },write(data){const parsed=JSON.parse(data);db.prepare('INSERT OR REPLACE INTO workspace VALUES(1,?)').run(data);return parsed},
 backups(){return db.prepare('SELECT id,created,length(content) bytes FROM snapshots ORDER BY id DESC').all()},
 backup(){
  const current=read()
  if(!current)throw Error('Workspace has not been saved')
  const row=db.prepare('INSERT INTO snapshots(created,content) VALUES (?,?)').run(Date.now(),current)
  db.prepare('DELETE FROM snapshots WHERE id NOT IN (SELECT id FROM snapshots ORDER BY id DESC LIMIT 5)').run()
  return Number(row.lastInsertRowid)
 },
 restore(id){
  const record=db.prepare('SELECT content FROM snapshots WHERE id=?').get(id)
  if(!record)throw Error('Backup missing')
  const copy=JSON.parse(record.content)
  const current=JSON.parse(read())
  copy.blocked=[...new Set([...copy.blocked,...current.blocked])]
  copy.contacts=copy.contacts.map(c=>({...c,consent:false}))
  if(copy.numbers)copy.numbers=copy.numbers.map(n=>({...n,reconnect:false}))
  copy.mcp=false;copy.mcpDrafts=false;copy.accepted=false
  copy.jobs=copy.jobs.map(j=>({...j,paused:true}))
  copy.queue=[]
  this.backup()
  this.write(JSON.stringify(copy))
  db.exec('DELETE FROM proposals')
 },
 proposals(){return db.prepare('SELECT * FROM proposals ORDER BY created DESC LIMIT 100').all()},
 dismiss(id){db.prepare('DELETE FROM proposals WHERE id=?').run(id)},
 reserve(id,number,settings,now=new Date()){
  const date=new Date(now);date.setHours(0,0,0,0)
  if(!(now.getHours()>=settings.start&&now.getHours()<settings.end))throw Error('Outside sending hours')
  const history=db.prepare('SELECT * FROM dispatch WHERE time>=? ORDER BY time DESC').all(+date)
  if(!(settings.limit>0&&history.length<settings.limit))throw Error('Daily attempt limit reached')
  if(history[0]&&+now-history[0].time<5000)throw Error('Please wait five seconds between sends')
  const recent=history.filter(x=>x.sender===number).slice(0,3)
  if(recent.length===3&&recent.every(x=>x.state!=='sent'))throw Error('Three unsuccessful attempts. Sender paused for today.')
  db.prepare('INSERT INTO dispatch VALUES(?,?,?,?)').run(id,+now,'pending',number)
 },finish(id,state){db.prepare('UPDATE dispatch SET state=? WHERE id=?').run(state,id)}}
}
