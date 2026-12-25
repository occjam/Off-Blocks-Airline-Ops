const rotationOcc440=(()=>{
  'use strict';
  const planFor=id=>S.dispatch5?.[id];
  const changed=id=>planFor(id)?.occMove;
  const stamp=(r,d,k,dir,g)=>dayStart(d)+(rdp(r,g,k,d)+dir*(g.b+g.turn))*MIN;

  function service(id){
    const [key,day,slot,leg]=String(id).split(':');
    const d=+day,k=+slot,dir=+leg;
    const r=S.routes.find(route=>String(route.id)===key);
    const f=r&&S.fleet.find(aircraft=>aircraft.reg===r.reg);
    const t=f&&TY[f.code],g=t&&geom(r,t);
    if(!g||isCg(t)||!Number.isInteger(d)||!Number.isInteger(k)||k<0||k>=nD(r,d)||![0,1].includes(dir))return null;
    const dep=stamp(r,d,k,dir,g);
    return dep<r.created?null:{id,r,f,t,g,dir,dep,o:dir?r.d:r.o,to:dir?r.o:r.d,k};
  }

  const available=flight=>flight&&!S.cxl?.[flight.id]&&!S.ran?.[flight.id]&&!S.early?.[flight.id]&&!dvCx(flight.id)&&
    !S.dvs?.[flight.id]&&(!planFor(flight.id)||changed(flight.id)==='turn');
  const overlap=(a,b,c,d)=>a<d&&c<b;
  const position=(aircraft,at)=>status(aircraft,at,true).airport;

  function busy(aircraft,start,end,ignored){
    if(Object.values(S.dispatch5||{}).some(p=>p.reg===aircraft.reg&&!ignored.includes(p.id)&&
      overlap(start,end,p.dep+(p.delay||0)*MIN,p.end+(p.turn||30)*MIN)))return true;
    return maintenance10.departures(aircraft,start-30*MIN,end+30*MIN).some(row=>!ignored.includes(row.id)&&
      !['swap','turn'].includes(planFor(row.id)?.kind)&&overlap(start,end,row.dep-30*MIN,row.arr+(row.g.turn||30)*MIN));
  }

  function eligible(flight,aircraft,geometry,start,end){
    if(aircraft.acmi||aircraft.chr||aircraft.pend||!lim(TY[aircraft.code],flight.o)||!lim(TY[aircraft.code],flight.to)||
      (flight.r.via&&!lim(TY[aircraft.code],flight.r.via))||
      (geometry.dm||geometry.d)*1.05>TY[aircraft.code][9]||mxRisk(aircraft,TY[aircraft.code]).ground)return false;
    if(aircraft.mx&&overlap(start,end,aircraft.mx.from||-Infinity,aircraft.mx.until))return false;
    const check=aircraft.mx10;
    return check?.status!=='scheduled'||!overlap(start,end,check.start,check.end||check.start+chkDur(TY[aircraft.code],check.kind));
  }

  function booking(flight,aircraft,at,n){
    const current=S.fleet.find(x=>x.reg===planFor(flight.id)?.reg)||flight.f;
    const estimate=bkClsFor(flight.r,flight.f,flight.t,{...flight},n)||[];
    const booked=estimate.reduce((sum,c)=>sum+c.now,0),forecast=estimate.reduce((sum,c)=>sum+c.fin,0);
    const seats=aircraft.seats||TY[aircraft.code][3],currentSeats=current.seats||TY[current.code][3];
    return {booked,forecast,seats,currentSeats,excess:Math.max(0,booked-seats),forecastExcess:Math.max(0,forecast-seats),
      earlier:at<flight.dep&&booked>0,later:at>flight.dep&&booked>0};
  }

  function makeMove(flight,aircraft,geometry,at,kind,n){
    const dur=(flight.dir&&geometry.rb)||geometry.b,impact=booking(flight,aircraft,at,n);
    const total=Math.max(impact.forecast,impact.booked),pax=Math.min(total,impact.seats);
    return {id:flight.id,dep:flight.dep,tail:flight.f.reg,route:flight.r.o+'-'+flight.r.d,
      kind:aircraft===flight.f?'turn':'swap',occMove:kind,reg:aircraft.reg,delay:(at-flight.dep)/MIN,
      end:at+dur*MIN,dur,turn:geometry.turn,hold:0,care:0,local:true,name:aircraft.reg,pax,left:total-pax};
  }

  function leg(flight,move,n){
    const current=planFor(flight.id),aircraft=S.fleet.find(x=>x.reg===move.reg);
    return {id:flight.id,code:ownFlightNo(flight.r,flight.k,flight.dir),route:flight.o+' → '+flight.to,
      scheduled:flight.dep,current:flight.dep+(current?.delay||0)*MIN,currentTail:current?.reg||flight.f.reg,
      at:move.dep+move.delay*MIN,end:move.end,tail:move.reg,booking:booking(flight,aircraft,move.dep+move.delay*MIN,n)};
  }

  function turn({id,tail,offset},n=now()){
    const error=message=>({error:message});
    if(!Number.isInteger(offset)||offset%5||Math.abs(offset)>1440)return error('Move the turn in five-minute steps within one day.');
    const stem=String(id).slice(0,-1),out=service(stem+'0'),back=service(stem+'1');
    if(!available(out)||!available(back))return error('Both legs must be upcoming and available for a whole-turn move.');
    const prior=planFor(out.id);
    const originalStart=out.dep+(prior?.delay||0)*MIN;
    if(Math.min(out.dep,originalStart,flLeg(out.f,out.id)?.atd??originalStart)<=n||
      out.f.mx?.until>originalStart)return error('This turn has already started or its aircraft is in maintenance. Open the affected leg for recovery.');
    const aircraft=S.fleet.find(x=>x.reg===tail),t=aircraft&&TY[aircraft.code],g=t&&geom(out.r,t);
    if(!g||isCg(t))return error('Choose an available passenger aircraft.');
    const at=originalStart+offset*MIN,returnAt=Math.max(back.dep+(planFor(back.id)?.delay||0)*MIN+offset*MIN,at+(g.b+g.turn)*MIN);
    if(at<=n)return error('The new departure must be in the future.');
    if(tail===(prior?.reg||out.f.reg)&&!offset)return error('Choose another aircraft or time.');
    const length=(g.rb||g.b)+g.turn,end=returnAt+length*MIN;
    // Check the source tail before its old departure, so its original turn cannot put it in the wrong place.
    const locationAt=aircraft===out.f?Math.min(out.dep,originalStart,at)-MIN:at;
    if(position(aircraft,locationAt)!==out.o)return error(tail+' must be on the ground at '+out.o+' for the outbound.');
    if(!eligible(out,aircraft,g,at,end)||busy(aircraft,at,end,[out.id,back.id]))return error(tail+' has a maintenance, performance or schedule conflict.');
    const moves=[makeMove(out,aircraft,g,at,'turn',n),makeMove(back,aircraft,g,returnAt,'turn',n)];
    moves[0].occReturn=back.id;
    moves[1].occOutbound=out.id;
    return {moves,legs:[leg(out,moves[0],n),leg(back,moves[1],n)]};
  }

  function landed(out,n){
    const latest=out.f.occLanding;
    if(latest?.id===out.id&&latest.airport===out.to&&latest.at<=n)return latest.at;
    const history=S.ran?.[out.id];
    const eta=flLeg(out.f,out.id)?.ata??history;
    return history&&eta<=n&&!S.cxl?.[out.id]&&!S.dvs?.[out.id]&&Math.abs((out.f.lastArr||0)-eta)<MIN?eta:null;
  }

  function returnCover(id,n=now()){
    const back=service(id);
    if(!back?.dir||!available(back)||planFor(id))return null;
    const out=service(id.slice(0,-1)+'0'),arrival=out&&landed(out,n);
    if(!arrival||!maintenanceConflict(back.f,Math.max(n,back.dep)))return null;
    const picks=[];
    for(const aircraft of S.fleet){
      if(aircraft===back.f)continue;
      const g=geom(back.r,TY[aircraft.code]);
      if(!g||isCg(TY[aircraft.code]))continue;
      const at=Math.max(back.dep,Math.ceil((n+MIN)/MIN)*MIN);
      const end=at+((g.rb||g.b)+g.turn)*MIN;
      if(position(aircraft,at)!==back.o||!eligible(back,aircraft,g,at,end)||busy(aircraft,at,end,[id]))continue;
      const move=makeMove(back,aircraft,g,at,'cover',n);
      picks.push({moves:[move],legs:[{id:out.id,code:ownFlightNo(out.r,out.k,0),route:out.o+' → '+out.to,
        landed:arrival,tail:out.f.reg},leg(back,move,n)],station:back.o});
    }
    return {picks:picks.sort((a,b)=>a.moves[0].left-b.moves[0].left),station:back.o};
  }

  function confirm(request,moves){
    if(!NETOK||LOCKED||RLD||!SK||cloudSaving435||(+localStorage.getItem(SK+'_t')||0)!==SAVT)return 'Reload the latest save before confirming.';
    if(!Array.isArray(moves)||!moves.length)return 'Review the proposed flights first.';
    const choices=request.cover?returnCover(request.id)?.picks:[turn(request)];
    const sameMove=(a,b)=>JSON.stringify(a?.map(({pax,left,...move})=>move))===JSON.stringify(b?.map(({pax,left,...move})=>move));
    const reviewed=choices?.find(item=>item?.moves&&sameMove(item.moves,moves)&&item.moves.every((move,i)=>move.left<=moves[i].left));
    if(!reviewed)return 'Availability, timing or seat demand changed. Review the flights again.';
    const old=S.dispatch5,log=S.occLog;
    const grounded=request.cover?service(request.id)?.f:null;
    const oldPosition=grounded?.occPosition;
    if(grounded)grounded.occPosition={at:reviewed.legs[0].landed,airport:reviewed.station};
    S.dispatch5={...old};
    for(const move of reviewed.moves)S.dispatch5[move.id]=move;
    S.occLog=[{time:now()/MIN,msg:(request.cover?'Return cover':'Rotation moved')+' · '+
      reviewed.legs.filter(item=>!item.landed).map(item=>item.code).join(' / ')+' · '+reviewed.moves[0].reg},...(log||[])].slice(0,30);
    try{persist435(S)}catch(error){
      if(old)S.dispatch5=old;else delete S.dispatch5;
      if(log)S.occLog=log;else delete S.occLog;
      if(grounded){if(oldPosition)grounded.occPosition=oldPosition;else delete grounded.occPosition;}
      return 'The change could not be saved. The schedule is unchanged.';
    }
    FLC.clear();
    return '';
  }

  function dispatchReady(q,L,timing){
    if(q.id!==L.id||q.tail!==L.f.reg||q.dep!==L.dep||q.route!==L.r.o+'-'+L.r.d||
      S.cxl?.[L.id]||dvCx(L.id))return false;
    const aircraft=S.fleet.find(x=>x.reg===q.reg),g=aircraft&&geom(L.r,TY[aircraft.code]);
    if(!g)return false;
    const planned=q.dep+q.delay*MIN,start=timing?.atd??planned,end=(timing?.ata??q.end)+q.turn*MIN;
    const flight={...L,o:L.dir?L.r.d:L.r.o,to:L.dir?L.r.o:L.r.d};
    // Signed delay is measured from the published timetable. Use the simulated departure for dispatch.
    if(!eligible(flight,aircraft,g,start,end))return false;
    if(q.occOutbound)return q.occArrived!=null&&q.occArrived+q.turn*MIN<=start;
    const before=aircraft===L.f&&q.occMove==='turn'?Math.min(start,L.dep)-MIN:start-MIN;
    return position(aircraft,before)===flight.o;
  }

  function record(L,aircraft,at,airport,move){
    if(!aircraft.occLanding||at>=aircraft.occLanding.at)aircraft.occLanding={id:L.id,at,airport};
    if((move?.occMove||aircraft.occPosition)&&(!aircraft.occPosition||at>=aircraft.occPosition.at))
      aircraft.occPosition={at,airport};
    if(move?.occReturn&&airport===L.r.d){
      const next=planFor(move.occReturn);
      if(next?.occOutbound===L.id&&next.reg===aircraft.reg)next.occArrived=at;
    }
  }

  return {turn,returnCover,confirm,dispatchReady,record};
})();
