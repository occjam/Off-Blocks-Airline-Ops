(() => {
  'use strict';

  const esc = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const date = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'UTC'});
  const time = value => Number.isFinite(value)&&value>0 ? date.format(value)+' UTC' : 'Date pending';
  const labels = {all:'All',ground:'On ground',air:'Airborne',blocked:'Unavailable'};
  const typeName = item => TY[item.code]?.[1] || item.code;
  const note = message => `<p class="fleet-note">${message}</p>`;
  const panel = (id,title,button,content) => `<section class="fleet-panel" id="fleet-${id}"><header><h2>${title}</h2>${button}</header>${content}</section>`;
  const button = (action,label,detail='',kind='') => `<button type="button" class="fleet-action" data-fleet-action="${action}"${detail!==''?` data-fleet-detail="${esc(detail)}"`:''}${kind?` data-fleet-kind="${kind}"`:''}>${label}</button>`;
  const list = rows => `<ul class="fleet-list">${rows.map(row=>`<li>${row}</li>`).join('')}</ul>`;
  let filter='all', origin=null;

  function availability() {
    return S.fleet.map(aircraft=>{
      const current=status(aircraft);
      const state=current.air?'air':current.cls==='am'||current.cls==='rd'?'blocked':'ground';
      return {aircraft,current,state};
    });
  }

  function availabilityPanel(rows) {
    const ordered=rows.filter(row=>filter==='all'||row.state===filter)
      .sort((a,b)=>({blocked:0,air:1,ground:2}[a.state]-{blocked:0,air:1,ground:2}[b.state])||a.aircraft.reg.localeCompare(b.aircraft.reg));
    const filters=Object.entries(labels).map(([key,label])=>{
      const count=key==='all'?rows.length:rows.filter(row=>row.state===key).length;
      return `<button type="button" data-fleet-filter="${key}" aria-pressed="${filter===key}">${label} <b>${count}</b></button>`;
    }).join('');
    const entries=ordered.slice(0,5).map(({aircraft,current,state})=>button('aircraft',`<span><b>${esc(aircraft.reg)} · ${esc(typeName(aircraft))}</b><small>${esc(current.txt)}</small></span><span class="fleet-state" data-state="${state}">${labels[state]}</span>`,aircraft.reg));
    return panel('availability','Aircraft availability',button('list','My aircraft'),
      rows.length ? `<div class="fleet-filters" role="group" aria-label="Filter aircraft availability">${filters}</div>${entries.length?list(entries):note('No aircraft in this category.')}${ordered.length>5?note(`Showing 5 of ${ordered.length}. Open My aircraft to see the full fleet.`):''}` : note('No aircraft in service yet. Browse the Market to buy, lease or order an aircraft.'));
  }

  function maintenanceItems() {
    const checks = new Map();
    const add = (reg,kind,info) => checks.set(`${reg}|${kind}`,{reg,kind,...info});
    for (const [reg,kind,priority,message] of mxWarns()) {
      add(reg,kind,{label:priority==='rd'?'Overdue':'Due soon',priority:priority==='rd'?1:3,description:message});
    }
    const n=now();
    for (const aircraft of S.fleet) {
      const {reg,mx,mx10:plan}=aircraft;
      if (mx?.until>n&&['A','C'].includes(mx.kind)) {
        add(reg,mx.kind,{label:'In progress',priority:2,due:mx.until,description:`Expected back ${time(mx.until)}`});
      }
      if (!plan || !['A','C'].includes(plan.kind)) continue;
      const warning=checks.get(`${reg}|${plan.kind}`);
      const needsReview=plan.status==='review'||plan.start<=n;
      add(reg,plan.kind,{label:needsReview?'Needs review':warning?.label==='Overdue'?'Overdue · booked':'Scheduled',priority:needsReview?0:warning?.label==='Overdue'?1:4,due:plan.start,
        description:needsReview?`${time(plan.start)}${plan.reason?' · '+plan.reason:''}`:
          `${time(plan.start)}${warning&&warning.label!=='In progress'?' · '+warning.description:''}`});
    }
    return [...checks.values()].sort((a,b)=>a.priority-b.priority||(a.due??Infinity)-(b.due??Infinity)||a.reg.localeCompare(b.reg));
  }

  function maintenancePanel(checks) {
    const entries=checks.slice(0,5).map(check=>button('check',`<span><b>${esc(check.reg)} · ${check.kind}-check</b><small>${esc(check.description)}</small></span><span class="fleet-state" data-state="${check.priority<=1?'blocked':check.priority<=3?'attention':'planned'}">${esc(check.label)}</span>`,check.reg,check.kind));
    return panel('maintenance','Upcoming maintenance',S.fleet.length?button('maintenance','Maintenance planner'):'',
      entries.length?list(entries)+(checks.length>5?note(`Showing 5 of ${checks.length} checks.`):''):note('No upcoming checks or maintenance warnings.'));
  }

  function deliveries() {
    return S.orders.map((order,index)=>({order,index})).sort((a,b)=>(Number.isFinite(a.order.due)?a.order.due:Infinity)-(Number.isFinite(b.order.due)?b.order.due:Infinity)||a.index-b.index);
  }

  function deliveryPanel(rows) {
    const n=now();
    const entries=rows.slice(0,5).map(({order,index})=>{
      const kind=order.kind==='lease'?'Lease':order.kind==='own'?'Used purchase':'New order';
      const stage=Number.isFinite(order.due)&&order.due<=n?'Delivery due':!Number.isFinite(order.fs)?'On order':order.fs<=n?'Ferry underway':order.kind?'Being prepared':'In production';
      const arrival=time(order.due), reg=order.reg?' · '+esc(order.reg):'';
      return button('order',`<span><b>${order.n||1} × ${esc(typeName(order))}${reg}</b><small>${kind} · ${arrival}</small></span><span class="fleet-state" data-state="planned">${stage}</span>`,index);
    });
    return panel('deliveries','Incoming deliveries',rows.length?button('orders','All orders'):'',
      entries.length?list(entries)+(rows.length>5?note(`Showing the next 5 of ${rows.length} orders.`):''):note('No aircraft on order.'));
  }

  function view() {
    if (window.desktopFleet439?.media.matches) {
      return window.desktopFleet439.view();
    }
    const fleet=availability(), orders=deliveries(), maintenance=maintenanceItems();
    const first=S.fleet[0]||S.orders[0];
    const leased=S.fleet.reduce((n,aircraft)=>n+(aircraft.how==='lease'),0);
    const incoming=S.orders.reduce((n,order)=>n+(order.n||1),0);
    const total=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
    return `<div class="fleet-workspace"><div class="fleet-heading"><h1>Fleet</h1><div class="fleet-actions">${button('market','Market')}<button type="button" data-psgo="1">Paint Shop</button></div></div>
      <section class="fleet-hero" aria-label="Fleet summary"><dl>${total('Owned',fleet.length-leased)}${total('Leased',leased)}${total('Airborne',fleet.filter(row=>row.state==='air').length)}${total('Incoming',incoming)}</dl>${first?`<div class="fleet-art" aria-hidden="true">${brandAircraft(first)}</div>`:''}</section>
      <div class="fleet-grid">${availabilityPanel(fleet)}${maintenancePanel(maintenance)}${deliveryPanel(orders)}</div></div>`;
  }

  function open(action,detail,kind,fromHangar) {
    const aircraft=S.fleet.find(item=>item.reg===detail);
    if ((action==='aircraft'||action==='check')&&!aircraft) {render();return;}
    if (action==='order'&&!S.orders[Number(detail)]) {render();return;}
    let page='fleet';
    if (action==='market') page='used';
    if (action==='maintenance'||action==='check') page='mxt';
    FSEL=action==='aircraft'?aircraft.reg:null; RSEL=null; FLF='all';
    if (page==='used') shown=25;
    if (action==='check') window.selectMaintenanceCheck(aircraft.reg,kind);
    if (action==='order') ORO[Number(detail)]=true;
    origin={page,action,detail,kind,fromHangar,scroll:window.scrollY};
    tab=page;NVB=null;BACKTO=null;
    render();window.scrollTo(0,0);
    requestAnimationFrame(()=>{
      if (tab!==origin?.page) return;
      const order=action==='order'?Number(detail):0;
      const selector=action==='aircraft'?'.pfDetail':page==='mxt'?'#mxplan':action==='order'||action==='orders'?`[data-fin-order="${order}"]`:null;
      const target=selector&&document.querySelector('#view '+selector);
      if (target) {target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
    });
  }

  const beforeRender=render;
  render=function() {
    const search=document.activeElement?.closest('ob-fleet-hangar input');
    const prevChoice=document.activeElement?.dataset?.hangarTail;
    const result=beforeRender.apply(this,arguments);
    if (tab==='flm'&&search) document.querySelector('ob-fleet-hangar input')?.focus({preventScroll:true});
    if (tab==='flm'&&prevChoice) {
      [...document.querySelectorAll('[data-hangar-tail]')].find(el=>el.dataset.hangarTail===prevChoice)?.focus({preventScroll:true});
    }
    if (origin?.page===tab) {
      const container=document.querySelector('#view');
      if (container&&!container.querySelector('[data-fleet-back]')) {
        const desktop=window.desktopFleet439?.media.matches;
        if (!desktop&&origin.action==='market'&&container.querySelector('[data-market-step-back]')) return result;
        const fromHangar=origin.fromHangar&&!desktop;
        const profileBack=origin.action==='aircraft'&&(desktop||fromHangar);
        const previous=container.querySelector(profileBack?'[data-nbk],[data-bk],[data-fsx]':'[data-nbk],[data-bk]');
        const label=fromHangar?'Back to Hangar':'Back to Fleet';
        const back='<button type="button" class="fleet-back" data-fleet-back>'+label+'</button>';
        if (previous) previous.outerHTML=back;
        else container.insertAdjacentHTML('afterbegin',back);
      }
    } else if (origin) origin=null;
    return result;
  };

  document.addEventListener('click',event=>{
    if (event.target.closest('[data-fleet-back]')&&origin?.page===tab) {
      const saved=origin;origin=null;
      FSEL=null;RSEL=null;PBSK=1;if(PBH.at(-1)==='flm')PBH.pop();
      tab='flm';render();window.scrollTo(0,saved.scroll);
      [...document.querySelectorAll('[data-fleet-action]')].find(el=>el.dataset.fleetAction===saved.action&&(el.dataset.fleetDetail||'')===saved.detail&&(el.dataset.fleetKind||'')===saved.kind)?.focus({preventScroll:true});
      return;
    }
    if (tab!=='flm') return;
    const trigger=event.target.closest('.fleet-workspace [data-fleet-action],.fleet-workspace [data-fleet-filter]');
    if (!trigger) return;
    if (trigger.dataset.fleetFilter) {
      filter=trigger.dataset.fleetFilter;
      render();
      document.querySelector(`[data-fleet-filter="${filter}"]`)?.focus({preventScroll:true});
    } else {
      const fromHangar=trigger.dataset.fleetAction==='aircraft'&&!!trigger.closest('.hg-hangar-view');
      open(trigger.dataset.fleetAction,trigger.dataset.fleetDetail||'',trigger.dataset.fleetKind||'',fromHangar);
    }
  });

  window.fleet437={view};
})();
