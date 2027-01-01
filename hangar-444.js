/* Hangar capacity, fleet landing, and construction. */
(() => {
  'use strict';
  const BASE_STANDS = 5, APRON_STEP = 5;
  const START_BAYS = 2, MAX_BAYS = 4;
  const PROJECTS = {buy:{cost:12,hours:72}, expand:{cost:8,hours:48}, apron:{hours:48}};
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hubs = () => (S.hubs && S.hubs.length ? S.hubs : [S.base]).filter(Boolean);
  const slots = h => { const v = S.hangar && S.hangar[h]; return v > 0 ? v : BASE_STANDS; };
  const capacity = () => hubs().reduce((n, h) => n + slots(h), 0);
  const incoming = () => (S.orders || []).reduce((n, o) => n + (o.n || 1), 0);
  const used = () => S.fleet.length + incoming();
  const expandCost = h => 4 * (slots(h) / BASE_STANDS);
  const full = n => used() + n > capacity();
  const msg = () => 'Fleet parking full: ' + used() + ' of ' + capacity() + ' stands reserved. Expand apron parking in Fleet > Shop.';
  const capacityLabel = () => used() > capacity()
    ? used() + ' of ' + capacity() + ' stands reserved'
    : (capacity() - used()) + ' of ' + capacity() + ' stands available';

  flCap = function () { return 999; };
  const _buy = buy, _lease = leaseIt, _order = order;
  buy = function () { return full(1) ? toast(msg(), 1) : _buy.apply(this, arguments); };
  leaseIt = function () { return full(1) ? toast(msg(), 1) : _lease.apply(this, arguments); };
  order = function (code, nn) {
    const n = nn || +((document.querySelector('#q_' + code) || {}).value || 1);
    return full(n) ? toast(msg(), 1) : _order.apply(this, arguments);
  };

  const initialBuildings = () => [{id:1,bays:START_BAYS,due:0}];
  const buildings = hub => S.hangarBuildings?.[hub] || initialBuildings();
  const bayCapacity = hub => buildings(hub).reduce((n, item) => n + item.bays, 0);
  const baySlots = hub => hubs().includes(hub) ? buildings(hub).flatMap(item =>
    Array.from({length:item.bays},(_,index)=>({hangar:item.id,bay:index+1}))) : [];
  const hubName = hub => esc(AP[hub]?.city || hub);

  function completeBuilds(n) {
    let completed = false;
    for (const [hub, due] of Object.entries(S.hangarBuilds || {})) {
      if (!Number.isFinite(due) || due <= 0 || due > n) continue;
      S.hangar ||= {};
      S.hangar[hub] = slots(hub) + APRON_STEP;
      delete S.hangarBuilds[hub];
      log('Apron expansion complete at ' + hub + ' · ' + S.hangar[hub] + ' stands');
      completed = true;
    }
    for (const [hub, list] of Object.entries(S.hangarBuildings || {})) {
      for (const item of list) {
        if (!Number.isFinite(item.due) || item.due <= 0 || item.due > n) continue;
        item.bays = item.bays ? MAX_BAYS : START_BAYS;
        item.due = 0;
        log('Hangar ' + item.id + ' is ready at ' + hub + ' · ' + item.bays + ' bays');
        completed = true;
      }
    }
    return completed;
  }

  function quote(kind, hub, id) {
    if (!hubs().includes(hub) || !Object.hasOwn(PROJECTS, kind)) return null;
    const item = buildings(hub).find(building => building.id === id);
    if (kind === 'expand' && (!item || item.bays !== START_BAYS || item.due)) return null;
    if (kind === 'apron' && S.hangarBuilds?.[hub]) return null;
    return {kind,hub,id,cost:kind === 'apron' ? expandCost(hub) : PROJECTS[kind].cost,hours:PROJECTS[kind].hours};
  }

  function startBuild() {
    if (!reviewProject) return;
    const project = quote(reviewProject.kind, reviewProject.hub, reviewProject.id);
    if (!project) {reviewProject = null;render();return;}
    if (saveProblem437) return toast('Recover your save before starting construction.', 1);
    const {kind,hub,id,cost,hours} = project;
    if (S.cash < cost) return toast('Needs ' + money(cost), 1);
    const due = now() + hours * HR;
    LG(kind === 'apron' ? 'Apron expansion' : 'Hangar construction').cash -= cost;
    if (kind === 'apron') {
      S.hangarBuilds ||= {};
      S.hangarBuilds[hub] = due;
      log('Apron construction started at ' + hub + ' for ' + money(cost));
    } else {
      S.hangarBuildings ||= {};
      const list = S.hangarBuildings[hub] ||= initialBuildings();
      const item = kind === 'buy' ? {id:Math.max(...list.map(building => building.id)) + 1,bays:0,due} : list.find(building => building.id === id);
      if (kind === 'buy') list.push(item);
      else item.due = due;
      log('Hangar ' + item.id + ' construction started at ' + hub + ' for ' + money(cost));
    }
    reviewProject = null;
    save();
    toast('Construction started at ' + hub + '.');
    render();
  }

  let sub = null, reviewProject = null, returnFromShop = null, airline = null, selectedHub = null, selectedHangar = 1;
  const hubChoice = () => hubs().includes(selectedHub) ? selectedHub : hubs()[0];
  const hubSelect = hub => `<label class="hg-select">Hub <select data-hg-hub>${hubs().map(code=>`<option value="${esc(code)}"${code===hub?' selected':''}>${hubName(code)} · ${esc(code)}</option>`).join('')}</select></label>`;
  const timeLeft = due => Math.max(0, Math.ceil((due - now()) / HR));
  const buildState = due => timeLeft(due) ? 'Ready in ' + timeLeft(due) + ' h' : 'Finishing';
  const IMG = {market:'img/hangar/m-market.webp', maint:'img/hangar/m-maint.webp', orders:'img/hangar/m-orders.webp'};
  function scene() {
    let freight = !!S.unl?.frt, business = !!S.unl?.biz;
    for (const {code} of S.fleet.concat(S.orders || [])) {
      freight ||= isCg(TY[code]);
      business ||= code !== 'BE35' && BIZJ.includes(code);
      if (freight && business) break;
    }
    const variant = freight ? (business ? 'mixed' : 'freight') : (business ? 'business' : 'airliners');
    return 'img/hangar/fleet-' + variant + '.webp';
  }
  const card = (attr, img, title, line, right, kind = '') =>
    `<button type="button" class="fleet-action hg-card ${kind}" ${attr} style="background-image:url(${img})"><span class="hg-t"><b>${title}</b><small>${line}</small></span><span class="hg-r">${right}</span></button>`;


  const SIZE = {
    E175:{length:31.68,span:28.65,nose:[14.34,90.88],tile:'left top'},
    A320:{length:37.57,span:35.8,nose:[14.8,91.58],tile:'right top'},
    B738:{length:39.5,span:35.8,nose:[12.76,92.98],tile:'left bottom'},
    B789:{length:62.8,span:60.1,nose:[11.18,87.02],tile:'right bottom'}
  };
  const APRON_POSITIONS = [[13,58,31],[57,58,31],[11,75,34],[56,75,34],[9,92,38],[55,92,38]];
  function sceneAircraft(rows, hub, hangar, n) {
    const atHub = rows.filter(({aircraft,current,station})=>!current.air && station===hub && SIZE[aircraft.code]);
    const bayXs = hangar.bays===MAX_BAYS ? [21,40.5,60,79.5] : [32,69.5];
    const checks = maintenanceQueue440.assignedBays(hub,n).filter(slot=>slot.hangar===hangar.id && SIZE[slot.aircraft.code]);
    const parked = atHub.filter(({inCheck})=>!inCheck).slice(0,APRON_POSITIONS.length);
    const front = checks.map(({aircraft,bay})=>{
      const model = SIZE[aircraft.code];
      const width = (hangar.bays===MAX_BAYS?21:35) * model.span / 60.1;
      return `<span class="hg-nose" data-art-model="${aircraft.code}" style="--x:${bayXs[bay-1]}%;--y:${40-width*.27}%;--w:${width}%;--tile:${model.tile}"></span>`;
    }).join('');
    const apron = APRON_POSITIONS.map(([x,y,span],i)=>{
      const item = parked[i]?.aircraft;
      const model = item && SIZE[item.code];
      const bar = `<span class="hg-stop" style="--x:${x}%;--y:${y}%"></span>`;
      if (!item) return bar;
      const width = span * model.length / 62.8;
      return bar+`<img class="hg-apron-plane" alt="" data-art-model="${item.code}" src="img/hangar/scale-${item.code}.webp" style="--x:${x}%;--y:${y}%;--w:${width}%;--nose-x:${model.nose[0]}%;--nose-y:${model.nose[1]}%">`;
    }).join('');
    return front+apron;
  }

  function hangarView() {
    const hub = hubChoice();
    const ready = buildings(hub).filter(item => item.bays);
    const hangar = ready.find(item => item.id === selectedHangar) || ready[0];
    const art = 'img/hangar/hangar-' + (hangar.bays === MAX_BAYS ? 'four' : 'two') + '-bays.webp';
    const n = now();
    const rows = S.fleet.map(aircraft => {
      const current = status(aircraft,n);
      const mx = aircraft.mx;
      const inCheck = mx?.until>n && ['A','C'].includes(mx.kind);
      const station = current.airport || mx?.sharedMechanic?.station || (aircraft.occPosition?.at<=n ? aircraft.occPosition.airport : '');
      return {aircraft,current,station,inCheck};
    });
    const list = rows.map(({aircraft,current}) => {
      const model = TY[aircraft.code]?.[1] || aircraft.code;
      return `<li><button type="button" class="fleet-action hg-tail" data-fleet-action="aircraft" data-fleet-detail="${esc(aircraft.reg)}">
        <span><b>${esc(aircraft.reg)}</b><small>${esc(model)}</small></span>
        <span class="${esc(current.cls || '')}">${esc(current.txt)} <span aria-hidden="true">›</span></span></button></li>`;
    }).join('');
    return `<div class="fleet-workspace hg-hide hg-hangar-view"><button type="button" class="fleet-back" data-hg-back>Back to Fleet</button>
      <div class="hg-building"><div class="hg-selects">${hubSelect(hub)}<label class="hg-select">Hangar <select data-hg-building>${ready.map(item => `<option value="${item.id}"${item===hangar?' selected':''}>Hangar ${item.id} · ${item.bays} bays</option>`).join('')}</select></label></div>
      <div class="hg-ban" style="background-image:url(${art})" aria-hidden="true"><span class="hg-sign">${esc(S.name)}</span>${sceneAircraft(rows,hub,hangar,n)}</div><div class="hg-building-label"><h1>Hangar ${hangar.id}</h1><small>${hangar.bays} indoor bays · ${slots(hub)} apron stands</small></div></div>
      <section class="fleet-panel"><header><h2>Aircraft</h2></header>
      ${list ? `<ul class="fleet-list hg-list">${list}</ul>` : '<p class="fleet-note">No aircraft in service yet.</p>'}</section></div>`;
  }

  function shopView(fromHQ = false) {
    const back = fromHQ ? 'Shop' : returnFromShop === 'hangar' || window.desktopFleet439?.media.matches ? 'Hangar' : 'Fleet';
    const hub = hubChoice();
    const project = reviewProject && quote(reviewProject.kind,reviewProject.hub,reviewProject.id);
    if (project) {
      const {kind,id,cost,hours} = project;
      const name = kind === 'apron' ? 'Expand apron parking' : kind === 'expand' ? 'Expand Hangar ' + id : 'Buy Hangar ' + (Math.max(...buildings(hub).map(item=>item.id)) + 1);
      const benefit = kind === 'apron' ? '+' + APRON_STEP + ' stands' : '+' + START_BAYS + ' indoor bays';
      return `<div class="fleet-workspace hg-hide"><button type="button" class="fleet-back" data-hg-cancel>Back to Shop</button>
        <div class="fleet-heading"><h1>${name}</h1></div>
        <section class="fleet-panel hg-shop"><h2>${hubName(hub)} · ${esc(hub)}</h2>
        <p>${benefit} after ${hours} game hours</p><p>Due today <b>${money(cost)}</b></p>
        <p>Balance after purchase <b>${money(S.cash - cost)}</b></p>
        <button type="button" class="fleet-action" data-hg-start${S.cash < cost ? ' disabled' : ''}>${S.cash < cost ? 'Insufficient cash' : 'Start construction'}</button></section></div>`;
    }
    const rows = buildings(hub).map(item => {
      const action = item.due ? `<div><b>Under construction</b><small>${buildState(item.due)}</small></div>`
        : item.bays === MAX_BAYS ? '<small>Maximum size</small>'
        : `<button type="button" class="fleet-action" data-hg-review="expand" data-hg-id="${item.id}">Expand to ${MAX_BAYS} bays<small>${money(PROJECTS.expand.cost)} · ${PROJECTS.expand.hours} h</small></button>`;
      return `<div class="hg-hub"><div><b>Hangar ${item.id}</b><small>${item.bays} usable bays</small></div>${action}</div>`;
    }).join('');
    const due = S.hangarBuilds?.[hub];
    return `<div class="fleet-workspace hg-hide"><button type="button" class="fleet-back" data-hg-back>Back to ${back}</button>
      <div class="fleet-heading"><h1>${fromHQ ? 'Hangars &amp; apron' : 'Shop'}</h1>${hubSelect(hub)}</div>
      <section class="fleet-panel"><header><h2>Hangars</h2><b>${bayCapacity(hub)} usable bays</b></header>${rows}
      <div class="hg-hub"><button type="button" class="fleet-action" data-hg-review="buy">Buy a hangar · ${START_BAYS} bays<small>${money(PROJECTS.buy.cost)} · ${PROJECTS.buy.hours} h</small></button></div></section>
      <section class="fleet-panel" aria-label="Apron parking"><header><h2>Apron parking</h2><b>${slots(hub)} stands</b></header>
      <div class="hg-hub"><small>${capacityLabel()} across all hubs</small>${due ? `<div><b>Under construction</b><small>+${APRON_STEP} stands · ${buildState(due)}</small></div>`
        : `<button type="button" class="fleet-action" data-hg-review="apron">Add ${APRON_STEP} stands<small>${money(expandCost(hub))} · ${PROJECTS.apron.hours} h</small></button>`}</div></section></div>`;
  }

  function landing() {
    const fleet = S.fleet, inc = incoming();
    let mx = 0; try { mx = mxWarns().length; } catch (e) {}
    const first = !fleet.length && !inc;
    const hero = first ? `<section class="fleet-panel hg-first" style="background-image:url(${IMG.market})"><b>Get your first aircraft</b><small>Buy, lease or order from the Market. Maintenance and deliveries will show here once you have one.</small>
        <button type="button" class="fleet-action hg-go" data-fleet-action="market">Open the Market</button></section>` : '';
    const cards = [
      first ? '' : card('data-fleet-action="market"', IMG.market, 'Market', 'Buy, lease or order aircraft', '&rsaquo;'),
      card('data-hg-open="1"', scene(), 'Hangar', capacityLabel(), '&rsaquo;', 'hg-hangar-card'),
      fleet.length ? card('data-fleet-action="maintenance"', IMG.maint, 'Maintenance', mx ? mx + ' check' + (mx === 1 ? '' : 's') + ' due or overdue' : 'No checks due', mx ? '!' : '&rsaquo;') : '',
      inc ? card('data-fleet-action="orders"', IMG.orders, 'Deliveries', inc + ' aircraft on order', '&rsaquo;') : ''
    ].join('');
    return `<div class="fleet-workspace${fleet.length ? '' : ' hg-hide'}"><div class="fleet-heading"><h1>Fleet</h1><div class="fleet-actions"><button type="button" data-psgo="1">Paint Shop</button></div></div>${hero}<div class="hg-cards">${cards}</div></div>`;
  }

  const baseView = fleet437.view;
  fleet437.view = function () {
    if (sub === 'shop') return shopView();
    if (window.desktopFleet439?.media.matches) return baseView();
    return sub === 'hangar' ? hangarView() : landing();
  };

  const baseRender = render;
  render = function () {
    if (airline !== S || (tab !== 'flm' && tab !== 'fleet' && tab !== 'hqshop')) {
      sub = reviewProject = returnFromShop = selectedHub = null;
      selectedHangar = 1;
      airline = S;
    }
    return baseRender.apply(this, arguments);
  };

  document.addEventListener('click', e => {
    const fromHQ = tab === 'hqshop' && window.phoneHeadquarters?.inFacilities();
    if (tab !== 'flm' && !fromHQ) return;
    const trigger = e.target.closest('[data-hg-open],[data-hg-back],[data-hg-shop],[data-hg-review],[data-hg-cancel],[data-hg-start]');
    if (!trigger) return;
    if (fromHQ && trigger.hasAttribute('data-hg-back')) {
      reviewProject = null;
      window.phoneHeadquarters.backToShop();
      return;
    }
    if (trigger.hasAttribute('data-hg-start')) { startBuild(); return; }
    if (trigger.hasAttribute('data-hg-open')) sub = 'hangar';
    else if (trigger.hasAttribute('data-hg-shop')) { returnFromShop = sub; sub = 'shop'; }
    else if (trigger.hasAttribute('data-hg-back')) { sub = sub === 'shop' ? returnFromShop : null; reviewProject = null; }
    else if (trigger.hasAttribute('data-hg-review')) reviewProject = quote(trigger.dataset.hgReview,hubChoice(),Number(trigger.dataset.hgId));
    else reviewProject = null;
    render();
    window.scrollTo(0, 0);
  });

  document.addEventListener('change', e => {
    if (tab !== 'flm' && !(tab === 'hqshop' && window.phoneHeadquarters?.inFacilities())) return;
    if (e.target.matches('[data-hg-hub]')) {
      selectedHub = e.target.value;
      selectedHangar = 1;
      reviewProject = null;
    } else if (e.target.matches('[data-hg-building]')) selectedHangar = Number(e.target.value);
    else return;
    render();
  });

  const css = document.createElement('style');
  css.textContent = `.hg-hide~#renewal12{display:none}.hg-cards{display:grid;gap:12px}
.fleet-workspace .hg-card{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;width:100%;text-align:left;border:1px solid #284e62;border-radius:14px;color:#fff;padding:14px 16px;min-height:150px;background-size:cover;background-position:center;position:relative;overflow:hidden}
.hg-card::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#04101a00 44%,#04101ae6 100%)}
.hg-t,.hg-r,.hg-ban>div{position:relative}.hg-card b{display:block;font-size:21px;text-shadow:0 1px 6px #000}.hg-card small,.hg-ban small{display:block;color:#d3e6f2;font-size:13px;margin-top:2px;text-shadow:0 1px 5px #000}
.hg-r{font-size:22px;color:#83ebd9;font-weight:700;text-shadow:0 1px 5px #000}
.hg-first{padding:22px 16px;text-align:center;background-size:cover;background-position:center;position:relative;overflow:hidden;box-shadow:inset 0 0 0 100vmax #04101a99}.hg-first b{font-size:20px}.hg-first small{display:block;color:#d3e6f2;font-size:13px;margin-top:4px}.hg-go{margin-top:14px;width:100%;background:#2dd4bf;color:#04342c;border:0;border-radius:9px;font-weight:700;font-size:16px}
.fleet-workspace .hg-hangar-card,.fleet-workspace .hg-ban{aspect-ratio:3/2;min-height:0;background-position:center}
.fleet-workspace .hg-ban{position:relative;overflow:hidden;border-radius:14px;background-size:cover;display:flex;align-items:flex-end;padding:12px 16px;border:1px solid #284e62;margin:8px 0 12px}.hg-ban h1{margin:0;text-shadow:0 1px 8px #000}
.fleet-workspace .hg-ban{container-type:inline-size;padding:0;isolation:isolate}.hg-building-label{padding:5px 0 2px}
.hg-building-label h1{font-size:19px}.hg-building-label small{color:#a8c6d9}
.hg-sign{position:absolute;top:11.8%;left:39.2%;width:22.1%;height:6.1%;display:grid;place-items:center;overflow:hidden;white-space:nowrap;background:#edeef0;color:#13253b;font-size:1.83cqw;font-weight:800}
.hg-nose,.hg-stop,.hg-apron-plane{position:absolute;left:var(--x);top:var(--y)}
.hg-nose{width:var(--w);aspect-ratio:1.5;transform:translate(-50%,-50%);background:url(img/hangar/scale-front-atlas.webp) var(--tile)/200% 200% no-repeat}
.hg-apron-plane{width:var(--w);aspect-ratio:8/3;transform:translate(calc(-1 * var(--nose-x)),calc(-1 * var(--nose-y)));filter:drop-shadow(0 2px 1px #121c2677)}
.hg-stop{width:2px;height:2.6cqw;background:#ffd16b;transform:translate(-3px,-60%) rotate(8deg)}
.hg-selects{display:flex;gap:8px;flex-wrap:wrap}.hg-select{display:flex;align-items:center;gap:6px;color:#a8c6d9;font-size:13px}.hg-select select{min-height:42px;max-width:100%}.hg-building{min-width:0}.hg-list .hg-tail{display:flex;width:100%;justify-content:space-between;align-items:center;gap:8px;text-align:left}.hg-tail small,.hg-hub small{display:block;color:#a8c6d9;font-size:13px;margin-top:2px}.hg-tail>span:last-child{text-align:right}
@media (orientation:landscape) and (pointer:coarse) and (min-width:640px){
 .fleet-workspace.hg-hangar-view{grid-template-columns:minmax(0,2fr) minmax(0,3fr);align-items:start}
 .hg-hangar-view .fleet-back{grid-column:1/-1;justify-self:start;margin:0}
 .hg-hangar-view .hg-ban{margin:0}
}
.hg-hub{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-top:1px solid #284e62}.fleet-panel>header+.hg-hub{border-top:0}.hg-hub .fleet-action{text-align:center}.hg-shop{padding:16px}.hg-shop p{display:flex;justify-content:space-between;gap:10px}.hg-shop .fleet-action{margin-top:8px}`;
  document.head.appendChild(css);
  window.hangar444 = { capacity, used, slots, bayCapacity, baySlots, completeBuilds, shopView };
})();
