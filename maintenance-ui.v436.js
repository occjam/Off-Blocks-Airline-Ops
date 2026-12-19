(()=>{
  'use strict';
  let draft, review, message='';
  const escape=deskEscape;
  const inputDate=n=>new Date(n).toISOString().slice(0,16);
  const timestamp=n=>new Date(n).toISOString().slice(0,16).replace('T',' ')+' UTC';
  const available=()=>S.fleet.find(f=>f.reg===draft?.reg)||S.fleet[0];
  function defaults(f){
    const p=f.mx10;
    return {reg:f.reg,kind:p?.kind||'A',start:inputDate(p?.start||Math.ceil((now()+HRMS)/(15*MIN))*15*MIN)};
  }
  function panel(){
    const f=available();
    if(!f)return '';
    if(draft?.reg!==f.reg)draft=defaults(f);
    const p=f.mx10;
    const picker='<label>Aircraft <select data-mxplan="reg">'+S.fleet.map(x=>'<option value="'+escape(x.reg)+'"'+
      (x===f?' selected':'')+'>'+escape(x.reg)+' · '+escape(TY[x.code][1])+(x.mx10?' · booked':'')+'</option>').join('')+'</select></label>';
    const prior=p?'<p><b>'+(p.status==='review'?'Needs review':'Scheduled')+'</b> · '+escape(p.kind)+'-check · '+timestamp(p.start)+
      (p.reason?' · '+escape(p.reason):'')+' <button type="button" data-mxplan="cancel">Cancel booking</button></p>':'';
    const preview=review&&review.error?'<p role="status" class="rd">'+escape(review.error)+'</p>':review?
      '<div class="planning-review"><p>'+timestamp(review.start)+' to '+timestamp(review.end)+' · '+money(review.cost)+
      ' charged when the check starts.</p><p>'+review.affected.length+' overlapping departures or flights already airborne.</p>'+
      (review.affected.length?'<ul>'+review.affected.slice(0,10).map(row=>'<li>'+timestamp(row.dep)+' · '+
        escape(row.dir?row.r.d+' → '+row.r.o:timetable8.label(row.r))+' · '+(row.dep<review.start?'Airborne at the planned start':
        row.spare?'Possible spare '+escape(row.spare):'No available spare forecast')+'</li>').join('')+'</ul>':'')+
      (review.affected.length>10?'<p>Showing the first 10 affected flights.</p>':'')+
      '<p>Review cover in Operations or adjust flying in Timetable. Booking a check does not assign a spare or cancel a flight.</p>'+
      '<button class="pri" type="button" data-mxplan="save">'+(p?'Confirm reschedule':'Book check')+'</button></div>':'';
    return '<section class="card planning-panel" id="mxplan"><h3>Maintenance planning</h3>'+prior+
      '<div class="planning-fields">'+picker+'<label>Check <select data-mxplan="kind"><option value="A"'+
      (draft.kind==='A'?' selected':'')+'>A-check</option><option value="C"'+(draft.kind==='C'?' selected':'')+
      '>C-check</option></select></label><label>Start (UTC) <input type="datetime-local" data-mxplan="start" value="'+
      escape(draft.start)+'"></label></div><button type="button" data-mxplan="preview">Preview check</button>'+preview+
      (message?'<p role="status">'+escape(message)+'</p>':'')+'</section>';
  }
  const refresh=()=>{const node=document.querySelector('#mxplan');if(node)node.outerHTML=panel();};
  window.selectMaintenanceCheck=(reg,kind)=>{
    const aircraft=S.fleet.find(f=>f.reg===reg);
    if(!aircraft)return;
    draft=defaults(aircraft);
    if(kind==='A'||kind==='C')draft.kind=kind;
    review=null;
    message='';
  };
  const before=mxtView;
  mxtView=function(){return panel()+before.apply(this,arguments);};
  document.addEventListener('change',event=>{
    const field=event.target.dataset.mxplan;
    if(!['reg','kind','start'].includes(field)||!draft)return;
    if(field==='reg'){
      const f=S.fleet.find(f=>f.reg===event.target.value);
      if(f)draft=defaults(f);
    }else draft[field]=event.target.value;
    review=null;message='';
    refresh();document.querySelector('[data-mxplan="'+field+'"]')?.focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    const action=event.target.closest('button[data-mxplan]')?.dataset.mxplan;
    if(!action||tab!=='mxt'||RLD||LOCKED||cloudSaving435)return;
    const f=available(),n=now();
    const args=[f,draft.kind,Date.parse(draft.start+'Z'),n];
    if(action==='preview'){review=maintenance10.quote(...args);message='';}
    if(action==='save'&&review&&!review.error){message=maintenance10.update(...args)||'Maintenance booking saved.';review=null;}
    if(action==='cancel'){message=maintenance10.update(f,null,null,n)||'Maintenance booking cancelled.';review=null;draft=defaults(f);}
    refresh();
  });
})();
