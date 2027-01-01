(()=>{
let host,last,cache,toolHistory,crewFlight,homeFlight,radarFlight,layoutObserver
let peopleEntry=false
const toolPages=new Set(['tt','plan','crew','mxt','gnd','board','svc','cargo'])
function place(){
 if(!host)return
 const app=document.getElementById('app'),hud=app?.querySelector('.hud'),rail=document.getElementById('tabs')
 const desktop=window.ops.weatherDesktop()&&document.body.classList.contains('dShell')&&hud&&rail
 if(!desktop){
  phone5.placeWorkspace(host,hud,rail)
  return
 }
 const box=app.getBoundingClientRect(),left=Math.ceil(Math.max(box.left,rail.getBoundingClientRect().right)),top=Math.ceil(hud.getBoundingClientRect().bottom)
 Object.assign(host.style,{top:top+'px',left:left+'px',right:'auto',bottom:'auto',width:(box.right-left)+'px',height:'calc(100dvh - '+top+'px)',zIndex:'20'})
}
function sync(){
 if(tab!=='crew')peopleEntry=false
 if(window.ops?.peopleFromOps()){
  const view=document.getElementById('view')
  let back=view?.querySelector('[data-phone-ops-back],[data-nbk]')
  if(view&&!back){
   back=document.createElement('button')
   back.type='button';back.className='fleet-back'
   view.prepend(back)
  }
  if(back&&!back.hasAttribute('data-phone-ops-back')){
   back.removeAttribute('data-nbk')
   back.dataset.phoneOpsBack=''
   back.textContent='Back to Ops'
  }
 }
 if(!toolPages.has(tab))toolHistory=null
 if(tab!=='opm'||LOCKED||!NETOK||!S.hubs?.length){close();return}
 if(host){place();return}
 host=document.createElement('iframe')
 host.title='Operations Control Centre'
 host.id='occ'
 host.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:none;background:#081722;z-index:99999'
 host.src='occ.v436.html'
 document.body.append(host)
 place()
 layoutObserver=new ResizeObserver(place)
 for(const item of [document.getElementById('app'),document.querySelector('.hud'),document.getElementById('tabs'),document.getElementById('phone-workspace-back')]){
  if(item)layoutObserver.observe(item)
 }
 window.addEventListener('resize',place)
 window.addEventListener('scroll',place,{passive:true})
}
function close(){
 if(host){
  layoutObserver?.disconnect();layoutObserver=null
  window.removeEventListener('resize',place)
  window.removeEventListener('scroll',place)
 }
 host?.remove();host=null;cache?.remove();cache=null;last=null
}
const prev=render
render=function(){const result=prev.apply(this,arguments);sync();return result}
function snapshot(){
 const n=now(),di=dayIdx(n),list=[],alerts=[],coords={}
 const crewTurns=crewBases440.forecast(n)
 const put=k=>{if(Number.isFinite(AP[k]?.lon)&&Number.isFinite(AP[k]?.lat))coords[k]=[AP[k].lon,AP[k].lat]}
 put(S.base)
 for(const r of S.routes){
 const f=S.fleet.find(x=>x.reg===r.reg)
 if(!f||!AP[r.o]||!AP[r.d])continue
 const t=TY[f.code],g=geom(r,t)
 if(!g)continue
 for(let d=di-2;d<=di+1;d++)for(let k=0;k<nD(r,d);k++)for(let dir=0;dir<2;dir++){
 const dep=dayStart(d)+(rdp(r,g,k,d)+dir*(g.b+g.turn))*MIN,id=r.id+':'+d+':'+k+':'+dir
 const groundDispatch=S.groundDispatch442?.[id]
 if(dep<r.created||dep>n+DAY||S.early?.[id]||(S.ran?.[id]&&!groundDispatch?.blocked))continue
 const arr=dep+(dir&&g.rb?g.rb:g.b)*MIN
 const user=!!S.cxl?.[id],blocked=dvCx(id),cx=user||blocked,mx=!cx&&maintenanceConflict(f,dep)
 const mechanic=maintenanceQueue440.flight(f,dep)
 const chain=!cx&&(mechanic.waiting||mechanic.release||dep<=n+75*MIN||weatherOps439.pausedUntil(dir?r.o:r.d,dep,n).held)?flLeg(f,id):null
 const c=chain&&Math.abs(chain.std-dep)<MIN?chain:null
 const plan=S.dispatch5?.[id]
 const origin=dir?r.d:r.o
 const ground=!cx&&dep>n+75*MIN&&S.hubs.includes(origin)?gnDelay(origin,dep,id,isCg(t),dep+(plan?.delay||0)*MIN):null
 const p=S.dvs?.[id],div=p&&dvKn(p)&&p.alt!==p.dst
 const cover=mx&&!plan&&!div?maintenanceCover({r,f,t,g,id,dir,dep,arr}):null
 const held=mx&&!plan&&!div&&(!cover||cover.at>n),awaitingCover=held&&dep<=n
 const legacyAt=plan?.occMove?(c?.atd??dep+((plan.delay||0)+(ground?.d||0))*MIN):
  cover?.at??(dep+Math.max(0,c?.push||((plan?.delay||0)+(ground?.d||0)))*MIN);
 const airportPause=weatherOps439.pausedUntil(dir?r.o:r.d,cover?.at??c?.atd??legacyAt,n);
 const changedByWeather=c?.airportPaused||airportPause.held||weatherOps439.crew(id)||airportPause.at>(cover?.at??c?.atd??legacyAt);
 const at=changedByWeather?airportPause.at:legacyAt
 const eta=div?p.tA:(cover?.eta??c?.ata??((plan?.end??arr)+(ground?.d||0)*MIN))+(changedByWeather?Math.max(0,at-(cover?.at??c?.atd??legacyAt)):0)
 const operating=groundingOperator({id,f},cover)
 const grounding=!cx&&groundingBlocked(id,operating)
 const maintenanceWaiting=!!(c?.maintenanceWaiting||mechanic.waiting)&&!cx&&!plan&&!div
 const late=Math.max(0,Math.floor(((awaitingCover||maintenanceWaiting?n:at)-dep)/MIN))
 if(!maintenanceWaiting&&(cx?dep:eta)<=n)continue
 const o=dir?r.d:r.o,dst=div?p.alt:dir?r.o:r.d
 put(o);put(dst)
 const assigned=plan?.kind==='swap'?S.fleet.find(x=>x.reg===plan.reg)||f:f
 const allocation=crewTurns.get(id)
 const crewRisk=!cx&&!div&&allocation?.reason||''
 let forecast=''
 if(!cx&&!div&&dep>n){
 const ev=evCause(r,dep)
 if(ev&&(S.evPre?.[ev.e.id+'|'+r.id]||rng(hs(id+'ev'))()<ev.q))forecast='Event'
 else if(!allocation&&crCheck(r,assigned,TY[assigned.code],g.b,id,null,dep).cancel)forecast='Crew shortage'
 else if(S.hubs.includes(o)&&gnStrikeAt(o,dep)&&rng(hs('sk'+r.id+dep))()<.4)forecast='Ground strike'
 }
 const state=cx?'Cancelled':grounding?'Maintenance':div?'Diverted':maintenanceWaiting?(dep<=n?'Delayed':'Maintenance'):awaitingCover?'Delayed':held?'Maintenance':crewRisk&&dep<=n?'Delayed':at<=n?'Airborne':late?'Delayed':dep-n<=45*MIN?'Upcoming':'Scheduled'
 const reason=c?.airportPaused||airportPause.held?'Airport departure pause':weatherOps439.crew(id)?.action|| (forecast?forecast+' · cancellation forecast':plan&&!cx&&!div?'Dispatch · '+plan.name:blocked?'Diversion disruption':user?'Cancelled by airline':mx?(held?'Awaiting cover'+(cover?' · '+(cover.wl?'Wet lease forecast':'Possible spare '+cover.f.reg)+' +'+cover.dly+' min':''):'Operating with '+(cover?.wl?'wet lease cover':cover?.f.reg||'spare cover')):div?'Diverted from '+p.dst:late?(c?.tc>=late?'Technical delay':c?.gk>=c?.gd?'Late inbound':(c?.gTeam||ground?.team||'Ground handling')):'')
 const maintenanceReason=grounding?'Blocked by maintenance · overdue check':maintenanceWaiting?'Waiting for mechanic':c?.maintenanceDelay&&!cx&&!plan&&!div?'Maintenance delay':''
 list.push({id,code:ownFlightNo(r,k,dir),tail:plan?.kind==="swap"?plan.reg:state==='Airborne'&&cover&&!cover.wl?cover.f.reg:f.reg,o,d:dst,home:r.o,sta:arr/MIN,model:TY[assigned.code][1],airportPaused:!!(c?.airportPaused||airportPause.held),dep:dep/MIN,at:cx||grounding||awaitingCover||maintenanceWaiting||crewRisk?null:at/MIN,dur:(eta-at)/MIN,state,late:crewRisk?Math.max(late,Math.floor((n-dep)/MIN)):late,
   reason:maintenanceReason||(!dir&&crewRisk)||reason,returnRisk:dir?crewRisk:'',crewRisk,crewBase:allocation?.base,localCrew:!!allocation,
   groundDelay:c?.gd??ground?.d??0,groundTeam:c?.gTeam??ground?.team??'',groundShortages:c?.gShort??ground?.shortages??[],groundType:assigned.code,groundProfile:S.hubs.includes(origin)?groundProfile439(TY[assigned.code]):null,held,awaitingCover,maintenanceWaiting,grounding,pending:!!crewRisk||!!maintenanceReason||!!reason&&!user&&(!plan||!!forecast||!!div||!!blocked)&&(!cover||held)||!cx&&!div&&at>n&&!!(c?.gShort??ground?.shortages)?.length,can:!blocked&&!div&&dep-n>=HRMS,swapOpen:!cx&&!div&&!groundDispatch?.blocked&&(held||at>n),user,r,dir,f,passenger:!isCg(t)})
 }}
 const byId=new Map(list.map(f=>[f.id,f]))
 for(const outbound of list){
  if(outbound.dir||outbound.state==='Cancelled'||outbound.state==='Diverted')continue
  const returning=byId.get(outbound.id.slice(0,-1)+'1')
  if(!returning||['Airborne','Diverted','Cancelled'].includes(returning.state))continue
  const plan=S.dispatch5?.[outbound.id]
  if(!outbound.grounding&&!outbound.awaitingCover&&!outbound.maintenanceWaiting&&!(plan?.kind==='swap'&&plan.end/MIN+(plan.turn||30)>returning.dep))continue
  returning.returnRisk='Return at risk · '+outbound.code+(outbound.grounding?' blocked by maintenance':outbound.maintenanceWaiting?' waiting for mechanic':outbound.awaitingCover?' awaiting cover':' delayed inbound')
  returning.pending=true
 }
 if(!crewBases440.active(n))for(const [,msg,group] of crAlerts())alerts.push({page:'crew',title:'People · Crew',msg,group})
 for(const [,msg,hub,section] of gnAlerts())alerts.push({page:'gnd',title:'Network · Ground handling',msg:msg.replace(/ Open Ops, Ground(?: to (?:respond|decide))?\./,''),hub,section})
 for(const [reg,kind,,warning] of mxWarns())alerts.push({page:'mxt',title:'Fleet · Maintenance',msg:reg+' '+warning,reg,kind})
 return {n:n/MIN,name:S.name,base:S.base,coords,alerts,list:list.sort((a,b)=>a.dep-b.dep),fleet:S.fleet.map(f=>({reg:f.reg,type:f.code,until:f.mx?.until/MIN})),rec:S.rec!==false,log:S.occLog||[]}
}
document.addEventListener('click',event=>{
 if(!event.target.closest('[data-phone-ops-back]')||!window.ops.peopleFromOps())return
 event.preventDefault()
 PBSK=1
 if(PBH.at(-1)==='opm')PBH.pop()
 window.ops.go('opm')
},true)

window.ops={
 fromHQ:()=>window.phoneHeadquarters?.fromTile('opm'),
 returnToHQ:()=>window.phoneHeadquarters?.returnToHQ(),
 peopleFromOps:()=>peopleEntry&&tab==='crew'&&!weatherOps439.desktop.matches,
 openPeople(){
  if(tab!=='opm'||weatherOps439.desktop.matches)return
  peopleEntry=true
  this.go('crew')
 },
 challenge(){window.openDispatchChallenge()},
 passengerRecovery(){window.openPassengerRecovery()},
 grounding:grounding442.snapshot,
 requestGroundFerry:grounding442.request,
 scheduleGroundFerry(reg){
  const entry=grounding442.recordFor(reg);
  if(!entry?.permit)return 'Request a special ferry permit first.';
  return maintenanceOcc440.update({reg,kind:entry.kind,station:entry.permit.station,start:maintenanceOcc440.recommend(now()),special:true});
 },
 snapshot,quote:recovery5.quote,commit:recovery5.commit,land:()=>LANDD,
 openCrewFlight(id){crewFlight=id;tab='opm';render()},
 takeCrewFlight(){const id=crewFlight;crewFlight=null;return id},
 openMaintenanceStaff(family){if(weatherOps439.desktop.matches){this.go('crew');people437.focusMaintenance(family)}},
 openHomeFlight(id,swap,board){homeFlight={id,swap,board};tab='opm';render();window.scrollTo(0,0)},
 openRadarWeather(id){radarFlight={id};tab='opm';render();window.scrollTo(0,0)},
 takeRadarWeather(){const request=radarFlight;radarFlight=null;return request},
 weatherDesktop:()=>weatherOps439.desktop.matches,
 rotationQuote:request=>weatherOps439.desktop.matches?rotationOcc440.turn(request):null,
 returnCover:id=>weatherOps439.desktop.matches?rotationOcc440.returnCover(id):null,
 rotationConfirm:(request,moves)=>weatherOps439.desktop.matches&&tab==='opm'&&host?
  rotationOcc440.confirm(request,moves):'Open desktop OCC to confirm the change.',
 maintenanceFleet:includeLocations=>maintenanceOcc440.fleet(includeLocations),
 maintenanceBays:()=>maintenanceQueue440.stationBays(),
 maintenanceQuote:(...args)=>weatherOps439.desktop.matches?maintenanceOcc440.quote(...args):{error:'Open the desktop maintenance planner.'},
 maintenanceUpdate:request=>weatherOps439.desktop.matches?maintenanceOcc440.update(request):'Open the desktop maintenance planner.',
 maintenanceWindows:draft=>weatherOps439.desktop.matches?maintenanceOcc440.alternateWindows(draft):null,
 maintenanceCover:draft=>weatherOps439.desktop.matches?maintenanceOcc440.coverPlan(draft):null,
 confirmMaintenanceCover:(draft,moves)=>weatherOps439.desktop.matches&&tab==='opm'&&host?
  maintenanceOcc440.confirmCover(draft,moves):'Open the desktop maintenance planner.',
 suggestedMaintenanceStart:()=>maintenanceOcc440.recommend(now()),
 hubBoard:(snapshot,direction,targets)=>window.desktopHome439.boardPanel(snapshot,direction,targets),
 weatherSnapshot:()=>({airports:weatherOps439.plans(),crew:weatherOps439.decisions(),log:(S.occLog||[]).filter(item=>item.msg.includes(' · Crew')||item.msg.includes(' · No eligible alternate'))}),
 applyWeatherAirport:(...args)=>weatherOps439.applyAirport(...args),
 applyWeatherCrew:(...args)=>weatherOps439.applyCrew(...args),
 takeHomeFlight(){const flight=homeFlight;homeFlight=null;return flight},
 image(f){
 if(!f)return
 if(!cache){cache=document.createElement('div');cache.style.cssText='position:fixed;top:0;left:0;width:240px;pointer-events:none;opacity:0';document.body.append(cache)}
 if(last!==f){cache.innerHTML=thf(TY[f.code],f);last=f}
 return cache.querySelector('img')
 },
 go(page,alert){
  if(tab==='opm'&&toolPages.has(page))toolHistory=PBH.slice()
  close();NVB=null;BACKTO=null
  if(page==='mxt'&&alert?.reg)window.selectMaintenanceCheck(alert.reg,alert.kind)
  if(page==='gnd'&&S.hubs.includes(alert?.hub)){
   GH=alert.hub
   GNV=Object.hasOwn(GNT,alert.section)?alert.section:''
  }
  if(page==='map')desktopRadar439.restore();
  tab=page;render();window.scrollTo(0,0)
  if(page==='crew'&&Object.hasOwn(CRK,alert?.group))requestAnimationFrame(()=>{if(tab==='crew')people437.focusRole(alert.group)})
 },
 returnFromTool(){
  if(!toolHistory||!toolPages.has(tab))return false
  PBH=toolHistory
  toolHistory=null
  return true
 },
 info(id){
 const a=snapshot().list.find(x=>x.id===id)
 if(!a)return
 const alt=rbAlt(a.r,a.dir,a.dep*MIN,id)
 return {a,other:alt.n,seats:Math.round(alt.seats)}
 },
 apply(id,expected){
 if(!host||LOCKED||tab!=='opm'||RLD||!SK)return false
 const rev=SAVT
 try{if((+localStorage.getItem(SK+'_t')||0)!==rev)return false}catch{return false}
 const old={rec:S.rec,occLog:S.occLog,cxl:S.cxl,dispatch5:S.dispatch5}
 const present=Object.keys(old).filter(k=>Object.hasOwn(S,k))
 const s=snapshot(),a=s.list.find(x=>x.id===id)
 let msg
 if(id==='policy'){
 if(s.rec!==expected)return false
 S.rec=!expected;msg='Automatic spares '+(S.rec?'on':'off')
 }else{
 if(!a?.can||a.user!==expected.user||a.dep!==expected.dep||a.tail!==expected.tail||a.o!==expected.o||a.d!==expected.d)return false
 msg=a.code+' '+a.o+'–'+a.d+(a.user?' restored':' cancelled')
 }
 S.occLog=[{time:s.n,msg},...s.log].slice(0,30)
 if(id!=='policy'){
 S.dispatch5={...S.dispatch5};delete S.dispatch5[id]
 S.cxl={...S.cxl}
 if(a.user)delete S.cxl[id];else S.cxl[id]=now()
 }
 save()
 if(RLD||rev===SAVT){
 Object.assign(S,old)
 for(const k of Object.keys(old))if(!present.includes(k))delete S[k]
 return false
 }
 if(id!=='policy')FLC.clear()
 render()
 return true
 }
}
})()
