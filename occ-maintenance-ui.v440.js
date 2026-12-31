const occMaintenance440 = (() => {
  let aircraft=[],draft=null,review=null,editing=false,showing=false,message='';
  let resolution=null;
  const minute=60000;
  const timestamp=at=>new Date(at).toISOString().slice(5,16).replace('T',' ')+' UTC';
  const inputTime=at=>new Date(at).toISOString().slice(0,16);
  const cost=amount=>'$'+Math.round(amount*1e6).toLocaleString('en-US');
  const current=()=>aircraft.find(item=>item.reg===draft?.reg);
  const status=item=>item.waiting?(item.waitReason==='bay'?'Awaiting bay':'Waiting for mechanic'):item.active?item.booking?.status==='outbound'?'Ferrying to maintenance':
    item.booking?.status==='return'?'Returning from maintenance':'In maintenance':
    item.booking?.status==='scheduled'?'Scheduled':item.booking?'Needs review':'Available';

  function reset(item,kind){
    const saved=item.booking;
    draft={reg:item.reg,kind:kind||saved?.kind||'A',start:saved?.status==='scheduled'?saved.start:api.suggestedMaintenanceStart(),
      station:saved?.contract?saved.station:''};
    editing=!saved||saved.status==='review';showing=true;message='';
    resolution=null;
    review=editing?api.maintenanceQuote(draft.reg,draft.kind,draft.start,draft.station):null;
  }

  function refresh(includeLocations=false){
    aircraft=api.maintenanceFleet(includeLocations);
    if(draft&&!current()){draft=null;review=null;editing=false;showing=false;}
  }
  function worklist(){
    const bays=api.maintenanceBays();
    const summary=bays.length?'<section class="occ-mx-worklist" aria-label="Maintenance bay capacity"><div class="cap"><h2>Maintenance bays</h2></div>'+
      bays.map(row=>'<div class="cap"><strong>'+esc(row.station)+'</strong><span>'+row.occupied+' of '+row.capacity+' occupied'+(row.occupied>=row.capacity&&row.nextRelease?' · Next release '+timestamp(row.nextRelease):'')+'</span></div>').join('')+'</section>':'';
    return '<article class="occ-desktop-tab"><h1>Aircraft Maintenance</h1>'+summary+'<section class="occ-mx-worklist">'+
      '<div class="cap"><h2>Aircraft worklist</h2></div>'+
      (aircraft.length?'<div class="occ-mx-scroll"><table><thead><tr><th>Aircraft</th><th>Check remaining</th><th>Status</th><th>Booking</th><th>Action</th></tr></thead><tbody>'+
      aircraft.map(item=>'<tr><td><strong>'+esc(item.reg)+'</strong><small>'+esc(item.model)+(item.airport?' · '+esc(item.airport):'')+'</small></td>'+
        '<td>A '+Math.round(item.a)+' FH · C '+Math.round(item.c)+' FH</td><td>'+status(item)+(item.bay?'<small>Hangar '+item.bay.hangar+' · Bay '+item.bay.bay+(item.waitMinutes?' · Waited '+item.waitMinutes+' min':'')+'</small>':'')+'</td><td>'+
        (item.booking?esc(item.booking.kind+'-check · '+timestamp(item.booking.start))+(item.booking.ferry?'<small>'+esc(item.booking.origin+' → '+item.booking.station)+'</small>':''):
          item.release?'Release '+timestamp(item.release):'—')+'</td><td>'+
        ((item.active||item.waiting)&&!item.booking?'':btn('mx-plan:'+esc(item.reg),item.booking?'View check':'Plan check',item.booking?'link':'primary'))+'</td></tr>').join('')+
      '</tbody></table></div>':'<p>Aircraft in your fleet will appear here.</p>')+
      '</section></article>';
  }

  function getBlocks(reg){
    const item=aircraft.find(x=>x.reg===reg);
    const saved=item?.booking;
    if(draft?.reg===reg&&editing&&Number.isFinite(draft.start)){
      if(review?.segments)return review.segments.map((step,i)=>({...step,reg,drag:i===0,draft:true}));
      const previous=saved?.segments?.find(step=>step.kind===draft.kind+'-check');
      const duration=previous?previous.end-previous.start:60*minute;
      return [{reg,kind:draft.kind+'-check',start:draft.start,end:draft.start+duration,drag:true,draft:true}];
    }
    return saved&&saved.status!=='review'?saved.segments.map((step,i)=>({...step,reg,drag:i===0&&saved.status==='scheduled',draft:false})):[];
  }

  function focusWindow(at){
    view='Maintenance plan';rotationFilter='All';windowStart=Math.floor(at/(60*minute))*60;
    draw();
  }
  function reprice(){resolution=null;review=api.maintenanceQuote(draft.reg,draft.kind,draft.start,draft.station);}
  function action(key,value){
    if(key==='mx-staffing'){api.openMaintenanceStaff(value);return;}
    if(key==='mx-plan'||key==='mx-booking'){
      const item=aircraft.find(x=>x.reg===value);
      if(!item)return;
      if(!api.weatherDesktop())return api.go('mxt',{reg:item.reg,kind:item.booking?.kind||'A'});
      if(key==='mx-plan'||draft?.reg!==value||!editing)reset(item);
      showing=true;
      focusWindow(draft.start);
      return;
    }
    if(key==='mx-worklist'){view='Maintenance';editing=false;showing=false;draw();return;}
    if(!current())return;
    if(key==='mx-jump'){
      const steps=editing?review?.segments:current().booking?.segments;
      if(steps?.[Number(value)])focusWindow(steps[Number(value)].start);
      return;
    }
    if(key==='mx-edit'){editing=true;message='';reprice();focusWindow(draft.start);return;}
    if(key==='mx-offset'){moveDraft(draft.start+Number(value)*minute);return;}
    if(key==='mx-find-window'&&review?.affected?.length){
      resolution={windows:api.maintenanceWindows(draft)};draw();
      $('[data-do="mx-find-window"]')?.focus({preventScroll:true});return;
    }
    if(key==='mx-use-window'&&resolution?.windows?.windows.some(item=>item.start===Number(value))){
      moveDraft(Number(value));return;
    }
    if(key==='mx-review-cover'&&review?.affected?.length){
      resolution={cover:api.maintenanceCover(draft)};draw();
      $('[data-do="mx-review-cover"]')?.focus({preventScroll:true});return;
    }
    if(key==='mx-confirm-cover'&&resolution?.cover?.moves){
      const error=api.confirmMaintenanceCover(draft,resolution.cover.moves);
      reprice();
      message=error||'Aircraft cover saved for both legs. Confirm the maintenance booking separately.';
      focusWindow(draft.start);return;
    }
    if(key==='mx-save'&&editing&&review&&!review.error&&!review.affected.length){
      const error=api.maintenanceUpdate(draft);
      if(!error)editing=false;
      message=error||'Maintenance booking saved.';
      focusWindow(draft.start);
    }
    if(key==='mx-cancel'){
      const error=api.maintenanceUpdate({reg:draft.reg});
      refresh();reset(current());
      message=error||'Maintenance booking cancelled.';
      focusWindow(draft.start);
    }
  }

  function moveDraft(at){
    if(!editing||!draft||!Number.isFinite(at))return;
    draft.start=at;message='Proposed start moved to '+timestamp(at)+'.';reprice();focusWindow(at);
  }
  function moveBooking(reg,at){
    const item=aircraft.find(x=>x.reg===reg);
    if(!item)return;
    if(draft?.reg!==reg||!editing)reset(item);
    editing=true;showing=true;
    moveDraft(at);
  }
  function change(field,value){
    if(!editing||!draft)return;
    if(field==='kind'){draft.kind=value;draft.station='';}
    if(field==='start'){const at=Date.parse(value+'Z');if(!Number.isFinite(at))return;draft.start=at;draft.station='';}
    if(field==='station')draft.station=value;
    reprice();message='';focusWindow(draft.start);
    $('[data-mx-field="'+field+'"]')?.focus({preventScroll:true});
  }
  function feedback(){
    if(!showing||!draft||!editing)return '';
    const overlap=review?.affected?.length;
    return '<p class="occ-mx-feedback" role="status"><strong>Proposed start · '+timestamp(draft.start)+'</strong> · '+
      (review?.error?esc(review.error):overlap?overlap+' overlapping flight'+(overlap===1?'':'s'):'No flight conflicts')+'</p>';
  }
  function legPreview(legs){
    if(!legs?.length)return '';
    return '<div class="occ-mx-steps">'+legs.map(leg=>{
      const delta=Math.round(((leg.proposed??leg.at)-leg.at)/minute);
      return '<div><strong>'+esc(leg.code+' · '+leg.route)+'</strong>'+
        (leg.cancelled?'<small>Cancelled · no change</small>':
          '<small>Current · '+timestamp(leg.at)+' · '+esc(leg.tail)+'</small>'+
          '<small>Proposed · '+timestamp(leg.proposed??leg.at)+' · '+esc(leg.proposedTail??leg.tail)+' · '+
            (delta?(delta>0?'+':'')+delta+' min':'No time change')+'</small>'+
          (leg.left?'<small>'+leg.left+' may need rebooking</small>':''))+'</div>';
    }).join('')+'</div>';
  }
  function conflictOptions(){
    const windows=resolution?.windows,cover=resolution?.cover;
    return '<div class="occ-mx-conflict"><div class="occ-mx-actions">'+btn('mx-find-window','Find another window','link')+
      btn('mx-review-cover','Review aircraft cover','link')+'</div>'+
      (windows?'<h3>Clear windows</h3>'+(windows.windows.length?
        '<p>Both legs keep their current aircraft and departure times.</p>'+legPreview(windows.legs)+
        '<div class="occ-mx-actions">'+windows.windows.map(item=>btn('mx-use-window:'+item.start,
          timestamp(item.start)+' → '+timestamp(item.end),'link')).join('')+'</div>':
        '<p>No clear window within six hours of this start. Choose another date to search again.</p>'):'')+
      (cover?'<h3>Standby aircraft</h3>'+(cover.error?'<p class="amber">'+esc(cover.error)+'</p>':
        legPreview(cover.legs)+'<p>Confirming cover changes both flights. The check stays a draft.</p>'+
        btn('mx-confirm-cover','Confirm aircraft cover','primary')):'')+'</div>';
  }
  function selection(){
    const item=current();
    if(!item||!showing)return '';
    const saved=item.booking;
    const p=editing?review:saved;
    const stations=review?.stations||[];
    const fields=editing?'<div class="occ-mx-fields"><label>Check<select data-mx-field="kind">'+['A','C','D'].map(k=>
      '<option value="'+k+'"'+(draft.kind===k?' selected':'')+'>'+k+'-check</option>').join('')+'</select></label>'+
      '<label>Start (UTC)<input type="datetime-local" data-mx-field="start" value="'+inputTime(draft.start)+'"></label>'+
      (stations.length?'<label>Contract station<select data-mx-field="station"><option value="">Local or select provider</option>'+
        stations.map(site=>'<option value="'+esc(site.code)+'"'+(draft.station===site.code?' selected':'')+'>'+
        esc(site.city+' · '+site.code+(site.minutes?' · '+site.minutes+' min ferry':''))+'</option>').join('')+'</select></label>':'')+'</div>'+
      '<div class="tools">'+btn('mx-offset:-5','−5 min','link')+btn('mx-offset:5','+5 min','link')+'</div>':'';
    const steps=p?.segments?.length?'<div class="occ-mx-steps">'+p.segments.map((step,index)=>
      '<div>'+btn('mx-jump:'+index,esc(step.kind+' · '+step.route),'link')+
      '<small>'+timestamp(step.start)+' → '+timestamp(step.end)+'</small></div>').join('')+'</div>':'';
    const affected=editing&&p?.affected?.length?'<p class="amber">Resolve flight conflicts before booking.</p><ul>'+
      p.affected.map(row=>'<li>'+timestamp(row.at)+' · '+(row.id?btn('occ-flight:'+esc(row.id),esc(row.label),'link'):esc(row.label))+
        (row.spare?' · Possible spare '+esc(row.spare):'')+'</li>').join('')+'</ul>'+conflictOptions():'';
    const staffing=editing&&p?.staffing?'<section class="occ-mx-staffing"><h3>Mechanics · '+esc(p.staffing.station)+'</h3>'+
      '<p>'+p.staffing.mechanics+' qualified at this station. The check starts when a mechanic is free.</p>'+
      btn('mx-staffing:'+esc(p.staffing.family),'Manage maintenance staff','link')+'</section>':
      editing&&p?.contract?'<p>Contract provider supplies the maintenance staff.</p>':'';
    const controls=editing?(p&&!p.error&&!p.affected.length?btn('mx-save',saved?'Confirm reschedule':p.ferry?'Book ferry plan':'Book '+draft.kind+'-check','primary'):''):
      (saved?.status==='scheduled'?btn('mx-edit','Reschedule','link'):'');
    return '<section class="occ-selection occ-mx-selection"><div class="cap"><h2>'+esc(draft.reg+' · '+draft.kind)+'-check</h2>'+btn('mx-worklist','Back to Aircraft Maintenance','link')+
      '</div><div class="occ-selection-body"><p>'+esc(item.model)+' · '+(editing?'Draft':status(item))+'</p>'+
      fields+steps+staffing+(p?.error?'<p class="amber">'+esc(p.error)+'</p>':'')+affected+
      (Number.isFinite(p?.checkCost)?'<p>Estimated '+cost(p.checkCost+(p.ferryCost||0))+(p.ferry?' including both ferries':'')+' · Return to service '+timestamp(p.end)+'</p>':'')+
      '<div class="occ-mx-actions">'+controls+(saved&&!item.active?btn('mx-cancel','Cancel booking','link'):'')+'</div>'+
      (message?'<p role="status">'+esc(message)+'</p>':'')+'</div></section>';
  }

  return {refresh,worklist,getBlocks,action,moveBooking,change,feedback,selection,hide(){showing=false;}};
})();
