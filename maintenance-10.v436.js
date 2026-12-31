const maintenance10=(()=>{
  'use strict';
  function departures(f,start,end,routes=S.routes){
    const rows=[];
    for(const r of routes){
      if(r.reg!==f.reg)continue;
      const t=TY[f.code],g=geom(r,t);
      if(!g)continue;
      for(let d=dayIdx(start)-2;d<=dayIdx(end);d++)for(let k=0;k<nD(r,d);k++)for(let dir=0;dir<2;dir++){
        const dep=dayStart(d)+(rdp(r,g,k,d)+dir*(g.b+g.turn))*MIN;
        const arr=dep+(dir?(g.rb||g.b):g.b)*MIN;
        const id=r.id+':'+d+':'+k+':'+dir;
        if(dep<r.created||dep>=end||arr<=start||S.cxl?.[id]||S.early?.[id]||S.ran?.[id]||dvCx(id))continue;
        rows.push({r,f,t,g,id,dep,arr,dir});
      }
    }
    return rows.sort((a,b)=>a.dep-b.dep);
  }
  function quote(f,kind,start,n){
    if(!f||!['A','C'].includes(kind)||!Number.isFinite(start)||start<n+15*MIN||start>n+30*DAY)
      return {error:'Choose an A- or C-check and a start 15 minutes to 30 days ahead.'};
    const t=TY[f.code],end=start+chkDur(t,kind);
    if(f.mx?.until>start)return {error:'The aircraft is already booked into maintenance at that time.'};
    const affected=departures(f,start,end).map(row=>{
      const candidates=S.fleet.filter(x=>x!==f&&!x.acmi&&!x.chr&&!(x.mx10?.status==='scheduled'&&
        x.mx10.start<row.arr+HRMS&&x.mx10.start+chkDur(TY[x.code],x.mx10.kind)>row.dep));
      const spare=row.dep>=start?candidates.find(x=>mxSpare(row,x.reg)):null;
      return {...row,spare:spare?.reg||''};
    });
    return {kind,start,end,cost:f.mp?0:chkCost(t,kind),affected};
  }
  function update(f,kind,start,n){
    const p=kind?quote(f,kind,start,n):null;
    if(p?.error)return p.error;
    const previous=f?.mx10;
    if(!f||(!kind&&!previous))return 'No maintenance booking to cancel.';
    if(previous?.ferry)return 'Manage the maintenance ferry in desktop Operations.';
    const queued=f.mxQueue440;
    if(p)f.mx10={kind,start,status:'scheduled'};else delete f.mx10;
    if(queued?.kind!=='R')delete f.mxQueue440;
    try{persist435(S);}catch(error){
      if(previous)f.mx10=previous;else delete f.mx10;
      if(queued)f.mxQueue440=queued;
      return 'The maintenance booking could not be saved.';
    }
    FLC.clear();
    return '';
  }
  function tick(n){
    if(!NETOK||RLD||LOCKED||!SK||cloudSaving435||(+localStorage.getItem(SK+'_t')||0)!==SAVT)return false;
    let changed=false;
    for(const f of S.fleet){
      const p=f.mx10;
      if(p?.status!=='scheduled'||p.start>n)continue;
      if(p.ferry||f.mxQueue440||maintenanceQueue440.queuedCheck(p))continue;
      const t=TY[f.code],st=status(f);
      const inbound=departures(f,p.start-HRMS,p.start+MIN).some(row=>{
        const timing=flLeg(f,row.id);
        return (timing?.atd??row.dep)<p.start&&(timing?.ata??row.arr)>p.start;
      });
      const reason=st.air||inbound?'Aircraft was still airborne at the start time.':
        f.mx?.until>n||f.acmi||f.chr||/divert|inspect|crew rest|duty limit/i.test(st.txt||'')?'Aircraft was unavailable at the start time.':
        p.occ&&status(f,n,true).airport!==p.origin?'Aircraft is no longer at the planned station.':
        p.occ&&maintenanceOcc440.hasConflict(f,p)?'The aircraft has conflicting flights.':
        !f.mp&&S.cash<chkCost(t,p.kind)?'Insufficient cash for the check.':
        n-p.start>30*MIN?'Start window passed while the airline was offline.':'';
      if(reason){
        f.mx10={...p,status:'review',reason};
        log(f.reg+' scheduled '+p.kind+'-check needs review · '+reason);
      }else{
        const station=p.origin||status(f,n,true).airport;
        const multiplier=p.occ&&f.mp?0:1;
        if(!p.contract&&maintenanceQueue440.requiresBay(p.kind,station)){
          if(maintenanceQueue440.enqueue(f,p.kind,station,p.start,chkDur(t,p.kind)/MIN,'',0,false,{mechanic:false,multiplier}))changed=true;
          continue;
        }
        beginCheck(f,t,p.kind,n,multiplier);
        f.mx.station=station;
        f.mx.contract=!!p.contract;
        f.mx.planned=true;
        delete f.mx10;
        FLC.clear();
      }
      changed=true;
    }
    return changed;
  }
  return {quote,update,tick,departures};
})();
