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
    mnm: 'Finance', log: 'Finance', rvm: 'Corporate', hq: 'HQ'
  };
  const tiles = {
    opm: 'img/occ-cards/overview.webp',
    net: 'img/phone-hq/network.webp',
    mkt: 'img/phone-hq/commercial.webp',
    crew: 'img/phone-hq/people.webp',
    mnm: 'img/phone-hq/finance.webp',
    rvm: 'img/phone-hq/corporate.webp'
  };
  let returnTo, hqEntry;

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

  window.phoneHeadquarters = {
    selected: section => !desktop.matches && (section === 'hq' || !!hqEntry || Object.hasOwn(tiles, section) || section === 'log'),
    fromTile: page => !desktop.matches && hqEntry?.destination === page,
    returnToHQ
  };
  NETMN.hq = 1;
  const previousHome = netHome;
  netHome = function (page) {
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
    back.hidden = !origin;
    view.classList.toggle('phone-workspace-return', !!origin);
    if (origin) {
      const label = 'Back to ' + origin.label;
      if (back.textContent !== label) back.textContent = label;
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
    const tile = event.target.closest('[data-phone-hq-tile]');
    if (!desktop.matches && tab === 'hq' && tile) {
      const destination = tile.dataset.phoneHqTile;
      hqEntry = capture('HQ', '[data-phone-hq-tile="' + destination + '"]');
      hqEntry.destination = destination;
      NVB = BACKTO = null;
      tab = destination;
      render();
      window.scrollTo(0, 0);
    }
  });
  window.addEventListener('click', event => {
    if (event.target.closest('#tabs [data-t], #dDrawer [data-t]')) {
      clearReturn();
      hqEntry = null;
    }
  }, true);

  // The header buttons and return control stay mounted while the game redraws #view.
  const previousRender = render;
  render = function () {
    if (desktop.matches && tab === 'hq') tab = 'ov';
    const result = previousRender.apply(this, arguments);
    sync();
    return result;
  };
  desktop.addEventListener('change', () => render());
  sync();
})();
