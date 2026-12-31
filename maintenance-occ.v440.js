const maintenanceStaff440 = (() => {
  const roles={technicians:{label:'Mechanics',hours:2}};
  const familyName=key=>FAMS.find(([id])=>id===key)?.[1]||key;
  const ownedFamilies=()=>new Set(S.fleet.filter(f=>!f.acmi&&!f.chr&&TY[f.code]).map(f=>crGrp(TY[f.code])));
  const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
  function roster(family,at=now(),data=S.maintenanceStaff440){
    const saved=data?.[family];
    const stations=saved?.stations||{};
    const batches=Array.isArray(saved?.training)?saved.training:[];
    const available={},training={};
    for(const role of Object.keys(roles)){
      const earned=batches.filter(batch=>batch.role===role&&!batch.station&&batch.due<=at)
        .reduce((n,batch)=>n+count(batch.count),count(saved?.qualified?.[role]));
      const assigned=Object.values(stations).reduce((n,station)=>n+count(station?.[role]),0);
      available[role]=Math.max(0,earned-assigned);
      training[role]=batches.filter(batch=>batch.role===role&&batch.due>at).reduce((n,batch)=>n+count(batch.count),0);
    }
    return {available,training,stations};
  }
  function change(action,family,role,quantity,station=''){
    if(LOCKED||RLD||cloudSaving435||!NETOK||!SK)return 'The staffing change could not be saved.';
    if(!ownedFamilies().has(family)||!Object.hasOwn(roles,role)||!Number.isInteger(quantity)||quantity<1||quantity>99)
      return 'Choose a role and enter a whole number from 1 to 99.';
    if(action!=='hire'||!S.hubs.includes(station))return 'Choose a hub for the new mechanics.';
    const previous=S.maintenanceStaff440;
    const next=structuredClone(previous||{});
    const team=next[family]||={training:[],stations:{}};
    const qualified=team.qualified||={};
    const at=now();
    team.training=team.training.filter(batch=>{
      if(batch.due>at)return true;
      if(batch.station){
        const assigned=team.stations[batch.station]||={};
        assigned[batch.role]=count(assigned[batch.role])+count(batch.count);
      }else qualified[batch.role]=count(qualified[batch.role])+count(batch.count);
      return false;
    });
    team.training.push({role,count:quantity,station,due:at+roles[role].hours*HRMS});
    S.maintenanceStaff440=next;
    try{persist435(S);}
    catch(error){
      if(previous)S.maintenanceStaff440=previous;else delete S.maintenanceStaff440;
      return 'The staffing change could not be saved.';
    }
    return '';
  }
  function qualifiedAt(family,station,at){
    const saved=S.maintenanceStaff440?.[family];
    const projected=(saved?.training||[]).filter(batch=>batch.role==='technicians'&&batch.due<=at);
    const stationed=projected.filter(batch=>batch.station===station).reduce((n,batch)=>n+count(batch.count),0);
    return count(saved?.stations?.[station]?.technicians)+stationed+(station===S.base?roster(family,at).available.technicians:0);
  }
  return {roster,ownedFamilies,familyName,change,qualifiedAt};
})();

