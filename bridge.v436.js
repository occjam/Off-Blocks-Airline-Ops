(()=>{
let host,last,cache,toolHistory
const toolPages=new Set(['tt','plan','crew','mxt','gnd','board','svc','cargo'])
function sync(){
 if(!toolPages.has(tab))toolHistory=null
 if(tab!=='opm'||LOCKED||!NETOK||!S.hubs?.length){close();return}
 if(host)return
 host=document.createElement('iframe')
 host.title='Operations Control Centre'
 host.id='occ'
 host.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:none;background:#081722;z-index:99999'
 host.src='occ.v436.html'
 document.body.append(host)
}
function close(){host?.remove();host=null;cache?.remove();cache=null;last=null}
const prev=render
render=function(){const result=prev.apply(this,arguments);sync();return result}
function snapshot(){
 const n=now(),di=dayIdx(n),list=[],alerts=[],coords={}
 const put=k=>{if(Number.isFinite(AP[k]?.lon)&&Number.isFinite(AP[k]?.lat))coords[k]=[AP[k].lon,AP[k].lat]}
 put(S.base)
 for(const r of S.routes){
 const f=S.fleet.find(x=>x.reg===r.reg)
 if(!f||!AP[r.o]||!AP[r.d])continue
 const t=TY[f.code],g=geom(r,t)
 if(!g)continue
 for(let d=di-2;d<=di+1;d++)for(let k=0;k<nD(r,d);k++)for(let dir=0;dir<2;dir++){
 const dep=dayStart(d)+(rdp(r,g,k,d)+dir*(g.b+g.turn))*MIN,id=r.id+':'+d+':'+k+':'+dir
 if(dep<r.created||dep>n+DAY||S.early?.[id]||S.ran?.[id])continue
 const arr=dep+(dir&&g.rb?g.rb:g.b)*MIN
 const user=!!S.cxl?.[id],blocked=dvCx(id),cx=user||blocked,mx=!cx&&f.mx?.until>dep
 const chain=!cx&&dep<=n+75*MIN?flLeg(f,id):null
 const c=chain&&Math.abs(chain.std-dep)<MIN?chain:null
 const plan=S.dispatch5?.[id],late=Math.max(0,Math.round(c?.push||plan?.delay||0)),at=dep+late*MIN
 const p=S.dvs?.[id],div=p&&dvKn(p)&&p.alt!==p.dst
 const eta=div?p.tA:c?.ata||(plan?plan.end:arr+late*MIN)
 if((cx?dep:eta)<=n)continue
 const o=dir?r.d:r.o,dst=div?p.alt:dir?r.o:r.d
 put(o);put(dst)
 const assigned=plan?.kind==='swap'?S.fleet.find(x=>x.reg===plan.reg)||f:f
 let forecast=''
 if(!cx&&!div&&dep>n){
 const ev=evCause(r,dep)
 if(ev&&(S.evPre?.[ev.e.id+'|'+r.id]||rng(hs(id+'ev'))()<ev.q))forecast='Event'
 else if(crCheck(r,assigned,TY[assigned.code],g.b,id,null,dep).cancel)forecast='Crew shortage'
 else if(S.hubs.includes(o)&&gnStrikeAt(o,dep)&&rng(hs('sk'+r.id+dep))()<.4)forecast='Ground strike'
 }
 const state=cx?'Cancelled':mx&&!plan?'Maintenance':div?'Diverted':at<=n?'Airborne':late?'Delayed':dep-n<=45*MIN?'Upcoming':'Scheduled'
 const spare=mx?mxSpare({r,f,t,g,id,dir,dep,arr}):null
 const reason=forecast?forecast+' · cancellation forecast':plan&&!cx&&!div?'Dispatch · '+plan.name:blocked?'Diversion disruption':user?'Cancelled by airline':mx?(spare?'Possible cover • '+spare.f.reg+' +'+spare.dly+' min':'No automatic spare forecast'):div?'Diverted from '+p.dst:late?(c.tc>=late?'Technical delay':c.gk>=c.gd?'Late inbound':'Ground handling'):''
 list.push({id,code:fltNo(S.name,r.id,dir+2*k),tail:plan?.kind==="swap"?plan.reg:f.reg,o,d:dst,home:r.o,dep:dep/MIN,at:cx?null:at/MIN,dur:(eta-at)/MIN,state,late,reason,pending:!!reason&&!user&&(!plan||!!forecast||!!div||!!blocked),can:!blocked&&!div&&dep-n>=HRMS,user,r,dir,f,passenger:!isCg(t)})
 }}
 for(const [,msg,group] of crAlerts())alerts.push({page:'crew',title:'People · Crew',msg,group})
 for(const [,msg,hub,section] of gnAlerts())alerts.push({page:'gnd',title:'Network · Ground handling',msg:msg.replace(/ Open Ops, Ground(?: to (?:respond|decide))?\./,''),hub,section})
 for(const [reg,kind,,warning] of mxWarns())alerts.push({page:'mxt',title:'Fleet · Maintenance',msg:reg+' '+warning,reg,kind})
 return {n:n/MIN,name:S.name,base:S.base,coords,alerts,list:list.sort((a,b)=>a.dep-b.dep),fleet:S.fleet.map(f=>({reg:f.reg,type:f.code,until:f.mx?.until/MIN})),rec:S.rec!==false,log:S.occLog||[]}
}
window.ops={
 challenge(){window.openDispatchChallenge()},
 passengerRecovery(){window.openPassengerRecovery()},
 snapshot,quote:recovery5.quote,commit:recovery5.commit,land:()=>LANDD,
 image(id){
 const f=snapshot().list.find(a=>a.id===id)?.f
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
  const crewGroup=page==='crew'&&CRK[alert?.group]?alert.group.replace(/^C_/,''):null
  if(crewGroup)CRO[crewGroup]=true
  tab=page;render();window.scrollTo(0,0)
  if(crewGroup)requestAnimationFrame(()=>{
   if(tab!=='crew')return
   const row=[...document.querySelectorAll('[data-crt]')].find(el=>el.dataset.crt===crewGroup)
   if(!row)return
   row.tabIndex=-1
   row.focus({preventScroll:true})
   row.scrollIntoView({block:'nearest'})
  })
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
