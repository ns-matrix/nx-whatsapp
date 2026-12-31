const {app,BrowserWindow,ipcMain,dialog,safeStorage}=require('electron')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const origin=pathToFileURL(path.join(__dirname,'../frontend/nx-dist/index.html')).href
let win
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
  const runtime=require('./runtime.cjs')({
    directory:app.getPath('userData'),
    notify:data=>{if(win&&!win.isDestroyed()&&win.webContents.getURL()===origin)win.webContents.send('nx:event',data)},
    confirm:options=>dialog.showMessageBox(win,options)
  })
  const vault=require('./vault.cjs')(app.getPath('userData'),safeStorage)
  if(process.platform==='win32')runtime.handlers.set('nx:key',vault.manage)
  const allowed=event=>event.sender===win.webContents&&event.senderFrame===win.webContents.mainFrame&&event.senderFrame?.url===origin
  ipcMain.on('nx:read',event=>{event.returnValue=allowed(event)?runtime.handlers.get('nx:read')():null})
  for(const [name,fn] of runtime.handlers){
    if(name==='nx:read')continue
    ipcMain.handle(name,(event,...args)=>{
      if(!allowed(event))throw Error('Invalid window')
      if(['nx:models','nx:draft','nx:media'].includes(name)&&args[0]?.saved==='1')
        return vault.auth(args[0]).then(fn)
      return fn(...args)
    })
  }
  win=new BrowserWindow({width:1510,height:960,minWidth:1000,minHeight:650,autoHideMenuBar:true,backgroundColor:'#f8f9fb',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.webContents.session.setPermissionRequestHandler((w,p,cb)=>cb(false))
  // React history.pushState is same-document navigation. Only a new document ends Live.
  win.webContents.on('did-start-navigation',(event,url,inPlace,mainFrame)=>{
    const details=typeof url==='object'&&url?url:event
    const same=details?.isSameDocument??details?.isInPlace??inPlace
    const main=details?.isMainFrame??mainFrame
    if(main!==false&&!same)runtime.reset()
  })
  win.loadURL(origin).catch(console.error)
})
app.on('window-all-closed',()=>app.quit())
