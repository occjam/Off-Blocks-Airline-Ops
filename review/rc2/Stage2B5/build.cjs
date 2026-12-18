const fs=require('fs'),crypto=require('crypto'),src=process.env.SRC+'/',root=process.env.ROOT+'/'
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(root+p,s)
const mod=s=>s.includes('name="off-blocks-build" content=')&&s.includes('<title>DEV ')?require('../release-fields.cjs').labels(s,"2B.4","2B.5","43486","43488","v434-2b4-create01","v434-2b5-fleet01"):s.replaceAll('43486','43488').replaceAll('2B.4','2B.5').replaceAll('v434-2b4-create01','v434-2b5-fleet01')
for(const f of ['server.cjs','launcher.cjs','game/manifest.webmanifest'])write(f,mod(read(src+f)))
let h=mod(read(src+'game/index.html')),js=read(src+'game/studio/obpaint.js')
function swap(a,b){if(!h.includes(a))throw Error(a);h=h.replace(a,()=>b)}
swap('</head>', '<style>'+read('paint.css')+'</style></head>')
swap("const a=''\n return '<div class=\"dHero", "const a=brandAircraft(f)\n return '<div class=\"dHero")
swap(`class="pfSky">'+''+`,`class="pfSky">'+brandAircraft(first)+`)
swap('function lvScan(){',`function brandAircraft(f){
 const c=f?.code&&TY[f.code]?f.code:'B38M'
 return f?.reg?thf(TY[c],f):th(TY[c],f?.lvx??'',1)
}
function lvScan(){`)
swap("querySelectorAll('img[data-lvc]').forEach(el=>{","querySelectorAll('img[data-lvc]').forEach(el=>{if(window.OBP?.decorate(el))return;")
swap("if(!own&&rid==='')rid=OBLV;","if(!own&&rid==='')own=1;")
swap("+(own?'':OBLV)+'|'+(own?1:0)", "+''+'|'+1")
swap("own?LV():lvLiv(OBLV),own","LV(),1")
swap("if(i.tagName!=='IMG'||!i.dataset.obreg)return","if(i.tagName!=='IMG'||!i.dataset.obreg||i.dataset.painted)return")
swap("if(f.dz&&window.OBP)return h.replace","if(!f.sl&&window.OBP&&f.lv==null)return h.replace")
h=h.replaceAll("x.dz||obBare(x)?thf(t,x):obRg(x,th(t,'',1,1))","thf(t,x)").replaceAll("f.dz||obBare(f)?thf(t,f):obRg(f,th(t,'',1))","thf(t,f)")
swap("q.f.dz||obBare(q.f)?thf(q.t,q.f):obRg(q.f,spSvg(q.t,q.f.sl||null))","thf(q.t,q.f)")
h=h.replace(/<img src="'\+mxImg\(x.f.code\)\+'".*?>/,()=>`<div style="width:64px">'+thf(TY[x.f.code],x.f)+'</div>`)
h=h.replace(/<img src="'\+IP\('img\/'\+sdc\((c\.im|x\.im|m|c)\)\+'_side\.webp'\)\+'"/g,(_,c)=>`<img data-lvc="'+${c}+'|s||1" src="'+IP('img/clean/'+sdc(${c})+'_side.webp')+'"`)
swap('let deskPortrait=',`function updateCompany(k,val){
 if(!S.setupPaint)return
 const d=S.setupPaint
 d.blank=false
 if(k==='p')d.s=({none:'clean',top:'full',lower:'rear',cheat2:'pins',flash:'speed',chev:'blocks',band:'rings'})[val]||val
 else if(k==='l')d.mark=val
 else d[k]=val
}
let deskPortrait=`)
h=h.replace('S.lv[i.dataset.lvcol]=i.value;', 'S.lv[i.dataset.lvcol]=i.value;updateCompany(i.dataset.lvcol,i.value);').replace('S.lv[k]=v;S.livery','S.lv[k]=v;updateCompany(k,v);S.livery')
swap('deskPortrait=cv','if(!S.setupPaint){document.querySelector("ob-start-paint")?.commit()}deskPortrait=cv')
js=js.slice(0,js.indexOf('const cache={},queue=[]'))+read('paint.js')+'\nasync function loadFaces(){\n'+js.slice(js.indexOf('const faces='))
js=js.replace("await view('hero');await view('side');await view('cut',cutC,1);","}\nfunction load(){return loading||(loading=(async()=>{await (fonts??=loadFaces());await view('hero');await view('side');")
.replace('window.OBP={open,pic,eligible};','window.OBP={open,pic,eligible,decorate};lvScan();')
.replace(/const look=f.dz\|\|.*?;/,'const look=f.dz||company(f.reg);')
.replace("lvMake(f.code,'s',LV(),true)","picture(f.code,company(f.reg)).catch(()=>lvMake(f.code,'s',LV(),true))")
swap('const IP=p=>OBA&&IMGMAP[p]?', "const IP=p=>!p.startsWith('img/')&&OBA&&IMGMAP[p]?")
swap("if(!f.sl&&window.OBP&&f.lv==null)","if(!f.sl&&window.OBP&&(f.dz||f.lv==null))")
swap("if(!S.setupPaint){document.querySelector", "if(!S.setupPaint){document.querySelector")

new Function(js)
for(const [,s] of h.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(s)
write('game/index.html',h);write('game/studio/obpaint.js',js)
let sw=mod(read(src+'game/sw.js')),a=JSON.parse(sw.match(/const assets=(\{[\s\S]*?\n\});/)[1])
for(const f of ['studio/obpaint.js','manifest.webmanifest'])a[f]=crypto.createHash('sha256').update(fs.readFileSync(root+'game/'+f)).digest('base64')
write('game/sw.js',sw.replace(/const assets=\{[\s\S]*?\n\};/,()=> 'const assets='+JSON.stringify(a,null,2)+';'))
console.log('Built',Object.keys(a).length)



