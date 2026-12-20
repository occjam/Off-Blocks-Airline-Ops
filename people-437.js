(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const label = (name,value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  const moneyUsd = amount => usd(Math.round(amount));
  const currency = millions => moneyUsd(millions * 1e6);
  const roleNames = ['Pilots','Cabin crew'];
  const empty = message => `<p class="people-note">${message}</p>`;

  function groupFor(key, staff, utilization, alerts) {
    const usage = utilization[key];
    const capacity = crCap(key);
    const required = Math.ceil(usage.need / capacity);
    const employed = staff.n[key];
    const queue = staff.q.filter(entry=>entry.k===key);
    const training = queue.reduce((sum,entry)=>sum+entry.n,0);
    const eta = training ? Math.min(...queue.map(entry=>entry.due)) : 0;
    const gap = Math.max(0,required-employed);
    const alert = alerts.get(key);
    const afterTraining = (employed+training)*capacity;
    const state = alert ? (afterTraining>0&&usage.need/afterTraining<=1.02?'training':usage.u>1.3?'short':'stretched') : required===0?'idle':gap?'tight':'covered';
    const labels = {training:'Training pending',short:'At risk of cancellations',stretched:'Overtime pressure',idle:'No scheduled demand',tight:'Limited reserve',covered:'Covered'};
    return {key, employed, required, training, state, status:labels[state], eta,
      recruit:Math.max(0,Math.ceil(usage.need / capacity * 1.1)-employed-training)};
  }

  function groupSummary(group, name) {
    return `<div class="people-pool"><b>${name}</b><span>${group.employed} qualified · ${group.required} needed</span>${group.training?`<small>${group.training} in training</small>`:''}</div>`;
  }

  function groupControls(group, name) {
    const {key,employed,training,recruit,eta} = group;
    const fee = CRK[key][3];
    return `<section class="people-role" id="people-role-${key}" aria-label="${name}"><div class="people-role-title"><h3>${name}</h3><span class="people-status" data-state="${group.state}">${group.status}</span></div>
      ${training?empty(`${training} in training · next ready in ${fmtD(Math.max(0,eta-now()))}`):''}
      <div class="people-actions"><button type="button" data-crh="${key}|1">Hire 1 · ${currency(fee)}</button>
      <button type="button" data-crh="${key}|5">Hire 5 · ${currency(fee*5)}</button>
      ${recruit>0&&recruit!==1&&recruit!==5?`<button type="button" class="people-primary" data-crh="${key}|${recruit}">Hire ${recruit} · ${currency(fee*recruit)}</button>`:''}
      <button type="button" data-crr="${key}|1" ${employed?'':'disabled'}>Release 1 · ${currency(fee*.25)}</button></div></section>`;
  }

  function familyCard(family) {
    const {id, name, wire, groups} = family;
    const open = !!CRO[id];
    const status = wire ? wire.status : 'Covered';
    const state = wire ? wire.state : 'covered';
    return `<article class="people-family" id="people-family-${id}"><div class="people-family-head"><h3>${escape(name)}</h3><span class="people-status" data-state="${state}">${status}</span></div>
      <div class="people-family-coverage">${groups.map((group,i)=>groupSummary(group,roleNames[i])).join('')}</div>
      <button type="button" class="people-family-open" data-crt="${id}" aria-controls="people-controls-${id}" aria-expanded="${open}" aria-label="${open?'Hide':'Manage'} ${escape(name)} staffing">${open?'Hide staffing':'Manage staffing'}</button>
      <div class="people-controls" id="people-controls-${id}" ${open?'':'hidden'}>${open?groups.map((group,i)=>groupControls(group,roleNames[i])).join(''):''}</div></article>`;
  }

  function shortagePanel(shortages) {
    const content = shortages.map(group=>{
      const note = group.training ? ` · ${group.training} in training, next ready in ${fmtD(Math.max(0,group.eta-now()))}` : '';
      return `<button type="button" class="people-shortage" data-people-review="${group.key}"><span><b>${escape(CRK[group.key][1])}</b><small>${group.employed} qualified · ${group.required} needed${note}</small></span><span class="people-status" data-state="${group.state}">${group.status}</span></button>`;
    });
    return `<section class="people-panel" id="people-shortages"><h2>Shortages</h2>${content.join('')||empty('No crew shortages flagged for the current schedule.')}</section>`;
  }

  function costPanel(staff, standby, interval) {
    const ledger = S.led || {};
    const history = [ ['Flight crew', 'Cost: Crew'], ['Standby pay','Crew standby pay'],
      ['Recruitment and training','Crew recruitment and training'], ['Severance','Crew severance'] ];
    const line = (name,value) => `<div class="people-cost-row"><dt>${name}</dt><dd>${value}</dd></div>`;
    const next = staff?.due > now() ? ` · next bill ${new Date(staff.due).toISOString().slice(0,10)} UTC` : '';
    const hasData = history.some(([,key])=>ledger[key]);
    const period = Number.isFinite(S.ledT) && S.ledT>0 ? ` since ${new Date(S.ledT).toISOString().slice(0,10)}` : '';
    return `<section class="people-panel" id="people-costs"><h2>Staffing costs</h2><dl class="people-costs">${line('Estimated standby pay',`${currency(standby)} / ${interval}`)}</dl><p class="people-note">Pay for employed crew hours unused by the current schedule${next}.</p>
      <h3>Recorded crew costs</h3>${hasData?`<dl class="people-costs">${history.map(([name,key])=>line(name,moneyUsd(-(ledger[key]||0)))).join('')}</dl><p class="people-note">Ledger totals${period}.</p>`:empty('No crew costs have been recorded yet.')}</section>`;
  }

  function view() {
    const staff = S.crew || S.routes.length ? crState() : null;
    const utilization = staff ? crUtil() : null;
    const alerts = new Map(staff?crAlerts().map(alert=>[alert[2],alert]):[]);
    const priority = {short:0,stretched:1,training:2,tight:3,idle:4,covered:5};
    const families = staff ? FAMS.flatMap(([id,name])=>{
      const groups = [id,'C_'+id].map(key=>groupFor(key,staff,utilization,alerts));
      if (!groups.some(g=>g.required||g.employed||g.training)) return [];
      const wire = groups.filter(g=>g.required).sort((a,b)=>priority[a.state]-priority[b.state])[0];
      return [{id,name,groups,wire:wire||groups[0]}];
    }) : [];
    families.sort((a,b)=>priority[a.wire.state]-priority[b.wire.state] || a.name.localeCompare(b.name));
    const groups = families.flatMap(family=>family.groups);
    const needed = groups.filter(group=>group.required>0);
    const shortages = needed.filter(group=>alerts.has(group.key)).sort((a,b)=>priority[a.state]-priority[b.state]);
    const covered = needed.filter(group=>group.employed>=group.required).length;
    const training = groups.reduce((total,group)=>total+group.training,0);
    const interval = S.bill==='week' ? 'week' : 'month';
    const standby = staff ? amt(crIdle()) : 0;
    const crewCoverage = families.map(familyCard).join('') || `<div class="people-empty"><p>Your crew requirements appear when you schedule a route.</p><button type="button" data-t="routes">Plan a route</button></div>`;
    return `<div class="people-workspace"><div class="people-heading"><h1>People</h1>${staff?`<label class="people-auto"><input type="checkbox" id="crauto" ${staff.auto?'checked':''}> Auto-hire</label>`:''}</div>
      <div class="people-summary"><dl class="people-metrics">${label('Crew groups covered',needed.length?`${covered} / ${needed.length}`:'—')}${label('Groups with shortage alerts',shortages.length)}${label('In training',training)}${label(`Standby pay / ${interval}`,currency(standby))}</dl><figure class="people-photo"><img src="img/crew-briefing-437.jpg" width="1536" height="1024" alt="Airline crew reviewing their briefing in an airport terminal"></figure></div>
      <div class="people-grid">${shortagePanel(shortages)}<section class="people-panel" id="people-coverage"><header><h2>Crew coverage</h2>${staff?'<p class="people-note">Requirements follow your published schedule. Staff in training count when they qualify.</p>':''}</header>${crewCoverage}</section>${costPanel(staff,standby,interval)}</div>
      ${families.length&&typeof dvCrewCard==='function'?`<details class="people-panel people-relief"><summary>Relief crews</summary>${dvCrewCard()}</details>`:''}</div>`;
  }

  document.addEventListener('click', event => {
    const control = event.target.closest('.people-workspace [data-crt],.people-workspace [data-people-review]');
    if (!control) return;
    const review = control.dataset.peopleReview;
    const family = review ? review.replace(/^C_/,'') : control.dataset.crt;
    CRO[family] = !!review || !CRO[family];
    render();
    const button = document.querySelector(`.people-workspace [data-crt="${family}"]`);
    button?.focus({preventScroll:true});
    if (review) {
      const role = document.getElementById('people-role-'+review);
      role?.setAttribute('tabindex','-1');
      role?.focus({preventScroll:true});
      role?.scrollIntoView({block:'nearest'});
    }
  });

  window.people437 = {view};
})();
