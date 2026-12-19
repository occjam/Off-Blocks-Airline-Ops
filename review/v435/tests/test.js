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
if(Q.phase==='occ'){check('restart and restore',S.occLog?.length===4&&S.rec===true&&!Object.keys(S.cxl).length);note(Q.failed?'FAILURES':'ALL PASS');return}
if(!S.routes.length){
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
};await delay(2300);note('pre '+tab)
check('MBJ to MIA route',S.routes.length===1)
tab='opm';render()
await until(()=>el('#occ')?.contentDocument?.querySelector('.map'),100)
const frame=el('#occ'),doc=frame.contentDocument,get=s=>doc.querySelector(s),hit=async cmd=>{const b=get('[data-do="'+cmd+'"]');if(!b)throw Error('Missing '+cmd);b.dispatchEvent(new MouseEvent('click',{bubbles:true}));await delay(120)}
frame.contentWindow.addEventListener('error',e=>note('CHILD '+e.message))
const id=ops.snapshot().list[0].id
check('live flights',get('.map path')&&doc.body.innerText.includes('6Y-JQA'))
for(const [w,h] of [[1366,768],[844,390],[667,375]]){
frame.style.width=w+'px';frame.style.height=h+'px'
for(const v of ['Overview','Flight board','Rotations','Briefing','Decisions']){
 if(!frame.isConnected)throw Error('closed '+tab);await hit('view:'+v)
 check(w+' '+v+' layout '+doc.documentElement.scrollWidth,frame.isConnected&&frame.clientWidth===w&&doc.documentElement.scrollWidth>0&&doc.documentElement.scrollWidth<=w+1&&get('article').innerText.length>30)
}}
await hit('view:Overview');await hit('zoom:+');await hit('layer:Airborne');await hit('layer:Flights');await hit('select:'+id)
await hit('view:Rotations');await hit('now');await hit('next');await hit('back')
await hit('view:Flight board');await hit('open:'+id);await hit('review:'+id);await hit('close');check('no mutation before confirmation',!S.cxl?.[id])
await hit('open:'+id);await hit('review:'+id);await hit('apply');check('cancel saved',JSON.parse(localStorage[SK]).cxl[id])
await hit('close');await hit('metric:Cancelled');await hit('open:'+id);await hit('review:'+id);await hit('apply');check('restore saved',!JSON.parse(localStorage[SK]).cxl[id])
await hit('close');await hit('view:Decisions');await hit('policy');await hit('apply');check('recovery policy saved',JSON.parse(localStorage[SK]).rec===false)
await hit('close');await hit('policy');await hit('apply');await hit('close')
S.fleet[0].mx={until:now()+4*HRMS,why:'Test'};await hit('view:Overview');check('maintenance conflict',ops.snapshot().list[0].state==='Maintenance'&&doc.body.innerText.includes('forecast'))
delete S.fleet[0].mx
await hit('go:opm');check('tools',!el('#occ')&&el('#openOCC'));await click('#openOCC');await until(()=>el('#occ')?.contentDocument.querySelector('header'));el('#occ').contentDocument.querySelector('[data-do="go:ov"]').click()
check('home',tab==='ov'&&!el('#occ'));check('errors '+issues.join(' '),!issues.length);save();Q.phase='occ';location.reload()
}catch(e){note('ERROR '+e.stack+' '+issues.join(' '))}
})()
