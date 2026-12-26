const grounding442 = (() => {
  'use strict';
  const publicityWindow = 72 * 60 * 60000;
  const permitWindow = 24 * 60 * 60000;
  const passengerThreshold = 50;
  const recordFor = reg => S.fleet.find(f => f.reg === reg)?.grounding442;

  function observe(f, at){
    const type=TY[f.code];
    if(!mxRisk(f,type).ground){
      if(f.grounding442 && !f.grounding442.released && !(f.mx?.until>at)){
        f.grounding442.released=at;
        return true;
      }
      return false;
    }
    if(groundingInbound(f,at)||(f.grounding442&&!f.grounding442.released))return false;
    const station=f.occLanding?.airport||status(f,at,true).airport||'';
    const kind=f.cFH<=-cLim(type)?'C':'A';
    f.grounding442={at,kind,station,flights:0,affected:0};
    memoAdd(f.reg+' grounded by Maintenance Control',[
      kind+'-check overdue. '+(station?'Aircraft held at '+station+'.':'Confirm the aircraft’s ground location in OCC.'),
      'Passenger service is blocked until maintenance clears the aircraft.'
    ]);
    return true;
  }

  function tick(at){
    let changed=false;
    for(const f of S.fleet)if(observe(f,at))changed=true;
    return changed;
  }

  function cancelled(f,L,at){
    observe(f,at);
    const incident=f.grounding442;
    if(!incident||incident.released||isCg(L.t))return;
    const pax=Math.round(S.rbq?.find(entry=>entry.id===L.id)?.p0||0);
    incident.flights++;
    incident.affected+=pax;
    if(incident.publicAt||!(pax>=passengerThreshold||(incident.flights>=2&&incident.affected>0)))return;
    incident.publicAt=at;
    (S.groundCoverage442??=[]).push(at);
    S.groundCoverage442=S.groundCoverage442.filter(time=>time>at-publicityWindow);
    newsAdd('maintenance',insEsc(S.name)+' grounds '+insEsc(f.reg)+' for an overdue '+incident.kind+'-check',[
      'Maintenance Control withdrew the aircraft from passenger service'+(incident.station?' at '+insEsc(incident.station):'')+' pending the required check.',
      'The airline is recovering affected bookings. Passengers may be rebooked or refunded.'
    ],'New booking demand is temporarily lower. The effect fades over 72 hours.');
  }

  function demand(at){
    let reduction=0;
    for(const time of S.groundCoverage442||[]){
      if(time<=at)reduction=Math.max(reduction,.03*(1-(at-time)/publicityWindow));
    }
    return 1-reduction;
  }

  function inspect(f,at){
    const incident=f?.grounding442;
    if(!incident||incident.released||!mxRisk(f,TY[f.code]).ground)return 'There is no active overdue-check grounding.';
    if(!incident.station||groundingInbound(f,at)||f.mx?.until>at)return 'The aircraft must be on the ground and out of active maintenance.';
    if(f.acmi||f.chr||f.pend||f.mxQueue440?.kind==='R'||f.cond<65)
      return 'A fault or aircraft restriction prevents a ferry. Arrange maintenance at the current station.';
    return '';
  }

  function permitValid(f,station,at){
    const permit=f.grounding442?.permit;
    return !!permit&&permit.state==='approved'&&permit.station===station&&at>=permit.at&&at<permit.at+permitWindow&&!inspect(f,at);
  }

  function request(reg,station){
    const f=S.fleet.find(tail=>tail.reg===reg),incident=f?.grounding442,at=now();
    if(!incident||incident.released)return 'The grounding has ended.';
    if(!NETOK||LOCKED||RLD||!SK||cloudSaving435)return 'The permit could not be saved. Reopen OCC and try again.';
    if(f.mx10?.special&&f.mx10.status==='scheduled'||f.mx?.ferryPlan?.special&&f.mx.until>at)return 'A special ferry is already scheduled or underway.';
    const sites=maintenanceOcc440.specialSites(f);
    if(!sites.some(site=>site.code===station))return 'Choose a compatible maintenance station.';
    const reason=inspect(f,at),previous=incident.permit;
    incident.permit={at,station,state:reason?'denied':'approved',reason};
    try{persist435(S)}
    catch(error){if(previous)incident.permit=previous;else delete incident.permit;return 'The inspection result could not be saved.'}
    return '';
  }

  function snapshot(reg){
    return S.fleet.flatMap(f=>{
      const incident=f.grounding442;
      if(!incident||incident.released||reg&&reg!==f.reg)return [];
      const plan=f.mx10?.special?f.mx10:null,active=f.mx?.ferryPlan?.special?f.mx:null;
      if(!reg)return [{reg:f.reg,phase:active?.phase}];
      const permit=incident.permit,n=now();
      const draft=permit?.state==='approved'&&!active&&plan?.status!=='scheduled'?
        maintenanceOcc440.quote(f.reg,incident.kind,maintenanceOcc440.recommend(n),permit.station,n,true):null;
      return [{...incident,reg:f.reg,model:TY[f.code][1],sites:maintenanceOcc440.specialSites(f),
        quote:draft?.error||!draft?null:{start:draft.start,total:money(draft.total)},
        quoteError:draft?.error||'',
        scheduled:plan?.status==='scheduled'?plan.start:null,review:plan?.status==='review'?plan.reason:'',
        phase:active?.phase,impact:Math.round((1-demand(now()))*1000)/10,
        permit:incident.permit&&{...incident.permit,expired:incident.permit.at+permitWindow<=now()}}];
    });
  }

  return {tick,cancelled,demand,permitValid,request,snapshot,recordFor};
})();
