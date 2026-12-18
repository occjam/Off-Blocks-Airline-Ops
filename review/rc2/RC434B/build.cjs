const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),path=require('path'),{once,embedded}=require('../release-fields.cjs')
const o=process.env.OB+'/',src=o+'v434-RC1/game/',d=o+'v434-RC2/',g=d+'game/',read=p=>fs.readFileSync(p,'utf8'),hash=(b,enc='hex')=>crypto.createHash('sha256').update(b).digest(enc)
const original=read(o+'v433/game/index.html'),rc=read(src+'index.html'),worker=read(src+'sw.js')
assert.equal(hash(original),'9f9d6a00853de7dd4fd9393afb648a1f9005f583c852222e72d407a55db6c842')
assert.equal(hash(rc),'39479e7d78ff3b5461616863c83a240cf179544233ebd47362fbd72b2dc8ae58')
assert.equal(hash(worker),'6701483ef226fc0d17e3f9344a35cc5678c6b5a328e5c69e43e3170b65a019bd')
const expected=embedded(original),actual=embedded(rc)
assert.equal(actual.length,6);assert.equal(expected.length,6)
let h=rc
for(const id of ["IMG_SAT='","IMG_TER='",'"Bombardier":{img:"']){
 const data=s=>s.split(id)[1].split(id.at(-1))[0]
 assert(expected.includes(data(original))&&actual.includes(data(rc)))
 h=once(h,id+data(rc),id+data(original))
}
const fields=['name="off-blocks-build" content="v434-rc1"','<small>v434 RC1</small>','class="dfoot">v434 RC1</small>','OFF BLOCKS &nbsp; / &nbsp; v434 RC1</small>','href="manifest-434-rc1.webmanifest"','src="studio/obpaint-434-rc1.js"']
for(const s of fields)h=once(h,s,s.replace(/1(?=[<".])/,'2'))
assert(!/v434-rc1|v434 RC1|434-rc1\./.test(h))
function audit(page){
 const found=embedded(page)
 assert(found.length===expected.length&&found.every((v,i)=>v===expected[i]),'embedded image mismatch')
}
audit(h);assert.throws(()=>audit(rc));assert.throws(()=>audit(h.replace('P2A','3G3')))
const assets=JSON.parse(worker.match(/const assets=(\{[\s\S]*?\n\});/)[1])
for(const line of read(o+'v434-RC1/Files.sha256').trim().split(/\r?\n/)){
 const f=line.slice(66).replace('xp/PRN.json','xp/PRN_layout.json'),b=fs.readFileSync(src+f)
 assert(hash(b)===line.slice(0,64),f)
 if(f==='index.html'||f==='sw.js')continue
 const dst=f.replace('434-rc1.','434-rc2.')
 if(dst!==f){assets[dst]=assets[f];delete assets[f]}
 fs.mkdirSync(path.dirname(g+dst),{recursive:true});fs.writeFileSync(g+dst,b)
}
let sw=once(worker,"BUILD='v434-rc1'","BUILD='v434-rc2'")
sw=once(sw,"const legacy=[","const legacy=['ob-v434-rc1@'+ROOT,")
sw=sw.replace(/const assets=\{[\s\S]*?\n\};/,()=> 'const assets='+JSON.stringify(assets,null,2)+';')
for(const [k,v] of Object.entries(assets))assert(hash(fs.readFileSync(g+k),'base64')===v,k)
for(const [,s] of h.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(s)
new Function(sw);new Function(read(g+'studio/obpaint-434-rc2.js'))
fs.writeFileSync(g+'index.html',h);fs.writeFileSync(g+'sw.js',sw)
console.log('PASS',Object.keys(assets).length,'assets, six embedded payloads, two negative checks',hash(h))
