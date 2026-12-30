// Fetch a user-entered public HTTPS page only. Pin the checked IP and preserve TLS hostname checks.
const dns=require('node:dns').promises
const https=require('node:https')
const net=require('node:net')
const excluded=new net.BlockList()
for(const [network,prefix] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',3]])excluded.addSubnet(network,prefix)
module.exports=async function page(input){
 const url=new URL(input)
 if(url.protocol!=='https:'||url.port||url.username||url.password||net.isIP(url.hostname)||!url.hostname.includes('.')||url.hostname.startsWith('['))throw Error('Use a public HTTPS site with a domain name')
 const {address}=await dns.lookup(url.hostname,{family:4})
 if(!net.isIPv4(address)||excluded.check(address))throw Error('Private address unavailable')
 return new Promise((resolve,reject)=>{
   const req=https.get(url,{family:4,agent:false,lookup:(_h,_opts,cb)=>cb(null,address,4),signal:AbortSignal.timeout(15000),headers:{Accept:'text/html,text/plain'}},res=>{
    if(res.statusCode!==200||!/^text\/(html|plain)/i.test(res.headers['content-type']||'')){
     res.destroy();reject(Error('Use the final URL of a readable page. HTTP '+res.statusCode));return
    }
    const chunks=[]
    let bytes=0
    res.on('data',chunk=>{
      bytes+=chunk.length
      if(bytes>2000000){res.destroy();reject(Error('Page exceeds 2 MB'));return}
      chunks.push(chunk)
    })
    res.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')))
    res.on('error',reject)
   })
   req.on('error',reject)
 })
}
