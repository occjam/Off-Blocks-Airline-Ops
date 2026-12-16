'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const root=process.argv[2],orig=path.join(root,'Baseline/index.html'),target=path.join(root,'Development/index.html');
const digest=(data,alg='sha256')=>crypto.createHash(alg).update(data).digest('hex');
const expected='8e6b7b94ace0e9b983e24121d1cb5c3c96e80bd8abeba686b4bd0b941af8c2ea';
let html=fs.readFileSync(orig,'utf8'),inventory=fs.readFileSync(path.join(root,'Inventory.csv'),'utf8');
if(digest(html)!==expected || digest(inventory)!=='5dbcfeb6b54e4ec340c4013bd84af32e9bb24f7a7515b5122cdf9cdd96cb0ab9')throw Error('Unexpected v432 source');
function change(from,to,count=1){
 const parts=html.split(from);
 if(parts.length!==count+1)throw Error('Unexpected occurrence count '+(parts.length-1)+' for '+from);
 html=parts.join(to);
}
// Keep the network table unchanged. A country code marks airports without a confirmed city.
change("iata:a[0],city:a[1],cc:a[2]","iata:a[0],city:(a[1]||'').trim()||('Country: '+a[2]),cc:a[2]");
change("const hubList=q=>{const pop=",`const airportMatches=(query,byTier=false)=>{
  const needle=query.trim().toLowerCase(),exact=needle.toUpperCase();
  const matches=Object.keys(AP).filter(code=>(code+' '+AP[code].city).toLowerCase().includes(needle));
  if(byTier)matches.sort((a,b)=>AP[a].tier-AP[b].tier||AP[b].pop-AP[a].pop);
  const i=matches.indexOf(exact);
  if(i>0)matches.unshift(matches.splice(i,1)[0]);
  return matches;
};
const airportQueryValue=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const hubList=q=>{const pop=`);
change("q?Object.keys(AP).filter(a=>(a+' '+AP[a].city).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>AP[a].tier-AP[b].tier||AP[b].pop-AP[a].pop):pop.filter","q?airportMatches(q,true):pop.filter");
change("Object.keys(AP).filter(a=>!apq?mine.has(a):(a+' '+AP[a].city).toLowerCase().includes(apq.toLowerCase())).slice(0,30)","(apq?airportMatches(apq):Object.keys(AP).filter(a=>mine.has(a))).slice(0,30)",2);
change('value="\'+apq+\'"','value="\'+airportQueryValue(apq)+\'"',6);
// Show the action next to the search, including on long result lists.
change("else if(id==='apq'){apq=e.target.value;","else if(id==='apq'){if(apq!==e.target.value)HSEL=null;apq=e.target.value;");
change("const bar=HSEL&&!apq?", "const bar=HSEL&&AP[HSEL]&&(!apq||hubList(apq).includes(HSEL))?");
change("+(apq?'':tg)+body+bar)", "+(apq?'':tg)+(apq?src+bar+body.slice(src.length):body+bar))");
change("S.hubs=[D.start];S.base=D.start;apq='';","S.hubs=[D.start];S.base=D.start;HSEL=null;apq='';");
// S.cash and money() already use millions.
change("return money(S.cash/1e6)","return money(S.cash)");
// Only the protected Development launcher injects this local-only badge.
change("function hwStart(){try{wxLoad()}",`function hwStart(){
  if(location.origin==='http://127.0.0.1:8081' && document.querySelector('.ob-local')){HWAIT=0;return}
  try{wxLoad()}`);
const bytes=Buffer.byteLength(html),hash=digest(html).toUpperCase(),git=digest('blob '+bytes+'\0'+html,'sha1');
const before=inventory.split('\n').find(x=>x.startsWith('"index.html",'));
if(!before||!before.toLowerCase().includes(expected))throw Error('Unexpected inventory');
inventory=inventory.replace(before,['index.html','Development preview',bytes,git,hash].map(x=>'"'+x+'"').join(',')+(before.endsWith('\r')?'\r':''));
const dest=path.join(root,'Development-inventory.csv');
if(![expected,hash.toLowerCase()].includes(digest(fs.readFileSync(target))))throw Error('Refusing to replace another Development build');
fs.writeFileSync(target,html);fs.writeFileSync(dest,inventory);
console.log(JSON.stringify({index:hash,inventory:digest(inventory).toUpperCase(),bytes}));

