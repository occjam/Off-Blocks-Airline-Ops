/* Off Blocks v444 staging: hangar capacity (5 slots per hub, pay to expand) and a simpler Fleet landing page (phone). */
(() => {
  'use strict';
  const BASE_SLOTS = 5, STEP = 5;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hubs = () => (S.hubs && S.hubs.length ? S.hubs : [S.base]);
  const slots = h => { const v = S.hangar && S.hangar[h]; return v > 0 ? v : BASE_SLOTS; };
  const capacity = () => hubs().reduce((n, h) => n + slots(h), 0);
  const incoming = () => (S.orders || []).reduce((n, o) => n + (o.n || 1), 0);
  const used = () => S.fleet.length + incoming();
  const expandCost = h => 4 * (slots(h) / BASE_SLOTS);   /* placeholder price, in millions: $4M, $8M, $12M ... */
  const full = n => used() + n > capacity();
  const msg = () => 'Hangar full: ' + used() + ' of ' + capacity() + ' slots used. Expand a hangar in Fleet > Hangar.';

  flCap = function () { return 999; };   /* the hangar replaces the old level-based fleet limit */
  const _buy = buy, _lease = leaseIt, _order = order;
  buy = function () { return full(1) ? toast(msg(), 1) : _buy.apply(this, arguments); };
  leaseIt = function () { return full(1) ? toast(msg(), 1) : _lease.apply(this, arguments); };
  order = function (code, nn) {
    const n = nn || +((document.querySelector('#q_' + code) || {}).value || 1);
    return full(n) ? toast(msg(), 1) : _order.apply(this, arguments);
  };

  function expand(h) {
    const c = expandCost(h);
    if (S.cash < c) return toast('Needs ' + money(c), 1);
    LG('Hangar expansion').cash -= c;
    S.hangar = S.hangar || {};
    S.hangar[h] = slots(h) + STEP;
    log('Expanded hangar at ' + h + ' to ' + S.hangar[h] + ' slots for ' + money(c));
    save(); toast('Hangar at ' + h + ' now holds ' + S.hangar[h]); render();
  }

  let sub = null;
  const IMG = {market:'img/hangar/m-market.webp', hangar:'img/hangar/m-hangar.webp', aircraft:'img/hangar/m-aircraft.webp', maint:'img/hangar/m-maint.webp', orders:'img/hangar/m-orders.webp'};
  const card = (attr, img, title, line, right) =>
    `<button type="button" class="fleet-action hg-card" ${attr} style="background-image:url(${img})"><span class="hg-t"><b>${title}</b><small>${line}</small></span><span class="hg-r">${right}</span></button>`;
  const plane = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';
  const bays = (u, cap) => {
    const n = Math.min(cap, 30);
    return '<div class="hg-bays" aria-hidden="true">' + Array.from({length: n}, (_, i) => `<i class="${i < u ? 'on' : ''}">${i < u ? plane : ''}</i>`).join('') + '</div>';
  };

  function hangarView() {
    const u = used(), cap = capacity(), pct = Math.min(100, Math.round(100 * u / cap));
    const rows = hubs().map(h => {
      const c = expandCost(h), city = (AP[h] && AP[h].city) || '';
      return `<div class="hg-hub"><div><b>${esc(h)}</b><small>${esc(city)} &middot; ${slots(h)} slots</small></div><button type="button" class="fleet-action" data-hg-expand="${esc(h)}">Add ${STEP} slots<small>${money(c)}</small></button></div>`;
    }).join('');
    return `<div class="fleet-workspace hg-hide"><button type="button" class="fleet-back" data-hg-back>Back to Fleet</button>
      <div class="hg-ban" style="background-image:url(${IMG.hangar})"><h1>Hangar</h1></div>
      <section class="fleet-panel hg-sum"><div class="hg-big">${u} <span>of ${cap} slots used</span></div>${bays(u, cap)}<div class="hg-bar"><i style="width:${pct}%"></i></div>
        <p class="fleet-note">Slots count aircraft in your fleet plus aircraft on order. Every hub starts with ${BASE_SLOTS} slots.</p></section>
      <section class="fleet-panel"><header><h2>Hubs</h2></header>${rows}</section></div>`;
  }

  function landing() {
    const f = S.fleet, air = f.filter(a => { try { return status(a).air; } catch (e) { return false; } }).length;
    const inc = incoming(), cap = capacity(), u = used();
    let mx = 0; try { mx = mxWarns().length; } catch (e) {}
    const first = !f.length && !inc;
    const hero = first ? `<section class="fleet-panel hg-first" style="background-image:url(${IMG.market})"><b>Get your first aircraft</b><small>Buy, lease or order from the Market. Maintenance and deliveries will show here once you have one.</small>
        <button type="button" class="fleet-action hg-go" data-fleet-action="market">Open the Market</button></section>` : '';
    const cards = [
      first ? '' : card('data-fleet-action="market"', IMG.market, 'Market', 'Buy, lease or order aircraft', '&rsaquo;'),
      card('data-hg-open="1"', IMG.hangar, 'Hangar', u + ' of ' + cap + ' slots used', u >= cap ? 'Full &rsaquo;' : '&rsaquo;'),
      f.length ? card('data-fleet-action="list"', IMG.aircraft, 'My aircraft', f.length + (f.length === 1 ? ' aircraft' : ' aircraft') + (air ? ', ' + air + ' flying' : ''), '&rsaquo;') : '',
      f.length ? card('data-fleet-action="maintenance"', IMG.maint, 'Maintenance', mx ? mx + ' check' + (mx === 1 ? '' : 's') + ' due or overdue' : 'No checks due', mx ? '!' : '&rsaquo;') : '',
      inc ? card('data-fleet-action="orders"', IMG.orders, 'Deliveries', inc + ' aircraft on order', '&rsaquo;') : ''
    ].join('');
    return `<div class="fleet-workspace${f.length ? '' : ' hg-hide'}"><div class="fleet-heading"><h1>Fleet</h1><div class="fleet-actions"><button type="button" data-psgo="1">Paint Shop</button></div></div>${hero}<div class="hg-cards">${cards}</div></div>`;
  }

  const baseView = fleet437.view;
  fleet437.view = function () {
    if (window.desktopFleet439 && window.desktopFleet439.media.matches) return baseView();
    return sub === 'hangar' ? hangarView() : landing();
  };

  const baseRender = render;
  render = function () { if (tab !== 'flm') sub = null; return baseRender.apply(this, arguments); };

  document.addEventListener('click', e => {
    if (tab !== 'flm') return;
    if (e.target.closest('[data-hg-open]')) { sub = 'hangar'; render(); window.scrollTo(0, 0); }
    else if (e.target.closest('[data-hg-back]')) { sub = null; render(); window.scrollTo(0, 0); }
    else { const x = e.target.closest('[data-hg-expand]'); if (x) expand(x.dataset.hgExpand); }
  });

  const css = document.createElement('style');
  css.textContent = `.hg-hide~#renewal12{display:none}.hg-cards{display:grid;gap:12px}
.fleet-workspace .hg-card{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;width:100%;text-align:left;border:1px solid #284e62;border-radius:14px;color:#fff;padding:14px 16px;min-height:150px;background-size:cover;background-position:center;position:relative;overflow:hidden}
.hg-card::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#04101a00 35%,#04101ae6 100%)}
.hg-t,.hg-r{position:relative}.hg-card b{display:block;font-size:21px;text-shadow:0 1px 6px #000}.hg-card small{display:block;color:#d3e6f2;font-size:13px;margin-top:2px;text-shadow:0 1px 5px #000}
.hg-r{font-size:22px;color:#83ebd9;font-weight:700;text-shadow:0 1px 5px #000}
.hg-first{padding:22px 16px;text-align:center;background-size:cover;background-position:center;position:relative;overflow:hidden;box-shadow:inset 0 0 0 100vmax #04101a99}.hg-first b{font-size:20px}.hg-first small{display:block;color:#d3e6f2;font-size:13px;margin-top:4px}.hg-go{margin-top:14px;width:100%;background:#2dd4bf;color:#04342C;border:0;border-radius:9px;font-weight:700;font-size:16px}
.fleet-workspace .hg-ban{height:140px;border-radius:14px;background-size:cover;background-position:center;display:flex;align-items:flex-end;padding:12px 16px;border:1px solid #284e62}.hg-ban h1{text-shadow:0 1px 8px #000}
.hg-sum{padding:16px}.hg-big{font-size:34px;font-weight:700}.hg-big span{font-size:15px;font-weight:400;color:#a8c6d9}
.hg-bays{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:12px 0}.hg-bays i{aspect-ratio:1.6;border:1.5px dashed #2c5d73;border-radius:9px;display:flex;align-items:center;justify-content:center;color:#2dd4bf}
.hg-bays i.on{border:1.5px solid #2dd4bf;background:#12403a;transform:none}.hg-bays i.on svg{transform:rotate(90deg)}
.hg-bar{height:8px;border-radius:6px;background:#12303f;margin:10px 0}.hg-bar i{display:block;height:100%;border-radius:6px;background:#2dd4bf}
.hg-hub{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-top:1px solid #284e62}.hg-hub b{font-size:17px}.hg-hub small{display:block;color:#a8c6d9;font-size:13px;margin-top:2px}.fleet-panel>header+.hg-hub{border-top:0}.hg-hub .fleet-action{text-align:center}.hg-hub .fleet-action small{margin:0;color:#83ebd9}`;
  document.head.appendChild(css);
  window.hangar444 = { capacity, used, slots, expand };
})();
