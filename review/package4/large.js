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
if(!Q.large)check('MBJ to MIA route',S.routes.length===1)
if(Q.large){
check('large save loaded',S.fleet.length===60&&S.routes.length===54&&S.hubs.length===6)
check('large serialized save exact at startup',snapshot[SK]===Q.serial)
check('large decision log survived restart',S.occLog?.length===30&&S.occLog[0].msg===Q.top)
check('cancelled leg survived restart',S.cxl?.[Q.id]&&ops.snapshot().list.find(a=>a.id===Q.id)?.state==='Cancelled')
check('policy survives restart',S.rec===false)
check('large fleet and route fingerprint',finger()===Q.fp)
check('reload errors '+issues.join(' '),!issues.length)
note(Q.failed?'FAILURES':'ALL PASS');return
}
const groups=['MBJ MIA JFK YYZ PTY CUN NAS ATL BOG SJU','LHR CDG AMS MAD FRA FCO DUB LIS OSL BER','HND ICN TPE HKG CTS PVG KIX PUS NRT FUK','SYD MEL BNE AKL CHC ADL PER CNS WLG NAN','JNB CPT DUR NBO WDH HRE LUN VFA GBE MPM','DXB DOH MCT KWI BAH RUH BOM DEL CAI AMM'].map(x=>x.split(' '))
const clone=x=>JSON.parse(JSON.stringify(x)),baseF=S.fleet[0],baseR=S.routes[0]
S.hubs=groups.map(a=>a[0]);S.fleet=[];S.routes=[]
for(const [h,...dest] of groups){
 for(const d of [...dest,null]){
 const i=S.fleet.length,reg='6Y-T'+String(i).padStart(2,'0')
 S.fleet.push({...clone(baseF),reg})
 if(d)S.routes.push({...clone(baseR),id:i+101,o:h,d,reg,created:now()-2*DAY,dep:((Math.floor((now()-dayStart(dayIdx(now())))/MIN)+120+i*19)%1440),rt:1,days:ALLD.slice(),dw:7,sch:undefined,deps:undefined})
 }}
check('all fixture airports available',groups.flat().every(k=>AP[k]))
const initial=ops.snapshot()
note('legs '+initial.list.length+' hubs '+Object.keys(initial.coords).length)
check('all 54 international network routes represented',new Set(initial.list.map(x=>x.r.id)).size===54)
check('unique flight IDs',new Set(initial.list.map(x=>x.id)).size===initial.list.length)
check('both directions',S.routes.every(r=>[0,1].every(dir=>initial.list.some(x=>x.r===r&&x.dir===dir))))
check('24 hour horizon',initial.list.every(x=>x.dep<=initial.n+1440&&x.at+x.dur>initial.n))
const begin=performance.now()
tab='opm';render()
await until(()=>el('#occ')?.contentDocument?.querySelector('.map'),150)
note('large map load ms '+Math.round(performance.now()-begin))
const frame=el('#occ'),doc=frame.contentDocument,get=s=>doc.querySelector(s),count=s=>doc.querySelectorAll(s).length
frame.contentWindow.addEventListener('error',e=>issues.push(e.message))
const hit=async cmd=>{const b=get('[data-do="'+cmd+'"]');if(!b)throw Error('missing '+cmd);b.dispatchEvent(new MouseEvent('click',{bubbles:true}));await delay(110)}
check('60 airport markers',count('[data-do^="port:"]')===60)
check('valid map geometry',!get('.ocean').innerHTML.match(/NaN|Infinity/))
check('route overlays',count('g[data-do^="select:"]')>=initial.list.length)
for(const w of [1440,844,667]){
 frame.style.width=w+'px';frame.style.height=(w===1440?900:375)+'px'
 for(const v of ['Overview','Rotations','Briefing','Decisions','Flight board']){
 await hit('view:'+v)
 check('large '+w+' '+v,frame.isConnected&&frame.clientWidth===w&&doc.documentElement.scrollWidth>0&&doc.documentElement.scrollWidth<=w&&get('article').innerText.length>30)
 if(v==='Rotations')check('all 60 rotation rows '+w,count('.track .lane')===60)
 }}
check('every board row',count('button.row')===initial.list.length)
for(const h of S.hubs){
 const select=get('select');select.value=h;select.dispatchEvent(new Event('change',{bubbles:true}))
 check('filter '+h,count('button.row')===initial.list.filter(x=>x.home===h).length)
}
const a=initial.list.find(x=>x.can&&x.dep-initial.n>100),f=a.f
const balance=S.cash,stats=JSON.stringify(S.stat)
check('browsing preserves money and stats',balance===S.cash&&stats===JSON.stringify(S.stat))
check('stale departure rejected',!ops.apply(a.id,{...a,dep:a.dep+1}))
check('stale aircraft rejected',!ops.apply(a.id,{...a,tail:'BAD'}))
check('stale policy rejected',!ops.apply('policy',!initial.rec))
const near=initial.list.find(x=>!x.can)
check('one hour guard',near&&!ops.apply(near.id,near))
f.mx={from:now(),until:(a.dep+60)*MIN,why:'Test'}
await hit('view:Overview')
const conflict=()=>ops.snapshot().list.find(x=>x.id===a.id)
check('maintenance warning',conflict().state==='Maintenance'&&conflict().pending)
check('available spare forecast',conflict().reason.includes('Possible cover'))
check('disable fleet spare policy',ops.apply('policy',true)&&conflict().reason.includes('No automatic'))
check('enable fleet spare policy',ops.apply('policy',false)&&conflict().reason.includes('Possible cover'))
delete f.mx
const gn=gnS();gn.dis=gn.dis||{};gn.dis.MBJ={from:now()+HRMS,until:now()+4*HRMS}
check('strike notice',ops.snapshot().alerts.some(x=>x.link==='gnd'&&x.msg.includes('MBJ')))
delete gn.dis.MBJ
const old=S.dvs;S.dvs={exercise:{cx:[a.id],alt:'KIN',dst:a.d}}
check('diversion cancellation protected',conflict().state==='Cancelled'&&!ops.apply(a.id,a))
S.dvs=old
for(let i=0;i<29;i++)if(!ops.apply('policy',S.rec!==false))throw Error('policy failed')
check('bounded history',S.occLog.length===30)
check('large cancellation',ops.apply(a.id,a)&&conflict().state==='Cancelled')
check('double cancellation blocked',!ops.apply(a.id,a))
check('decisions preserve balance',balance===S.cash)
ops.go('ov');save()
Q.serial=localStorage[SK];Q.fp=finger();Q.top=S.occLog[0].msg;Q.id=a.id
check('export retains all fields',JSON.stringify(JSON.parse(bkCode()).S)===Q.serial)
check('runtime errors '+issues.join(' '),!issues.length)
Q.large=1;location.reload()
}catch(e){note('ERROR '+e.stack+' '+issues.join(' '))}
})()

