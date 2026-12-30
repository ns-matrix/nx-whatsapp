const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('nxDesktop',{
  check:req=>ipcRenderer.invoke('nx:check',req),
  media:req=>ipcRenderer.invoke('nx:media',req),
  read:()=>ipcRenderer.sendSync('nx:read'),
  write:s=>ipcRenderer.invoke('nx:write',s),
  groups:id=>ipcRenderer.invoke('nx:groups',id),
  live:v=>ipcRenderer.invoke('nx:live',v),
  send:(id,cloud)=>ipcRenderer.invoke('nx:send',id,cloud),
  export:req=>ipcRenderer.invoke('nx:export',req),
  graph:req=>ipcRenderer.invoke('nx:graph',req),
  mcp:()=>ipcRenderer.invoke('nx:mcp'),
  connect:id=>ipcRenderer.invoke('nx:connect',id),
  stop:id=>ipcRenderer.invoke('nx:stop',id),
  state:()=>ipcRenderer.invoke('nx:state'),
  draft:req=>ipcRenderer.invoke('nx:draft',req),
  listen:fn=>{const listener=(_,data)=>fn(data);ipcRenderer.on('nx:event',listener);return ()=>ipcRenderer.removeListener('nx:event',listener)}
})