const maintenanceQueue440=(()=>{
  const homeTurn=(f,station)=>weatherOps439.desktop.matches&&S.hubs.includes(station)&&!f.acmi&&!f.chr;
  const queuedCheck=p=>!!(p?.queueMechanic||p?.staffing)&&!p.contract&&!p.ferry;
  const requiresBay=(kind,station)=>['A','C','D'].includes(kind)&&S.hubs.includes(station);
  function bayState(station,n){
    const slots=window.hangar444.baySlots(station);
    const active=S.fleet.filter(f=>{
      const mx=f.mx;
      const location=mx?.hangarBay?.station||mx?.station||mx?.sharedMechanic?.station||
        mx?.staffing?.station||(f.occPosition?.at<=n?f.occPosition.airport:S.base);
      return mx?.until>n&&(mx.from??0)<=n&&!mx.ferryPlan&&!mx.contract&&location===station&&requiresBay(mx.kind,station);
    });
    const key=({hangar,bay})=>hangar+':'+bay;
    const assignments=new Map();
    for(const f of active)if(f.mx.hangarBay)assignments.set(key(f.mx.hangarBay),f);
    const open=slots.filter(slot=>!assignments.has(key(slot)));
    for(const f of active){
      if(f.mx.hangarBay||!open.length)continue;
      assignments.set(key(open.shift()),f);
    }
    const used=slots.flatMap(slot=>{
      const aircraft=assignments.get(key(slot));
      return aircraft?[{...slot,aircraft}]:[];
    });
    return {station,capacity:slots.length,occupied:active.length,free:open,used,nextRelease:active.length?Math.min(...active.map(f=>f.mx.until)):null};
  }
  const stationBays=(n=now())=>S.hubs.map(station=>{
    const {capacity,occupied,nextRelease}=bayState(station,n);
    return {station,capacity,occupied,nextRelease};
  });
  function enqueue(f,kind,station,at,minutes,why='',cost=0,automatic=false,options={}){
    if(f.mxQueue440||!Number.isFinite(minutes)||minutes<=0)return false;
    f.mxQueue440={kind,station,at,minutes,why,cost,automatic,...options};
    FLC.clear();
    return true;
  }
  function check(f,p,n){
    const t=TY[f.code],place=status(f,n,true);
    if(f.mxQueue440||f.mx?.until>n||place.air)return false;
    if(place.airport!==p.origin){
      f.mx10={...p,status:'review',reason:'Aircraft is no longer at the planned station.'};
      return true;
    }
    return enqueue(f,p.kind,p.origin,p.start,chkDur(t,p.kind)/MIN);
  }
  function discoverTurns(n){
    if(!weatherOps439.desktop.matches)return false;
    const byTail=new Map();
    for(const route of S.routes){
      const routes=byTail.get(route.reg);
      if(routes)routes.push(route);
      else byTail.set(route.reg,[route]);
    }
    let changed=false;
    for(const f of S.fleet){
      const routes=byTail.get(f.reg);
      if(!routes||f.mxQueue440||f.mx?.until>n||f.acmi||f.chr)continue;
      const legs=maintenance10.departures(f,n-20*MIN,n+30*MIN,routes);
      for(const leg of legs){
        const station=leg.dir?leg.r.d:leg.r.o,at=leg.dep-Math.min(30,leg.g.turn??30)*MIN;
        if(!homeTurn(f,station)||leg.dep<n-20*MIN||at>n||f.mxTurn440?.dep>=leg.dep||S.dispatch5?.[leg.id])continue;
        const minutes=disTech(f,leg.id,leg.dep);
        if(!minutes)continue;
        const location=status(f,Math.min(n,leg.dep-MIN),true);
        if(location.air||location.airport!==station)continue;
        if(enqueue(f,'R',station,at,minutes,'Turnaround technical fault')){
          f.mxTurn440={id:leg.id,dep:leg.dep};
          changed=true;break;
        }
      }
    }
    return changed;
  }
  function tick(n){
    if(!NETOK||RLD||LOCKED||!SK||cloudSaving435||(+localStorage.getItem(SK+'_t')||0)!==SAVT)return false;
    let changed=discoverTurns(n);
    for(const f of S.fleet){
      const p=f.mx10;
      if(queuedCheck(p)&&p.status==='scheduled'&&p.start<=n&&check(f,p,n))changed=true;
    }
    const jobs=S.fleet.filter(f=>f.mxQueue440?.at<=n).sort((a,b)=>a.mxQueue440.at-b.mxQueue440.at||a.reg.localeCompare(b.reg));
    for(const f of jobs){
      if(f.mx?.until>n)continue;
      const job=f.mxQueue440,t=TY[f.code],family=crGrp(t);
      const indoor=requiresBay(job.kind,job.station);
      const bay=indoor?bayState(job.station,n).free[0]:null;
      const mechanic=job.mechanic!==false;
      const active=mechanic&&(!indoor||bay)?S.fleet.filter(other=>{
        const assignment=other.mx?.sharedMechanic||other.mx?.staffing;
        return assignment?.family===family&&assignment.station===job.station&&other.mx.until>n;
      }).length:0;
      const waiting=indoor&&!bay?'bay':mechanic&&active>=maintenanceStaff440.qualifiedAt(family,job.station,n)?'mechanic':'';
      if(waiting){
        if(job.waitReason!==waiting){job.waitReason=waiting;changed=true;}
        continue;
      }
      if(job.kind==='R'){
        f.mx={kind:'R',from:n,until:n+job.minutes*MIN,why:job.why,cost:job.cost};
      } else {
        const multiplier=job.multiplier??(job.automatic?1.25:f.mp?0:1);
        if(S.cash<chkCost(t,job.kind)*multiplier){
          if(f.mx10)f.mx10={...f.mx10,status:'review',reason:'Insufficient cash for the check.'};
          log(f.reg+' · '+job.kind+'-check needs review: insufficient cash');
          delete f.mxQueue440;changed=true;continue;
        }
        beginCheck(f,t,job.kind,n,multiplier);
        f.mx.planned=true;
        delete f.mx10;
      }
      f.mx.station=job.station;
      f.mx.queuedAt=job.at;
      if(mechanic)f.mx.sharedMechanic={family,station:job.station,requested:job.at};
      if(bay)f.mx.hangarBay={station:job.station,...bay};
      delete f.mxQueue440;
      const wait=Math.max(0,Math.floor((n-job.at)/MIN));
      log(f.reg+' · '+(job.kind==='R'?'Repair':job.kind+'-check')+' started at '+job.station+
        (bay?' · Hangar '+bay.hangar+' / Bay '+bay.bay:'')+(wait?' · waited '+wait+' min':''));
      changed=true;
    }
    if(changed)FLC.clear();
    return changed;
  }
  function flight(f,dep){
    if(f.mxQueue440?.at<=dep)return {waiting:true};
    const mx=f.mx;
    if((mx?.queuedAt??mx?.sharedMechanic?.requested)<=dep&&mx.until>dep)return {release:mx.until};
    return {};
  }
  function repair(f,station,at,duration,cost,why){
    if(homeTurn(f,station)&&enqueue(f,'R',station,at,duration/MIN,why,cost))return;
    if(f.mxQueue440)return;
    f.mx={kind:'R',until:at+duration,from:at,cost,why};
  }
  function automaticCheck(f,t,kind,station,at){
    if(f.mx10)return;
    if(requiresBay(kind,station)){
      enqueue(f,kind,station,at,chkDur(t,kind)/MIN,'',0,true,{mechanic:homeTurn(f,station)});
    }else{
      beginCheck(f,t,kind,at,1.25);
      f.mx.station=station;
    }
  }
  return {homeTurn,queuedCheck,requiresBay,stationBays,assignedBays:(station,n)=>bayState(station,n).used,enqueue,tick,flight,repair,automaticCheck};
})();

