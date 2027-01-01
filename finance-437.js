(() => {
  'use strict';

  const tabs = {overview:'Overview', cash:'Cash Flow', performance:'Performance', funding:'Funding'};
  const date = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const cash = millions => Number.isFinite(millions) ? usd(Math.round(millions * 1e6)) : '—';
  const empty = text => `<p class="fin-empty">${text}</p>`;
  const button = (action, label, cls = 'fin-link', attrs = '') =>
    `<button type="button" class="${cls}" data-fin-action="${action}" ${attrs}>${label}</button>`;
  const link = (page, label) => button('view:' + page, label);
  const tool = (page, label) => button('tool:' + page, label);
  const panel = (title, body, action = '', id = '') =>
    `<section class="fin-panel" ${id ? `id="${id}"` : ''}><header><h2>${title}</h2>${action}</header>${body}</section>`;
  const row = (label, amount) => `<div class="fin-row"><span>${label}</span><strong>${cash(amount)}</strong></div>`;
  const workspace = page => page === 'mnm' || page === 'log';
  const fuelPages = new Set(['fuel', 'fsp', 'fspc', 'fst', 'fhg', 'frp']);
  const desktop = matchMedia('(min-width: 961px) and (min-height: 551px) and (pointer: fine)');
  const artwork = 'img/finance-desktop/';
  const desktopSections = {
    cash: {title:'Cash flow', image:'cash-flow.jpg', description:'Forecast, payments and ledger'},
    performance: {title:'Performance', image:'performance.jpg', description:'Flight results, routes and fuel'},
    funding: {title:'Funding & cover', image:'funding.jpg', description:'Bank, investors, stocks and insurance'}
  };
  let selected = 'overview', period = 'd', ledger = 'all', external = null;
  let shortForecast = false, forecastPoint = null;

  function forecast(brief = false) {
    const count = brief ? 4 : S.bill === 'week' ? 13 : 12;
    const unit = S.bill === 'week' ? 'week' : 'month';
    const active = S.routes.length || S.loans.length || S.fleet.some(f => f.how === 'lease') || S.hubs.length || S.orders.length;
    return {count, unit, data:active ? fcData(count) : null};
  }

  function payments() {
    const entries = [];
    for (const loan of S.loans) {
      const interest = loan.bal * loan.rate / 100 * loan.per / (365 * DAY);
      entries.push({label:`Loan #${loan.id}`, due:loan.due, amount:Math.min(loan.pmt,loan.bal+interest), action:'tool:bank:' + encodeURIComponent(loan.id)});
    }
    for (const aircraft of S.fleet) {
      if (aircraft.how === 'lease') entries.push({label:`Lease · ${aircraft.reg}`, due:aircraft.nextDue,
        amount:amtL(aircraft.lease), action:'tool:fleet:' + encodeURIComponent(aircraft.reg)});
    }
    S.orders.forEach((order, index) => entries.push({label:`Delivery · ${TY[order.code]?.[1] || order.code}`,
      due:order.due, amount:order.bal, action:'tool:delivery:' + index}));
    const policy = insPol();
    if (policy?.left > 0) entries.push({label:'Insurance premium', due:policy.nx, amount:insDue(policy), action:'tool:ins'});
    return entries.filter(entry => Number.isFinite(entry.due) && entry.due > 0 && Number.isFinite(entry.amount) && entry.amount > 0)
      .sort((a,b) => a.due - b.due);
  }

  function paymentRows(entries, limit = entries.length) {
    if (!entries.length) return empty('No dated payments are due.');
    const n = now();
    return `<ul class="fin-payments">${entries.slice(0, limit).map(entry =>
      `<li>${button(entry.action, `<span><b>${esc(entry.label)}</b><small>${entry.due < n ? 'Due · ' : ''}${date.format(entry.due)} UTC</small></span><strong>${cash(entry.amount)}</strong>`, 'fin-payment')}</li>`).join('')}</ul>`;
  }

  function cashChart(data, horizon, featured=false) {
    const historical = (S.hist || []).filter(item => Number.isFinite(item.cash)).slice(-168);
    if (!data && !historical.length) return empty('Cash history appears as your airline operates.');
    const history = [...historical.map(item => item.cash), S.cash];
    const future = data?.pts || [];
    const min = Math.min(0, ...history, ...future);
    const max = Math.max(1, ...history, ...future);
    const pivot = future.length ? (history.length > 1 ? 230 : 14) : 506;
    const y = value => (121 - (value - min) / (max - min) * 108).toFixed(2);
    const x = i => (pivot + (506 - pivot) * i / (future.length - 1)).toFixed(2);
    const historyLine = history.map((value,i) => `${(14 + (pivot - 14) * i / Math.max(1,history.length - 1)).toFixed(2)},${y(value)}`).join(' ');
    const forecastLine = future.map((value,i) => `${x(i)},${y(value)}`).join(' ');
    const low = data ? future.indexOf(data.low) : -1;
    const guides = featured ? [.25,.5,.75,1].map(p=>{
      const at = y(min+(max-min)*p);
      return `<line class="fin-guide" x1="14" x2="506" y1="${at}" y2="${at}"/>`;
    }).join('') : '';
    const area = featured && history.length>1 ? `<polygon class="fin-area" points="14,121 ${historyLine} ${pivot},121"/>` : '';
    return `<figure class="fin-chart"><svg viewBox="0 0 520 136" ${featured?'preserveAspectRatio="none"':''} aria-hidden="true">
      ${guides}${area}
      <line class="fin-zero" x1="14" x2="506" y1="${y(0)}" y2="${y(0)}"/>
      ${future.length ? `<path class="fin-divider" d="M${pivot} 13V121"/>` : ''}
      <polyline class="fin-history" points="${historyLine}"/>
      ${future.length ? `<polyline class="fin-forecast" points="${forecastLine}"/><circle class="fin-low" cx="${x(low)}" cy="${y(data.low)}" r="4"/>` : ''}
      <circle class="fin-today" cx="${pivot}" cy="${y(S.cash)}" r="4"/>
      </svg><figcaption><span class="fin-recorded">Recorded cash</span>${data ? `<span class="fin-estimated">${horizon} forecast</span>` : ''}</figcaption></figure>`;
  }

  function outlook(info) {
    const {count, unit, data} = info;
    const horizon = `${count} ${unit}s`;
    const lowest = data ? `<div class="fin-outlook"><div><small>Forecast low point</small><strong class="${data.low < 0 ? 'fin-loss' : ''}">${cash(data.low)}</strong></div><div><small>End of forecast</small><strong>${cash(data.pts[count])}</strong></div></div>` : '';
    return lowest + cashChart(data, horizon);
  }

  function featuredOutlook(info) {
    const {count,unit,data} = info;
    const figure = (label,value) => {
      const amount = cash(value);
      return `<span>${label}</span><strong class="${value<0?'fin-loss':''}" style="--fin-amount-length:${amount.length}">${amount}</strong>`;
    };
    const balance = button('view:cash',figure('Cash on hand',S.cash),'fin-feature-figure current');
    const projections = data ? `<div class="fin-feature-figure">${figure('Forecast low point',data.low)}</div><div class="fin-feature-figure">${figure('End of forecast',data.pts[count])}</div>` : '';
    return `<div class="fin-feature-layout">${cashChart(data,`${count} ${unit}s`,true)}<div class="fin-feature-summary">${balance}${projections}</div></div>`;
  }

  function actuals() {
    const previous = FR;
    let history;
    try { FR = period; history = buckets(); }
    finally { FR = previous; }
    const complete = history.filter(entry => entry.has);
    if (!complete.length) return empty('Revenue and cost history appears as flights settle.');
    const revenue = complete.reduce((sum, item) => sum + item.rev, 0);
    const cost = complete.reduce((sum, item) => sum + item.cost, 0);
    return `<div class="fin-actuals">${row('Recorded flight revenue',revenue)}${row('Recorded flight costs',-cost)}${row('Recorded flight result',revenue-cost)}</div>`;
  }

  function financeAlerts(info) {
    const attention = [];
    if (info.data?.neg >= 0) {
      const until = info.data.neg + 1;
      attention.push(button('view:cash', `<b>Forecast cash shortfall</b><small>Cash falls below zero by the end of ${info.unit} ${until} at the current schedule and prices.</small>`, 'fin-alert'));
    }
    if (insPol()?.st === 'od') attention.push(button('tool:ins','<b>Insurance payment overdue</b><small>Review the premium and current cover.</small>', 'fin-alert'));
    return attention.length ? `<section class="fin-alerts" aria-label="Needs attention">${attention.join('')}</section>` : '';
  }

  function overview() {
    const debt = debtOf();
    const structural = structProfit();
    const info = forecast();
    const obligations = payments();
    const metric = (action, label, value) => {
      const amount = cash(value);
      return button(action, `<span>${label}</span><strong class="${value < 0 ? 'fin-loss' : ''}" style="--fin-amount-length:${amount.length}">${amount}</strong>`, 'fin-metric');
    };
    return `${financeAlerts(info)}
      ${panel('Cash outlook',featuredOutlook(info),link('cash','Cash flow →'),'finance-outlook')}
      <div class="fin-metrics">${metric('tool:bank','Total debt',debt)}${metric('view:funding','Net worth',assetsOf()-debt)}${metric('view:performance','Estimated monthly result',structural.net)}</div>
      <div class="fin-grid fin-overview-grid">${panel('Upcoming payments',paymentRows(obligations, 4),link('cash','All payments →'),'finance-payments')}
      ${panel('Flight performance',`<p class="fin-note">${period==='h'?'Last 24 hours':'Last 14 days'} of recorded results</p>${actuals()}`,link('performance','Performance →'))}
      ${panel('Financing and cover',`${row('Estimated monthly commitments',structural.fixed)}<div class="fin-actions">${link('funding','Funding')}${tool('ins','Insurance')}</div>`)}</div>`;
  }

  function desktopOverview() {
    const info = forecast();
    const {data, count, unit} = info;
    const lowIndex = data ? data.pts.indexOf(data.low) : -1;
    const lowWhen = lowIndex > 0 ? `${unit} ${lowIndex} of ${count}` : 'today';
    const balance = cash(S.cash);
    const tiles = Object.entries(desktopSections).map(([key, {title, image, description}]) =>
      button('view:' + key, `<img src="${artwork + image}" alt=""><span class="fin-tile-copy">
        <strong>${title}</strong><small>${description}</small></span><span class="fin-chevron" aria-hidden="true">›</span>`, 'fin-desktop-tile')).join('');
    return `<header class="fin-desktop-heading"><h1 tabindex="-1">Finance</h1>
      <details class="fin-about"><summary aria-label="About Finance">i</summary><p>Cash outlook uses the current schedule, prices and modelled commitments.</p></details></header>
      <section class="fin-illustration fin-cash-hero" aria-labelledby="fin-cash-hero-title">
        <img src="${artwork}cash-outlook-kingston.jpg" alt="">
        <h2 id="fin-cash-hero-title">Cash outlook</h2>
        <strong class="fin-desktop-balance" style="--fin-amount-length:${balance.length}">${balance}</strong><span>Cash on hand</span>
        ${data ? `<small>Forecast low <b class="${data.low < 0 ? 'fin-loss' : ''}">${cash(data.low)}</b> · ${lowWhen}</small>` : ''}
      </section>
      ${financeAlerts(info)}
      <div class="fin-desktop-tiles" role="group" aria-label="Finance workspaces">${tiles}</div>
      ${panel('Next payments',paymentRows(payments(),3),link('cash','All payments →'),'finance-payments')}`;
  }

  function desktopBanner(key) {
    const {title, image} = desktopSections[key];
    return `<header class="fin-illustration fin-desktop-banner" data-fin-banner="${key}">
      <img src="${artwork + image}" alt="">
      ${button('view:overview','‹ Finance','fin-banner-back')}<h1 tabindex="-1">${title}</h1></header>`;
  }

  function ledgerContent() {
    if (ledger === 'all') return ledView();
    const entries = Object.entries(S.led || {}).filter(([key]) => ledger === 'revenue' ? key.startsWith('Revenue: ')
      : ledger === 'cost' ? key.startsWith('Cost: ') : !/^(Revenue|Cost): /.test(key));
    entries.sort((a,b) => Math.abs(b[1]) - Math.abs(a[1]));
    return entries.length ? entries.map(([label,value]) => row(esc(label.replace(/^(Revenue|Cost): /,'')), value / 1e6)).join('') : empty('No entries in this category.');
  }

  function cashFlow(illustrated = false) {
    const info = forecast(illustrated && shortForecast);
    const {data, unit, count} = info;
    const estimates = data ? row(`Scheduled route result per ${unit}`,data.base) + row(`Modelled recurring commitments per ${unit}`,-data.fx) : '';
    const filters = {all:'All', revenue:'Revenue', cost:'Flight costs', other:'Other cash movements'};
    const horizonControls = illustrated && data ? `<div class="fin-actions" role="group" aria-label="Forecast horizon">
      ${button('horizon:short',`4 ${unit}s`,'fin-chip',`aria-pressed="${shortForecast}"`)}
      ${button('horizon:full',`${unit==='week' ? 13 : 12} ${unit}s`,'fin-chip',`aria-pressed="${!shortForecast}"`)}</div>` : '';
    const selectedPoint = Math.min(count, forecastPoint ?? 1);
    const periods = illustrated && data ? `<div class="fin-forecast-periods" role="group" aria-label="Projected balances">
      ${data.pts.slice(1).map((value,index) => button('point:'+(index+1),index+1,'fin-chip',
        `aria-label="${unit} ${index+1}: ${cash(value)}" aria-pressed="${selectedPoint===index+1}"`)).join('')}</div>
      <p class="fin-projected-balance">End of ${unit} ${selectedPoint} · <strong>${cash(data.pts[selectedPoint])}</strong></p>` : '';
    return `<div class="fin-grid">${panel('Cash outlook',outlook(info)+periods+estimates+'<p class="fin-note">Forecast uses today’s schedule and prices, scheduled loan and delivery payments, and maintenance estimated from flying hours. Actual cash can also change with items such as insurance, ground operations, and unplanned events.</p>',horizonControls)}
      ${panel('Upcoming payments',paymentRows(payments()))}</div>
      ${panel('Cash ledger',`<div class="fin-actions" role="group" aria-label="Ledger category">${Object.entries(filters).map(([key,label])=>button('ledger:'+key,label,'fin-chip',`aria-pressed="${ledger===key}"`)).join('')}</div>${ledgerContent()}`)}
      ${panel('Recent activity',(S.log || []).slice(0,15).map(([time,message])=>`<p class="fin-event"><time>${hhmm(time)}</time> ${esc(message)}</p>`).join('') || empty('No activity yet.'))}`;
  }

  function performance(illustrated = false) {
    if (fuelPages.has(OVD)) return panel('Fuel costs', legacyOverview(), button('view:performance','‹ Performance'));
    const structural = structProfit();
    const baseline = [ ['Route result',structural.op], ['Leases',-structural.lease], ['Loan payments',-structural.loan],
      ['Hub upkeep',-structural.hub], ['Landing permits',-structural.perm], ['Idle crew pay',-structural.crew],
      ['Ground operations, net',-structural.gn], ['Insurance',-structural.ins], ['Investor distributions',-structural.inv] ];
    const routes = plRoutes().sort((a,b) => a.pl - b.pl);
    const routeRows = routes.map(({r,t,pl}) => {
      const label = `${r.o} → ${r.d} · ${r.reg}`;
      const cargo = isCg(t);
      const action = cargo ? 'data-t="cargo"' : `data-t="commercial" data-commercial-view="finance" data-commercial-route="${esc(r.id)}"`;
      return `<button type="button" class="fin-payment" ${action}><b>${esc(label)}</b><strong>${cash(pl * PLU())}</strong></button>`;
    });
    const hedge = S.hedge?.until > now() ? `${Math.round(S.hedge.pct * 100)}% of fuel hedged` : 'No active fuel hedge';
    return `<div class="fin-grid">${panel('Recorded flight performance',actuals(),`<div class="fin-actions" role="group" aria-label="Performance period">${button('period:h','24 hours','fin-chip',`aria-pressed="${period==='h'}"`)}${button('period:d','14 days','fin-chip',`aria-pressed="${period==='d'}"`)}</div>`)}
      ${panel('Estimated monthly result',baseline.filter(([,value])=>value).map(([label,value])=>row(label,value)).join('')+row('Estimated after commitments',structural.net)+'<p class="fin-note">Based on the current schedule, prices and recurring commitments. Includes loan payments and investor distributions.</p>')}</div>
      ${panel('Estimated route results',`<p class="fin-note">Per ${S.bill==='week'?'week':'month'} under the current schedule. Select a route to review its details.</p>${routeRows.join('') || empty('No scheduled routes yet.')}`)}
      ${panel('Fuel costs',`<p class="fin-note">${hedge}</p><div class="fin-actions">${button('fuel:fuel','Fuel tools')}${illustrated ? button('fuel:fsp','Suppliers') : ''}${button('fuel:fhg','Hedge')}${button('fuel:fst','Storage')}${button('fuel:frp','Fuel report')}</div>`)}`;
  }

  function funding() {
    const debt = debtOf(), assets = assetsOf(), bank = bankInfo();
    return `<div class="fin-grid">${panel('Bank',row('Assets',assets)+row('Total debt',debt)+row('Net worth',assets-debt)+
      `<div class="fin-row"><span>Credit rating</span><strong>${esc(bank.rating)}</strong></div><div class="fin-actions">${tool('bank','Manage loans')}</div>`)}
      ${panel('Investors and shares',`<div class="fin-row"><span>Your ownership</span><strong>${Math.round((1-invShare())*100)}%</strong></div><div class="fin-actions">${tool('inv','Investors')}${tool('stk','Stocks')}</div>`)}
      ${panel('Insurance',`<p class="fin-note">${insPol()?.st==='od'?'Payment overdue':insPol()?'Policy active':'No active policy'}</p><div class="fin-actions">${tool('ins','Manage insurance')}</div>`)}</div>`;
  }

  const legacyOverview = ovPage;
  const previousHome = netHome;
  const previousHead = netHead;
  function financeView() {
    const screens = {overview, cash:cashFlow, performance, funding};
    if (desktop.matches) {
      const content = selected === 'overview' ? desktopOverview() : desktopBanner(selected) + screens[selected](true);
      return `<div class="fin-workspace fin-desktop" data-fin-view="${selected}">${content}</div>`;
    }
    const content = screens[selected]();
    return `<div class="fin-workspace" data-fin-view="${selected}"><div class="fin-heading"><h1 tabindex="-1">Finance</h1><nav aria-label="Finance sections">${Object.entries(tabs).map(([key,label])=>button('view:'+key,label,'fin-tab',selected===key?'aria-current="page"':'')).join('')}</nav></div>${content}</div>`;
  }
  netHome = function(page) {
    if (page === 'mnm') return financeView();
    const original = previousHome.apply(this, arguments);
  
  
    return original;
  };
  ovPage = financeView;
  desktop.addEventListener('change', () => {
    if ($('.fin-workspace')) render();
  });
  netHead = function(page) {
    return workspace(page) || external?.page === page ? '' : previousHead.apply(this,arguments);
  };

  function target(page, id) {
    const view = $('#view');
    if (page === 'bank' && id) {
      const index = S.loans.findIndex(loan => String(loan.id) === id);
      return index >= 0 ? view.querySelector(`[data-lp^="${index}|"]`)?.closest('.card') : null;
    }
    if (page === 'fleet' && id) return view.querySelector(`[data-fin-order="${Number(id)}"]`);
    return view.querySelector('.card');
  }

  const previousRender = render;
  render = function() {
    const result = previousRender.apply(this,arguments);
    if (external?.page === tab) {
      const view = $('#view');
      if (view && !view.querySelector('.fin-return')) view.insertAdjacentHTML('afterbegin',button('return',`‹ Finance ${tabs[external.section]}`,'fin-return'));
    } else if (external) {
      external = null;
    }
    return result;
  };

  document.addEventListener('click', event => {
    const pressed = event.target.closest('[data-fin-action]');
    if (!pressed) {
      if (event.target.closest('[data-t="mnm"], [data-phone-workspace="mnm"], [data-phone-hq-tile="mnm"], #dDrawer [data-t="log"]')) { selected='overview'; OVD=''; }
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    const [action, key, encoded] = pressed.dataset.finAction.split(':');
    if (action === 'tool') {
      const detail = encoded == null ? null : decodeURIComponent(encoded);
      external = {page:key==='delivery'?'fleet':key, section:selected, scroll:window.scrollY, action:pressed.dataset.finAction};
      if (external.page==='fleet') FSEL=key==='fleet'?detail:null;
      tab=external.page;
      NVB=null; BACKTO=null;
      render();
      window.scrollTo(0,0);
      requestAnimationFrame(() => {
        if (tab !== external?.page) return;
        const card = key==='fleet' ? $('#view .pfDetail') || $('#view .card') : target(tab,detail);
        if (card) { card.tabIndex=-1; card.focus({preventScroll:true}); card.scrollIntoView({block:'nearest'}); }
      });
      return;
    }
    if (action === 'return' && external) {
      const origin = external;
      external=null;
      selected=origin.section;
      FSEL=null; OVD=''; PBSK=1; tab='log';
      render();
      window.scrollTo(0,origin.scroll);
      [...document.querySelectorAll('.fin-workspace [data-fin-action]')].find(el=>el.dataset.finAction===origin.action)?.focus({preventScroll:true});
      return;
    }
    if (action === 'view') { selected=key; OVD=''; tab='log'; }
    if (action === 'fuel') { selected='performance'; OVD=key; tab='log'; }
    if (action === 'period') period=key;
    if (action === 'ledger') ledger=key;
    if (action === 'horizon') shortForecast=key==='short';
    if (action === 'point') forecastPoint=Number(key);
    render();
    if (action==='view' || action==='fuel') window.scrollTo(0,0);
    const root = $('.fin-workspace');
    const next = [...root.querySelectorAll('[data-fin-action]')].find(el=>el.dataset.finAction===pressed.dataset.finAction);
    (next || root.querySelector('h1'))?.focus({preventScroll:true});
  }, true);
})();
