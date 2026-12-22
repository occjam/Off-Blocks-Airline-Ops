(() => {
  'use strict';
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const dollars=value=>usd(Math.round(value));
  const stat=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>';
  const note=text=>'<p class="people-note">'+text+'</p>';
  const utc=ms=>new Date(ms).toISOString().slice(11,16)+' UTC';
  const roleName=key=>key.startsWith('C_')?'Cabin crew':'Pilots';
  let mode='readiness',managed=null,staffDraft=null,payDraft=null,message='';
  let groundHub=null,groundDraft=null;
  function groundForm(hub,key,count){
    const role=GROUND_TEAMS_439[key];
    const value=groundDraft?.key===key?groundDraft.target:count+1;
    return '<form class="people-ground-form" data-ground-form="'+key+'" data-ground-hub="'+esc(hub)+'" data-count="'+count+'">'+
      '<label>New staffing count ('+role.plural+')<input type="number" name="target" min="'+GNMIN[key]+'" max="'+(count+99)+'" required value="'+value+'"></label>'+
      '<div data-ground-quote aria-live="polite"></div><button class="pri">Confirm staffing</button></form>';
  }
  let groundAircraft='A320';
  function profilePreview(){
    const codes=[...new Set(['AT76','E175','A320','B789',...S.fleet.map(f=>f.code)])].filter(code=>TY[code]);
    const model=TY[groundAircraft],profile=groundProfile439(model);
    const options=codes.map(code=>'<option value="'+esc(code)+'"'+(code===groundAircraft?' selected':'')+'>'+esc(TY[code][1])+'</option>').join('');
    const category=model[2]==='Mid'||model[2]==='Narrow'?'Narrowbody':model[2]==='Wide'?'Widebody':'Regional';
    return '<section class="people-panel ground-profile"><h2>Aircraft staffing profile</h2><label for="ground-aircraft">Aircraft type</label><select id="ground-aircraft">'+options+'</select><dl>'+Object.entries(profile).map(([key,n])=>stat(GROUND_TEAMS_439[key].name,key==='op'?'1 per 3 flights':n+' '+(n===1?'agent':'agents'))).join('')+'</dl>'+note(category+' staffing standard for each departure. Operations agents can cover three simultaneous flights.')+'</section>';
  }
  function groundTeams(time){
    if(!S.hubs?.length)return '<section class="people-panel"><h2>Ground teams</h2>'+note('Choose a hub to manage your own ground teams.')+'</section>';
    if(!S.hubs.includes(groundHub)){groundHub=S.hubs.includes(S.base)?S.base:S.hubs[0];groundDraft=null}
    const hub=groundHub,config=gnCfg(hub),day=dayIdx(time);
    const profiles=[gnUtil(hub,day),gnUtil(hub,day+1)],hour=gnHr(time);
    const flights=ops.snapshot().list.filter(f=>f.o===hub&&f.dep*MIN>=time&&f.state!=='Cancelled'&&f.groundShortages.length>0);
    const cards=Object.entries(GROUND_TEAMS_439).map(([key,role])=>{
      const peak=Math.max(...profiles[0][key].slice(hour),...profiles[1][key].slice(0,hour));
      const count=config[key],required=Math.max(...groundSchedule439(hub,day).demand[key].slice(hour),...groundSchedule439(hub,day+1).demand[key].slice(0,hour));
      const shifts=groundShiftWindows439(hub,day,key);
      const roster=shifts.map(w=>utc(w.from)+' · '+w.count+(w.extra?' (+'+w.extra+' overtime)':'')).join(' | ');
      const status=peak>1?'Over capacity':peak>.85?'Near capacity':'Covered';
      const active=groundDraft?.key===key;
      return '<article class="people-panel ground-team" data-ground-team="'+key+'"><div class="ground-team-heading"><div><h3>'+role.name+'</h3>'+note(role.task)+'</div>'+
        '<span class="ground-team-status" data-over="'+(peak>1)+'">'+status+'</span></div>'+
        '<dl>'+stat('Staffed',count+' '+(count===1?role.unit:role.plural))+stat('Needed at peak',required)+stat('Peak workload',Math.round(peak*100)+'%')+'</dl>'+
        '<meter min="0" max="1" value="'+Math.min(1,peak)+'" aria-label="'+role.name+' capacity used"></meter>'+
        '<button type="button" data-ground-manage="'+key+'" aria-expanded="'+active+'">'+(active?'Close staffing':'Adjust staffing')+'</button>'+
        note('Today’s shifts · '+esc(roster))+(active?groundForm(hub,key,count):'')+'</article>';
    }).join('');
    const predictions=flights.slice(0,5).map(f=>'<button type="button" class="people-flight" data-people-flight="'+esc(f.id)+'"><span><b>'+esc(f.code)+' · '+esc(f.o+' → '+f.d)+'</b><small>'+utc(f.dep*MIN)+' · '+esc(f.groundShortages.map(g=>GROUND_TEAMS_439[g.role].name+' · '+g.missing+' '+(g.missing===1?'agent':'agents')+' short').join(' · '))+'</small></span><b>'+(f.groundDelay?'+'+f.groundDelay+' min':'Within turnaround')+' ↗</b></button>').join('');
    const ground=gnS(),dispute=ground.dis?.[hub];
    const strike=dispute&&dispute.until>time?(dispute.from<=time?' · Strike active':' · Strike notice'):'';
    const airport=AP[hub]?.city||hub;
    const outstations=new Set(S.routes.flatMap(r=>[r.o,r.d]).filter(a=>!S.hubs.includes(a)));
    const selector='<label class="ground-hub-label">Hub<select id="people-ground-hub">'+S.hubs.map(h=>'<option value="'+esc(h)+'"'+(h===hub?' selected':'')+'>'+esc(h+' · '+(AP[h]?.city||h))+'</option>').join('')+'</select></label>';
    queueMicrotask(()=>{const form=document.querySelector('[data-ground-form]');if(form)updateGroundForm(form)});
    return '<section class="people-panel ground-banner"><div><h2>'+esc(airport)+' ground teams</h2>'+
      note('Eight-hour regular shifts. Approved overtime extends the roster.')+'</div>'+selector+
      '<dl>'+stat('Hub staff morale',Math.round(gnMor(hub))+'%'+strike)+stat('Departures affected',flights.length)+'</dl></section>'+
      '<div class="ground-overview"><section class="ground-team-list" aria-label="Hub staffing">'+cards+'</section>'+
      '<aside><section class="people-panel"><h2>Departure impact</h2>'+note('Overlapping departures share the available agents. Select a flight to review its staffing and delay in OCC.')+
      (predictions||note('No team-related delays are forecast for this hub.'))+(flights.length>5?'<button type="button" data-t="opm">See more in OCC ↗</button>':'')+'</section>'+
      profilePreview()+'<section class="people-panel"><h2>Hub operations</h2><div class="ground-links"><button type="button" data-ground-link="crew">Pay, morale and overtime ↗</button><button type="button" data-ground-link="res">Equipment and stands ↗</button></div></section>'+
      (outstations.size?'<section class="people-panel"><h2>Third-party handlers</h2>'+note(outstations.size+' outstations use local handlers.')+'<button type="button" data-ground-link="out">Manage outstation contracts ↗</button></section>':'')+'</aside></div>';
  }
  function updateGroundForm(form){
    if(!groundDraft||groundDraft.key!==form.dataset.groundForm)return;
    const input=form.elements.target,key=groundDraft.key,amount=input.valueAsNumber,count=+form.dataset.count;
    const valid=input.checkValidity(),delta=amount-count;
    form.querySelector('button').disabled=!valid||delta===0;
    if(valid)groundDraft.target=amount;
    const setup=valid?Math.max(0,delta)*GNU[key].cap:0;
    const weekly=valid?delta*GNU[key].mo*(1+(gnS().pay?.[groundHub]||0))*12/52:0;
    form.querySelector('[data-ground-quote]').textContent=!valid?'Enter a whole staffing count.':
      'Setup '+dollars(setup*1e6)+' · '+(weekly<0?'−':weekly>0?'+':'')+dollars(Math.abs(weekly)*1e6)+' / week';
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('.people-workspace [data-ground-manage],.people-workspace [data-ground-link]');
    if(!button)return;
    message='';
    const {groundManage:key,groundLink:link}=button.dataset;
    if(link){ops.go('gnd',{hub:groundHub,section:link});return}
    const count=gnCfg(groundHub)[key];
    groundDraft=groundDraft?.key===key?null:{key,target:count+1};
    refresh(groundDraft?'[data-ground-form] input':'[data-ground-manage="'+key+'"]',!!groundDraft);
  });
  document.addEventListener('input',event=>{
    const form=event.target.closest?.('[data-ground-form]');
    if(form)updateGroundForm(form);
  });
  document.addEventListener('change',event=>{
    if(event.target.id==='ground-aircraft'&&Object.hasOwn(TY,event.target.value)){groundAircraft=event.target.value;refresh('#ground-aircraft');return}
    if(event.target.id!=='people-ground-hub')return;
    groundHub=event.target.value;groundDraft=null;message='';refresh('#people-ground-hub');
  });
  document.addEventListener('submit',event=>{
    const form=event.target;
    if(!form.dataset.groundForm)return;
    event.preventDefault();
    if(!groundDraft||!form.reportValidity())return;
    const key=groundDraft.key,count=+form.dataset.count,delta=form.elements.target.valueAsNumber-count;
    if(!delta)return;
    const problem=groundCapacityChange439(form.dataset.groundHub,key,delta,count);
    message=problem||GROUND_TEAMS_439[key].name+' staffing updated.';
    if(!problem)groundDraft=null;
    refresh(problem?'[data-ground-form] input':'[data-ground-manage="'+key+'"]');
  });


  function coverage(key,staff,usage){
    const qualified=staff.n[key],required=Math.ceil(usage.need/crCap(key));
    const queue=staff.q.filter(item=>item.k===key).sort((a,b)=>a.due-b.due);
    const trainees=queue.reduce((total,item)=>total+item.n,0);
    const shortage=Math.max(0,required-qualified);
    let available=qualified,coveredAt=0;
    if(shortage)for(const batch of queue){
      available+=batch.n;
      if(available>=required){coveredAt=batch.due;break}
    }
    return {key,qualified,required,queue,trainees,shortage,coveredAt,remaining:Math.max(0,shortage-trainees)};
  }
  function familyGroups(staff,usage){
    if(!staff)return [];
    return FAMS.flatMap(([id,name])=>{
      const groups=[id,'C_'+id].map(key=>coverage(key,staff,usage[key]));
      return groups.some(group=>group.qualified||group.required||group.trainees)?[{id,name,groups}]:[];
    }).sort((a,b)=>Math.max(...b.groups.map(g=>g.remaining))-Math.max(...a.groups.map(g=>g.remaining))||
      Math.max(...b.groups.map(g=>g.shortage))-Math.max(...a.groups.map(g=>g.shortage))||a.name.localeCompare(b.name));
  }
  function shortTime(at,time){
    return at<=time?'Due now':'In '+fmtD(at-time);
  }
  function trainingText(group,time){
    if(!group.trainees)return '—';
    const next=shortTime(group.queue[0].due,time);
    if(!group.shortage)return 'Next '+next.toLowerCase();
    if(!group.coveredAt)return 'Next '+next.toLowerCase()+' · '+group.remaining+' still needed';
    const full=shortTime(group.coveredAt,time);
    return 'Next '+next.toLowerCase()+' · Full coverage '+full.toLowerCase();
  }
  function staffing(group){
    const key=group.key,hireFee=CRK[key][3]*1e6;
    const training=(key.startsWith('C_')?1:2)*S.ratio*MIN;
    const draft=staffDraft?.key===key?staffDraft:{action:'hire',quantity:Math.max(1,Math.min(99,group.remaining))};
    const release=draft.action==='release'&&group.qualified>0;
    const max=release?Math.min(group.qualified,99):99;
    const amount=Math.min(max,draft.quantity);
    return '<form class="people-staffing" data-people-staffing="'+key+'" data-fee="'+hireFee+'" data-qualified="'+group.qualified+'"><div><b>Manage '+esc(CRK[key][1])+'</b>'+note('New hires train for '+fmtD(training)+' before they qualify.')+
      '</div><label>Action<select name="action"><option value="hire">Hire and train</option><option value="release"'+(release?' selected':group.qualified?'':' disabled')+'>Release qualified crew</option></select></label>'+
      '<label>Quantity<input name="quantity" type="number" min="1" max="'+max+'" value="'+amount+'" required></label>'+
      '<span class="people-staffing-cost" aria-live="polite">'+dollars((release?.25:1)*hireFee*amount)+'</span><button class="pri">Confirm staffing</button></form>';
  }
  function coverageRow(group,time){
    const scale=Math.max(1,group.required,group.qualified+group.trainees);
    const percent=n=>100*n/scale+'%';
    const bar='<div class="people-coverage-bar" role="img" aria-label="'+group.qualified+' qualified, '+group.trainees+' in training, '+group.required+' required"><span style="width:'+percent(group.qualified)+'"></span><span style="width:'+percent(group.trainees)+'"></span>'+(group.required?'<i style="left:'+percent(group.required)+'"></i>':'')+'</div>';
    const active=managed===group.key;
    return '<div class="people-coverage-row" id="team-'+group.key+'"><div><strong>'+roleName(group.key)+'</strong>'+bar+'</div>'+
      '<div><span class="people-mobile-label">Qualified / required</span><b>'+group.qualified+' / '+group.required+'</b>'+(group.shortage?'<small class="people-warn">'+group.shortage+' short</small>':'')+'</div>'+
      '<div><span class="people-mobile-label">Training</span><b>'+group.trainees+'</b><small>'+trainingText(group,time)+'</small></div>'+
      '<button type="button" aria-expanded="'+active+'" data-people-manage="'+group.key+'">'+(active?'Close':'Manage')+'</button></div>'+(active?staffing(group):'');
  }
  function riskPanel(staff,usage,time){
    const risks=[];
    if(staff&&S.routes.length){
      for(const flight of ops.snapshot().list){
        if(flight.dep*MIN<=time||['Airborne','Cancelled','Diverted'].includes(flight.state))continue;
        const f=S.fleet.find(item=>item.reg===flight.tail)||flight.f,t=TY[f.code];
        const at=(flight.at??flight.dep)*MIN;
        const roles=[crGrp(t),crCg(t)].filter(key=>{
          const trained=staff.q.filter(item=>item.k===key&&item.due<=at).reduce((total,item)=>total+item.n,0);
          return usage[key].need>(staff.n[key]+trained)*crCap(key)*1.3;
        });
        if(roles.length)risks.push({flight,roles});
      }
    }
    const rows=risks.slice(0,4).map(({flight,roles})=>'<button type="button" class="people-flight" data-people-flight="'+esc(flight.id)+'"><span><b>'+esc(flight.code)+' · '+esc(flight.o)+' → '+esc(flight.d)+'</b><small>'+roles.map(role=>esc(CRK[role][1])).join(' · ')+'</small></span><b>'+utc(flight.dep*MIN)+' ↗</b></button>');
    return '<section class="people-panel people-risk"><h2>Departures at risk'+(risks.length?' · '+risks.length:'')+'</h2>'+
      note(risks.length?'Crew forecast for the next 24 hours':'No departures are forecast to exceed crew coverage in the next 24 hours.')+rows.join('')+
      (risks.length>4?'<button type="button" data-t="opm">See all in OCC ↗</button>':'')+'</section>';
  }
  function costDetails(standby,staff){
    const ledger=S.led||{},week=S.bill==='week';
    const rows=[['Flight crew','Cost: Crew'],['Standby pay','Crew standby pay'],['Recruitment and training','Crew recruitment and training'],['Severance','Crew severance']];
    const next=staff?.due>now()?' · next bill '+new Date(staff.due).toISOString().slice(0,10)+' UTC':'';
    return '<details class="people-panel people-costs"><summary>Staffing costs <span>'+dollars(standby*1e6)+' standby / '+(week?'week':'month')+'</span></summary>'+
      note('Estimated pay for unused crew hours'+next)+
      '<h3>Recorded crew costs</h3><dl>'+rows.map(([label,key])=>stat(label,dollars(-(ledger[key]||0)))).join('')+'</dl></details>';
  }
  function readiness(families,staff,usage,time){
    const groups=families.flatMap(f=>f.groups),needed=groups.filter(g=>g.required>0);
    const gaps=needed.filter(g=>g.shortage),trainees=groups.reduce((sum,g)=>sum+g.trainees,0);
    const summary=!needed.length?'No crew required for the current schedule':!gaps.length?'Crew coverage meets the schedule':
      gaps.some(g=>g.remaining)?'Crew shortages need attention':'Training is scheduled to close the gaps';
    const stats=stat('Groups covered',needed.length-gaps.length+' / '+needed.length)+stat('Groups short',gaps.length)+stat('In training',trainees);
    const heading='<div class="people-readiness-head"><div><h2>'+summary+'</h2><dl>'+stats+'</dl></div><figure class="people-photo"><img src="img/crew-briefing-437.jpg" alt="Airline crew reviewing their briefing"></figure></div>';
    const coverage='<section class="people-panel people-coverage"><h2>Crew coverage</h2>'+
      note('Solid bars show qualified crew. Stripes show trainees. The marker shows the required headcount.')+
      (families.length?'<div class="people-coverage-head"><span>Team</span><span>Qualified / required</span><span>Training</span><span></span></div>'+
        families.map(f=>'<div class="people-family"><h3>'+esc(f.name)+'</h3>'+f.groups.map(g=>coverageRow(g,time)).join('')+'</div>').join(''):
        '<button data-t="routes">Plan a route</button>')+'</section>';
    const relief=families.length?'<details class="people-panel people-relief" id="people-relief"><summary>Relief crews</summary>'+dvCrewCard()+'</details>':'';
    return heading+'<div class="people-columns">'+coverage+'<aside>'+riskPanel(staff,usage,time)+relief+costDetails(staff?amt(crIdle()):0,staff)+'</aside></div>';
  }
  function payEstimate(key,standard,qualified,percent){
    const total=standard*percent/100;
    return stat('Est. weekly crew cost',dollars(total))+stat('Est. weekly cost per crew member',qualified?dollars(total/qualified):'—');
  }
  function payPanel(groups,time){
    const budget=crewWeeklyBudget(),staffed=groups.filter(g=>g.qualified>0);
    const total=Object.entries(budget).reduce((sum,[key,amount])=>sum+amount*crewPayPercent(key,time)/100,0);
    const cards=staffed.map(group=>{
      const key=group.key,rate=crewPayPercent(key,time),morale=Math.round(crewMorale(key,time)),target=Math.round(crewMoraleTarget(rate));
      const selected=payDraft?.key===key;
      const draft=selected?payDraft:null;
      return '<article class="people-panel people-pay-card" id="team-'+key+'"><header><span aria-hidden="true" class="people-avatar '+(key.startsWith('C_')?'cabin':'pilot')+'"></span><div><h3>'+esc(CRK[key][1])+'</h3>'+note(group.qualified+' qualified · '+rate+'% of standard pay')+'</div></header>'+
        '<div class="people-morale"><b>Morale '+morale+'%</b><span>'+(target===morale?'Steady':target>morale?'Rising toward '+target+'%':'Falling toward '+target+'%')+'</span></div>'+
        '<meter min="0" max="100" value="'+morale+'" aria-label="Crew morale"></meter><dl>'+payEstimate(key,budget[key],group.qualified,rate)+'</dl>'+
        '<button data-people-pay="'+key+'" aria-expanded="'+selected+'">'+(selected?'Close pay preview':'Adjust pay')+'</button>'+
        (draft?'<form data-people-pay-form="'+key+'" data-standard="'+budget[key]+'" class="people-pay-form"><label>Proposed pay (% of standard)<input name="percent" type="number" required min="75" max="130" step="1" value="'+draft.percent+'"></label><dl class="people-pay-preview" aria-live="polite"></dl><button class="pri">Confirm pay change</button></form>':'')+'</article>';
    }).join('');
    return '<section class="people-panel people-pay-summary"><h2>Estimated weekly crew cost</h2><strong>'+dollars(total)+'</strong>'+
      note('Scheduled flying and standby pay. Estimates exclude overtime, recruitment and severance. Pay changes affect future costs. Morale moves toward the forecast over seven days.')+'</section>'+
      (cards?'<div class="people-pay-grid">'+cards+'</div>':'<div class="people-panel">'+note('Hire and qualify pilots or cabin crew to adjust their pay.')+'</div>');
  }
  function view(){
    const time=now(),staff=S.crew||S.routes.length?crState():null,usage=staff?crUtil():null;
    const families=familyGroups(staff,usage),groups=families.flatMap(f=>f.groups);
    if(managed&&!groups.some(group=>group.key===managed))managed=null;
    if(payDraft&&!groups.some(group=>group.key===payDraft.key&&group.qualified))payDraft=null;
    const notice=esc(message);
    queueMicrotask(()=>{const pay=document.querySelector('.people-workspace [data-people-pay-form]');if(pay)updatePay(pay)});
    return '<div class="people-workspace"><h1 class="people-sr">People</h1><div class="people-toolbar">'+
      '<nav class="people-tabs" aria-label="People views"><button type="button" data-people-view="readiness" aria-pressed="'+(mode==='readiness')+'">Crew readiness</button>'+
      '<button type="button" data-people-view="pay" aria-pressed="'+(mode==='pay')+'">Pay &amp; morale</button>'+
      '<button type="button" data-people-view="ground" aria-pressed="'+(mode==='ground')+'">Ground teams</button></nav>'+
      (staff&&mode==='readiness'?'<label class="people-auto"><input id="crauto" type="checkbox" '+(staff.auto?'checked':'')+'> Auto-hire</label>':'')+'</div>'+
      '<div role="status" class="people-message">'+notice+'</div>'+
      (mode==='readiness'?readiness(families,staff,usage,time):mode==='pay'?payPanel(groups,time):groundTeams(time))+'</div>';
  }
  function updatePay(form){
    if(!payDraft||payDraft.key!==form.dataset.peoplePayForm)return;
    const input=form.elements.percent,num=input.valueAsNumber,valid=input.checkValidity();
    form.querySelector('button').disabled=!valid||num===payDraft.expected;
    if(!valid){form.querySelector('.people-pay-preview').textContent='Enter a whole percentage from 75 to 130.';return}
    payDraft.percent=num;
    const standard=+form.dataset.standard,current=standard*payDraft.expected/100,proposed=standard*num/100,delta=proposed-current;
    form.querySelector('.people-pay-preview').innerHTML=stat('Current weekly cost',dollars(current))+
      stat('Proposed weekly cost',dollars(proposed))+stat('Weekly difference',(delta<0?'−':delta>0?'+':'')+dollars(Math.abs(delta)))+
      stat('Morale in seven days',Math.round(crewMoraleTarget(num))+'%');
  }
  function updateStaffing(form){
    const release=form.elements.action.value==='release',quantity=form.elements.quantity;
    quantity.max=release?Math.min(99,+form.dataset.qualified):99;
    if(quantity.valueAsNumber>+quantity.max)quantity.value=quantity.max;
    if(quantity.checkValidity())staffDraft={key:form.dataset.peopleStaffing,action:form.elements.action.value,quantity:quantity.valueAsNumber};
    form.querySelector('.people-staffing-cost').textContent=quantity.checkValidity()?dollars(quantity.valueAsNumber*+form.dataset.fee*(release?.25:1)):'—';
  }
  function refresh(selector,scroll=false){
    render();
    const target=document.querySelector(selector);
    target?.focus({preventScroll:true});
    if(scroll)target?.scrollIntoView({block:'nearest'});
  }
  function focusRole(key){
    mode='readiness';managed=key;staffDraft=null;
    refresh('[data-people-manage="'+key+'"]',true);
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('.people-workspace [data-people-view],.people-workspace [data-people-manage],.people-workspace [data-people-pay],.people-workspace [data-people-flight]');
    if(!button)return;
    message='';
    const {peopleView:view,peopleManage:key,peoplePay:pay,peopleFlight:flight}=button.dataset;
    if(view){mode=view;payDraft=null;refresh('[data-people-view="'+view+'"]')}
    if(key){managed=managed===key?null:key;staffDraft=null;refresh('[data-people-manage="'+key+'"]')}
    if(pay){
      const rate=crewPayPercent(pay);
      payDraft=payDraft?.key===pay?null:{key:pay,expected:rate,percent:rate};
      refresh(payDraft?'[data-people-pay-form] input':'[data-people-pay="'+pay+'"]',!!payDraft);
    }
    if(flight)ops.openCrewFlight(flight);
  });
  document.addEventListener('input',event=>{
    const pay=event.target.closest?.('[data-people-pay-form]');
    if(pay)updatePay(pay);
    const staff=event.target.closest?.('[data-people-staffing]');
    if(staff)updateStaffing(staff);
  });
  document.addEventListener('change',event=>{
    const form=event.target.closest?.('[data-people-staffing]');
    if(form)updateStaffing(form);
  });
  document.addEventListener('submit',event=>{
    const form=event.target;
    const key=form.dataset.peopleStaffing,pay=form.dataset.peoplePayForm;
    if(!key&&!pay)return;
    event.preventDefault();
    if(!form.reportValidity())return;
    if(key&&Object.hasOwn(CRK,key)){
      const n=form.elements.quantity.valueAsNumber;
      if(form.elements.action.value==='release'){crRelease(key,n);message=''}
      else message=crHire(key,n)?n+' in training.':'Hiring could not be completed.';
      staffDraft=null;
      refresh('[data-people-manage="'+key+'"]');
    }
    if(pay&&payDraft?.key===pay){
      const percent=form.elements.percent.valueAsNumber;
      const applied=crewSetPay(pay,payDraft.expected,percent);
      message=applied?'Pay policy saved for '+CRK[pay][1]+'.':'Pay policy could not be saved. Review the current rate and try again.';
      payDraft=null;
      refresh('[data-people-pay="'+pay+'"]');
    }
  });
  function focusGround(hub,key){
    if(!S.hubs.includes(hub)||!Object.hasOwn(GROUND_TEAMS_439,key))return;
    mode='ground';groundHub=hub;groundDraft={key,target:gnCfg(hub)[key]+1};message='';
    ops.go('crew');
    requestAnimationFrame(()=>{
      if(tab!=='crew')return;
      const card=document.querySelector('[data-ground-team="'+key+'"]');
      card?.querySelector('input')?.focus({preventScroll:true});
      card?.scrollIntoView({block:'nearest'});
    });
  }
  window.people437={view,focusRole,focusGround};
})();
