const fs=require('fs'),crypto=require('crypto'),src=process.env.SRC+'/',root=process.env.ROOT+'/'
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(root+p,s)
const mod=s=>s.includes('name="off-blocks-build" content=')&&s.includes('<title>DEV ')?require('../release-fields.cjs').labels(s,"2B.5","3G1","43488","43532","v434-2b5-fleet01","v434-3g1-network01"):s.replaceAll('43488','43532').replaceAll('2B.5','3G1').replaceAll('v434-2b5-fleet01','v434-3g1-network01')
for(const f of ['server.cjs','launcher.cjs','game/manifest.webmanifest'])write(f,mod(read(src+f)))
let h=mod(read(src+'game/index.html')),js=read(src+'game/studio/obpaint.js')
function swap(a,b){if(!h.includes(a))throw Error(a);h=h.replace(a,()=>b)}
swap('</head>','<style>'+read('group.css')+'</style></head>')
swap("if(k!=='flm')return home.apply(this,arguments)","if(k==='net')return '<ob-network></ob-network>';if(k!=='flm')return home.apply(this,arguments)")
swap("V.innerHTML=rmapView();rmInit()", "V.innerHTML='<ob-network expanded></ob-network>'")
swap("function render(){if(tab==='tt'", "function render(){const centre=document.querySelector('ob-network');if(centre&&S.hubs&&centre.page===tab&&!LOCKED){centre.refresh();hud();return}if(tab==='tt'")
swap("if(LOCKED){if(!CUR)loginView();else pinView(CUR)}",read('group.js')+"\nif(LOCKED){if(!CUR)loginView();else pinView(CUR)}")
for(const [,s] of h.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(s)
write('game/index.html',h)
let sw=mod(read(src+'game/sw.js')),a=JSON.parse(sw.match(/const assets=(\{[\s\S]*?\n\});/)[1])
for(const f of ['studio/obpaint.js','manifest.webmanifest'])a[f]=crypto.createHash('sha256').update(fs.readFileSync(root+'game/'+f)).digest('base64')
write('game/sw.js',sw.replace(/const assets=\{[\s\S]*?\n\};/,()=> 'const assets='+JSON.stringify(a,null,2)+';'))
console.log('Built',Object.keys(a).length)



