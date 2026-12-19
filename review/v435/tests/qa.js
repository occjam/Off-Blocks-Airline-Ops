;(async()=>{
const wait=n=>new Promise(r=>setTimeout(r,n)),q=s=>document.querySelector(s),log=s=>{fetch('/results',{method:'POST',body:s});document.getElementById('qa').textContent+=s+'\n'}
const qa=document.createElement('pre');qa.id='qa';qa.style='white-space:pre-wrap';document.body.append(qa)
const check=(s,x)=>{log((x?'PASS ':'FAIL ')+s)}
try{
while(!NETOK||HWAIT>Date.now())await wait(120)
if(LOCKED){q('[data-ac=guest]').click();return}

if(location.search.includes('extra')){
 if(sessionStorage.restoring){
 check('mock restore',S.name==='Cloud copy'&&S.routes[0]?.d==='MIA'&&S.fleet[0]?.reg==='6Y-ARC')
 log('COMPLETE');return
 }
 const ac=S.fleet[0],type=TY[ac.code],first=S.routes[0]
 const dest='MEX';buyRights(dest);buyTraffic(S.base,dest)
 let ok=false
 for(let dep=0;dep<1440;dep+=15){
 const r={...first,id:0,d:dest,dep,days:ALLD.slice(),dw:7,rt:1,sch:undefined,deps:undefined}
 if(slotCheck(r,type,0)||acConflict(r,ac,0))continue
 const needs=slotNeeds(r,type),cost=slotCost(needs)
 if(!cost)continue
 NR={d:dest,reg:ac.reg,dep,rt:1,fm:1,manual:1};const cash=S.cash
 createRoute()
 log('slots expected '+cost+' actual '+(cash-S.cash)+' '+q('#toast')?.innerText)
 ok=Math.abs(cash-S.cash-cost)<1e-7&&S.routes.length===2
 break
 }
 check('slot debit',ok)
 const copy=JSON.parse(sessionStorage.mock);copy.data.name='Cloud copy';sessionStorage.mock=JSON.stringify(copy)
 sessionStorage.restoring=1;CL.ses={uid:'local-test',at:'local-only',exp:Date.now()+999999};await clRestore(copy.slot);return
}
check('standard rules',!DEV)
const legacy=location.search.includes('old')
log('build '+document.querySelector('meta[name=off-blocks-build]').content)
const fingerprint=()=>JSON.stringify([S.name,S.base,S.hubs,S.fleet.map(f=>[f.reg,f.code]),S.routes.map(r=>[r.o,r.d,r.reg,r.dep,r.fare,r.days]),S.slots,S.rights,S.tr,S.loans,S.xp])
if(!legacy&&sessionStorage.legacy&&!sessionStorage.savedDep){
const a=JSON.parse(sessionStorage.legacy),b=JSON.parse(fingerprint());a.forEach((v,i)=>{if(JSON.stringify(v)!==JSON.stringify(b[i]))log('diff '+i+' '+JSON.stringify([v,b[i]]).slice(0,450))});check('v433 migration',fingerprint()===sessionStorage.legacy)
}
const show=k=>{tab=k;render()}
if(!S.routes.length){
 Object.assign(S,{name:'Island Arc',pnm:'Test Pilot',base:'KIN',homeCC:'JM',hubs:['KIN'],scnDone:'std'})
 rightsInit();slotsInit();show('net')
 if(!legacy)check('empty airline',q('.nxMetrics')?.innerText.includes('0')&&q('.nxSide [data-t=used]'))
 S.xp=3100;S.lvSeen=lvLevel();lvGrants();show('ov');await wait(600)
 const l=market_().find(l=>l.v<35&&l.t[0]==='A320')||market_().find(l=>l.v<35&&PAINT_OPEN[l.t[0]]&&!l.t[23])
 if(!l)throw Error('No aircraft');buy(l.id,'6Y-ARC');if(!S.orders.length)throw Error('Purchase '+q('#toast')?.innerText);S.orders[0].due=now()-1;tick()
 check('purchase and delivery',S.fleet.length===1)
 const initialCash=S.cash;buyRights('MIA');buyTraffic('KIN','MIA')
 check('rights granted',hasRights('MIA')&&trOk('KIN','MIA')&&S.cash<=initialCash);NR={d:'MIA',reg:S.fleet[0].reg,dep:480,rt:1,fm:1};createRoute()
 check('route created',S.routes.length===1)
 if(!S.routes.length)throw Error(q('#toast').innerText)
 save();sessionStorage.qaLedger=JSON.stringify(S.led);sessionStorage.qaState=JSON.stringify([S.base,S.name,S.cash,S.fleet[0].reg,S.routes[0].d,S.setupPaint])
}else if(sessionStorage.qaLedger){
const led=JSON.parse(sessionStorage.qaLedger),state=JSON.parse(sessionStorage.qaState),delta=(S.cash-state[2])*1e6
const diffs=Object.entries(S.led).map(([k,v])=>[k,v-(led[k]||0)]).filter(([k,v])=>v)
log('ledger '+JSON.stringify(diffs));check('balance movement reconciled',Math.abs(delta-diffs.reduce((a,x)=>a+x[1],0))<.01)
state[2]=S.cash;check('saved network',JSON.stringify(state)===JSON.stringify([S.base,S.name,S.cash,S.fleet[0].reg,S.routes[0].d,S.setupPaint]))
}else{sessionStorage.qaLedger=JSON.stringify(S.led);sessionStorage.qaState=JSON.stringify([S.base,S.name,S.cash,S.fleet[0].reg,S.routes[0].d,S.setupPaint])}

if(legacy){await wait(1800);tick();save();
 sessionStorage.legacy=fingerprint();log('V433 ready');location.replace('/qa/?rc');return
}
check('home shell',!!q('.dbrand'))
await wait(1500);log('restored tab '+tab);show('ov');await wait(400);log('dashboard '+q('#view').innerHTML.slice(0,125));check('dashboard',q('#dDash')&&q('.dMetric'))
show('flm');check('fleet',document.body.innerText.includes('My aircraft'))
log('weather live '+WX.live+' grid '+!!WX.g)
const stable=()=>JSON.stringify([S.cash,S.fleet.map(f=>f.reg),S.routes.map(r=>[r.id,r.fare,r.reg]),S.orders.length,S.hubs,S.setupPaint])
const before=stable()
await wait(1500);show('net');await wait(200)
const desk=q('ob-network'),cmd=k=>desk.command(k)
check('network',desk&&q('canvas')&&desk.rows.length===S.routes.length)
const p=plRoutes()[0]
check('financial data',Math.abs(p.pl*PLU()-desk.selected.result)<1e-8&&desk.selected.load===p.lf)
check('map path',desk.segs.length>=36)
cmd('mode:Profit');cmd('plus');cmd('minus');cmd('fit')
check('profit and fit',desk.cam.z>0&&desk.layer==='Profit')
cmd('mode:Range');check('range and aircraft',q('.nxRange').innerText.includes('6Y-ARC'))
for(const k of ['Demand','Rivals','Permits','Planned','Airports']){cmd('mode:'+k);check(k,desk.layer===k&&desk.q('.nxLegend').innerText.length>0)}
const input=q('.nxFinder input');input.value='nas';input.dispatchEvent(new Event('input'))
check('exact airport search',q('.nxResults button').dataset.ncmd==='ap:NAS')
cmd('ap:NAS');check('airport details',q('.nxSide').innerText.includes('Nassau'))
cmd('filter:Losses');cmd('filter:Planned');cmd('sort:load');cmd('filter:All')
cmd('row:0');check('route details',q('.nxSide').innerText.includes('6Y-ARC'))
show('rmap');check('expanded map',!!q('ob-network[expanded]')&&q('ob-network').segs.length>=36)
show('net');check('read only',before===stable())
const pre=S.pre,rs=S.routes
try{
 S.pre=[{...rs[0],id:997,reg:'6Y-WIP',d:'SJU'}]
 S.routes=[...rs,...['NAS','CUN','GCM','HAV'].map((d,i)=>({...rs[0],id:991+i,d,dep:660+90*i,fare:i===0?12:rs[0].fare}))]
 const m=q('ob-network');m.refresh(true);m.command('fit')
 check('planned excluded',m.rows.length===6&&m.rows[5].result===null&&m.rows[5].planned)
 check('loss filter',m.losses>=1);m.command('filter:Losses');check('loss list',m.losses===m.querySelectorAll('.nxTable button.nxLine').length)
 m.command('filter:Planned');check('planned list',m.querySelectorAll('.nxTable button.nxLine').length===1)
 m.command('filter:All');m.command('row:0')
}finally{S.routes=rs;S.pre=pre}
show('ov');show('net')
await wait(3500)
check('aircraft painted',!!q('.nxAircraft img[data-painted]'))

NR=null;RGSEL='KIN-MIA';show('routes')
const original=JSON.stringify(S.routes)
check('portfolio',q('.rpSide')?.innerText.includes('MIA')&&q('.rpMain [data-go]'))
q('[data-rpf=Losses]').click()
check('filter',!q('.rpMain .card.rt'))
q('[data-rpf=All]').click()
check('reset',q('.rpMain .card.rt'))

const oldFleet=S.fleet
try{
 S.fleet=oldFleet.concat({...oldFleet[0],reg:'6Y-TST'})
 NR={reg:oldFleet[0].reg,dep:480,rt:1,fm:1,step:0}
 show('routes')
 check('aircraft picker',q('.rpSteps .current')?.innerText.includes('Aircraft')&&q('.rpMain').innerText.includes('6Y-TST'))
}finally{S.fleet=oldFleet}
for(let step=1;step<=4;step++){
 NR={reg:S.fleet[0].reg,d:'NAS',dep:780,rt:1,fm:1,step}
 show('routes')
 check('step '+step,q('.rpSide')?.innerText.includes('NAS')&&q('.rpSteps .current')?.innerText.startsWith(String(step+1)))
 
if(step===3){
 const prev=q('.rpSide').innerText
 NR.fm=1.25;show('routes')
 check('fare response',q('.rpSide').innerText!==prev)
}
check('width '+step,document.documentElement.scrollWidth<=innerWidth+2)

}
check('draft isolation',JSON.stringify(S.routes)===original)
NR=null;show('routes')

show('tt')
const routeTest=S.routes[0],depBefore=routeTest.dep,oldF=S.fleet,oldR=S.routes
check('weekly board',q('.rotWeek .ttk')&&q('.rotSide').innerText.includes('6Y-ARC'))
if(sessionStorage.savedDep)check('restored departure',depBefore===+sessionStorage.savedDep)
try{
 S.fleet=oldF.concat({...oldF[0],reg:'6Y-TST'})
 S.routes=oldR.concat({...routeTest,id:999999,dep:1380,reg:'6Y-TST'})
 ttFull();q('[data-rotd="1"]').click()
 check('overnight',q('.rotBlock[title*="previous day"]'))
 q('[data-ttr="6Y-TST"]').click();check('switch',TT.reg==='6Y-TST')
 q('.rotBlock[data-rot^="0,"]').click();check('block selection',TT.sel===routeTest.id)
 const price=q('.rotSide').innerText
 q('[data-ttop="1"]').click();q('[data-ttd="1"]').click()
 check('forecast change',price!==q('.rotSide').innerText)
 q('[data-ttr="6Y-TST"]').click();check('protected draft',TT.reg===routeTest.reg&&ttChg(routeTest))
 q('[data-ttreset]').click();check('reset schedule',!ttChg(routeTest))
 S.routes=oldR.concat({...routeTest,id:999998})
 ttSet(routeTest,depBefore+15);ttLive()
 check('clash blocked',q('[data-ttsave]').disabled&&q('.rotBlock.danger'))
}finally{S.fleet=oldF;S.routes=oldR;TT.ed={};TT.reg=routeTest.reg;TT.sel=routeTest.id;ttFull()}
if(!sessionStorage.savedDep){
 ttSet(routeTest,depBefore+15);ttLive()
 check('draft isolated',routeTest.dep===depBefore)
 q('[data-ttsave]').click();check('departure saved',routeTest.dep===depBefore+15)
 sessionStorage.savedDep=depBefore+15
 sessionStorage.qaLedger=JSON.stringify(S.led);sessionStorage.qaState=JSON.stringify([S.base,S.name,S.cash,S.fleet[0].reg,S.routes[0].d,S.setupPaint])
}
TT.open=false;ttFull()
check('fit',document.documentElement.scrollWidth<=innerWidth+2)

const route=S.routes[0],f=S.fleet[0],t=TY[f.code]
const trial={...route,id:0,o:'KIN',d:'MEX',dep:600,sch:undefined}
const needs=slotNeeds(trial,t)
check('priced slots',needs.length&&slotCost(needs)>0)
if(!sessionStorage.mock){
 CL.ses={uid:'local-test',at:'local-only',exp:Date.now()+999999}
 await clPush(true)
 check('mock cloud push',JSON.parse(sessionStorage.mock||'{}').data?.name===S.name)
 if(sessionStorage.mock){
 const m=JSON.parse(sessionStorage.mock);m.saved_at='other-device';sessionStorage.mock=JSON.stringify(m)
 await clPush(false);check('conflict protected',!!CL.conf)
 CL.ses=null;CL.conf=null
 }
}
check('errors '+issues.join(';'),!issues.length)
log('COMPLETE')
}catch(e){log('ERROR '+e.stack+' '+issues.join(' '))}
})()

