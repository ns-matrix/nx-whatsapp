const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const files=['frontend/src/Guide.tsx','frontend/src/OnDevice.tsx','electron/menus.mjs','electron/menus.d.mts','test-menus.cjs','frontend/src/CampaignTools.tsx','test-progress.cjs','test-media.cjs','electron/catalog.mjs','electron/catalog.d.mts','frontend/src/Catalog.tsx','test-catalog.cjs','test-guide.cjs','electron/guide.cjs','test-multi.cjs','test-vault.cjs','electron/vault.cjs','test-replies.cjs','electron/main.cjs','electron/runtime.cjs','electron/store.cjs','electron/provider.cjs','frontend/src/Accounts.tsx','frontend/src/Website.tsx','frontend/src/Provider.tsx','electron/page.cjs','electron/permissions.cjs','electron/payload.cjs','frontend/src/Studio.tsx','electron/mcp.cjs','electron/connectors.cjs','frontend/src/business.ts','frontend/src/workbook.ts','electron/preload.cjs','frontend/index.html','frontend/src/main.tsx','frontend/src/App.tsx','frontend/src/nx.css','package.json']
const root=process.cwd(),front=path.join(root,'frontend')
const backup=path.join(root,'backups','nx-'+Date.now())
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'))
if(pkg.name!=='nx-agent-desktop'||!fs.existsSync('frontend/src/App.tsx')||root===__dirname)throw Error('Run this from your existing NX-Agent-Desktop folder.')
function copy(a,b){fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(a,b)}
async function run(){
 const vite=await import(pathToFileURL(path.join(front,'node_modules/vite/dist/node/index.js')).href)
 for(const f of files)if(fs.existsSync(f))copy(f,path.join(backup,f))
 console.log('Backup:',backup)
 try{
  for(const f of files.slice(0,-1))copy(path.join(__dirname,f),f)
  pkg.main='electron/main.cjs'
  pkg.build={...pkg.build,files:['electron/**/*','frontend/nx-dist/**/*','package.json'],asarUnpack:['electron/mcp.cjs']}
  pkg.scripts.start='npm run nx:build && electron .'
  pkg.scripts['nx:build']='npm --prefix frontend run build:nx'
  const fp='frontend/package.json'
  copy(fp,path.join(backup,fp))
  const ui=JSON.parse(fs.readFileSync(fp,'utf8'))
  ui.scripts['build:nx']='vite build --base=./ --outDir nx-dist'
  fs.writeFileSync(fp,JSON.stringify(ui,null,2))
  pkg.scripts.dev='npm start'
  pkg.scripts.desktop='npm start'
  pkg.scripts.build='npm run nx:build && electron-builder --win'
  fs.writeFileSync('package.json',JSON.stringify(pkg,null,2))
  await vite.build({root:front,base:'./',build:{write:false}})
  console.log('NX upgrade verified. Run npm start.')
 }catch(e){
  for(const f of files.concat('frontend/package.json')){
   const old=path.join(backup,f)
   if(fs.existsSync(old))copy(old,f)
   else if(f!=='frontend/package.json')fs.rmSync(f,{force:true})
  }
  console.error('Restored previous source files.')
  throw e
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
