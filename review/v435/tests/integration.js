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
if(Q.done&&!Q.imported){
check('saved plan survived restart',!!S.dispatch5?.[Q.id])
const backup=bkCode()
Q.expectedPlan=JSON.stringify(S.dispatch5[Q.id])
delete S.dispatch5[Q.id];save()
check('removed before restore',!JSON.parse(localStorage[SK]).dispatch5[Q.id])
window.confirm=()=>true;Q.imported=1;bkImport(backup);save()
check('restore protected',RLD&&JSON.stringify(JSON.parse(localStorage[SK]).dispatch5[Q.id])===Q.expectedPlan)
return
}
if(Q.imported)check('exact plan after backup restart',JSON.stringify(S.dispatch5?.[Q.id])===Q.expectedPlan)
if(Q.done){
 const id=Q.id,p=S.dispatch5[id],sp=S.fleet.find(x=>x.reg===p.reg),f=S.fleet.find(x=>x.reg===p.tail)
 tab='opm';render()
 const copy=JSON.stringify(S),q=ops.quote(id)
 sp.seats=Math.ceil((f.seats||TY[f.code][3])*.61)
 const small=ops.quote(id,0,2).plans.find(x=>x.kind==='swap')
 note('Capacity '+sp.seats+' forecast '+small?.pax+' displaced '+small?.left+' total '+q.total)
 check('capacity and hotel cost',small?.left>0&&small.pax+small.left===q.total&&small.aid===Math.round(small.left*110*ECO()))
 S=JSON.parse(copy);FLC.clear()
 const before=S.stat.fl
 Q.clock=String(p.end+90*MIN)
 tick()
 check('timed settlement',!S.dispatch5[id]&&S.ran?.[id]&&S.stat.fl>before&&Number.isFinite(S.cash))
 const flights=S.stat.fl;tick();check('no repeat settlement',S.stat.fl===flights)
 check('runtime errors '+issues.join(' '),!issues.length);note(Q.failed?'FAILURES':'ALL PASS');return
}

check('route',S.routes.length===1)
const f=S.fleet[0],sp={...f,reg:'6Y-QWE'};S.fleet.push(sp);f.mx={kind:'R',until:now()+180*MIN,from:now()}
tab='opm';render()
const occ=()=>el('#occ')?.contentDocument
await until(()=>occ()?.querySelector('[data-do^="dispatch:"]'))
const open=occ().querySelector('[data-do^="dispatch:"]'),id=open.dataset.do.slice(9)
occ().querySelector('[data-do="open:'+id+'"]').click()
occ().querySelector('dialog [data-do="dispatch:'+id+'"]').click()
check('details modal closed',!occ().querySelector('dialog[open]'))
const doc=()=>occ()?.querySelector('#dispatch')?.contentDocument
await until(()=>doc()?.querySelector('[data-id=v2]'),80)
const hit=k=>{const b=doc()?.querySelector('[data-id="'+k+'"]');if(!b)throw Error('missing '+k);b.click()}
const before=S.cash
for(const [w,h] of [[1440,900],[1024,768],[844,390],[667,375]]){
const frame=occ().querySelector('#dispatch');frame.style.width=w+'px';frame.style.height=h+'px'
for(const v of [0,1,2]){hit('v'+v);await delay(75);check('layout '+w+' '+v,doc().documentElement.scrollWidth<=w&&doc().querySelector(['.sea','.lane','.finance'][v]))}}
hit('policy');hit('toggle');check('manual spares',S.rec===false);hit('policy');hit('toggle');check('auto spares',S.rec===true)
hit('s1');hit('s2');hit('v0');hit('plus');hit('minus')
const q=ops.quote(id);note('offers '+q.plans.map(x=>x.name))
const j=q.plans.findIndex(x=>x.kind==='swap')
hit('p'+j);hit('hold');hit('h1');hit('confirm');hit('apply');await delay(100)
check('confirmed spare',S.dispatch5?.[id]?.reg===sp.reg&&S.dispatch5[id].hold===15)
check('no upfront debit',S.cash===before)
const q2=ops.quote(id)
check('stale plan rejected',!ops.commit(q,q.plans[0]))
check('undo',ops.commit(q2,null)&&!S.dispatch5[id])
const q3=ops.quote(id,0,2)
check('cancel',ops.commit(q3,q3.plans.at(-1))&&S.cxl[id]);rbToggle(id)
check('restore',!S.cxl[id]&&!S.dispatch5[id])
const blocked=ops.quote(id);sp.mx={until:now()+DAY,kind:'R'}
check('maintenance change blocks spare',!ops.commit(blocked,blocked.plans[j]));delete sp.mx
const seats=sp.seats;sp.seats=Math.ceil(f.seats*.61)
const small=ops.quote(id,0,2).plans.find(x=>x.kind==='swap')
if(small?.left)check('capacity and hotel cost',small.pax+small.left===q.total&&small.aid===Math.round(small.left*110*ECO()))
sp.seats=seats
const snap5=JSON.stringify(S)
for(const kind of ['swap','wait','lease','cancel']){
const d=ops.quote(id,15,1),p=d.plans.find(x=>x.kind===kind)
if(!p){note('unavailable '+kind);continue}
const a=d.a,t=TY[a.f.code],g=geom(a.r,t)
check(kind+' commit',ops.commit(d,p))
const L={id,dep:p.dep,arr:p.dep+g.b*MIN,r:a.r,dir:a.dir,f:a.f,t,g},n=S.stat.fl,c=S.stat.canc||0
runLeg(L)
check(kind+' settlement',!S.dispatch5[id]&&Number.isFinite(S.cash)&&(kind==='cancel'?S.stat.canc===c+1:S.stat.fl===n+1))
S=JSON.parse(snap5);FLC.clear()
}
const d=ops.quote(id);ops.commit(d,d.plans[j]);Q.id=id;Q.done=1;save();note('restart '+issues.join(' '));await delay(200);location.reload()
}catch(e){note('ERROR '+e.stack+' '+issues.join(' '))}
})()



