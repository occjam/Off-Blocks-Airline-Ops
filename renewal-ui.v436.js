(()=>{
  'use strict';
  const escape=deskEscape;
  const date=n=>new Date(n).toISOString().slice(0,16);
  const time=n=>date(n).replace('T',' ')+' UTC';
  let draft,preview,message='';

  function panel(){
    const plan=renewal12.active();
    const recent=S.renewal12Log?.[0];
    const history=recent?'<section class="planning-review"><h4>Last handover</h4><p>'+escape(recent.from+' → '+recent.to)+
      ' · '+time(recent.at)+' · '+escape(recent.routes.join(', '))+'</p>'+
      (S.fleet.some(f=>f.reg===recent.from)?'<p>The outgoing aircraft remains in Fleet. Keep it as a spare, or open its details to sell or return it.</p>'+
        '<button type="button" data-renewal="outgoing">View outgoing aircraft</button>':'')+'</section>':'';
    if(plan){
      const order=S.orders.find(o=>o.reg===plan.to);
      return '<section class="card planning-panel" id="renewal12"><h3>Scheduled aircraft handover</h3><p>'+
        escape(plan.from+' → '+plan.to)+' · '+time(plan.start)+'</p>'+
        '<p><b>'+escape(plan.status)+'</b></p>'+(order?'<p>Estimated delivery '+time(order.due)+'. The original aircraft keeps flying until the handover completes.</p>':'')+
        '<button type="button" data-renewal="cancel">Cancel handover</button>'+
        '<p role="status">'+escape(message)+'</p>'+history+'</section>';
    }
    const from=S.fleet.filter(f=>TY[f.code]&&!isCg(TY[f.code])&&S.routes.some(r=>r.reg===f.reg));
    const to=renewal12.replacements();
    if(!from.length||!to.length){
      return '<section class="card planning-panel" id="renewal12"><h3>Fleet renewal</h3><p>'+
        (!from.length?'Assign a passenger aircraft to a route to plan a handover.':'An unassigned passenger aircraft or single-aircraft delivery is needed to plan a handover.')+
        '</p>'+(message?'<p role="status">'+escape(message)+'</p>':'')+history+'</section>';
    }
    if(!draft||!from.some(f=>f.reg===draft.from)||!to.some(e=>e.id===draft.to))
      draft={from:from[0].reg,to:to[0].id,start:date(Math.ceil((now()+HRMS)/(15*MIN))*15*MIN)};
    const changes=preview?.rows?.length?'<ul>'+preview.rows.map(x=>'<li><b>'+escape(renewal12.text(x.r))+'</b> · '+
      (x.error?escape(x.error):x.seats0+' → '+x.seats1+' seats · '+x.block+' min scheduled block')+'</li>').join('')+'</ul>':'';
    const estimate=preview?'<div class="planning-review"><h4>Handover review</h4>'+changes+
      (preview.error?'<p class="rd" role="status">'+escape(preview.error)+'</p>':
        '<p>Flight numbers, published timings and booked fares stay in place. The routes transfer together after the replacement is ready and the original rotation is complete.</p>'+
        (preview.crew?'<p class="am">'+escape(preview.crew)+'</p>':'')+
        '<button type="button" class="pri" data-renewal="save">Confirm handover</button>')+'</div>':'';
    return '<section class="card planning-panel" id="renewal12"><h3>Fleet renewal</h3>'+
      '<p>Schedule all routes on one aircraft to move to a compatible replacement.</p><div class="planning-fields">'+
      '<label>Outgoing aircraft <select data-renewal="from">'+from.map(f=>'<option value="'+escape(f.reg)+'"'+
        (f.reg===draft.from?' selected':'')+'>'+escape(f.reg)+' · '+escape(TY[f.code][1])+'</option>').join('')+'</select></label>'+
      '<label>Replacement aircraft <select data-renewal="to">'+to.map(e=>'<option value="'+escape(e.id)+'"'+
        (e.id===draft.to?' selected':'')+'>'+escape(e.aircraft.reg||'Unregistered order')+' · '+escape(TY[e.aircraft.code][1])+
        (e.order?' · due '+time(e.order.due):' · in fleet')+'</option>').join('')+'</select></label>'+
      '<label>Earliest start (UTC) <input type="datetime-local" data-renewal="start" value="'+escape(draft.start)+'"></label></div>'+
      '<button type="button" data-renewal="preview">Review handover</button>'+estimate+
      (message?'<p role="status">'+escape(message)+'</p>':'')+history+'</section>';
  }
  function refresh(){const node=document.querySelector('#renewal12');if(node)node.outerHTML=panel();}
  const before=netHome;
  netHome=function(page){const content=before.apply(this,arguments);return page==='flm'&&window.desktopFleet439?.showRenewal!==false?content+panel():content;};
  document.addEventListener('change',event=>{
    const field=event.target.dataset.renewal;
    if(!draft||!['from','to','start'].includes(field))return;
    draft[field]=event.target.value;preview=null;message='';
    refresh();document.querySelector('[data-renewal="'+field+'"]')?.focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    const action=event.target.closest('button[data-renewal]')?.dataset.renewal;
    if(!action||tab!=='flm')return;
    if(action==='outgoing'){
      const tail=S.renewal12Log?.[0]?.from;
      if(S.fleet.some(f=>f.reg===tail)){FSEL=tail;FLF='all';tab='fleet';render();window.scrollTo(0,0);}
      return;
    }
    const n=now();
    if(action==='cancel'){message=renewal12.cancel()||'Handover cancelled.';preview=null;}
    if(draft){
      const start=Date.parse(draft.start+'Z');
      if(action==='preview'){preview=renewal12.quote(draft.from,draft.to,start,n);message='';}
      if(action==='save'&&preview&&!preview.error){
        message=renewal12.schedule(draft.from,draft.to,start,preview.token,n)||'Aircraft handover scheduled.';
        preview=null;
      }
    }
    refresh();
    (document.querySelector('[data-renewal="'+action+'"]')||document.querySelector('#renewal12 button'))?.focus({preventScroll:true});
  });
})();
