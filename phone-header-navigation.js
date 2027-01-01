(() => {
  'use strict';

  const desktop = weatherOps439.desktop;
  const hudElement = document.querySelector('.hud');
  const back = document.querySelector('#phone-workspace-back');
  const view = document.querySelector('#view');
  const shortcuts = hudElement.querySelectorAll('[data-phone-workspace]');
  const labels = {
    ov: 'Home', map: 'Flight Radar', flm: 'Fleet', fleet: 'Aircraft',
    opm: 'Ops', crew: 'People', net: 'Network', mkt: 'Commercial',
    mnm: 'Finance', log: 'Finance', rvm: 'Corporate', hq: 'HQ', hqshop: 'Shop'
  };
  const tiles = {
    opm: 'img/occ-cards/overview.webp',
    net: 'img/phone-hq/network.webp',
    mkt: 'img/phone-hq/commercial.webp',
    crew: 'img/phone-hq/people.webp',
    mnm: 'img/phone-hq/finance.webp',
    rvm: 'img/phone-hq/corporate.webp',
    hqshop: 'img/phone-hq/shop.jpg'
  };
  let returnTo, hqEntry;
  let shopPage = '', deliveryReview;
  let aircraftPanel, aircraftPage, aircraftObserver;
  let checkout, checkoutObserver, checkoutOffer, reopenOffer;

  function placeCheckout() {
    if (!checkout?.isConnected) return;
    phone5.placeWorkspace(checkout, hudElement, document.getElementById('tabs'));
    checkout.style.zIndex = '40';
  }

  const previousDeal = drawDeal;
  drawDeal = function () {
    const result = previousDeal.apply(this, arguments);
    const panel = document.getElementById('deal');
    if (!panel) {
      checkoutObserver?.disconnect();
      window.removeEventListener('resize', placeCheckout);
      checkout = checkoutObserver = checkoutOffer = null;
      const offer = reopenOffer;
      reopenOffer = null;
      if (offer && tab === 'used' && !desktop.matches) {
        ACLID = offer.id;
        avOpen(offer.code, false, false);
      }
      return result;
    }
    if (desktop.matches || !document.body.classList.contains('dShell') || !DEAL?.wz) {
      if (checkout) {
        checkout.classList.remove('phone-checkout');
        checkoutObserver?.disconnect();
        window.removeEventListener('resize', placeCheckout);
        checkout = checkoutObserver = checkoutOffer = null;
      }
      return result;
    }
    panel.classList.add('phone-checkout');
    if (checkout !== panel) {
      checkoutObserver?.disconnect();
      checkout = panel;
      checkoutObserver = new ResizeObserver(placeCheckout);
      checkoutObserver.observe(hudElement);
      checkoutObserver.observe(document.getElementById('tabs'));
      window.addEventListener('resize', placeCheckout);
    }
    const close = panel.querySelector('button[data-ad="x"]');
    const previous = panel.querySelector('button[data-ad="back"]');
    const backButton = previous || close;
    if (backButton) {
      backButton.classList.add('phone-page-back');
      backButton.textContent = 'Back';
      backButton.setAttribute('aria-label', previous ? 'Back to previous checkout step' :
        checkoutOffer?.id === DEAL.id ? 'Back to aircraft offer' : 'Back from checkout');
      backButton.parentElement.prepend(backButton);
    }
    placeCheckout();
    return result;
  };

  function placeAircraftPanel() {
    if (!aircraftPanel?.isConnected) return;
    phone5.placeWorkspace(aircraftPanel, hudElement, document.getElementById('tabs'));
    aircraftPanel.style.zIndex = '40';
  }

  const openAircraft = avOpen;
  const closeAircraft = avClose;
  avOpen = function () {
    const phone = !desktop.matches && document.body.classList.contains('dShell');
    if (phone && aircraftPanel) avClose();
    const result = openAircraft.apply(this, arguments);
    if (!phone) return result;
    const panel = document.getElementById('ov');
    const close = panel?.querySelector('#ov_x');
    if (!close) return result;
    aircraftPanel = panel;
    aircraftPage = tab;
    panel.classList.add('phone-aircraft-panel');
    close.classList.add('phone-page-back');
    close.textContent = 'Back';
    close.setAttribute('aria-label', tab === 'used' ? 'Back to Aircraft Market' : 'Back from aircraft details');
    close.parentElement.prepend(close);
    placeAircraftPanel();
    aircraftObserver = new ResizeObserver(placeAircraftPanel);
    aircraftObserver.observe(hudElement);
    aircraftObserver.observe(document.getElementById('tabs'));
    window.addEventListener('resize', placeAircraftPanel);
    close.focus({ preventScroll: true });
    return result;
  };
  avClose = function () {
    if (aircraftPanel) {
      aircraftObserver.disconnect();
      window.removeEventListener('resize', placeAircraftPanel);
      aircraftPanel = aircraftPage = aircraftObserver = null;
    }
    return closeAircraft.apply(this, arguments);
  };

  function inWorkspace(origin) {
    return !!origin && (tab === origin.destination || (origin.destination === 'mnm' && tab === 'log'));
  }

  function capture(label, trigger, commercial) {
    return {
      page: tab, label, trigger, commercial, scroll: window.scrollY,
      history: PBH.slice(), backTo: BACKTO, navigation: NVB
    };
  }

  function restore(origin) {
    PBH = origin.history;
    PBSK = 1;
    BACKTO = origin.backTo;
    NVB = origin.navigation;
    tab = origin.page;
    origin.commercial?.resume();
    render();
    window.scrollTo(0, origin.scroll);
    if (!origin.commercial) (typeof origin.trigger === 'string' ?
      view.querySelector(origin.trigger) : origin.trigger)?.focus({ preventScroll: true });
  }

  function clearReturn() {
    if (!returnTo) return;
    const { commercial } = returnTo;
    returnTo = null;
    commercial?.discard();
  }

  function returnToHQ() {
    if (desktop.matches || !hqEntry) return false;
    const origin = hqEntry;
    hqEntry = null;
    clearReturn();
    restore(origin);
    return true;
  }

  function openShopPage(page) {
    shopPage = page;
    deliveryReview = null;
    render();
    window.scrollTo(0, 0);
  }

  const shopBack = '<button type="button" class="fleet-back" data-phone-shop-page="">Back to Shop</button>';
  function shop() {
    if (shopPage === 'facilities') return hangar444.shopView(true);
    const remaining = DEV ? 'Unlimited' : (S.skipLeft ?? 2);
    const canUseCredit = DEV || remaining > 0;
    if (shopPage === 'credits') {
      const reviewIndex = S.orders.indexOf(deliveryReview);
      const review = canUseCredit && reviewIndex >= 0;
      const orderName = order=>insEsc(TY[order.code]?.[1] || order.code);
      const title = '<h1>Delivery credits</h1><p class="mut">'+remaining+' remaining</p>';
      const content = review
        ? '<section class="card"><h2>'+orderName(deliveryReview)+'</h2><p>Scheduled arrival · '+ordDt(deliveryReview.due)+'</p><p>Use one credit to deliver this aircraft immediately.</p><div class="row"><button type="button" data-phone-shop-page="credits">Cancel</button><button type="button" class="pri" data-ordnow="'+reviewIndex+'">Use delivery credit</button></div></section>'
        : !S.orders.length ? '<p>No pending aircraft deliveries.</p>'
        : !canUseCredit ? '<p>No delivery credits available.</p>'
        : S.orders.map((order,i)=>'<button type="button" class="card phone-shop-option" data-phone-shop-order="'+i+'"><b>'+orderName(order)+'</b><small>'+(order.reg?insEsc(order.reg)+' · ':'')+ordDt(order.due)+'</small></button>').join('');
      return '<div class="phone-shop">'+shopBack+title+content+'</div>';
    }
    return '<div class="phone-shop"><h1>Shop</h1>'+
      '<div class="card"><b>Points</b><p class="mut">Coming soon</p></div>'+
      '<button type="button" class="card phone-shop-option" data-phone-shop-page="credits"><b>Delivery credits</b><small>'+remaining+' remaining</small></button>'+
      '<button type="button" class="card phone-shop-option" data-phone-shop-page="facilities"><b>Hangars &amp; apron</b><small>Build or expand at a hub</small></button></div>';
  }

  window.phoneHeadquarters = {
    selected: section => !desktop.matches && (section === 'hq' || !!hqEntry || Object.hasOwn(tiles, section) || section === 'log'),
    fromTile: page => !desktop.matches && hqEntry?.destination === page,
    inFacilities: () => !desktop.matches && shopPage === 'facilities',
    backToShop: () => openShopPage(''),
    returnToHQ
  };
  NETMN.hq = 1;
  NETMN.hqshop = 1;
  const previousHome = netHome;
  netHome = function (page) {
    if (page === 'hqshop' && !desktop.matches) return shop();
    if (page !== 'hq') return previousHome.apply(this, arguments);
    return '<section class="phone-hq" aria-labelledby="phone-hq-title"><h1 id="phone-hq-title">Headquarters</h1>' +
      '<div class="phone-hq-grid">' + Object.entries(tiles).map(([key, src]) =>
        '<button type="button" data-phone-hq-tile="' + key + '"><img src="' + src +
        '" alt="" decoding="async"><span>' + labels[key] + '</span></button>'
      ).join('') + '</div></section>';
  };

  function sync() {
    const enabled = !desktop.matches && document.body.classList.contains('dShell');
    if (!enabled) {
      clearReturn();
      hqEntry = null;
    }
    shortcuts.forEach(button => { button.hidden = !enabled; });
    const origin = enabled && (inWorkspace(returnTo) ? returnTo : inWorkspace(hqEntry) ? hqEntry : null);
    const workspaceFrame = document.querySelector('iframe#occ, iframe#commercial-centre:not([hidden])');
    back.hidden = !origin || !!workspaceFrame || (tab === 'hqshop' && !!shopPage);
    view.classList.toggle('phone-workspace-return', !!origin);
    if (origin) {
      const label = 'Back to ' + origin.label;
      if (back.getAttribute('aria-label') !== label) back.setAttribute('aria-label', label);
      if (back.textContent !== 'Back') back.textContent = 'Back';
    }
  }

  function open(event) {
    const destination = event.currentTarget.dataset.phoneWorkspace;
    if (desktop.matches || tab === destination || (destination === 'mnm' && tab === 'log')) return;
    if (!inWorkspace(returnTo)) {
      clearReturn();
      const commercial = window.commercial6?.suspendForPhoneHeader();
      returnTo = capture(commercial ? 'Commercial' : labels[tab] || 'previous page', event.currentTarget, commercial);
    }
    returnTo.destination = destination;
    PBSK = 1;
    NVB = BACKTO = null;
    tab = destination;
    render();
    window.scrollTo(0, 0);
    back.focus({ preventScroll: true });
  }

  back.addEventListener('click', () => {
    if (desktop.matches) return;
    if (inWorkspace(returnTo)) {
      const origin = returnTo;
      returnTo = null;
      restore(origin);
    } else if (inWorkspace(hqEntry)) returnToHQ();
  });
  shortcuts.forEach(button => button.addEventListener('click', open));
  document.addEventListener('click', event => {
    if (!desktop.matches && tab === 'hqshop') {
      const page = event.target.closest('[data-phone-shop-page]');
      if (page) { openShopPage(page.dataset.phoneShopPage); return; }
      const order = event.target.closest('[data-phone-shop-order]');
      if (order) {
        deliveryReview = S.orders[Number(order.dataset.phoneShopOrder)];
        render();
        return;
      }
    }
    const tile = event.target.closest('[data-phone-hq-tile]');
    if (!desktop.matches && tab === 'hq' && tile) {
      const destination = tile.dataset.phoneHqTile;
      hqEntry = capture('HQ', '[data-phone-hq-tile="' + destination + '"]');
      hqEntry.destination = destination;
      if (destination === 'hqshop') { shopPage = ''; deliveryReview = null; }
      NVB = BACKTO = null;
      tab = destination;
      render();
      window.scrollTo(0, 0);
    }
  });
  window.addEventListener('click', event => {
    if (!desktop.matches && aircraftPanel && tab === 'used') {
      const offerButton = event.target.closest('[data-b9u]');
      if (offerButton && aircraftPanel.contains(offerButton)) {
        const id = offerButton.dataset.b9u.split('|')[1];
        const code = aircraftPanel.querySelector('[data-off-blocks]')?.dataset.offBlocks;
        if (id && code) checkoutOffer = { id, code };
      }
    }
    if (checkout && event.target.closest('#deal [data-ad="x"]') && !DEAL?.sg) {
      reopenOffer = checkoutOffer?.id === DEAL?.id ? checkoutOffer : null;
    }
    if (checkout && !DEAL?.sg && event.target.closest('#tabs [data-t], #dDrawer [data-t], .hud [data-phone-workspace], .hud [data-t], .hud [data-dcmd]')) {
      DEAL = null;
      drawDeal();
    }
    if (aircraftPanel && event.target.closest('#tabs [data-t], #dDrawer [data-t], .hud [data-phone-workspace], .hud [data-t], .hud [data-dcmd]')) {
      avClose();
    }
    if (event.target.closest('#tabs [data-t], #dDrawer [data-t]')) {
      clearReturn();
      hqEntry = null;
    }
  }, true);

  // The header buttons and return control stay mounted while the game redraws #view.
  const previousRender = render;
  render = function () {
    if (aircraftPanel && (desktop.matches || tab !== aircraftPage)) avClose();
    if (desktop.matches && (tab === 'hq' || tab === 'hqshop')) tab = 'ov';
    const result = previousRender.apply(this, arguments);
    sync();
    return result;
  };
  desktop.addEventListener('change', () => {
    if (DEAL) drawDeal();
    render();
  });
  sync();
})();
