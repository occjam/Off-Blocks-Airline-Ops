const timetable8=(()=>{
  'use strict';
  const fields=['dep','rt','days','dw','deps','sch'];
  const snapshot=r=>Object.fromEntries(fields.filter(k=>r[k]!==undefined).map(k=>[k,structuredClone(r[k])]));
  const date=(day)=>new Date(dayStart(day)).toISOString().slice(0,10);
  const label=r=>r.o+' → '+r.d;
  const active=r=>r.tt8&&!r.tt8.applied;
  const applies=(r,day)=>day>1000&&r.tt8;
  function at(r,day){
    if(!applies(r,day))return r;
    if(r.tt8.prior&&day<r.tt8.prior.day)return r.tt8.prior.old;
    if(day<r.tt8.day)return r.tt8.applied?r.tt8.old:r;
    return r.tt8.applied?r:r.tt8.next;
  }
  const earliest=n=>dayIdx(n+8*DAY);
  const locked=(r,n)=>active(r)&&dayStart(r.tt8.day)<=n+7*DAY;
  function overlap(a,b){return a.start<b.end&&b.start<a.end;}
  function rotation(r,f,from,to){
    const g=geom(r,TY[f.code]);
    if(!g)return [];
    const out=[];
    for(let d=from;d<=to;d++)for(let k=0;k<nD(r,d);k++){
      const start=dayStart(d)+rdp(r,g,k,d)*MIN;
      out.push({start,end:start+(g.b+g.turn+(g.rb||g.b)+g.turn)*MIN});
    }
    return out;
  }
  function proposal(r,day,dep,rt,n){
    if(!Number.isInteger(day)||day<earliest(n)||day>dayIdx(n)+60)return {error:'Choose an effective date 8–60 days ahead.'};
    if(!Number.isInteger(dep)||dep<0||dep>=1440||!Number.isInteger(rt)||rt<1||rt>6)return {error:'Choose a UTC time and 1–6 round trips.'};
    if(locked(r,n))return {error:'The new timetable is within the booking window.'};
    const f=S.fleet.find(x=>x.reg===r.reg);
    if(!f||r.via)return {error:'Choose an active nonstop route with an assigned aircraft.'};
    if(S.routes.some(x=>x!==r&&active(x)))return {error:'Finish or cancel the other scheduled timetable change first.'};
    const days=r.days?.length?r.days.slice():ALLD.filter(w=>opdW(r,w));
    const next={dep,rt,days,dw:days.length};
    const candidate={...r,...next,sch:undefined,deps:undefined,tt8:undefined};
    if(r.dep===dep&&r.rt===rt&&!r.sch&&!r.deps)return {error:'Change the departure time or frequency first.'};
    const g=geom(candidate,TY[f.code]),tri=trInfo(r.o,r.d);
    if(!g||dep+(rt-1)*g.cyc>=1440)return {error:'All outbound trips must start on the same UTC day.'};
    if(!trOk(r.o,r.d)||(Number.isFinite(tri.cap)&&trUsed(tri.key,r.id)+2*wkRT(candidate)>tri.cap))
      return {error:'Traffic rights do not cover that frequency.'};
    const conflict=slotCheck(candidate,TY[f.code],r.id)||acConflict(candidate,f,r.id);
    if(conflict)return {error:conflict};
    const prior={...r,tt8:undefined};
    const upcoming=rotation(candidate,f,day,day+7);
    if(rotation(prior,f,day-2,day-1).some(a=>upcoming.some(b=>overlap(a,b))))
      return {error:'A final rotation under the old timetable would overlap the new one.'};
    const offers=(schedule)=>{
      const opts=[];
      for(let w=0;w<7;w++)for(let k=0;k<nD(schedule,day+w);k++)opts.push((day+w)+':'+rdp(schedule,g,k,day+w));
      return opts;
    };
    const old=offers(prior),future=offers(candidate);
    const changed=old.filter(x=>!future.includes(x)).length;
    const arrivals=rotation(candidate,f,day,day+6).map(x=>x.end-g.turn*MIN);
    let connections=0;
    for(const other of S.routes){
      if(other===r||other.o!==r.o||other.d===r.d)continue;
      const plane=S.fleet.find(x=>x.reg===other.reg);
      if(!plane)continue;
      const outbound=rotation(other,plane,day,day+8);
      connections+=arrivals.reduce((sum,arr)=>sum+outbound.filter(x=>x.start-arr>=45*MIN&&x.start-arr<=180*MIN).length,0);
    }
    const slots=slotNeeds(candidate,TY[f.code]),cost=slotCost(slots);
    return {day,next,changed,future:future.length,connections,slots,cost};
  }
  function savePlan(r,day,dep,rt,n){
    const p=proposal(r,day,dep,rt,n);
    if(p.error)return p.error;
    if(S.cash<p.cost)return 'Insufficient cash for the additional slots.';
    const prev={plan:r.tt8,slots:S.slots,led:S.led,cash:S.cash};
    try{
      if(p.cost){S.slots=structuredClone(S.slots);S.led={...S.led};LG('Slots').cash-=p.cost;slotsGrant(p.slots);}
      const prior=prev.plan?.applied?{day:prev.plan.day,old:prev.plan.old,applied:true}:prev.plan?.prior;
      r.tt8={day:p.day,next:p.next,...(prior?{prior}:{})};
      persist435(S);
    }catch(error){
      if(prev.plan)r.tt8=prev.plan;else delete r.tt8;
      if(p.cost){LG('*').cash=prev.cash;S.slots=prev.slots;S.led=prev.led;}
      return 'The timetable change could not be saved.';
    }
    FLC.clear();BKLC.set=null;
    return '';
  }
  function cancel(r,n){
    if(!active(r)||locked(r,n))return 'The new timetable is within the booking window.';
    const p=r.tt8;
    if(p.prior)r.tt8=p.prior;else delete r.tt8;
    try{persist435(S);}catch(error){r.tt8=p;return 'The timetable change could not be cancelled.';}
    FLC.clear();BKLC.set=null;
    return '';
  }
  function tick(n){
    let changed=false;
    for(const r of S.routes){
      const p=r.tt8;
      if(active(r)&&dayIdx(n)>=p.day){
        p.old=snapshot(r);
        for(const k of fields)delete r[k];
        Object.assign(r,p.next);
        p.applied=true;
        log('Timetable now in effect · '+label(r));
        changed=true;
      }else if(p?.applied&&dayIdx(n)>p.day+30){delete r.tt8;changed=true;}
    }
    if(changed){FLC.clear();BKLC.set=null;for(const id of Object.keys(BKC))delete BKC[id];}
    return changed;
  }
  function protectedTail(reg){return S.routes.some(r=>r.reg===reg&&active(r));}
  function future(r){return active(r)?{...r,...r.tt8.next,sch:undefined,deps:undefined,tt8:undefined}:r;}
  return {at,date,label,earliest,locked,active,protectedTail,future,proposal,savePlan,cancel,tick};
})();
