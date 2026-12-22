(() => {
  'use strict';
  const esc=deskEscape;
  const media=matchMedia('(min-width: 961px) and (min-height: 551px) and (pointer: fine)');
  const assets='img/fleet-hangar/';
  const manufacturerArt={
    Airbus:{key:'airbus',logo:'svg'},
    Boeing:{key:'boeing',logo:'svg'},
    Embraer:{key:'embraer',logo:'png'}
  };
  const gates={KIN:['kingston-gate','Norman Manley International'],NAS:['nassau-gate','Lynden Pindling International']};
  const groundArt=new Set(['E175','E190','A320','A321','B738','B789']);
  const airport=code=>AP[code]?.city ? AP[code].city+' · '+code : code;
  let airline, query='', selected='', rosterScroll=0;
  let fleetSection='home';
  let marketAirline, maker='', family='', offerCode='', offerKind='', offerSort='price';

  const step=(action,label,value='')=>`<button type="button" data-desktop-fleet="${action}" data-fleet-value="${esc(value)}">${esc(label)}</button>`;
  const path=entries=>`<nav class="fleet439-path" aria-label="Fleet location">${entries.join('<span aria-hidden="true">/</span>')}</nav>`;
  const fleetLink=()=>step('home','‹ Fleet');
  const illustration=code=>`<span class="fleet439-type-art"><img loading="lazy" src="${esc(offBlocksSrc(code))}" alt=""></span>`;
  function manufacturerArtwork(name,code) {
    const art=manufacturerArt[name];
    if (!art) return illustration(code);
    const base=assets+'manufacturer-'+art.key;
    return `<span class="fleet439-manufacturer-art" data-manufacturer="${art.key}">
      <img class="fleet439-factory-exterior" src="${base}-exterior.png" alt="">
      <img class="fleet439-manufacturer-logo" src="${base}-logo.${art.logo}" alt=""></span>`;
  }
  const tile=(action,value,title,description,art)=>`<button type="button" class="fleet439-tile" data-desktop-fleet="${action}" data-fleet-value="${esc(value)}">
    ${art}<span class="fleet439-tile-text"><strong>${esc(title)}</strong><small>${esc(description)}</small></span><span class="fleet439-tile-arrow" aria-hidden="true">›</span></button>`;

  function view() {
    if (fleetSection==='hangar') return '<div class="fleet-workspace"><ob-fleet-hangar></ob-fleet-hangar></div>';
    const hangar=`<span class="fleet439-hero"><img src="${assets}maintenance.png" alt=""><img class="fleet439-parked" src="${assets}A320-ground.png" alt=""></span>`;
    const factory=`<span class="fleet439-hero"><img src="${assets}factory-exterior.png" alt=""></span>`;
    return `<section class="fleet-workspace"><h1>Fleet</h1><div class="fleet439-tiles">
      ${tile('hangar','','Hangar','Your aircraft and incoming deliveries',hangar)}
      ${tile('market','','Aircraft Market','Browse new, used and leased aircraft',factory)}</div></section>`;
  }

  function catalog(listings) {
    const available=new Set(listings.map(listing=>listing.t[0]));
    const makers=new Map();
    for (const type of T) {
      if (type[17]&&!available.has(type[0])) continue;
      const name=mkOf(type), group=faOf(type);
      if (!makers.has(name)) makers.set(name,new Map());
      const families=makers.get(name);
      if (!families.has(group)) families.set(group,[]);
      families.get(group).push(type);
    }
    return makers;
  }

  function marketView() {
    if (marketAirline!==S) { marketAirline=S; maker=family=offerCode=offerKind=''; offerSort='price'; }
    const listings=mkMk(), makers=catalog(listings), families=makers.get(maker);
    const models=families?.get(family);
    const crumbs=[fleetLink()];
    if (families) crumbs.push(step('maker','Aircraft Market'));
    if (models) crumbs.push(step('maker',maker,maker));
    if (offerCode&&models?.some(type=>type[0]===offerCode)) {
      crumbs.push(step('family',family,family));
      return `<section class="fleet-workspace">${path(crumbs)}<h1>${esc(TY[offerCode][1])}</h1>
        ${marketOffers(listings)}</section>`;
    }
    let title='Aircraft Market', prompt='Choose a manufacturer', cards;
    if (models) {
      title=family; prompt='';
      const locked=newLocked();
      cards=models.map(type=>marketModel(type,listings,locked)).join('');
    } else if (families) {
      title=maker; prompt='Choose an aircraft family';
      cards=[...families].map(([name,types])=>tile('family',name,name,
        types.length+' '+(types.length===1?'model':'models'),illustration(types[0][0]))).join('');
    } else {
      cards=[...makers].sort(([a],[b])=>a.localeCompare(b)).map(([name,groups])=>
        tile('maker',name,name,groups.size+' '+(groups.size===1?'family':'families'),
          manufacturerArtwork(name,groups.values().next().value[0][0]))).join('');
    }
    return `<section class="fleet-workspace">${path(crumbs)}<header class="fleet-heading"><div><h1>${esc(title)}</h1>
      ${prompt?`<p>${prompt}</p>`:''}</div></header><div class="fleet439-tiles ${models?'':'fleet439-catalog'}">${cards}</div></section>`;
  }

  function marketModel(type,listings,marketLock) {
    const [code,name,size,seats]=type;
    const offers=listings.filter(row=>row.t[0]===code);
    const used=offers.filter(row=>row.kind!=='lease').length, leases=offers.length-used;
    const newOrder=type[17]?'':marketLock||acLock(type)
      ? '<span class="fleet439-unavailable">New order locked</span>'
      : `<button type="button" data-ord="${code}">New · ${money(type[13])}</button>`;
    const actions=[newOrder,used?step('sale','Used · '+used,code):'',leases?step('lease','Lease · '+leases,code):''].join('');
    return `<article class="fleet-panel fleet439-model">${illustration(code)}<div class="fleet439-model-body">
      <h2>${esc(name)}</h2><p>${esc(size)} · ${type[23]?type[23]+' t payload':seats+' seats'}</p>
      <div class="fleet439-model-actions">${actions||'<span>No current offers</span>'}</div></div></article>`;
  }

  function marketOffers(listings) {
    const offers=listings.filter(row=>row.t[0]===offerCode&&(row.kind==='lease')===(offerKind==='lease'));
    offers.sort((a,b)=>offerSort==='age'?a.age-b.age:offerSort==='cond'?b.cond-a.cond:offerKind==='lease'?a.lease-b.lease:a.v-b.v);
    const sorting=[['price','Price'],['age','Age'],['cond','Condition']].map(([key,label])=>
      `<button type="button" data-desktop-fleet="sort" data-fleet-value="${key}" aria-pressed="${offerSort===key}">${label}</button>`).join('');
    return `<div class="fleet439-offer-bar"><strong>${offerKind==='lease'?'For lease':'For sale'}</strong>
      <div class="fleet-filters" role="group" aria-label="Sort aircraft listings">${sorting}</div></div>
      <div class="fleet439-tiles">${offers.length?offers.map(row=>mkU(row)).join(''):'<p class="fleet-panel">No matching listings right now.</p>'}</div>`;
  }

  function aircraftRow(aircraft,n) {
    const current=status(aircraft,n);
    const mx=aircraft.mx?.until>n ? aircraft.mx : null;
    const diversion=Object.values(S.dvs||{}).find(plan=>plan.reg===aircraft.reg&&plan.dep<=n&&n<plan.tA)
      ?.st?.find(leg=>leg.k==='g'&&leg.t0<=n&&n<leg.t1);
    const location=current.air ? '' : current.airport || diversion?.at ||
      (mx?.from ? status({...aircraft,mx:null},mx.from).airport : '');
    const gate=gates[location];
    const airborne=!!current.air;
    const scene=airborne?'ferry':mx?'maintenance':gate?.[0];
    const title=airborne?'In flight':mx?'Maintenance hangar':gate?(S.hubs?.includes(location)?'Gate':'Gate stopover'):'On the ground';
    return {key:'tail:'+aircraft.reg, aircraft, scene, title, airborne, location:airport(location)||'Location unavailable',
      caption:airborne?current.txt:mx?'Illustrative maintenance hangar':gate?.[1],
      status:airborne?'Airborne':mx?'In maintenance':current.cls==='rd'?'Unavailable':'On ground',
      activity:current.txt, check:mx?.kind, leased:aircraft.how==='lease'};
  }

  function orderRow(aircraft,index,n) {
    const code=aircraft.from?.[0];
    const underway=Number.isFinite(aircraft.fs)&&aircraft.fs<=n&&aircraft.due>n;
    const stops=(aircraft.stp||[]).filter(code=>AP[code]);
    let stop;
    if (underway&&stops.length&&AP[S.base]&&Number.isFinite(aircraft.from?.[1])&&Number.isFinite(aircraft.from?.[2])) {
      const duration=aircraft.due-aircraft.fs;
      const path=dlvPath({lat:aircraft.from[1],lon:aircraft.from[2]},AP[S.base],stops,duration);
      stop=stops[dlvAt(path,(n-aircraft.fs)/duration).g];
    }
    const airborne=underway&&!stop;
    const ready=aircraft.due<=n;
    const title=ready?'Delivery due':stop?'Refuelling stop':airborne?'Delivery ferry':aircraft.kind?'Being prepared':'In production';
    const location=airborne ? [code, S.base].filter(Boolean).join(' → ') : stop ? airport(stop) : ready ? airport(S.base) : airport(code)||aircraft.from?.[3]||'Origin pending';
    return {key:'order:'+(aircraft.reg||index), aircraft, index, title, airborne, location,
      scene:airborne?'ferry':!underway&&!ready&&!aircraft.kind&&code?'factory':gates[stop||(ready?S.base:code)]?.[0],
      caption:underway?([code,S.base].filter(Boolean).join(' → ')):!ready&&!aircraft.kind&&code?'Illustrative assembly hall':aircraft.from?.[3],
      status:title, activity:Number.isFinite(aircraft.due)?'Expected '+new Date(aircraft.due).toISOString().slice(0,16).replace('T',' ')+' UTC':'Delivery date pending'};
  }

  const model=row=>TY[row.aircraft.code][1];
  const name=row=>row.aircraft.reg||((row.aircraft.n||1)+' × '+model(row));

  function sceneMarkup(row) {
    const {aircraft, scene, airborne}=row;
    const graphic=airborne ? offBlocksSrc(aircraft.code,row.index!==undefined||!!aircraft.wgl)
      : groundArt.has(aircraft.code)?assets+aircraft.code+'-ground.png':'';
    return `<figure class="hangar439-stage" data-scene="${scene||'ground'}" data-model="${esc(aircraft.code)}">
      ${scene?`<img class="hangar439-background" src="${assets+scene}.png" alt="">`:''}
      ${graphic?`<div class="hangar439-art ${airborne?'':'hangar439-ground'}"><img src="${esc(graphic)}" alt="${esc(model(row))}${airborne?' in flight':' with landing gear extended'}"></div>`:
      '<p class="hangar439-missing">Ground artwork unavailable for this model</p>'}
      <div class="hangar439-scene"><strong>${esc(row.title)}</strong><span>${esc(row.location)}</span></div>
      ${row.caption?`<figcaption>${esc(row.caption)}</figcaption>`:''}</figure>`;
  }

  class DesktopFleetHangar extends HTMLElement {
    connectedCallback() {
      if (airline!==S) {airline=S;query='';selected='';rosterScroll=0;}
      const n=now();
      this.rows=S.fleet.filter(f=>TY[f.code]).map(f=>aircraftRow(f,n))
        .concat(S.orders.flatMap((order,index)=>TY[order.code]?[orderRow(order,index,n)]:[]));
      const incoming=S.orders.reduce((total,order)=>total+(order.n||1),0);
      this.innerHTML=`${path([fleetLink()])}<header class="fleet-heading"><div><h1>Fleet Hangar</h1><p>${S.fleet.length} aircraft · ${incoming} incoming</p></div>
        <div class="fleet-actions"><button data-fleet-action="maintenance">Maintenance planner</button>
        <button type="button" data-psgo="1">Paint Shop</button></div></header>
        <div class="hangar439-layout"><aside class="fleet-panel hangar439-roster" aria-label="Fleet roster">
        <input type="search" aria-label="Search Fleet Hangar" placeholder="Search tail, model or airport" value="${esc(query)}">
        <p class="hangar439-count" role="status"></p><div class="hangar439-rows"></div></aside>
        <div class="hangar439-display"></div></div>`;
      this.list=this.querySelector('.hangar439-rows');
      this.display=this.querySelector('.hangar439-display');
      this.updateRoster();
      this.list.scrollTop=rosterScroll;
      this.list.onscroll=()=>{rosterScroll=this.list.scrollTop;};
      this.querySelector('input').oninput=event=>{
        query=event.target.value;
        this.updateRoster();
        rosterScroll=0;
        this.list.scrollTop=0;
      };
      this.list.onclick=event=>{
        const button=event.target.closest('[data-hangar-tail]');
        if (!button) return;
        selected=button.dataset.hangarTail;
        this.updateSelection();
      };
    }

    updateRoster() {
      const words=query.trim().toLowerCase().split(/\s+/);
      this.visible=this.rows.filter(row=>{
        const text=[name(row),model(row),row.aircraft.code,row.location,row.caption,row.status].join(' ').toLowerCase();
        return words.every(word=>text.includes(word));
      });
      if (!this.visible.some(row=>row.key===selected)) selected=this.visible[0]?.key||'';
      this.querySelector('.hangar439-count').textContent=this.visible.length+' results';
      this.list.innerHTML=this.visible.map(row=>`<button type="button" data-hangar-tail="${esc(row.key)}">
        <strong>${esc(name(row))}</strong><span class="fleet-state">${esc(row.status)}</span>
        <small>${row.aircraft.reg?esc(model(row))+' · ':''}${esc(row.location)}</small></button>`).join('');
      this.updateSelection();
    }

    updateSelection() {
      for (const button of this.list.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.hangarTail===selected));
      const row=this.visible.find(item=>item.key===selected);
      if (!row) {
        this.display.innerHTML=`<p class="fleet-panel">${this.rows.length?'No aircraft match this search.':'No aircraft in your fleet yet. Visit Market to get started.'}</p>`;
        return;
      }
      const order=row.index!==undefined;
      const check=['A','C'].includes(row.check);
      this.display.innerHTML=sceneMarkup(row)+`<section class="fleet-panel hangar439-detail" aria-label="Selected aircraft">
        <header><div><h2>${esc(model(row))}</h2><p>${esc(name(row))} · ${order?row.status:row.leased?'Leased':'Owned'}</p></div>
        <button type="button" class="fleet-action" data-fleet-action="${order?'order':'aircraft'}" data-fleet-detail="${esc(order?row.index:row.aircraft.reg)}">${order?'View delivery':'View aircraft and rotation'}</button></header>
        <p>${esc(row.activity)}</p>
        ${check?`<button type="button" data-fleet-action="check" data-fleet-kind="${row.check}" data-fleet-detail="${esc(row.aircraft.reg)}">View ${row.check}-check</button>`:''}
      </section>`;
    }
  }
  customElements.define('ob-fleet-hangar',DesktopFleetHangar);
  window.desktopFleet439={media,view,marketView,get showRenewal(){return !media.matches||fleetSection==='hangar';}};
  document.addEventListener('click',event=>{
    if (!media.matches) return;
    if (event.target.closest('#tabs [data-t="flm"]')) fleetSection='home';
    const button=event.target.closest('[data-desktop-fleet]');
    if (!button||!['flm','used'].includes(tab)) return;
    const action=button.dataset.desktopFleet, value=button.dataset.fleetValue;
    if (action==='home'||action==='hangar') {fleetSection=action;tab='flm';}
    if (action==='market') {maker=family=offerCode=offerKind='';tab='used';}
    if (action==='maker') {maker=value;family=offerCode='';}
    if (action==='family') {family=value;offerCode='';}
    if (action==='lease'||action==='sale') {offerCode=value;offerKind=action;offerSort='price';}
    if (action==='sort') offerSort=value;
    render();
    if (action==='sort') {
      document.querySelector('[data-desktop-fleet="sort"][aria-pressed="true"]')?.focus({preventScroll:true});
    } else {
      window.scrollTo(0,0);
      const heading=document.querySelector('#view .fleet-workspace h1');
      if (heading) {heading.tabIndex=-1;heading.focus({preventScroll:true});}
    }
  },true);
  media.addEventListener('change',()=>{if(['flm','used'].includes(tab)&&S.hubs?.length&&!LOCKED)render();});
})();
