const renewal12=(()=>{
  'use strict';
  const active=()=>S.renewal12;
  const compatible=f=>!!f&&!!TY[f.code]&&!isCg(TY[f.code]);
  const onRoutes=reg=>S.routes.filter(r=>r.reg===reg);
  const unassigned=reg=>!reg||!onRoutes(reg).length&&!(S.pre||[]).some(r=>r.reg===reg);
  const cabins=f=>f.cfg||cDef(TY[f.code],f.seats||TY[f.code][3]);
  const inGame=()=>NETOK&&SK&&!LOCKED&&!RLD&&!cloudSaving435&&(+localStorage.getItem(SK+'_t')||0)===SAVT;
  const types=['Y','PY','J','F'];
  const text=r=>r.o+' → '+r.d;

  function replacements(){
    const ready=S.fleet.filter(f=>compatible(f)&&unassigned(f.reg)&&!f.acmi&&!f.chr)
      .map(f=>({id:'fleet:'+f.reg,aircraft:f}));
    const ordered=S.orders.flatMap((o,index)=>{
      const t=TY[o.code];
      if(o.n!==1||!t||isCg(t)||!unassigned(o.reg))return [];
      const cfg=o.cfg||o.l?.cfg;
      const f={reg:o.reg,code:o.code,cfg,seats:cfg?cTot(cfg):o.l?.seats};
      return [{id:'order:'+index,aircraft:f,order:o}];
    });
    return ready.concat(ordered);
  }

  function scheduleOf(g,code){
    return {code,b:g.b,turn:g.turn,cyc:g.cyc,...(g.rb?{rb:g.rb}:{})};
  }
  function published(r,t,g){
    const plan=r?.renewal12Timing;
    if(!g||!plan||plan.code!==t[0]||r.via)return g;
    return {...g,b:plan.b,rb:plan.rb,turn:plan.turn,cyc:plan.cyc,pad:plan.b-(g.ab||g.b)};
  }
  function checkRoute(r,from,to){
    const t0=TY[from.code],t1=TY[to.code],old=geom(r,t0);
    const route={...r,reg:to.reg,renewal12Timing:undefined};
    const next=geom(route,t1);
    if(r.via||!old||!next)return {error:'Only nonstop passenger routes are supported.'};
    if(next.d*1.05>t1[9])return {error:'The replacement lacks range for this route.'};
    if(!lim(t1,r.o)||!lim(t1,r.d))return {error:'A runway is too short for the replacement.'};
    if(next.b>old.b||(next.rb||next.b)>(old.rb||old.b)||next.turn>old.turn)
      return {error:'The replacement needs more block or turnaround time than the current timetable allows.'};
    const a=cabins(from),b=cabins(to);
    if(types.some(k=>(b[k]||0)<(a[k]||0)))return {error:'The replacement has fewer seats in at least one booked cabin.'};
    const seats0=from.seats||cTot(a),seats1=to.seats||cTot(b);
    const payload=airport=>seatsAt(t1,airport,next.d,seats1);
    if([r.o,r.d].some(airport=>payload(airport)<seatsAt(t0,airport,old.d,seats0)))
      return {error:'Runway or payload limits reduce available seats on this route.'};
    return {timing:scheduleOf(old,to.code),seats0,seats1,block:old.b};
  }

  function crewWarning(from,to,rows,at){
    const crew=S.crew;
    if(!crew?.n)return '';
    const t0=TY[from.code],t1=TY[to.code],need=crNeed();
    for(const row of rows){
      if(row.error)continue;
      const hours=2*row.r.rt*PLD(row.r)*30/7*row.block/60;
      need[crGrp(t0)]-=hours*crPil(t0,row.block);
      need[crCg(t0)]-=hours*crCab(t0,from);
      need[crGrp(t1)]+=hours*crPil(t1,row.block);
      need[crCg(t1)]+=hours*crCab(t1,to);
    }
    for(const k of [crGrp(t1),crCg(t1)]){
      const count=(crew.n[k]||0)+(crew.q||[]).filter(q=>q.k===k&&q.due<=at).reduce((sum,q)=>sum+q.n,0);
      if(need[k]>1.3*count*crCap(k)+.001)return 'The replacement needs more '+CRK[k][1]+' before handover.';
    }
    return '';
  }
  function validate(from,to,at){
    if(!compatible(from)||!compatible(to)||from===to||from.reg===to.reg)return {error:'Choose two different passenger aircraft.'};
    const routes=onRoutes(from.reg);
    if(!routes.length)return {error:'The outgoing aircraft has no routes.'};
    if(!unassigned(to.reg)||to.acmi||to.chr)return {error:'The replacement must be free of routes and contracts.'};
    const rows=routes.map(r=>({r,...checkRoute(r,from,to)}));
    const error=rows.find(x=>x.error)?.error||'';
    return {rows,error,crew:error?'':crewWarning(from,to,rows,at)};
  }

  function quote(reg,id,start,n){
    if(!Number.isFinite(start)||start<n+15*MIN||start>n+90*DAY)return {error:'Choose a UTC start 15 minutes to 90 days ahead.'};
    const from=S.fleet.find(f=>f.reg===reg);
    const entry=replacements().find(x=>x.id===id);
    if(!entry)return {error:'Choose an unassigned aircraft or a single-aircraft delivery.'};
    const result=validate(from,entry.aircraft,start);
    const token=[reg,id,entry.aircraft.code,entry.aircraft.reg,entry.order?.fs,entry.order?.bal,start,
      result.rows?.map(x=>[x.r.id,x.timing,x.seats0,x.seats1])].join('|')+JSON.stringify(result.rows?.map(x=>x.timing));
    return {...result,entry,from,token};
  }

  function schedule(reg,id,start,token,n){
    if(!inGame()||active())return 'A handover is already scheduled, or the save is unavailable.';
    const result=quote(reg,id,start,n);
    if(result.error)return result.error;
    if(result.token!==token)return 'The aircraft or schedule changed. Review it again.';
    const {order,aircraft}=result.entry,original=order?.reg;
    const to=aircraft.reg||(order&&genReg(order.cc||homeCC()));
    if(!to)return 'The replacement needs a registration.';
    if(order&&!order.reg)order.reg=to;
    S.renewal12={from:reg,to,code:aircraft.code,start,routes:result.rows.map(x=>x.r.id),status:'Scheduled'};
    try{persist435(S);}catch(error){
      delete S.renewal12;
      if(order)order.reg=original;
      return 'The handover could not be saved.';
    }
    return '';
  }
  function cancel(){
    const plan=active();
    if(!plan||!inGame())return 'The handover is unavailable.';
    delete S.renewal12;
    try{persist435(S);}catch(error){S.renewal12=plan;return 'The handover could not be cancelled.';}
    return '';
  }

  function onRotation(from,r,n){
    const g=geom(r,TY[from.code]),current=dayIdx(n);
    if(!g)return false;
    const done=id=>!!(S.ran?.[id]||S.early?.[id]);
    const stopped=id=>S.cxl?.[id]||dvCx(id)||S.rbq?.some(q=>q.id===id&&!q.mc&&!q.pr9);
    let lastStarts=-Infinity,lastReturn=-Infinity;
    for(let day=current-2;day<=current;day++)for(let k=0;k<nD(r,day);k++){
      const dep=dayStart(day)+rdp(r,g,k,day)*MIN;
      if(dep>n||dep<r.created)continue;
      const prefix=r.id+':'+day+':'+k,out=prefix+':0',back=prefix+':1';
      const timing=flLeg(from,out);
      if(stopped(out)||(!done(out)&&(timing?.atd??dep)>n))continue;
      if(!done(out)&&n>dep+g.cyc*MIN+12*HRMS)continue;
      lastStarts=Math.max(lastStarts,dep);
      if(done(back)&&!stopped(back)&&(!S.dvs?.[back]?.alt||S.dvs[back].alt===r.o))
        lastReturn=Math.max(lastReturn,dep);
    }
    return lastStarts>lastReturn;
  }
  function outstanding(routes,n){
    const ids=new Set(routes.map(x=>String(x.id)));
    const relevant=id=>ids.has(String(id).split(':')[0]);
    return Object.values(S.dispatch5||{}).some(p=>relevant(p.id)&&p.dep>=n-DAY&&!S.ran?.[p.id])||
      Object.values(S.pr9||{}).some(p=>!p.pending&&(relevant(p.out)||relevant(p.in)));
  }
  function wait(plan,status){
    if(plan.status===status)return false;
    plan.status=status;
    return true;
  }
  function tick(n){
    const plan=active();
    if(!plan||plan.start>n||!inGame())return false;
    const from=S.fleet.find(f=>f.reg===plan.from),to=S.fleet.find(f=>f.reg===plan.to);
    if(!from)return wait(plan,'Review needed · outgoing aircraft is no longer in the fleet.');
    if(!to)return wait(plan,S.orders.some(o=>o.reg===plan.to)?'Waiting for the replacement to arrive.':'Review needed · replacement aircraft is unavailable.');
    if(to.code!==plan.code)return wait(plan,'Review needed · replacement model changed.');
    const result=validate(from,to,n);
    if(result.error||result.crew)return wait(plan,'Review needed · '+(result.error||result.crew));
    const routes=result.rows.map(x=>x.r);
    if(routes.length!==plan.routes.length||routes.some(r=>!plan.routes.includes(r.id)))
      return wait(plan,'Review needed · routes assigned to the outgoing aircraft changed.');
    const fromState=status(from),toState=status(to);
    if(to.mx?.until>n||to.lastArr>n||mxRisk(to,TY[to.code]).ground||toState.air||/divert|inspect|crew rest/i.test(toState.txt||''))
      return wait(plan,'Waiting for the replacement to be available.');
    if(fromState.air||/divert|inspect|crew rest/i.test(fromState.txt||'')||routes.some(r=>onRotation(from,r,n)))
      return wait(plan,'Waiting for the outgoing aircraft to finish its rotation.');
    if(outstanding(routes,n)||Object.values(S.dispatch5||{}).some(p=>p.kind==='swap'&&p.reg===to.reg&&!S.ran?.[p.id]))
      return wait(plan,'Waiting for a confirmed Operations decision to finish.');
    const previous=routes.map(r=>[r,r.reg,r.renewal12Timing]),history=S.renewal12Log;
    for(const {r,timing} of result.rows){
      r.reg=to.reg;
      r.renewal12Timing=timing;
    }
    delete S.renewal12;
    S.renewal12Log=[{from:from.reg,to:to.reg,at:n,routes:routes.map(text)},...(history||[])].slice(0,8);
    try{persist435(S);}catch(error){
      for(const [r,reg,timing] of previous){r.reg=reg;if(timing)r.renewal12Timing=timing;else delete r.renewal12Timing;}
      S.renewal12=plan;
      if(history)S.renewal12Log=history;else delete S.renewal12Log;
      return wait(plan,'Review needed · the handover could not be saved.');
    }
    FLC.clear();BKLC.set=null;CXC=null;PLC.t=0;crDirty();
    for(const r of routes)delete BKC[r.id];
    log('Fleet handover complete · '+from.reg+' → '+to.reg);
    return true;
  }
  return {active,replacements,published,quote,schedule,cancel,tick,onRotation,text};
})();
