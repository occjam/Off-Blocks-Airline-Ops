(()=>{
  'use strict';

  const escape=deskEscape;
  const time=n=>new Date(n).toISOString().slice(5,16).replace('T',' ')+' UTC';
  const names={hold:'Hold onward flight',standard:'Depart as planned',today:'Rebook later today',tomorrow:'Rebook tomorrow'};
  const empty='No eligible connections at risk in the next 24 hours.';
  let dialog, selected, preview, message='', restoreFocus;
  const button=(action,label,extra='')=>'<button type="button" data-passenger-recovery="'+action+'" '+extra+'>'+label+'</button>';

  function choicePanel(row){
    const at=now();
    const list=['today','tomorrow'].map(action=>{
      const seats=recovery9.alternatives(row,action,at);
      return {action,seats};
    });
    return '<section class="card pr9-review"><h3>'+escape(row.from+' → '+row.hub+' → '+row.dest)+'</h3>'+
      '<p>'+row.pax+' estimated connecting passengers · Inbound arrival '+time(row.arrival)+' · Onward departure '+time(row.actualDep)+'.</p>'+
      '<p>Allow '+CXMCT+' minutes to transfer. Hold costs and rebooking seats are estimates.</p><div class="pr9-decisions">'+
      '<div>'+button('hold',row.canHold?'Hold '+row.hold+' minutes':'Hold exceeds 60 minutes',row.canHold?'':'disabled')+
      '<small>'+(row.canHold?usd(row.holdCost)+' estimated operating cost':'No supported hold reaches this inbound')+'</small></div>'+
      '<div>'+button('standard',names.standard)+'<small>Missed travellers join the normal rebooking queue.</small></div>'+
      list.map(({action,seats})=>'<div>'+button(action,names[action],seats.length?'':'disabled')+
        '<small>'+(seats.length?seats.reduce((n,x)=>n+x.seats,0)+' estimated spare seats · first option '+time(seats[0].dep):'No estimated spare seats in this window')+'</small></div>').join('')+'</div>'+
      (preview?'<div class="planning-review"><p><b>'+names[preview]+'</b> · '+(preview==='hold'?
        'Adds time to the onward departure and can delay the next rotation. Missed travellers still enter the normal queue.':
        preview==='standard'?'Keeps the planned departure and rebooks missed travellers as space opens.':
        'Keeps the planned departure and limits rebooking to the selected UTC day. Seats remain subject to availability.')+
      '</p>'+button('confirm','Confirm decision','class="pri"')+'</div>':'')+'</section>';
  }

  function render(){
    const rows=recovery9.incidents(now());
    if(selected&&!rows.some(row=>row.out===selected.out)){selected=null;preview=null;}
    const plans=Object.values(S.pr9||{}).sort((a,b)=>a.dep-b.dep);
    const log=(S.pr9Log||[]).slice(0,10);
    dialog.innerHTML='<div class="pr9-header"><h2 id="pr9-title">Passenger Recovery</h2>'+
      '<div>'+button('refresh','Refresh')+' '+button('exit','Back to Ops')+'</div></div>'+
      '<p>Review an inbound delay and its onward flight at your hub.</p>'+
      (message?'<p role="status">'+escape(message)+'</p>':'')+
      '<div class="pr9-work"><section class="card pr9-incidents"><h3>Connections at risk</h3>'+
      (rows.length?rows.map((row,i)=>button('pick:'+i,escape(row.code+' · '+row.from+' → '+row.hub+' → '+row.dest)+
        '<small>'+row.pax+' estimated connections · '+time(row.dep)+'</small>',row.out===selected?.out?'class="pri"':'')).join(''):'<p>'+empty+'</p>')+
      '</section>'+(selected?choicePanel(selected):'')+'</div>'+
      '<section class="card"><h3>Confirmed decisions</h3>'+
      (plans.length?plans.map((p,i)=>'<div class="pr9-entry"><div><b>'+escape(p.code+' · '+p.hub+' → '+p.dest)+'</b>'+
        '<small>'+names[p.action]+' · '+time(p.dep)+(p.pending?' · awaiting inbound settlement':'')+'</small></div>'+
        (!p.pending&&p.dep>=now()+10*MIN?button('cancel:'+i,'Remove decision'):'')+'</div>').join(''):'<p>No confirmed decisions.</p>')+'</section>'+
      '<section class="card"><h3>Recent outcomes</h3>'+
      (log.length?log.map(row=>'<div class="pr9-entry"><div><b>'+escape(row.code+' · '+row.status)+'</b><small>'+
        row.carried+' kept · '+row.boarded+' rebooked · '+Math.max(0,row.queued-row.boarded-row.lost)+' waiting · '+row.lost+' unresolved</small></div></div>').join(''):
        '<p>No recovery outcomes recorded.</p>')+'</section>';
    dialog.onclick=event=>{
      const action=event.target.closest('button[data-passenger-recovery]')?.dataset.passengerRecovery;
      if(!action)return;
      const [kind,arg]=action.split(':');
      if(kind==='exit'){dialog.close();return;}
      if(kind==='pick'){selected=rows[Number(arg)];preview=null;message='';}
      if(kind==='refresh'){selected=rows.find(row=>row.out===selected?.out)||null;preview=null;message='';}
      if(names[kind]){preview=kind;message='';}
      if(kind==='confirm'&&selected&&preview){
        const error=recovery9.setPlan(selected.out,recovery9.fingerprint(selected),preview,now());
        message=error||'Decision saved.';
        selected=null;preview=null;
      }
      if(kind==='cancel'&&plans[Number(arg)]){
        message=recovery9.cancel(plans[Number(arg)].out,now())||'Decision removed.';
      }
      render();
      (dialog.querySelector('[data-passenger-recovery="'+action+'"]')||dialog.querySelector('[data-passenger-recovery="refresh"]'))?.focus({preventScroll:true});
    };
  }
  function open(){
    if(dialog||LOCKED||RLD||!NETOK||!S.hubs?.length||tab!=='opm')return;
    restoreFocus=document.activeElement;
    selected=preview=null;message='';
    dialog=document.createElement('dialog');
    dialog.id='pr9';
    dialog.setAttribute('aria-labelledby','pr9-title');
    document.body.append(dialog);
    render();
    dialog.addEventListener('close',()=>{dialog.remove();dialog=null;restoreFocus?.focus();restoreFocus=null;},{once:true});
    dialog.showModal();
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('#openPassengerRecovery'))open();
  });
  window.openPassengerRecovery=open;
})();
