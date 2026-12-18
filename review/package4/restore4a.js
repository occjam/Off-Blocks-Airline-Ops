;(async()=>{
const wait=n=>new Promise(r=>setTimeout(r,n)),Q=sessionStorage
const box=document.createElement('pre');box.id='qa';document.body.append(box)
const log=s=>{fetch('/results',{method:'POST',body:s,keepalive:true});box.textContent+=s+'\n'}
const check=(s,b)=>{log((b?'PASS ':'FAIL ')+s);if(!b)Q.failed='yes'}
try{
while(!NETOK||HWAIT>Date.now()){if(NETOK)Q.clock=+Q.clock+5000;await wait(150)}
if(LOCKED){document.querySelector('[data-ac=guest]').click();return}
await wait(850)
const i=Number(Q.round||0)
if(i){
 check('exact stored snapshot '+i,snapshot[SK]===Q.expected)
 check('loaded target '+i,S.name===Q.target&&S.cash===JSON.parse(Q.expected).cash&&!RLD)
 S.pnm='Pilot '+i;save()
 check('saving resumes '+i,JSON.parse(localStorage[SK]).pnm===S.pnm)
 if(i===6){check('runtime errors '+issues.join(' '),!issues.length);log(Q.failed?'FAILURES':'ALL PASS');return}
}else{
 Object.assign(S,{name:'Original',pnm:'Test',base:'KIN',homeCC:'JM',hubs:['KIN'],scnDone:'std'})
 rightsInit();slotsInit();save()
 const old=localStorage[SK],copy=JSON.parse(bkCode());copy.S.name='Rejected'
 window.confirm=()=>false;bkImport(JSON.stringify(copy))
 check('declined import preserves state',!RLD&&localStorage[SK]===old)
 window.confirm=()=>true;bkImport('{');bkImport('{}')
 check('malformed input preserves state',!RLD&&localStorage[SK]===old)
 const set=Storage.prototype.setItem
 try{Storage.prototype.setItem=function(k,v){if(k===SK)throw new DOMException('Test','QuotaExceededError');return set.apply(this,arguments)}
 bkImport(JSON.stringify(copy))
 }finally{Storage.prototype.setItem=set}
 check('storage failure preserves state',!RLD&&localStorage[SK]===old)
 S.pnm='Recovered';save();check('save after failed import',JSON.parse(localStorage[SK]).pnm==='Recovered')
}
const copy=JSON.parse(bkCode()),rev=+localStorage[SK+'_t']
copy.S.name=i%2?'Original':'Alternate';copy.S.cash=60+i
Q.target=copy.S.name
window.confirm=()=>true;bkImport(JSON.stringify(copy))
Q.expected=localStorage[SK];Q.round=i+1
check('revision advanced '+i,+localStorage[SK+'_t']>rev)
check('import committed '+i,JSON.parse(Q.expected).name===Q.target&&RLD)
bkImport(JSON.stringify({...copy,S:{...copy.S,name:'Duplicate'}}));save()
check('double import and immediate save blocked '+i,localStorage[SK]===Q.expected)
setTimeout(()=>{tick();save();check('delayed save blocked '+i,localStorage[SK]===Q.expected)},60)
}catch(e){log('ERROR '+e.stack)}
})()
