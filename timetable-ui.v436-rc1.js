(()=>{
  'use strict';
  let draft, review, message='';
  const escape=deskEscape;
  function panel(){
    const routes=S.routes.filter(r=>!r.via&&S.fleet.some(f=>f.reg===r.reg));
    const current=routes.find(r=>r.id===draft?.id)||routes[0];
    if(!current)return '';
    if(draft?.id!==current.id)draft={id:current.id,...defaults(current)};
    const pending=S.routes.find(timetable8.active);
    const picker='<label>Route <select data-timeplan="route">'+routes.map(r=>'<option value="'+escape(r.id)+'"'+
      (r===current?' selected':'')+'>'+escape(timetable8.label(r))+' · '+escape(r.reg)+'</option>').join('')+'</select></label>';
    if(pending)return '<section class="card planning-panel" id="timeplan"><h3>Scheduled timetable change</h3><p>'+
      escape(timetable8.label(pending))+' · '+timetable8.date(pending.tt8.day)+' UTC · '+mm2(pending.tt8.next.dep)+
      ' · '+pending.tt8.next.rt+' round trips per operating day.</p>'+
      (timetable8.locked(pending,now())?'<p>The new timetable is within the protected booking window.</p>':
        '<button type="button" data-timeplan="cancel">Cancel timetable change</button>')+
      (message?'<p role="status">'+escape(message)+'</p>':'')+'</section>';
    const details=review&&review.error?'<p class="rd" role="status">'+escape(review.error)+'</p>':review?
      '<div class="planning-review"><p>'+review.future+' round trips in the first week · '+review.changed+
      ' current timings moved or removed · '+review.connections+' onward departures within 45–180 minutes at the hub.</p>'+
      '<p>Existing bookings stay on the current timetable. '+(review.cost?
        'Buy additional slots for '+money(review.cost)+' on confirmation. Purchased slots stay with the airline if you cancel.':
        'No additional slot purchase required.')+'</p><button type="button" class="pri" data-timeplan="save">Confirm change</button></div>':'';
    return '<section class="card planning-panel" id="timeplan"><h3>Schedule a timetable change</h3>'+
      '<p>Set a new first departure and frequency for the route’s current operating days, from a UTC date 8–60 days ahead.</p>'+
      '<div class="planning-fields">'+picker+'<label>Effective date (UTC) <input type="date" data-timeplan="day" value="'+escape(draft.day)+'"></label>'+
      '<label>First departure (UTC) <input type="time" data-timeplan="dep" value="'+escape(draft.dep)+'"></label>'+
      '<label>Round trips per operating day <input type="number" min="1" max="6" data-timeplan="rt" value="'+escape(draft.rt)+'"></label></div>'+
      '<button type="button" data-timeplan="preview">Preview change</button>'+details+
      (message?'<p role="status">'+escape(message)+'</p>':'')+'</section>';
  }
  function defaults(r){return {day:timetable8.date(timetable8.earliest(now())),dep:mm2(r.dep),rt:r.rt};}
  const minutes=v=>v&&/^\d{2}:\d{2}$/.test(v)?Number(v.slice(0,2))*60+Number(v.slice(3)):NaN;
  const current=()=>S.routes.find(r=>r.id===draft?.id);
  function refresh(){const node=document.querySelector('#timeplan');if(node)node.outerHTML=panel();}
  const before=ttView;
  ttView=function(){return panel()+before.apply(this,arguments);};
  document.addEventListener('change',event=>{
    const field=event.target.dataset.timeplan;
    if(!['route','day','dep','rt'].includes(field)||!draft)return;
    if(field==='route'){
      const r=S.routes.find(r=>String(r.id)===event.target.value);
      if(r)draft={id:r.id,...defaults(r)};
    }else draft[field]=event.target.value;
    review=null;message='';
    refresh();document.querySelector('[data-timeplan="'+field+'"]')?.focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    const action=event.target.closest('button[data-timeplan]')?.dataset.timeplan;
    if(!action||tab!=='tt'||RLD||LOCKED||cloudSaving435)return;
    const r=current();
    const at=Date.parse(draft?.day+'T12:00:00Z');
    const args=[r,dayIdx(at),minutes(draft?.dep),Number(draft?.rt),now()];
    if(action==='preview'&&r){review=timetable8.proposal(...args);message='';}
    if(action==='save'&&r&&review&&!review.error){message=timetable8.savePlan(...args)||'Timetable change scheduled.';review=null;}
    if(action==='cancel'){
      const pending=S.routes.find(timetable8.active);
      if(pending)message=timetable8.cancel(pending,now())||'Timetable change cancelled.';
    }
    refresh();
  });
})();
