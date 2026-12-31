(() => {
  'use strict';
  const esc=deskEscape;
  const media=matchMedia('(min-width: 961px) and (min-height: 551px) and (pointer: fine)');
  const assets='img/fleet-hangar/';
  const otherMakers='Other manufacturers', groupedMakers='Sukhoi / Irkut / Ilyushin';
  const manufacturerArt={
    Airbus:['airbus',[26.5,40,47,17],'airbus.svg','png'],
    ATR:['atr',[35,27,31,17],'atr.jpg'],
    BAe:['bae',[36,34,28,14],'',null,'British Aerospace'],
    Beechcraft:['beechcraft',[30,35.5,42,12],'beechcraft.svg'],
    Boeing:['boeing',[28,36.5,44,16],'boeing.png','png'],
    Bombardier:['bombardier',[30,29,43,13],'bombardier.svg'],
    COMAC:['comac',[27,32,38,13],'comac.jpg'],
    Cessna:['cessna',[25,30,50,14],'cessna-horizontal.png'],
    'De Havilland Canada':['de-havilland-canada',[19,27,65,17],'de-havilland-canada.svg'],
    Embraer:['embraer',[28.5,32.5,43,16],'embraer.svg','png'],
    Fokker:['fokker',[33,37,34,13]],
    Gulfstream:['gulfstream',[29,34,45,10],'gulfstream.svg'],
    'McDonnell Douglas':['mcdonnell-douglas',[15.5,40,70,11]],
    [otherMakers]:['other',[29,31,42,12]],
    Saab:['saab',[40,28.5,28,12],'saab.svg'],
    [groupedMakers]:['sukhoi-irkut-ilyushin',[20,25,60,12]],
    Tupolev:['tupolev',[33,33.5,36,13]]
  };
  const categories={
    airliners:['Airliners','Regional jets, turboprops and passenger airliners','A20N'],
    business:['Business & corporate jets','Executive jets and corporate aircraft','C700'],
    freighters:['Freighters','Purpose-built cargo aircraft and passenger-to-freighter conversions','B77F'],
    light:['Light aircraft','Small utility aircraft, including the Cessna Caravan','C208']
  };
  const acquisitions={
    new:['Buy new','Order directly from a manufacturer','buy-new'],
    sale:['Buy second-hand','Browse available pre-owned aircraft','second-hand'],
    lease:['Lease','Browse aircraft offered by lessors','lease']
  };
  const gates={KIN:['kingston-gate','Norman Manley International'],NAS:['nassau-gate','Lynden Pindling International']};
  const groundArt=new Set(['E175','E190','A320','A321','B738','B789']);
  const airport=code=>AP[code]?.city ? AP[code].city+' · '+code : code;
  let airline, query='', selected='', rosterScroll=0;
  let fleetSection='home';
  let marketAirline, category='', method='', browsingMakers=false, maker='', family='', offerCode='', offerSort='price';

  const step=(action,label,value='')=>`<button type="button" data-desktop-fleet="${action}" data-fleet-value="${esc(value)}">${esc(label)}</button>`;
  const path=entries=>`<nav class="fleet439-path" aria-label="Fleet location">${entries.join('<span aria-hidden="true">/</span>')}</nav>`;
  const fleetLink=()=>step('home','‹ Fleet');
  const illustration=code=>`<span class="fleet439-type-art"><img loading="lazy" src="${esc(offBlocksSrc(code))}" alt=""></span>`;
  function manufacturerArtwork(name) {
    const [key,[x,y,w,h],mark,ext='jpg',label=name]=manufacturerArt[name]||manufacturerArt[otherMakers];
    const logo=mark?`<img loading="lazy" src="${assets}marks/${mark}" alt="">`:`<b>${esc(label)}</b>`;
    return `<span class="fleet439-manufacturer-art" data-manufacturer="${key}">
      <img class="fleet439-factory-exterior" loading="lazy" src="${assets}manufacturer-${key}-exterior.${ext}" alt="">
      <span class="fleet439-factory-sign" aria-hidden="true" style="--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%">${logo}</span></span>`;
  }
  const tile=(action,value,title,description,art)=>`<button type="button" class="fleet439-tile" data-desktop-fleet="${action}" data-fleet-value="${esc(value)}">
    ${art}<span class="fleet439-tile-text"><strong>${esc(title)}</strong>${description?`<small>${esc(description)}</small>`:''}</span><span class="fleet439-tile-arrow" aria-hidden="true">›</span></button>`;

  function view() {
    if (fleetSection==='hangar') return '<div class="fleet-workspace"><ob-fleet-hangar></ob-fleet-hangar></div>';
    const hangar=`<span class="fleet439-hero"><img src="${assets}maintenance.png" alt=""><img class="fleet439-parked" src="${assets}A320-ground.png" alt=""></span>`;
    const factory=`<span class="fleet439-hero"><img src="${assets}factory-exterior.png" alt=""></span>`;
    return `<section class="fleet-workspace"><h1>Fleet</h1><div class="fleet439-tiles">
      ${tile('hangar','','Hangar','Your aircraft and incoming deliveries',hangar)}
      ${tile('market','','Aircraft Market','Browse new, used and leased aircraft',factory)}</div></section>`;
  }

  function marketCategory(type) {
    if (isCg(type)) return 'freighters';
    if (['C208','BE35'].includes(type[0])) return 'light';
    return BIZJ.includes(type[0])?'business':'airliners';
  }

  function marketRows() {
    return mkMk().filter(row=>method==='lease'?row.kind==='lease':row.kind!=='lease');
  }

  function catalog(listings) {
    const types=method==='new'?T.filter(type=>!type[17]):[...new Map(listings.map(row=>[row.t[0],row.t])).values()];
    const makers=new Map();
    for (const type of types) {
      if (marketCategory(type)!==category) continue;
      const [name,group]=type[0]==='C208'?['Cessna','Caravan']:[mkOf(type),faOf(type)];
      if (!makers.has(name)) makers.set(name,new Map());
      const families=makers.get(name);
      if (!families.has(group)) families.set(group,[]);
      families.get(group).push(type);
    }
    return makers;
  }

  function countLabel(count,singular,plural=singular+'s') {
    return count+' '+(count===1?singular:plural);
  }

  function chooseAcquisition() {
    const prefix=category==='airliners'?'':category+'-';
    return Object.entries(acquisitions).map(([key,[label,,photo]])=>
      tile('method',key,label,'',`<span class="fleet439-market-scene"><img src="${assets}acquisition/${prefix}${photo}-off-blocks.jpg" alt=""></span>`)).join('');
  }

  function makerCards(makers) {
    if (maker===otherMakers) {
      const count=makers.get(groupedMakers)?.size||0;
      return tile('manufacturer',groupedMakers,groupedMakers,count?countLabel(count,'family','families'):'No aircraft available',manufacturerArtwork(groupedMakers))+
        (makers.has(otherMakers)?tile('manufacturer',otherMakers,'Other aircraft families',countLabel(makers.get(otherMakers).size,'family','families'),manufacturerArtwork(otherMakers)):'');
    }
    const names=[...makers.keys()].filter(name=>name!==groupedMakers&&name!==otherMakers).sort((a,b)=>a.localeCompare(b));
    names.push(otherMakers);
    return names.map(name=>tile(name===otherMakers?'other':'manufacturer',name,name,
      name===otherMakers?'Includes Sukhoi, Irkut and Ilyushin':countLabel(makers.get(name).size,'family','families'),
      manufacturerArtwork(name))).join('');
  }

  function familyCards(makers) {
    const groups=maker?[[maker,makers.get(maker)||new Map()]]:[...makers].sort(([a],[b])=>a.localeCompare(b));
    return groups.flatMap(([name,families])=>[...families].sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true})).map(([group,types])=>{
      const sample=types.find(type=>type[0]===categories[category][2])||types[0];
      return tile('family',name+'|'+group,group,(maker?'':name+' · ')+countLabel(types.length,'model'),illustration(sample[0]));
    })).join('');
  }

  function marketHelp(title,details) {
    const description=Array.isArray(details)?'<dl>'+details.map(([label,text])=>`<dt>${esc(label)}</dt><dd>${esc(text)}</dd>`).join('')+'</dl>':`<p>${esc(details)}</p>`;
    return `<button class="fleet439-info" type="button" data-desktop-fleet="info" aria-label="${esc(title)} information" aria-haspopup="dialog">i</button>
      <dialog class="fleet439-help" aria-labelledby="fleet439-help-title">
        <header><h2 id="fleet439-help-title">${esc(title)} information</h2><form method="dialog"><button type="submit" autofocus>Close</button></form></header>
        ${description}</dialog>`;
  }

  function marketView() {
    if (marketAirline!==S) { marketAirline=S; resetMarket(); }
    const crumbs=[fleetLink()];
    let title='Aircraft Market', context='', help=Object.values(categories), body='', cards='', grid='fleet439-tiles';
    if (!category) {
      cards=Object.entries(categories).map(([key,[label,,code]])=>tile('category',key,label,'',illustration(code))).join('');
      grid+=' fleet439-compact-choices';
    } else {
      const label=categories[category][0];
      crumbs.push(step('market','Aircraft Market'));
      if (!method) {
        title=label;
        help=Object.values(acquisitions);
        cards=chooseAcquisition();
        grid+=' fleet439-compact-choices fleet439-compact-methods';
      } else {
        const listings=method==='new'?[]:marketRows();
        const makers=catalog(listings);
        crumbs.push(step('category',label,category));
        context=label+' · '+acquisitions[method][0];
        grid+=' fleet439-catalog';
        if (method!=='new'&&(browsingMakers||maker||family)) crumbs.push(step('all-families','All families'));
        if (maker) crumbs.push(step('manufacturers','Manufacturers'));
        if (maker===groupedMakers) crumbs.push(step('other',otherMakers));
        if (family) crumbs.push(step('manufacturer',maker,maker));
        if (offerCode) {
          title=TY[offerCode][1];
          crumbs.push(step('family',family,maker+'|'+family));
          help=method==='lease'?'Review the rent, deposit and lessor terms before confirming.':'Review the price and aircraft condition before confirming.';
          body=marketOffers(listings);
        } else if (family) {
          title=family;
          help='Review aircraft specifications and available offers for this family.';
          const locked=method==='new'&&newLocked();
          cards=(makers.get(maker)?.get(family)||[]).map(type=>marketModel(type,listings,locked)).join('');
        } else if (browsingMakers) {
          title=maker||'Manufacturers';
          help='Select a factory to see the aircraft families available for this acquisition method.';
          cards=makerCards(makers);
          grid+=' fleet439-manufacturers';
        } else {
          title=maker||'Aircraft families';
          help=method==='new'?'Select a family to see aircraft available for manufacturer orders.':
            'Select a family to see eligible models. Browse by manufacturer opens the factory tiles.';
          if (method!=='new') body=`<div class="fleet439-market-tools">${step('manufacturers','Browse by manufacturer')}</div>`;
          cards=familyCards(makers);
        }
      }
    }
    if (!offerCode) body+=cards?`<div class="${grid}">${cards}</div>`:'<p class="fleet-panel">No aircraft are available in this group.</p>';
    return `<section class="fleet-workspace fleet439-market">${path(crumbs)}<header class="fleet-heading"><div>
      <div class="fleet439-market-title"><h1>${esc(title)}</h1>${marketHelp(title,help)}</div>
      ${context?`<p>${esc(context)}</p>`:''}</div></header>${body}</section>`;
  }

  function marketModel(type,listings,marketLock) {
    const [code,name,size,seats]=type;
    const count=listings.filter(row=>row.t[0]===code).length;
    const reason=marketLock?'New orders unlock at Level '+marketLock:method==='new'?acLock(type):'';
    const action=method!=='new'?step('offers','View '+countLabel(count,'listing'),code):reason?
      `<span class="fleet439-unavailable">${esc(reason)}</span>`:
      step('order', (type[14]==='upcoming'?'Preorder':'Order new')+' · '+money(type[13]),code);
    return `<article class="fleet-panel fleet439-model">${illustration(code)}<div class="fleet439-model-body">
      <h2>${esc(name)}</h2><p>${esc(size)} · ${type[23]?type[23]+' t payload':seats+' seats'}</p>
      <div class="fleet439-model-actions">${action}</div></div></article>`;
  }

  function marketOffers(listings) {
    const leasing=method==='lease';
    const offers=listings.filter(row=>row.t[0]===offerCode).map(row=>({row,quote:leasing?minOffer(row):null}));
    const price=offer=>leasing?(offer.quote?.lease??Infinity):offer.row.v;
    offers.sort((a,b)=>offerSort==='age'?a.row.age-b.row.age:offerSort==='cond'?b.row.cond-a.row.cond:price(a)-price(b));
    const sorting=[['price','Price'],['age','Age'],['cond','Condition']].map(([key,label])=>
      `<button type="button" data-desktop-fleet="sort" data-fleet-value="${key}" aria-pressed="${offerSort===key}">${label}</button>`).join('');
    const cards=offers.map(({row,quote})=>{
      const seller=leasing?(quote?.les?.n||LESM[row.les]?.n||'Lessor'):(row.seller?.n||'Seller');
      const cost=leasing?(quote?money(amtL(quote.lease))+(S.bill==='week'?'/wk':'/mo'):'Lease unavailable'):money(row.v);
      const [code,name,,seats]=row.t;
      const capacity=row.t[23]?row.t[23]+' t payload':seats+' seats';
      return `<article class="fleet-panel fleet439-model fleet439-offer">
        <header class="fleet439-offer-heading"><div><h2>${esc(name)}</h2>
        <small>${esc(row.year)} · ${esc(capacity)}</small></div><strong>${esc(cost)}</strong></header>
        ${illustration(code)}<div class="fleet439-model-body">
        <p>${leasing?'Leased by ':'Sold by '}${esc(seller)}</p>
        <div class="fleet439-offer-condition"><span>Condition</span>
        <meter min="0" max="100" value="${esc(row.cond)}" aria-label="Aircraft condition"></meter><b>${esc(row.cond)}%</b></div>
        <dl class="fleet439-offer-facts"><dt>Flight hours</dt><dd>${row.fh.toLocaleString()}</dd>
        <dt>Next C-check</dt><dd>${Math.round(row.cdue*270).toLocaleString()} FH</dd>
        ${quote?`<dt>Deposit</dt><dd>${esc(money(quote.dep))}</dd>`:''}</dl>
        ${!leasing||quote?`<div class="fleet439-model-actions">${step('deal','Review '+(leasing?'lease':'purchase'),row.id)}</div>`:''}
        </div></article>`;
    }).join('');
    return `<div class="fleet439-offer-bar"><strong>${offers.length} aircraft ${leasing?'for lease':'for sale'}</strong>
      <div class="fleet-filters" role="group" aria-label="Sort aircraft listings">${sorting}</div></div>
      <div class="fleet439-tiles fleet439-offers">${cards||'<p class="fleet-panel">No matching listings right now.</p>'}</div>`;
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
        <div class="fleet-actions"><button type="button" data-hg-shop>Shop</button><button data-fleet-action="maintenance">Maintenance planner</button>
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

  function resetMarket() {
    category=method=maker=family=offerCode='';
    browsingMakers=false;
    offerSort='price';
  }

  const originalDrawDeal=drawDeal;
  let displayedDeal, displayedListing;
  drawDeal=function() {
    const result=originalDrawDeal.apply(this,arguments);
    const overlay=document.getElementById('deal');
    if (!overlay) {
      displayedDeal=displayedListing=null;
      return result;
    }
    if (!media.matches||tab!=='used'||DEAL?.k!=='used'||!DEAL.wz) {
      overlay.removeAttribute('data-desktop-acquisition');
      return result;
    }
    if (displayedDeal!==DEAL) {
      displayedDeal=DEAL;
      displayedListing=mkMk().find(row=>row.id===DEAL.id);
    }
    const listing=displayedListing;
    if (!listing) {
      overlay.removeAttribute('data-desktop-acquisition');
      return result;
    }
    showDesktopAcquisition(overlay,listing);
    return result;
  };

  function showDesktopAcquisition(overlay,listing) {
    const lease=DEAL.mode==='lease',type=listing.t;
    const stages=acqStages(DEAL,type),current=stages[DEAL.i||0];
    const header=overlay.querySelector('.ih'),footer=overlay.querySelector('.ft');
    if (!header||!footer) return;
    const title=lease?'Aircraft lease':'Second-hand purchase';
    const counterparty=lease?(LESM[DEAL.ls||listing.les]?.n||'Lessor'):(listing.seller?.n||'Seller');
    const shell=document.createElement('div');
    shell.className='fleet439-acquisition';
    shell.innerHTML=`<aside class="fleet439-acquisition-aircraft" aria-label="Selected aircraft">
      ${illustration(type[0])}<div><h2>${esc(type[1])}</h2>
      <p>${esc(type[0])} · ${esc(type[23]?type[23]+' t payload':type[3]+' seats')}</p>
      <dl><dt>${lease?'Lessor':'Seller'}</dt><dd>${esc(counterparty)}</dd>
      <dt>Year</dt><dd>${esc(listing.year)}</dd>
      <dt>Condition</dt><dd>${esc(listing.cond)}%</dd>
      <dt>Flight hours</dt><dd>${listing.fh.toLocaleString()}</dd></dl></div></aside>
      <section class="fleet439-acquisition-panel" aria-label="${title}"></section>`;
    const panel=shell.querySelector('section');
    const progress=document.createElement('ol');
    progress.className='fleet439-acquisition-progress';
    progress.setAttribute('aria-label',title+' steps');
    for (const key of stages) {
      const label=document.createElement('li');
      label.textContent=ACQ_LB[key];
      if (key===current) label.setAttribute('aria-current','step');
      progress.append(label);
    }
    header.append(progress);
    const detail=document.createElement('div');
    detail.className='fleet439-acquisition-detail';
    const heading=document.createElement('h2');
    heading.textContent=ACQ_LB[current];
    detail.append(heading);
    const stageNodes=[...overlay.children].filter(node=>node!==header&&node!==footer);
    if (current==='terms'&&stageNodes[0]?.querySelector('img[data-off-blocks]')) stageNodes.shift().remove();
    detail.append(...stageNodes);
    const back=header.querySelector('[data-ad="back"]');
    if (back) {
      back.textContent='Back';
      footer.querySelector('.r')?.prepend(back);
    }
    panel.append(header,detail,footer);
    overlay.dataset.desktopAcquisition=lease?'lease':'purchase';
    overlay.replaceChildren(shell);
  }

  document.addEventListener('click',event=>{
    if (!media.matches) return;
    if (event.target.closest('#tabs [data-t="flm"]')) fleetSection='home';
    const button=event.target.closest('[data-desktop-fleet]');
    if (!button||!['flm','used'].includes(tab)) return;
    const action=button.dataset.desktopFleet, value=button.dataset.fleetValue;
    if (action==='home'||action==='hangar') {fleetSection=action;tab='flm';}
    if (action==='market') {resetMarket();tab='used';}
    if (action==='category') {resetMarket();category=value;}
    if (action==='method') {method=value;maker=family=offerCode='';browsingMakers=method==='new';}
    if (['other','manufacturers','manufacturer','all-families'].includes(action)) {
      maker=action==='other'?otherMakers:action==='manufacturer'?value:'';
      browsingMakers=action==='other'||action==='manufacturers';
      family=offerCode='';
    }
    if (action==='family') {[maker,family]=value.split('|');offerCode='';}
    if (action==='offers') {offerCode=value;offerSort='price';}
    if (action==='info') {
      button.nextElementSibling.showModal();
      return;
    }
    if (action==='order') {
      const type=TY[value];
      if (method==='new'&&type&&!type[17]&&!newLocked()&&!acLock(type)) openDeal('new',value);
      return;
    }
    if (action==='deal') {
      const listing=marketRows().find(row=>row.id===value&&row.t[0]===offerCode);
      if (listing) openDeal('used',listing.id,method==='lease'?'lease':'buy');
      else {toast('This listing is no longer available',1);render();}
      return;
    }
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
  media.addEventListener('change',()=>{
    if (tab==='used'&&DEAL?.k==='used'&&document.getElementById('deal')) {
      if (DEAL.sg) document.getElementById('deal').removeAttribute('data-desktop-acquisition');
      else drawDeal();
    }
    if (['flm','used'].includes(tab)&&S.hubs?.length&&!LOCKED) render();
  });
})();
