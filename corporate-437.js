(() => {
  'use strict';

  const esc = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const count = (n,singular,plural=singular+'s') => `${n} ${n===1?singular:plural}`;
  const date = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const note = text => `<p class="corp-note">${text}</p>`;
  const action = (page,label,detail='') => `<button type="button" class="corp-action" data-corp-page="${page}"${detail?` data-corp-detail="${esc(detail)}"`:''}>${label}</button>`;
  const fact = (name,value) => `<div><dt>${name}</dt><dd>${esc(value)}</dd></div>`;
  let origin = null;

  function identity() {
    const home = S.hubs?.[0] || S.base;
    const hub = home && AP[home] ? `${home} · ${AP[home].city}` : home || 'Not selected';
    const fleet = S.fleet[0];
    const primary = LV().c1;
    const paint = /^#[0-9a-f]{6}$/i.test(primary) ? primary : '#2eb9ae';
    const model = POS[S.pos || 'hyb']?.n;
    return `<section class="corp-panel corp-identity${fleet?' corp-with-livery':''}" id="corp-identity" style="--corp-paint:${paint}"><div class="corp-identity-body"><h2>Airline identity</h2><p class="corp-airline">${esc(S.name || 'New airline')}</p>
      <dl class="corp-facts">${fact('CEO',S.pnm || 'Not set')}${fact('Home hub',hub)}${model?fact('Business model',model):''}</dl>
      <div class="corp-actions">${action('rbd','Airline profile')}</div></div>
      ${fleet?`<figure class="corp-art">${brandAircraft(fleet)}<figcaption>${esc(TY[fleet.code]?.[1]||fleet.code)} · ${esc(fleet.reg)}</figcaption></figure>`:''}</section>`;
  }

  function partnerships(carriers,level) {
    const byId = new Map(carriers.map(carrier=>[String(carrier.id),carrier]));
    const signed = Object.keys(S.al?.m || {}).map(key=>byId.get(key)).filter(carrier=>carrier&&alOpen(carrier));
    const activeIds = new Set(signed.map(carrier=>String(carrier.id)));
    const codeshares = Object.keys(S.cs?.r || {}).filter(key=>{
      if (!activeIds.has(key.split('|')[0])) return false;
      const offer = csFind(key);
      return offer && !csFlies(offer.o,offer.d);
    });
    let message = '';
    if (NM().feed===0) message = 'This business model has no hub connections or partner feed.';
    else if (level<5 && !signed.length) message = 'Interline offers unlock at Level 5.';
    else if (!signed.length) message = 'No active partnerships. Eligible airlines serve one of your hubs.';
    const partners = signed.map(carrier=>`<li><b>${esc(carrier.name)}</b><small>Interline partner</small></li>`).join('');
    return `<section class="corp-panel" id="corp-partnerships"><header><h2>Partnerships</h2>${action('cx','Connections and partners','partners')}</header>
      <div class="corp-totals"><span>${count(signed.length,'active partner')}</span><span>${count(codeshares.length,'active codeshare')}</span></div>
      ${partners?`<ul class="corp-list">${partners}</ul>`:''}${message?note(message):''}
      ${codeshares.length?`<div class="corp-actions">${action('cx','Review codeshares','codeshares')}</div>`:''}</section>`;
  }

  function rivals(level) {
    const covered = new Set(), seenRoutes = new Set(), ranked = new Map();
    for (const route of S.routes) {
      const pair = [route.o,route.d].sort().join('|');
      if (seenRoutes.has(pair)) continue;
      seenRoutes.add(pair);
      for (const carrier of new Set(aiRivals(route.o,route.d).map(item=>item.c))) {
        if (carrier.dead || S.ma?.own?.[carrier.name]) continue;
        covered.add(pair);
        ranked.set(carrier,(ranked.get(carrier)||0)+1);
      }
    }
    const names = [...ranked].sort(([a,x],[b,y])=>y-x||a.name.localeCompare(b.name)).slice(0,3);
    const offers = (S.ma?.off || []).filter(offer=>offer.exp>now()).sort((a,b)=>a.exp-b.exp);
    const rows = names.map(([carrier,n])=>`<li>${action('riv',`<b>${esc(carrier.name)}</b><small>${count(n,'shared market')}</small>`,'rival:'+carrier.id)}</li>`).join('');
    const pending = offers.length ? `<div class="corp-offer"><span>${count(offers.length,'pending offer')} · next expires ${date.format(offers[0].exp)} UTC</span>${action('riv','Review offers','offers')}</div>`
      : level<6 ? note('Acquisitions unlock at Level 6.') : '';
    return `<section class="corp-panel" id="corp-rivals"><header><h2>Rivals</h2>${action('riv','Rival directory')}</header>
      <div class="corp-totals"><span>${count(covered.size,'contested market')}</span></div>
      ${rows?`<ul class="corp-list corp-rival-list">${rows}</ul>`:note('No direct rivals on your scheduled routes.')}${pending}</section>`;
  }

  function storyKey(story) {
    return JSON.stringify([story.t,story.k,story.h]);
  }

  function industryNews() {
    const stories = nwAll().filter(story=>story.h&&Number.isFinite(story.t)).slice(0,5);
    const rows = stories.map(story=>`<li><button type="button" data-corp-story="${esc(storyKey(story))}"><span><small>${esc((NWC[story.k]||NWC.riv)[0])}${story.aim?' · Affects your airline':''}</small><b>${esc(story.h)}</b></span><time datetime="${new Date(story.t).toISOString()}">${date.format(story.t)}</time></button></li>`).join('');
    return `<section class="corp-panel" id="corp-news"><header><h2>Industry news</h2>${action('news','Newsroom')}</header>
      ${rows?`<ul class="corp-list corp-headlines">${rows}</ul>`:note('No headlines yet. Rival activity and airline announcements will appear here.')}</section>`;
  }

  function view() {
    const carriers = aiBuild() ? AIC : [];
    const level = lvLevel();
    return `<div class="corp-workspace"><h1>Corporate</h1>${identity()}<div class="corp-grid">${partnerships(carriers,level)}${rivals(level)}${industryNews()}</div></div>`;
  }

  function open(page,detail) {
    origin = {page, detail, scroll:window.scrollY};
    if (page==='riv') {
      RIVSEL=detail.startsWith('rival:') ? AIC.find(carrier=>String(carrier.id)===detail.slice(6))?.id ?? null : null;
    }
    tab=page; NVB=null; BACKTO=null;
    render();
    window.scrollTo(0,0);
    requestAnimationFrame(()=>{
      if (tab!==origin?.page) return;
      const container=document.querySelector('#view');
      let target;
      if (detail==='partners'||detail==='codeshares') target=container.querySelector(`[data-corp-anchor="${detail}"]`);
      if (detail==='offers') target=container.querySelector('[data-mno]')?.closest('.card');
      if (detail.startsWith('rival:')) target=container.querySelector(`[data-rv="${CSS.escape(detail.slice(6))}"]`);
      if (!target) return;
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    });
  }

  const previousHead=netHead;
  const previousRender=render;
  NETP.rbd='rvm'; NETT.rbd='Airline identity';
  netHead=function(page) {
    return page==='rvm' ? '' : previousHead.apply(this,arguments);
  };
  render=function() {
    const result=previousRender.apply(this,arguments);
    if (origin?.page===tab) {
      const container=document.querySelector('#view');
      if (container && !container.querySelector('[data-corp-back]')) {
        const back='<button type="button" class="corp-back" data-corp-back>Back to Corporate</button>';
        const previous=container.querySelector('[data-nbk],[data-bk]');
        if (previous) previous.outerHTML=back;
        else container.insertAdjacentHTML('afterbegin',back);
      }
    } else if (origin) origin=null;
    return result;
  };

  // Mark the existing Connections tools so the overview can take players straight to them.
  const previousPartners=alCard;
  const previousCodeshares=csCard;
  alCard=function() {
    return previousPartners.apply(this,arguments).replace('<div class="card"','<div data-corp-anchor="partners" class="card"');
  };
  csCard=function() {
    return previousCodeshares.apply(this,arguments).replace('<div class="card"','<div data-corp-anchor="codeshares" class="card"');
  };

  document.addEventListener('click',event=>{
    const back=event.target.closest('[data-corp-back]');
    if (back && origin?.page===tab) {
      const saved=origin; origin=null;
      PBSK=1; if (PBH.at(-1)==='rvm') PBH.pop();
      tab='rvm'; render(); window.scrollTo(0,saved.scroll);
      [...document.querySelectorAll('[data-corp-page]')].find(el=>el.dataset.corpPage===saved.page&&(el.dataset.corpDetail||'')===saved.detail)?.focus({preventScroll:true});
      return;
    }
    if (tab!=='rvm') return;
    const button=event.target.closest('.corp-workspace [data-corp-page],.corp-workspace [data-corp-story]');
    if (!button) return;
    if (button.dataset.corpPage) open(button.dataset.corpPage,button.dataset.corpDetail||'');
    else {
      const i=nwAll().findIndex(story=>storyKey(story)===button.dataset.corpStory);
      if (i>=0) AO(nwArt(i));
      else open('news','');
    }
  });

  window.corporate437={view};
})();
