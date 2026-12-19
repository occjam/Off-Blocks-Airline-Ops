const fs=require('fs'),http=require('http'),o=process.env.OB,g=o+'/Package 5A Development/game/',old=o+'/v433/game/',base=o+'/Repository-v432/Baseline/'
const types={html:'text/html; charset=utf-8',webp:'image/webp',png:'image/png',js:'text/javascript',json:'application/json',webmanifest:'application/manifest+json',jpg:'image/jpeg',ttf:'font/ttf',woff2:'font/woff2'}
for(const port of [43752,43753,43754,43755,43756,43757,43758]){let mode='old'
http.createServer((req,res)=>{
const u=new URL(req.url,'http://127.0.0.1:'+port),end=(n,s='')=>res.writeHead(n).end(s)
if(req.headers.host!==u.host)return end(403)
let f=u.pathname.slice(1)
if(req.method==='POST'){
 if(f==='stage'&&['old','bad','rc','offline'].includes(u.search.slice(1)))mode=u.search.slice(1)
 if(f==='results'){let v='';req.on('data',s=>v+=s);req.on('end',()=>{if(v.length<2000)fs.appendFileSync(port+'.log',v+'\n')})}
 return end(200)
}
if(!/^[a-zA-Z0-9_./-]*$/.test(f)||f.includes('..'))return end(400)
const qa=f.startsWith('qa/'),app=f.startsWith('game/'),isOld=qa?u.search.includes('old')||req.headers.referer?.includes('qa/?old')&&f!=='qa/':mode==='old'
if(app&&mode==='offline')return end(503)
if(qa||app)f=f.slice(f.indexOf('/')+1)||'index.html'
if(app&&mode==='bad'&&f==='studio/obpaint-434.js')return end(200,'corrupt')
if(f==='all'){res.setHeader('Content-Type','text/html');return end(200,'<!doctype html><title>Package 5A regression</title>'+[43752,43753,43754,43755,43756,43757,43758].map(p=>'<iframe width=900 height=410 loading=eager src=http://127.0.0.1:'+p+'/suite></iframe>').join(''))}if(f==='suite'){
 res.setHeader('Content-Type','text/html')
 return end(200,fs.readFileSync('suite5a.html'))
}
if(!qa&&!app&&f!=='check.html')return end(404)
let file=(!qa&&!app?'':isOld?port===43754?o+'/v434/game/':(['index.html','sw.js'].includes(f)?old:base):g)+f
if(f==='xp/PRN.json')file=g+'xp/PRN_layout.json'
if(!fs.existsSync(file)||!fs.statSync(file).isFile())return end(404)
let data=fs.readFileSync(file)
if(qa&&f==='index.html')data=data.toString().replace("navigator.serviceWorker.register('sw.js')","Promise.resolve()").replace('<head>',()=>'<head><script src="/qa/start.js"></script>').replace('</body>',()=>'<script>'+fs.readFileSync(port===43758?'integration.js':port===43757?'restore4a.js':port>=43756?'large.js':port===43755?'test.js':port===43753?'fresh.js':'qa.js','utf8')+'</script></body>').replace('src="/qa/start.js"','').replace('<script ></script>',()=>'<script>'+fs.readFileSync(port===43753||port>=43755?'snap.js':'start.js','utf8')+'</script>')
if(port===43754&&qa&&f==='index.html')data=data.replace('v433 migration','v434 migration').replace('V433 ready','V434 ready');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',types[f.split('.').pop()]||'application/octet-stream')
res.setHeader('Content-Security-Policy',"connect-src 'self' data: blob: https://api.open-meteo.com https://*.open-meteo.com")
end(200,data)
}).listen(port,'127.0.0.1',()=>console.log('local RC tests'))

}
setTimeout(()=>process.exit(),3600000)


