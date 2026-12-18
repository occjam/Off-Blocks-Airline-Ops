const fs=require('fs'),path=require('path'),http=require('http'),cp=require('child_process')
const port=43670,host='127.0.0.1:'+port,root=path.resolve(__dirname,'../..')
const types={html:'text/html; charset=utf-8',webp:'image/webp',png:'image/png',js:'text/javascript',json:'application/json',webmanifest:'application/manifest+json',jpg:'image/jpeg',ttf:'font/ttf',woff2:'font/woff2'}
const server=http.createServer((req,res)=>{
 const end=n=>{res.writeHead(n);res.end()}
 if(req.headers.host!==host||!['GET','HEAD'].includes(req.method))return end(403)
 const file=req.url.split('?')[0].slice(1)||'index.html'
 if(!/^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/i.test(file)||file.includes('..'))return end(400)
 let src=path.join(root,file==='xp/PRN.json'&&!fs.existsSync(path.join(root,file))?'xp/PRN_layout.json':file)
 fs.readFile(src,(err,data)=>{
 if(err)return end(404)
 res.setHeader('Content-Type',types[file.split('.').pop()]||'application/octet-stream')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('X-Frame-Options','SAMEORIGIN')
 res.setHeader("Content-Security-Policy","connect-src 'self' data: blob: https://api.open-meteo.com https://*.open-meteo.com");res.end(data)
 })
})
server.on('error',e=>{console.error('v434 could not start. If this preview is already open use its existing window.',e.message);process.exitCode=1})
server.listen(port,'127.0.0.1',()=>{
 const url='http://'+host+'/'
 console.log('Off Blocks | Package 4A Development - guest only | v434\n'+url+'\nKeep this window open. Press Ctrl+C to stop.')
 if(process.argv.includes('--open'))cp.spawn('explorer.exe',[url],{windowsHide:true})
})

