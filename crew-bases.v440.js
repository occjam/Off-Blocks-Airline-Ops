const crewBases440=(()=>{
  'use strict';
  const desktop=matchMedia('(min-width: 961px) and (min-height: 551px) and (pointer: fine)');
  const tomorrow=at=>dayStart(dayIdx(at)+1);
  const config=()=>S.crewBases440;
  const active=at=>desktop.matches&&!!config()&&at>=config().starts;
  const groupHeads=(key,at,staff)=>staff.n[key]+staff.q
    .filter(batch=>batch.k===key&&batch.due<=at).reduce((sum,batch)=>sum+batch.n,0);

  function roster(key,at,staff=crState(),qualified=groupHeads(key,at,staff),data=config()){
    const counts=Object.fromEntries([...new Set([S.base,...S.hubs])].map(base=>[base,0]));
    counts[S.base]=qualified;
    for(const move of data?.moves||[]){
      const from=Object.hasOwn(counts,move.from)?move.from:S.base;
      const to=Object.hasOwn(counts,move.to)?move.to:S.base;
      if(move.key!==key||move.at>at||from===to)continue;
      const count=Math.min(counts[from],move.count);
      counts[from]-=count;
      counts[to]+=count;
    }
    return counts;
  }

  function preview({key,from,to,count},at=now()){
    if(!Object.hasOwn(CRK,key)||from===to||!S.hubs.includes(from)||!S.hubs.includes(to)||
      !Number.isSafeInteger(count)||count<1)return {error:'Choose a crew role, two different bases and a positive whole number.'};
    const effective=tomorrow(at),staff=crState();
    const available=roster(key,effective,staff,staff.n[key])[from];
    if(count>available)return {error:'Only '+available+' qualified crew are available to transfer from '+from+'.'};
    const previous=config(),next=previous||{starts:effective,moves:[],outbound:{}};
    return {plan:{...next,moves:[...next.moves,{key,from,to,count,at:effective}]}};
  }

  function transfer(input,at=now()){
    if(!desktop.matches||LOCKED||RLD||!SK||!NETOK||saveProblem437||cloudSaving435||
      (+localStorage.getItem(SK+'_t')||0)!==SAVT)return 'The crew transfer could not be saved.';
    const previous=config(),{error,plan}=preview(input,at);
    if(error)return error;
    S.crewBases440=plan;
    try{persist435(S);}
    catch(error){
      if(previous)S.crewBases440=previous;else delete S.crewBases440;
      return 'The crew transfer could not be saved.';
    }
    return '';
  }

  function legFor(r,f,geometry,day,slot,dir,outbound,timeline,fleet){
    const id=r.id+':'+day+':'+slot+':'+dir,plan=S.dispatch5?.[id];
    const dep=outbound+dir*(geometry.b+geometry.turn)*MIN;
    const aircraft=fleet.get(plan?.reg)||f;
    const t=TY[aircraft.code],g=aircraft===f?geometry:geom(r,t)||geometry;
    const arr=dep+((dir&&g.rb)||g.b)*MIN;
    const maintenance=!plan&&!S.cxl?.[id]&&maintenanceConflict(f,dep);
    const cover=!maintenance||S.early?.[id]?null:
      maintenanceCover({r,f,t:TY[f.code],g:geometry,id,dir,dep,arr});
    const chain=timeline?.[id];
    const at=cover?.at??chain?.atd??dep+(plan?.delay||0)*MIN;
    const end=Math.max(at+((dir&&g.rb)||g.b)*MIN,cover?.eta??chain?.ata??plan?.end??0);
    const flying=cover?.f||aircraft,model=TY[flying.code];
    return {id,dep,at,end,code:ownFlightNo(r,slot,dir),route:dir?r.d+' → '+r.o:r.o+' → '+r.d,
      contract:!!(plan?.kind==='lease'||cover?.wl||flying.acmi||flying.chr),
      held:!!(chain?.airportPaused||chain?.maintenanceWaiting||maintenance&&!cover),
      blocked:!!(S.cxl?.[id]||dvCx(id)),family:crGrp(model),
      pilots:crPil(model,(dir&&g.rb)||g.b),cabin:crCab(model,flying)};
  }

  function turns(first,last,data,base){
    const rows=[],fleet=new Map(S.fleet.map(f=>[f.reg,f])),timelines=new Map();
    for(const r of S.routes){
      if(base&&r.o!==base)continue;
      const f=fleet.get(r.reg);
      const geometry=f&&geom(r,TY[f.code]);
      if(!geometry)continue;
      for(let day=first;day<=last;day++){
        const slots=nD(r,day),key=f.reg+'|'+day;
        for(let slot=0;slot<slots;slot++){
          const dep=dayStart(day)+rdp(r,geometry,slot,day)*MIN;
          if(dep<r.created||dep-45*MIN<data.starts)continue;
          if(!timelines.has(key)){
            let timeline;
            try{timeline=flChain(f,day)}catch(error){}
            timelines.set(key,timeline);
          }
          const timeline=timelines.get(key);
          const out=legFor(r,f,geometry,day,slot,0,dep,timeline,fleet);
          const back=legFor(r,f,geometry,day,slot,1,dep,timeline,fleet);
          rows.push({out,back,base:r.o,start:out.at-45*MIN,end:Math.max(back.end,out.end+(geometry.turn+(geometry.rb||geometry.b))*MIN)+30*MIN});
        }
      }
    }
    return rows.sort((a,b)=>a.start-b.start||a.out.id.localeCompare(b.out.id));
  }

  function returnRisk(back,assignment){
    if(assignment.reason)return 'Return at risk · outbound awaiting crew';
    if(!assignment.landed)return 'Return at risk · outbound unavailable';
    if(!back.contract&&!assignment.legacy&&(assignment.contract||back.family!==assignment.family||
      back.pilots>assignment.pilots||back.cabin>assignment.cabin))return 'Return at risk · requires a qualified replacement crew';
    return '';
  }

  function assignments(rows,data,staff=crState()){
    const result=new Map(),reserved=new Map();
    for(const turn of rows){
      const {out,back,base,start,end}=turn;
      const old=data.outbound?.[out.id];
      const family=old?.family||out.family;
      const shared=!back.contract&&back.family===family;
      const required={pilots:old?.pilots??Math.max(out.pilots,shared?back.pilots:0),cabin:old?.cabin??Math.max(out.cabin,shared?back.cabin:0)};
      const key=base+'|'+family,active=(reserved.get(key)||[]).filter(shift=>shift.end>start);
      reserved.set(key,active);
      let pilotGap=0,cabinGap=0;
      if(!old&&!out.contract&&!out.blocked&&!out.held){
        const short=(role,pool)=>Math.max(0,required[role]+active.reduce((sum,item)=>sum+item[role],0)-
          (roster(pool,start,staff,groupHeads(pool,start,staff),data)[base]||0));
        pilotGap=short('pilots',family);
        cabinGap=short('cabin','C_'+family);
      }
      const gap=[pilotGap?pilotGap+' pilot'+(pilotGap===1?'':'s'):'',cabinGap?cabinGap+' cabin crew':''].filter(Boolean).join(' and ');
      const outReason=old?.reason||(!old&&gap?'Awaiting crew · '+gap+' short at '+base:'');
      const outAvailable=old?old.landed:!outReason&&!out.blocked&&!out.held;
      const contract=old?.contract??out.contract;
      if(outAvailable&&!contract&&!old?.legacy)active.push({...required,end:Math.max(end,old?.end||0)});
      const detail={base,family,...required,end};
      const returnReason=returnRisk(back,{...detail,landed:outAvailable,contract,legacy:old?.legacy,reason:outReason});
      result.set(out.id,{...detail,leg:out,reason:outReason,contract,held:out.held||out.blocked});
      result.set(back.id,{...detail,leg:back,reason:returnReason,contract:back.contract,held:back.held||back.blocked});
    }
    return result;
  }

  function forecast(n=now(),data=config()){
    if(!desktop.matches||!data)return new Map();
    const day=dayIdx(n);
    return assignments(turns(day-3,day+1,data),data);
  }

  function decision(L,aircraft,geometry,contract){
    if(!desktop.matches||!config()||L.r.created==null)return null;
    const id=L.id.slice(0,-1)+'0',data=config(),t=TY[aircraft.code];
    const required={contract:!!(contract||aircraft.acmi||aircraft.chr),family:crGrp(t),
      pilots:crPil(t,(L.dir&&geometry.rb)||geometry.b),cabin:crCab(t,aircraft)};
    const outbound=data.outbound?.[id];
    // The settled outbound already holds the crew assignment for the paired return.
    if(L.dir&&outbound)return {contract:required.contract,reason:returnRisk(required,outbound)};
    const day=Number(L.id.split(':')[1]),schedule=turns(day-3,day+1,data,L.r.o);
    const turn=schedule.find(row=>row.out.id===id);
    if(!turn)return null;
    Object.assign(L.dir?turn.back:turn.out,required);
    const selected=assignments(schedule,data).get(L.id);
    if(L.dir&&!selected.reason){
      return {...selected,reason:'Return at risk · outbound has not landed'};
    }
    return selected;
  }

  function record(L,allocation,landed,arr){
    const data=config();
    if(!data||L.dir)return;
    if(!allocation&&(L.dep-45*MIN<data.starts||desktop.matches))return;
    const outbound=data.outbound||={};
    if(allocation){
      const {family,pilots,cabin,contract,reason,end}=allocation;
      outbound[L.id]={family,pilots,cabin,contract,reason,landed,end:Math.max(end,arr||0)};
    }else outbound[L.id]={legacy:true,landed,end:arr};
    const oldest=dayIdx(now())-16;
    for(const id of Object.keys(outbound))if(Number(id.split(':')[1])<oldest)delete outbound[id];
  }

  function recordUnserved(L){
    const data=config();
    if(L.dir||!data||L.dep-45*MIN<data.starts||data.outbound?.[L.id])return;
    (data.outbound||={})[L.id]={landed:false};
  }

  return {active,tomorrow,roster,preview,transfer,forecast,decision,record,recordUnserved};
})();
