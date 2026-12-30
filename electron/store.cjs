const {DatabaseSync}=require('node:sqlite')
module.exports=function(file){
 const db=new DatabaseSync(file)
 db.exec("CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY, content TEXT);CREATE TABLE IF NOT EXISTS dispatch(id TEXT PRIMARY KEY, time INTEGER, state TEXT, sender TEXT);")
 const read=()=>db.prepare('SELECT content FROM workspace WHERE id=1').get()?.content
 return {read,write(data){JSON.parse(data);db.prepare('INSERT OR REPLACE INTO workspace VALUES(1,?)').run(data)},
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