const maintenanceOcc440 = (() => {
  'use strict';
  // Contract offers are game data. List only variants the simulated station accepts.
  const regionalJet=['E170','E175','E190','E195'];
  const narrowAirbus=['A318','A319','A320','A321','A19N','A20N','A21N','A21L','A21X'];
  const narrowBoeing=['B736','B737','B738','B739'];
  const providers=[
    ['BNA',['E170','E175'],'ACD'],['MCN',['E175'],'C'],['AFW',['E175'],'C'],
    ['BQN',narrowAirbus,'C'],['SJO',narrowAirbus,'CD'],
    ['NWI',[...regionalJet,...narrowBoeing],'CD'],
    ['MLA',[...narrowAirbus,'A332','A333','A359','A35K','B788','B789','B78X'],'CD'],
    ['NBO',['E190',...narrowBoeing],'C'],
    ['ADD',['DHC8','DH8A','DH8C','DH8D',...narrowBoeing,'B763','B772','B77W','B788','B789'],'CD'],
    ['SIN',[...regionalJet,...narrowAirbus,'A359','B789'],'CD'],
    ['CGK',[...narrowAirbus,...narrowBoeing,'AT76','A332','A333'],'CD'],
    ['HYD',[...narrowAirbus,...narrowBoeing,'AT42','AT76','DH8D'],'C'],
    ['BNE',['A332','A333',...narrowBoeing],'C'],
    ['FXE',['C208','DHC6'],'AC']
  ];
  const light=new Set(['C208','DHC6','BE35']);
  const lookup=reg=>S.fleet.find(f=>f.reg===reg);
  const block=(kind,start,end,route)=>({kind,start,end,route});
  const segments=p=>p.ferry?[
    block('Ferry out',p.start,p.arrive,p.origin+' → '+p.station),
    block(p.kind+'-check',p.arrive,p.release,p.station),
    ...(p.special?[]:[block('Ferry back',p.release,p.end,p.station+' → '+p.origin)])
  ]:[block(p.kind+'-check',p.start,p.end,p.origin)];
  const windowReady=(f,n)=>!f.acmi&&!f.chr&&!(f.mx?.until>n);
  const baseFor=(f,n)=>status(f,n,true).airport;
  const canUseLocal=(f,kind,airport)=>S.hubs.includes(airport)&&
    (kind==='A'||kind==='C'&&(light.has(f.code)||mxdL('hang')>=2));
  const canSave=()=>NETOK&&!LOCKED&&!RLD&&!!SK&&!cloudSaving435;
  const canTick=()=>canSave()&&(+localStorage.getItem(SK+'_t')||0)===SAVT;
  const recommend=n=>Math.ceil((n+HRMS)/(5*MIN))*5*MIN;

  function offers(f,kind,origin){
    if(!AP[origin])return [];
    const type=TY[f.code];
    return providers.flatMap(([code,models,kinds])=>{
      if(!AP[code]||!models.includes(f.code)||!kinds.includes(kind))return [];
      const distance=code===origin?0:nm(origin,code);
      if(distance==null||distance*1.08>type[9]||!lim(type,origin)||!lim(type,code))return [];
      return [{code,city:AP[code].city||code,distance,minutes:distance?blockMin(distance,type):0}];
    }).sort((a,b)=>a.distance-b.distance);
  }

  function specialSites(f){
    const incident=f.grounding442,origin=incident?.station;
    if(!origin)return [];
    return [
      ...S.hubs.filter(code=>code!==origin&&AP[code]&&canUseLocal(f,incident.kind,code))
        .filter(code=>lim(TY[f.code],origin)&&lim(TY[f.code],code)&&nm(origin,code)*1.08<=TY[f.code][9])
        .map(code=>{const distance=nm(origin,code);return {code,city:AP[code].city||code,distance,minutes:blockMin(distance,TY[f.code])}}),
      ...offers(f,incident.kind,origin).filter(site=>site.minutes)
    ].filter((site,i,all)=>i===all.findIndex(other=>other.code===site.code));
  }

  function conflicts(f,start,end,check){
    const affected=check?.affected||maintenance10.departures(f,start,end);
    const rows=affected.filter(row=>{
      const cover=S.dispatch5?.[row.id];
      if(cover?.maintenanceReturn&&S.dispatch5?.[cover.maintenanceReturn]?.maintenanceOutbound!==row.id)return true;
      if(cover?.maintenanceOutbound&&!Number.isFinite(cover.maintenanceLanded)&&
        S.dispatch5?.[cover.maintenanceOutbound]?.maintenanceReturn!==row.id)return true;
      if(cover?.occMove)return false;
      return cover?.kind!=='swap'&&cover?.kind!=='lease';
    }).map(row=>({id:row.id,label:ownFlightNo(row.r,Number(row.id.split(':').at(-2)),row.dir)+' · '+
      (row.dir?row.r.d+' → '+row.r.o:row.r.o+' → '+row.r.d),at:row.dep,spare:row.spare||''}));
    for(const recovery of Object.values(S.dispatch5||{})){
      if((recovery.kind==='swap'||recovery.occMove)&&recovery.reg===f.reg&&
        recovery.dep+(recovery.delay||0)*MIN<end&&recovery.end+(recovery.turn||30)*MIN>start){
        rows.push({label:'Assigned recovery flight',at:recovery.dep,spare:''});
      }
    }
    return rows;
  }

  function quote(reg,kind,start,station='',n=now(),special=false){
    const f=lookup(reg),type=f&&TY[f.code];
    if(!type||!['A','C','D'].includes(kind)||!Number.isFinite(start)||start<n+15*MIN||start>n+30*DAY)
      return {error:'Choose a check and a start 15 minutes to 30 days ahead.'};
    if(!windowReady(f,n))return {error:'This aircraft is unavailable for a new booking.'};
    const origin=special?f.grounding442?.station:baseFor(f,start);
    const stations=special?specialSites(f):offers(f,kind,origin);
    const local=canUseLocal(f,kind,origin);
    const selected=stations.find(site=>site.code===station);
    const needsStation=!local&&!selected;
    if(!origin)return {origin,stations,affected:conflicts(f,start,start+chkDur(type,kind)),
      error:'The aircraft needs a clear ground window before maintenance can begin.'};
    if(station&&!selected)return {origin,stations,error:'This provider cannot take the aircraft from its planned station.'};
    if(needsStation)return {origin,stations,error:stations.length?'Select a capable contract station for this check.':'No compatible contract station is within direct ferry range.'};
    const ferry=!!selected?.minutes;
    if(special&&(!ferry||kind!==f.grounding442?.kind||!grounding442.permitValid(f,station,start)))
      return {origin,stations,error:'A valid special ferry permit is required for this departure.'};
    if(ferry&&!special&&mxRisk(f,type).ground)return {origin,stations,error:'This aircraft needs a special ferry permit from OCC.'};
    const check=!selected?maintenance10.quote(f,kind,start,n):null;
    if(check?.error)return {origin,stations,error:check.error};
    const travel=(selected?.minutes||0)*MIN,arrive=start+travel;
    const release=arrive+chkDur(type,kind),end=release+(special?0:travel);
    const checkCost=f.mp?0:chkCost(type,kind);
    const ferryCost=ferry?Math.round((selected.minutes*120+selected.distance*8)*(special?1:2))/1e6:0;
    const plan={reg,kind,start,origin,station:selected?.code||origin,contract:!!selected,ferry,special,arrive,release,end,checkCost,ferryCost};
    const staffing=selected?null:{family:crGrp(type),station:origin,mechanics:maintenanceStaff440.qualifiedAt(crGrp(type),origin,start)};
    return {...plan,total:checkCost+ferryCost,stations,affected:conflicts(f,start,end,check).filter(row=>!special||!row.id),segments:segments(plan),staffing};
  }

  function affectedRotations(plan,snapshot,aircraft){
    const rotations=new Set(plan.affected.filter(row=>row.id).map(row=>row.id.slice(0,-1)));
    const byId=new Map(snapshot.list.filter(leg=>rotations.has(leg.id.slice(0,-1))).map(leg=>[leg.id,leg]));
    return [...rotations].flatMap(rotation=>[0,1].flatMap(dir=>{
      const id=rotation+dir,leg=byId.get(id);
      if(leg)return [{id,code:leg.code,route:leg.o+' → '+leg.d,tail:leg.tail,
        at:Math.round((leg.at??leg.dep)*MIN),cancelled:leg.state==='Cancelled'}];
      if(!aircraft)return [];
      // A maintenance booking can be farther out than the live OCC snapshot.
      const [routeId,day,slot]=rotation.split(':');
      const route=S.routes.find(item=>String(item.id)===routeId);
      const geometry=route&&geom(route,TY[aircraft.code]);
      if(!geometry)return [];
      const move=S.dispatch5?.[id];
      const scheduled=dayStart(+day)+(rdp(route,geometry,+slot,+day)+dir*(geometry.b+geometry.turn))*MIN;
      return [{id,code:ownFlightNo(route,+slot,dir),route:dir?route.d+' → '+route.o:route.o+' → '+route.d,
        tail:move?.reg||aircraft.reg,at:move?move.dep+(move.delay||0)*MIN:scheduled,
        cancelled:!!(S.cxl?.[id]||S.early?.[id]||dvCx(id))}];
    }));
  }

  function alternateWindows(draft){
    const plan=quote(draft.reg,draft.kind,draft.start,draft.station);
    if(!plan.affected?.length)return {windows:[],legs:[]};
    const n=now(),windows=[];
    // Search nearby UTC slots first and show at most two distinct options.
    for(let delta=5;delta<=360&&windows.length<2;delta+=5){
      for(const start of [draft.start-delta*MIN,draft.start+delta*MIN]){
        if(windows.some(window=>Math.abs(window.start-start)<15*MIN))continue;
        const next=quote(draft.reg,draft.kind,start,draft.station,n);
        if(!next.error&&!next.affected.length)windows.push({start:next.start,end:next.end});
        if(windows.length===2)break;
      }
    }
    return {windows,legs:affectedRotations(plan,ops.snapshot(),lookup(draft.reg))};
  }

  function coverPlan(draft,preferred){
    const plan=quote(draft.reg,draft.kind,draft.start,draft.station);
    const unavailable=error=>({error});
    if(plan.error||!plan.affected?.length)return unavailable(plan.error||'The maintenance window is no longer in conflict.');
    const first=plan.affected[0].id?.slice(0,-1);
    if(!first||plan.affected.some(row=>row.id?.slice(0,-1)!==first)){
      return unavailable('This window affects more than one assignment. Find another window or resolve the flights individually.');
    }
    const outbound=recovery5.quote(first+'0',0,0),returning=recovery5.quote(first+'1',0,0);
    if(!outbound||!returning||outbound.a.dep<=outbound.s.n||returning.a.dep<=outbound.s.n||outbound.prior!=='null'||returning.prior!=='null'){
      return unavailable('Both legs must be upcoming and free of existing recovery decisions.');
    }
    const a=returning.a,t=TY[a.f.code],g=geom(a.r,t),dep=Math.round(a.dep*MIN);
    const row={id:a.id,r:a.r,f:a.f,t,g,dir:1,dep,arr:dep+(g.rb||g.b)*MIN};
    const swaps=outbound.plans.filter(move=>move.kind==='swap'&&(!preferred||move.reg===preferred)).sort((x,y)=>x.delay-y.delay);
    for(const out of swaps){
      const standby=lookup(out.reg),type=standby&&TY[standby.code],geometry=type&&geom(a.r,type);
      if(!geometry)continue;
      const turn=geometry.turn,ready=out.end+turn*MIN,dur=geometry.rb||geometry.b;
      const eligible=mxSpare(row,out.reg,0,true,0,{ready,airport:a.o});
      if(!eligible)continue;
      const end=dep+(eligible.dly+dur)*MIN,from=out.dep+out.delay*MIN;
      if(standby.mx10?.status==='scheduled'&&standby.mx10.start<end+turn*MIN&&
        (standby.mx10.end||standby.mx10.start+chkDur(type,standby.mx10.kind))>from)continue;
      if(mxBusy(standby,from,end)||Object.values(S.dispatch5||{}).some(move=>move.kind==='swap'&&move.reg===out.reg&&
        move.dep+(move.delay||0)*MIN<end+turn*MIN&&move.end+30*MIN>from))continue;
      const pax=Math.min(returning.total,standby.seats||type[3]);
      const back={id:a.id,dep,tail:a.f.reg,route:a.r.o+'-'+a.r.d,kind:'swap',reg:out.reg,hold:0,care:0,local:true,
        delay:eligible.dly,dur,turn,end,pax,left:returning.total-pax,name:type[0]+' · '+out.reg,maintenanceOutbound:out.id};
      const moves=[{...out,maintenanceReturn:back.id},back];
      const legs=affectedRotations(plan,outbound.s).map(leg=>{
        const move=moves.find(item=>item.id===leg.id);
        return {...leg,proposed:move.dep+move.delay*MIN,proposedTail:move.reg,left:move.left};
      });
      if(legs.length!==2)continue;
      return {moves,legs};
    }
    return unavailable('No standby aircraft can cover both legs of this rotation.');
  }

  function confirmCover(draft,reviewedMoves){
    if(!canSave()||(+localStorage.getItem(SK+'_t')||0)!==SAVT)return 'The cover could not be saved. Refresh and review it again.';
    const fresh=coverPlan(draft,reviewedMoves?.[0]?.reg);
    if(fresh.error||JSON.stringify(fresh.moves)!==JSON.stringify(reviewedMoves))return fresh.error||'The forecast changed. Review the new times before confirming.';
    const old=S.dispatch5,log=S.occLog;
    S.dispatch5={...old};
    for(const move of fresh.moves)S.dispatch5[move.id]=move;
    S.occLog=[{time:now()/MIN,msg:'Maintenance cover · '+fresh.legs.map(leg=>leg.code).join(' / ')+' · '+fresh.moves[0].reg},...(log||[])].slice(0,30);
    try{persist435(S);}
    catch(error){
      if(old)S.dispatch5=old;else delete S.dispatch5;
      if(log)S.occLog=log;else delete S.occLog;
      return 'The cover could not be saved. Both flights kept their previous assignments.';
    }
    FLC.clear();
    return '';
  }

  function update({reg,kind,start,station,special=false}){
    if(!canSave())return 'The maintenance booking could not be saved.';
    const f=lookup(reg);
    if(!f)return 'Aircraft unavailable.';
    const previous=f.mx10;
    if(special&&previous&&!previous.special)return 'Cancel or complete the existing check booking first.';
    const plan=kind?quote(reg,kind,start,station,now(),special):null;
    if(plan?.error)return plan.error;
    if(plan?.affected.length)return 'Resolve the flight conflicts before booking.';
    if(!plan&&!previous)return 'No maintenance booking to cancel.';
    if(plan){
      const {stations,affected,segments,total,staffing,...reservation}=plan;
      f.mx10={...reservation,queueMechanic:!!staffing,occ:true,status:'scheduled'};
    } else delete f.mx10;
    const queued=f.mxQueue440;
    if(queued?.kind!=='R')delete f.mxQueue440;
    try{persist435(S);}
    catch(error){
      if(previous)f.mx10=previous;
      else delete f.mx10;
      if(queued)f.mxQueue440=queued;
      return 'The maintenance booking could not be saved.';
    }
    FLC.clear();
    return '';
  }

  function fleet(includeLocations,n=now()){
    return S.fleet.map(f=>{
      const type=TY[f.code],active=f.mx?.until>n?f.mx:null,booking=f.mx10;
      const pending=booking&&{
        ...booking,reg:f.reg,end:booking.end||booking.start+chkDur(type,booking.kind),
        segments:segments({...booking,origin:booking.origin||S.base,end:booking.end||booking.start+chkDur(type,booking.kind)})
      };
      const underway=active?.ferryPlan?{...active.ferryPlan,segments:segments(active.ferryPlan),status:active.phase}:null;
      const airport=includeLocations?(underway?.status==='check'?underway.station:f.mxQueue440?.station||active?.station||active?.sharedMechanic?.station||baseFor(f,n)||''):'';
      return {reg:f.reg,model:type[1],code:f.code,airport,
        a:f.aFH,c:f.cFH,active:!!active,waiting:!!f.mxQueue440,waitReason:f.mxQueue440?.waitReason,bay:active?.hangarBay,waitMinutes:active?.hangarBay&&Number.isFinite(active.queuedAt)?Math.max(0,Math.floor((active.from-active.queuedAt)/MIN)):0,release:active?.until,booking:underway||pending};
    });
  }

  function tick(n){
    if(!canTick())return false;
    let changed=false;
    for(const f of S.fleet){
      const type=TY[f.code],pending=f.mx10;
      if(pending?.occ&&pending.ferry&&pending.status==='scheduled'&&pending.start<=n){
        const inbound=maintenance10.departures(f,pending.start-4*HRMS,pending.start+MIN).some(row=>{
          const timing=flLeg(f,row.id);
          return (timing?.atd??row.dep)<pending.start&&(timing?.ata??row.arr)>pending.start;
        });
        const reason=n-pending.start>30*MIN?'Ferry departure window passed while the airline was offline.':
          !windowReady(f,n)||(!pending.special&&(inbound||baseFor(f,pending.start)!==pending.origin))?'Aircraft is unavailable at the origin.':
          weatherOps439.airportWeather(pending.origin,n).restricted||weatherOps439.airportWeather(pending.station,n).restricted?'Weather is restricting ferry operations.':
          pending.special&&!grounding442.permitValid(f,pending.station,n)?'The special ferry permit is no longer valid.':
          !pending.special&&mxRisk(f,type).ground?'Aircraft is grounded.':
          conflicts(f,pending.start,pending.end).some(row=>!pending.special||!row.id)?'The aircraft has conflicting flights.':
          S.cash<pending.checkCost+pending.ferryCost?'Insufficient cash for the ferry and check.':'';
        if(reason){
          f.mx10={...pending,status:'review',reason};
          log(f.reg+' maintenance ferry needs review · '+reason);
        }else{
          LG('Maintenance ferries').cash-=pending.ferryCost;
          f.mx={kind:pending.kind,from:pending.start,until:pending.end,planned:true,ferryPlan:pending,phase:'outbound'};
          delete f.mx10;
          if(pending.special)f.grounding442.permit.state='used';
          log(f.reg+' departed on maintenance ferry '+pending.origin+' → '+pending.station);
        }
        changed=true;
      }
      const active=f.mx,plan=active?.ferryPlan;
      if(!plan||active.phase==='complete')continue;
      if(active.phase==='outbound'&&n>=plan.arrive){
        f.fh=(f.fh||0)+(plan.arrive-plan.start)/HRMS;f.cyc=(f.cyc||0)+1;
        beginCheck(f,type,plan.kind,plan.arrive,f.mp?0:1);
        Object.assign(active,{phase:'check',cost:f.mx.cost});
        f.mx=active;
        if(plan.special)f.occPosition={at:plan.arrive,airport:plan.station};
        changed=true;
      }
      if(active.phase==='check'&&n>=plan.release){
        active.phase=plan.special?'complete':'return';
        log(f.reg+' released from maintenance at '+plan.station+(plan.special?'':' · returning to '+plan.origin));
        changed=true;
      }
      if(active.phase==='return'&&n>=plan.end){
        f.fh=(f.fh||0)+(plan.end-plan.release)/HRMS;f.cyc=(f.cyc||0)+1;
        f.aFH-=(plan.end-plan.release)/HRMS;f.cFH-=(plan.end-plan.release)/HRMS;
        active.phase='complete';
        log(f.reg+' returned to '+plan.origin+' and is available');
        changed=true;
      }
    }
    if(changed)FLC.clear();
    return changed;
  }

  const hasConflict=(f,p)=>conflicts(f,p.start,p.end).length>0;
  return {quote,update,fleet,tick,recommend,hasConflict,alternateWindows,coverPlan,confirmCover,specialSites};
})();
