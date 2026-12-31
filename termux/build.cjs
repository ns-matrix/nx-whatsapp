const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const out=path.resolve('public')
fs.mkdirSync(out,{recursive:true})
require('esbuild').buildSync({
 entryPoints:['../frontend/src/main.tsx'],outfile:path.join(out,'app.js'),
 nodePaths:[process.env.NX_BUILD_MODULES || path.resolve("node_modules")],target:'es2022',platform:'browser',jsx:'automatic',bundle:true,minify:true,define:{'process.env.NODE_ENV':'"production"'}
})
fs.copyFileSync('client.js',path.join(out,'client.js'))
fs.copyFileSync('mobile.css',path.join(out,'mobile.css'))
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<title>NX Agent · Phone</title><link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/mobile.css"></head>
<body><div id="root"><p id="boot">Opening your local workspace…</p></div><script src="/client.js"></script></body></html>`)
console.log('Built phone UI')
