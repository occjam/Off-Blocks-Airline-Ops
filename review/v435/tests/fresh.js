;(async()=>{
const Q=sessionStorage,delay=t=>new Promise(r=>setTimeout(r,t)),el=s=>document.querySelector(s)
const report=document.createElement('pre');report.id='qa';document.body.append(report)
const note=s=>{report.textContent+=s+'\n';fetch('/results',{method:'POST',body:s,keepalive:true}).catch(()=>{})}
const check=(s,x)=>{note((x?'PASS ':'FAIL ')+s);if(!x)Q.failed='yes'}
const until=async(f,n=350)=>{while(n--){if(f())return;await delay(100)}throw Error('Timeout '+f)}
const click=async s=>{if(!el(s))throw Error('Missing '+s);el(s).click();await delay(140)}
const makeFP=S=>JSON.stringify([S.name,S.pnm,S.base,S.hubs,S.setupPaint,S.fleet.map(f=>[f.code,f.reg,f.how,f.dz,f.dzOwn]),S.routes.map(r=>[r.o,r.d,r.reg,r.fare]),S.stat.n,S.stat.pax])
const finger=()=>makeFP(S)
try{
const start=performance.now()
await until(()=>{
 if(NETOK&&HWAIT>Date.now()&&performance.now()-start>=5000){note('advance test clock past weather wait');Q.clock=Number(Q.clock)+5000}
 return NETOK&&!HWAIT
})
await delay(900)
if(LOCKED){await click('[data-ac=guest]');return}
note('Phase '+(Q.phase||'create')+' '+location.port)
if(Q.phase){
check('serialized save at startup',snapshot[SK]===Q.expected)
check('airline, hub, fleet, route, statistics and liveries reloaded',finger()===(Q.phase==='alternate'?makeFP(JSON.parse(Q.expected)):Q.fp))
const prev=JSON.parse(Q.expected)
const movement=Object.entries(S.led).reduce((v,[k,n])=>v+n-(prev.led[k]||0),0)
check('cash reconciles to ledger',Math.abs((S.cash-prev.cash)*1e6-movement)<.01)
tab='ov';render()
await until(()=>el('.dSky img[data-painted]')?.naturalHeight===380)
check('painted home after restart',!!el('.dSky img[data-painted]'))
if(Q.phase==='restart'){
const original=JSON.parse(Q.backup).S
S.name='Temporary name';S.cash=1;S.setupPaint.c1='#123456';save()
window.confirm=()=>false;bkImport(Q.backup);check('declined import leaves save untouched',JSON.parse(localStorage[SK]).cash===1)
window.confirm=()=>true;bkImport(Q.backup)
const got=JSON.parse(localStorage[SK])
check('confirmed import restores every field except timestamps',JSON.stringify({...original,last:got.last,sim:got.sim})===localStorage[SK])
Q.expected=localStorage[SK];Q.phase='restore';return
}
if(Q.phase==='restore'){
 const other=JSON.parse(Q.backup)
 other.S.name='Second Test Airline';other.S.setupPaint.c1='#1722df';other.S.fleet[0].dz.c1='#acefed'
 window.confirm=()=>true;bkImport(JSON.stringify(other))
 Q.expected=localStorage[SK];Q.phase='alternate';return
}
if(Q.phase==='alternate'){
 check('alternate backup name and colours',S.name==='Second Test Airline'&&S.setupPaint.c1==='#1722df'&&S.fleet[0].dz.c1==='#acefed')
 window.confirm=()=>true;bkImport(Q.backup)
 Q.expected=localStorage[SK];Q.phase='original';return
}
check('original backup recovered after alternate',finger()===(Q.phase==='alternate'?makeFP(JSON.parse(Q.expected)):Q.fp))
check('no runtime errors after restore '+issues.join(' '),!issues.length)
note(Q.failed?'FINISHED WITH FAILURES':'ALL PASS');return
}
if(!el('ob-start-paint')||S.fleet.length||S.routes.length)throw Error('Test address already populated '+S.name+' '+S.hubs?.length)
check('normal mode',!DEV);check('fresh guest and network',!S.fleet.length&&!S.routes.length&&Object.keys(AP).length===4007)
await until(()=>el('ob-start-paint'))
const input=(s,v)=>{let x=el(s);x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))}
input('#ac_nm','Arc '+location.port);S.pnm='Test Pilot'
const p=el('ob-start-paint');Object.assign(p.d,{blank:false,s:'sweep',mark:'star',c1:'#d11748',c2:'#ffbf24',eng:'c1'});p.commit()
await until(()=>el('.spPreview canvas[data-model]'))
check('setup artwork',S.setupPaint.c1==='#d11748')
for(let j=1;j<=4;j++){await click('[data-wz="1"]');check('wizard step '+(j+1),WZI===j)}
check('airport index',Object.keys(AP).every(k=>airportMatches(k.toLowerCase(),true)[0]===k))
check('missing city fallback',Object.values(AP).filter(a=>a.city==='Country: '+a.cc).length===67)
const search=async v=>{input('#apq',v);await delay(280)}
for(const v of ['$&','$1','$$','A"<&>']){await search(v);check('literal '+v,el('#apq').value===v)}
await search('MBJ');await click('[data-hsel=MBJ]');await search('KIN');check('stale hub removed',!HSEL&&!el('[data-start]'))
await click('[data-hsel=KIN]');await search('');check('clear hub',!HSEL&&!el('[data-start]'))
await search('mbj');await click('[data-hsel=MBJ]');await click('[data-start=MBJ]')
check('launch',S.cash===60&&S.base==='MBJ'&&S.hubs.length===1)
await until(()=>el('.dSky img[data-painted]')?.naturalWidth)
const tabs=async()=>{for(const k of ['ov','mpm','flm','opm','net','mnm']){tab=k;render();await delay(170);check('screen '+k,el('#view').innerText.length>5)}}
await tabs()
S.xp=3100;S.lvSeen=lvLevel();lvGrants();tab='ov';render()
const offers=()=>market_().filter(l=>l.v<35&&catLv(l.t)<=lvLevel()&&!l.t[23]&&PAINT_OPEN[l.t[0]]&&l.t[8]>350)
const l=offers().find(l=>l.t[0]==='A320')||offers()[0]
const cash=S.cash
buy(l.id,'6Y-JQA');check('purchase '+l.t[0],S.orders.length===1&&S.cash<cash)
S.orders[0].due=now()-1;tick();render();check('delivery',S.fleet.length===1)
const cb=S.cash;buyRights('MIA');buyTraffic('MBJ','MIA')
NR={d:'MIA',reg:S.fleet[0].reg,dep:(Math.floor((now()-dayStart(dayIdx(now())))/MIN)+95)%1440,rt:1,fm:1};const routeCash=S.cash;createRoute();note('cash delta '+(routeCash-S.cash)+' rights '+(cb-routeCash));check('rights active',trOk('MBJ','MIA')&&hasRights('MIA'))
check('MBJ to MIA route',S.routes.length===1)
check('both forecast directions',[0,1].every(dir=>{let f=S.fleet[0],e=econ(S.routes[0],f,TY[f.code],dir,.5);return e.cost>0&&e.rev>=0&&e.pax<=e.seats}))
const before=S.cash;sell(0);check('assigned aircraft sale blocked',S.fleet.length===1&&S.cash===before)
await tabs();tab='ov';render()
check('dashboard balance and departure',el('#dMetrics').textContent.includes(usdM(S.cash))&&el('#dDeps').textContent.includes('6Y-JQA'))
check('network map',el('.dNetwork').textContent.includes('MIA'))
function completeNext(){
 const a=S.stat.n
 if(S.fleet[0].mx?.why==='Being painted'&&S.fleet[0].mx.until>now()){tick();return}
 for(let i=0;i<1100&&S.stat.n===a;i++){sessionStorage.clock=+sessionStorage.clock+6*MIN;tick()}
}
const n=S.stat.n;completeNext(S.routes[0].id);completeNext(S.routes[0].id)
note('flight stats '+JSON.stringify([n,S.stat.n,S.stat.pax,S.stat.seats,S.stat.rev,S.stat.cost]));check('two flight legs and passenger accounting',S.stat.n===n+2&&S.stat.pax<=S.stat.seats&&S.stat.rev>=0&&S.stat.cost>0)
const real=S.fleet,fp=finger()
try{
 S.fleet=[...real,{...real[0],reg:'6Y-ZZZ',cond:45,how:'lease',lease:0.1},{...real[0],reg:'6Y-AAA',cond:96}]
 tab='fleet';FSEL=null;render()
 const first=()=>document.querySelector('.pfTile').dataset.fs
 check('registration order',first()==='6Y-AAA')
 const sort=document.querySelector('.pfTools select');sort.value='cond';sort.onchange({target:sort})
 check('condition order',first()==='6Y-ZZZ')
 const search=document.querySelector('.pfTools input');search.value='JQA';search.oninput()
 check('search',document.querySelectorAll('.pfTile:not([hidden])').length===1)
 search.value='';search.oninput()
 FSEL='6Y-ZZZ';render();check('leased aircraft',!!document.querySelector('[data-ret="1"]'))
}finally{S.fleet=real;FSEL=null;tab='fleet';render()}

check('fleet management preserved route and balance',finger()===fp)
const ls=offers().find(x=>minOffer(x)&&minOffer(x).dep<S.cash)
if(ls){
 const c=S.cash;leaseIt(ls.id,'6Y-JQB');check('lease deposit',S.cash<c&&S.orders.length===1)
 S.orders[0].due=now()-1;tick();check('lease delivery',S.fleet[1]?.how==='lease')
}else note('SKIP no eligible lease')
const ac=S.fleet[0]
for(let i=0;i<900&&((ac.mx&&ac.mx.until>now())||status(ac).air);i++){sessionStorage.clock=+sessionStorage.clock+3*MIN;tick()}
note('ready '+JSON.stringify([ac.mx,status(ac).air,S.stat.n]))
const f=S.fleet[0],old=JSON.stringify(S.setupPaint)
await OBP.open(f.reg)
const root=el('#obp').shadowRoot,btn=root.getElementById('buy')
note('studio '+btn.innerText+' '+root.getElementById('msg').innerText)
const pre=S.cash;btn.click();root.getElementById('back').click()
note('charge '+Math.round((pre-S.cash)*1e6)+' ledger '+JSON.stringify(S.led).slice(0,170))
check('repaint and charge',!!f.dz&&S.cash<pre&&f.mx?.kind==='R'&&Math.abs(pre-S.cash-f.mx.cost)<1e-8)
check('default livery and second aircraft isolated',JSON.stringify(S.setupPaint)===old&&!S.fleet[1]?.dz)
if(f.mx?.kind==='R'){
 const count=S.stat.n,paintJob=f.mx
 completeNext(S.routes[0].id);check('maintenance blocks departure',S.stat.n===count)
 sessionStorage.clock=+sessionStorage.clock+7*MIN;tick()
 check('six minute repaint elapsed',f.mx!==paintJob||f.mx.until<=now())
 completeNext(S.routes[0].id)
 note('post repaint '+JSON.stringify([count,S.stat.n,f.mx,S.stat.canc,el('#toast').innerText,S.log.slice(0,3)]).slice(0,530))
 check('post repaint maintenance released',f.mx!==paintJob&&f.mx?.why!=='Being painted')
 check('post repaint flight recorded',S.stat.n===count+1)
}
tab='ov';render();await delay(1500);tick();save()
window.scrollTo(0,0)
try{await until(()=>el('.dSky img[data-painted]')?.naturalHeight===380,150)}catch{}
const im=el('.dSky img')
note('banner '+JSON.stringify([tab,im?.naturalHeight,im?.dataset.painted,im?.dataset.failedPaint,im?.dataset.obreg,im?.getBoundingClientRect()?.top]))
check('custom paint visible on Home',!!im?.dataset.painted&&im.naturalHeight===380)
check('profile name and storage key',S.name==='Arc '+location.port&&SK.startsWith('gom2_'))
const code=bkCode(),saved=localStorage[SK]
check('save matches exported airline',saved===JSON.stringify(JSON.parse(code).S))
bkImport('bad');bkImport('{}');check('malformed backups rejected',saved===localStorage[SK])
check('runtime exceptions '+issues.join(' '),!issues.length)
Q.expected=saved;Q.backup=code;Q.fp=finger();Q.phase='restart';location.reload()
}catch(e){note('ERROR '+e.stack+' '+issues.join(' '))}
})()








