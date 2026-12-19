const recovery9=(()=>{
  'use strict';
  const choices=['hold','standard','today','tomorrow'];
  const maxHold=60;
  const paths=l=>[l.dir?l.r.d:l.r.o,l.dir?l.r.o:l.r.d];
  const planFor=id=>S.pr9?.[id];
  const diverted=(id,dest)=>S.dvs?.[id]?.alt&&S.dvs[id].alt!==dest;
  const isUnavailable=l=>!l||l.cx||S.cxl?.[l.id]||S.ran?.[l.id]||dvCx(l.id)||diverted(l.id,paths(l)[1])||
    (l.f.mx?.until>l.dep&&(!l.f.mx.planned||l.f.mx.from<=l.dep));
  const ownPax=e=>Math.max(0,Math.floor((e.cxp||0)-(e.cxs?(e.cxs.si+e.cxs.so+e.cxs.ai+e.cxs.ao)*(e.cxs.k||0):0)));
  const minutes=n=>Math.ceil(n/MIN);
  const canManage=()=>NETOK&&SK&&!LOCKED&&!RLD&&!cloudSaving435&&tab==='opm';

  function findLeg(id,at){
    const [rid,day]=String(id).split(':');
    const route=S.routes.find(r=>String(r.id)===rid&&!r.via);
    if(!route||!Number.isInteger(+day))return null;
    const leg=rbFl(route,dayStart(+day),dayStart(+day+2)).find(l=>l.id===id&&!isCg(l.t));
    return leg?{...leg,arr:leg.dep+(leg.dir?(leg.g.rb||leg.g.b):leg.g.b)*MIN}:null;
  }
  function incidents(at){
    if(!canManage()||S.routes.length<2)return [];
    const feed=NM().feed??1;
    if(feed<=0)return [];
    const pairs=cxCalc(null)?.recovery||[];
    const roster=new Map(),look=id=>{
      if(!roster.has(id))roster.set(id,findLeg(id,at));
      return roster.get(id);
    };
    const rows=new Map();
    for(const pair of pairs){
      if(pair.dep<at+10*MIN||pair.dep>at+DAY||rows.get(pair.out)?.pax>=Math.round(pair.pax*feed))continue;
      const inbound=look(pair.in),onward=look(pair.out);
      if(isUnavailable(inbound)||isUnavailable(onward)||inbound.f===onward.f||planFor(pair.out)||S.dispatch5?.[pair.out])continue;
      const inTime=flLeg(inbound.f,inbound.id),outTime=flLeg(onward.f,onward.id);
      const actualDep=outTime?.atd??onward.dep;
      const arrival=inTime?.ata??inbound.arr;
      if(actualDep<=at+10*MIN||arrival+CXMCT*MIN<=actualDep)continue;
      if(arrival<=at)continue;
      const hold=Math.ceil(minutes(arrival+CXMCT*MIN-actualDep)/5)*5;
      const pax=Math.round(pair.pax*feed);
      if(!pax)continue;
      const [from,hub]=paths(inbound),[,dest]=paths(onward);
      const canHold=hold<=maxHold;
      rows.set(onward.id,{in:inbound.id,out:onward.id,inDep:inbound.dep,dep:onward.dep,tail:onward.f.reg,from,hub,dest,
        arrival,actualDep,hold,pax,canHold,holdCost:hold*40*ECO(),code:fltNo(S.name,onward.r.id,onward.dir+2*Number(onward.id.split(':')[2]))});
    }
    return [...rows.values()].sort((a,b)=>a.dep-b.dep||b.pax-a.pax).slice(0,30);
  }
  function eligibility(action,ready,dep){
    const start=Math.max(ready,dep+MIN,action==='tomorrow'?dayStart(dayIdx(dep)+1):0);
    const end=Math.min(dep+RBW+1,action==='today'?dayStart(dayIdx(dep)+1):action==='tomorrow'?dayStart(dayIdx(dep)+2):Infinity);
    return {start,end};
  }
  function alternatives(incident,action,at){
    const {start,end}=eligibility(action,incident.arrival+CXMCT*MIN,incident.dep);
    if(start>=end)return [];
    const out=[];
    for(const r of S.routes){
      if(r.via||!(r.o===incident.hub&&r.d===incident.dest||r.d===incident.hub&&r.o===incident.dest))continue;
      for(const l of rbFl(r,start,Math.min(incident.dep+RBW,end))){
        if(l.dep>=end||l.dep<=at||l.id===incident.out||isCg(l.t)||isUnavailable(l)||paths(l)[0]!==incident.hub)continue;
        const e=econ(r,l.f,l.t,l.dir,.5,l.dep);
        const seats=Math.max(0,Math.floor(e.seats-e.pax));
        if(seats>0)out.push({id:l.id,dep:l.dep,seats});
      }
    }
    return out.sort((a,b)=>a.dep-b.dep).slice(0,12);
  }
  function fingerprint(row){
    return [row.in,row.out,row.inDep,row.dep,row.tail,row.pax,row.hold,row.canHold].join('|');
  }
  function setPlan(id,expected,action,at){
    if(!canManage()||!choices.includes(action))return 'This recovery decision is unavailable.';
    const row=incidents(at).find(x=>x.out===id);
    if(!row||fingerprint(row)!==expected)return 'The forecast changed. Refresh before confirming.';
    if(action==='hold'&&!row.canHold)return 'The required hold exceeds 60 minutes.';
    if(['today','tomorrow'].includes(action)&&!alternatives(row,action,at).length)return 'No later service in that window has estimated spare seats.';
    const previous=S.pr9;
    try{
      if((+localStorage.getItem(SK+'_t')||0)!==SAVT)return 'A newer save exists. Reload before confirming.';
      S.pr9={...previous,[id]:{...row,action}};
      persist435(S);
    }catch(error){
      if(previous)S.pr9=previous;else delete S.pr9;
      return 'The decision could not be saved.';
    }
    FLC.clear();
    return '';
  }
  function cancel(id,at){
    const p=planFor(id);
    if(!canManage()||!p||p.pending||p.dep<at+10*MIN)return 'This plan is closed for changes.';
    const previous=S.pr9;
    try{
      if((+localStorage.getItem(SK+'_t')||0)!==SAVT)return 'A newer save exists. Reload before changing the plan.';
      S.pr9={...previous};
      delete S.pr9[id];
      persist435(S);
    }catch(error){S.pr9=previous;return 'The decision could not be removed.';}
    FLC.clear();
    return '';
  }
  function holdFor(id,tail,dep){
    const p=planFor(id);
    return p?.action==='hold'&&p.tail===tail&&p.dep===dep&&!p.pending&&!S.dispatch5?.[id]?p.hold:0;
  }
  function finish(p,status,extra={}){
    const row={out:p.out,code:p.code,hub:p.hub,dest:p.dest,action:p.action,status,carried:0,queued:0,boarded:0,lost:0,...extra};
    (S.pr9Log??=[]).unshift(row);
    S.pr9Log.length=Math.min(30,S.pr9Log.length);
    delete S.pr9[p.out];
    return row;
  }
  function queue(p,arrival){
    const {count,rpp}=p.pending;
    const {start,end}=eligibility(p.action,arrival+CXMCT*MIN,p.dep);
    if(start>=end){finish(p,'No eligible rebooking window',{lost:count});return;}
    const id=p.out+':connection';
    (S.rbq??=[]).push({id,key:p.hub<p.dest?p.hub+'|'+p.dest:p.dest+'|'+p.hub,from:p.hub,to:p.dest,pax:count,p0:count,rpp,
      t:p.dep,notBefore:start,until:end,why:'Passenger Recovery',adv:1,pr9:p.out,r:p.hub+'-'+p.dest});
    rbS().pax+=count;
    finish(p,'Waiting for seats',{queued:count,cost:p.pending.cost});
    log(p.code+' · '+count+' passengers queued for recovery');
  }
  function onFlight(L,e,arr,departure,diversion,covered){
    const plans=S.pr9;
    if(!plans||e.cgT!=null)return;
    for(const p of Object.values(plans)){
      if(p.in!==L.id||p.inDep!==L.dep||p.hub!==paths(L)[1]||e.rtb||diversion)continue;
      p.inResult={arr,pax:Math.min(p.pax,ownPax(e))};
      if(p.pending){p.pending.count=Math.min(p.pending.count,p.inResult.pax);
        if(p.pending.count)queue(p,arr);
        else finish(p,'No transfer passengers on the inbound');}
    }
    const p=planFor(L.id);
    if(!p||p.pending||p.dep!==L.dep||e.rtb||diversion)return;
    const addedHold=covered?0:holdFor(L.id,p.tail,L.dep);
    const cost=addedHold*40*ECO();
    e.cost+=cost;
    const count=Math.min(p.pax,p.inResult?.pax??p.pax,ownPax(e),Math.floor(e.pax));
    if(count<=0){finish(p,'No confirmed transfer passengers',{cost});return;}
    if(p.inResult&&p.inResult.arr+CXMCT*MIN<=departure){
      finish(p,'Connection kept',{carried:count,cost});
      return;
    }
    const rpp=e.pax>0?e.rev/e.pax:0;
    e.pax-=count;
    e.rev-=count*rpp;
    p.pending={count,rpp,cost};
    if(p.inResult)queue(p,p.inResult.arr);
  }
  function boarded(entry,n){
    const result=S.pr9Log?.find(row=>row.out===entry.pr9);
    if(result){result.boarded+=n;if(entry.pax<=0)result.status='Rebooked';}
  }
  function fill(L,e,departure,diversion){
    if(!S.rbq?.length||L.r.via||diversion||e.cgT!=null||e.rtb)return;
    const [from,to]=paths(L);
    for(const entry of S.rbq){
      if(!entry.pr9||entry.pr9===L.id||entry.pax<=0||entry.from!==from||entry.to!==to||!fits(entry,departure))continue;
      const seats=Math.max(0,Math.floor(e.seats-e.pax));
      const count=Math.min(seats,entry.pax);
      if(!count)continue;
      e.pax+=count;
      e.rev+=count*entry.rpp;
      entry.pax-=count;
      entry.re=(entry.re||0)+count;
      L.rbk=(L.rbk||0)+count;
      rbS().re=(rbS().re||0)+count;
      boarded(entry,count);
    }
  }
  function expired(entry){
    const result=S.pr9Log?.find(row=>row.out===entry.pr9);
    if(result&&entry.pax>0){result.lost+=entry.pax;result.status=result.boarded?'Partly rebooked':'No seats in selected window';}
  }
  function cancelled(L){
    if(!L)return;
    const p=planFor(L.id);
    if(p&&p.dep===L.dep)finish(p,'Original flight cancelled · standard rebooking');
  }
  function prune(n){
    for(const p of Object.values(S.pr9||{}))if(n>p.dep+RBW){
      finish(p,p.pending?'Inbound transfer unresolved':'Original flight did not settle under the plan',
        p.pending?{lost:p.pending.count,cost:p.pending.cost}:{});
    }
  }
  const fits=(entry,dep)=>!entry.pr9||(dep>=entry.notBefore&&dep<entry.until);
  return {incidents,alternatives,fingerprint,setPlan,cancel,holdFor,onFlight,fill,expired,cancelled,prune,fits,eligibility};
})();
