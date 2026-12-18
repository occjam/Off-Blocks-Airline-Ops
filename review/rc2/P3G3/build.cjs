const fs=require('fs'),crypto=require('crypto'),src=process.env.SRC+'/',root=process.env.ROOT+'/'
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(root+p,s)
const mod=s=>s.includes('name="off-blocks-build" content=')&&s.includes('<title>DEV ')?require('../release-fields.cjs').labels(s,"3G2","3G3","43535","43538","v434-3g2-routes01","v434-3g3-week01"):s.replaceAll('43535','43538').replaceAll('3G2','3G3').replaceAll('v434-3g2-routes01','v434-3g3-week01')
for(const f of ['server.cjs','launcher.cjs','game/manifest.webmanifest'])write(f,mod(read(src+f)))
let h=mod(read(src+'game/index.html')),js=read(src+'game/studio/obpaint.js')
function swap(a,b){if(!h.includes(a))throw Error(a);h=h.replace(a,()=>b)}
swap('</head>','<style>'+read('group.css')+'</style></head>')

swap("if(D.ttr){TT.reg=D.ttr;", "if(D.ttr){if(S.routes.some(x=>x.reg===TT.reg&&ttChg(x)))return toast('Save or reset this aircraft before switching.',1);TT.reg=D.ttr;")
swap("if(LOCKED){if(!CUR)loginView();else pinView(CUR)}",read('group.js')+"\nif(LOCKED){if(!CUR)loginView();else pinView(CUR)}")
for(const [,s] of h.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(s)
write('game/index.html',h)
let sw=mod(read(src+'game/sw.js')),a=JSON.parse(sw.match(/const assets=(\{[\s\S]*?\n\});/)[1])
for(const f of ['studio/obpaint.js','manifest.webmanifest'])a[f]=crypto.createHash('sha256').update(fs.readFileSync(root+'game/'+f)).digest('base64')
write('game/sw.js',sw.replace(/const assets=\{[\s\S]*?\n\};/,()=> 'const assets='+JSON.stringify(a,null,2)+';'))
console.log('Built',Object.keys(a).length)




