const booking6 = (() => {
  'use strict';
  const horizon = 7 * DAY;
  const maxForecast = 30 * DAY;
  const legacyShare = bkShare;
  const legacyAdvance = bkAdv;
  const legacyTick = bkTick;
  const activated = () => Number.isFinite(S.booking6?.since);
  const advanced = dep => activated() && dep > S.booking6.since + BKW;

  function schedule(route, geometry, at, window, includeCancelled = false) {
    const end = at + window;
    const rows = [];
    // An arrival can fall on the next UTC day, including the return leg.
    const lookBehind = Math.ceil((2 * geometry.b + geometry.turn) * MIN / DAY);
    for (let day = dayIdx(at) - lookBehind; day <= dayIdx(end); day++) {
      for (let k = 0; k < nD(route, day); k++) {
        for (let dir = 0; dir < 2; dir++) {
          const dep = dayStart(day) + (rdp(route, geometry, k, day) + dir * (geometry.b + geometry.turn)) * MIN;
          const arr = dep + ((dir && geometry.rb) || geometry.b) * MIN;
          const id = route.id + ':' + day + ':' + k + ':' + dir;
          if (arr <= at || dep > end || dep < route.created || S.early?.[id] || S.ran?.[id]) continue;
          const cancelled = !!(S.cxl?.[id] || dvCx(id) || S.dispatch5?.[id]?.kind === 'cancel');
          if (cancelled && !includeCancelled) continue;
          rows.push({id, dir, dep, arr, cancelled});
        }
      }
    }
    return rows;
  }

  function opens(route, dep) {
    return Math.max((route.sales ?? route.created) || 0,
      dep - (advanced(dep) ? horizon : BKW), advanced(dep) ? S.booking6.since : 0);
  }

  bkShare = function(route, dep, at) {
    if (!advanced(dep)) return legacyShare(route, dep, at);
    const close = dep - BKCL;
    if (at >= close) return 1;
    const start = opens(route, dep);
    return at <= start || close <= start ? 0 : bkB((at - start) / (close - start));
  };

  // Once booked, retain cash for an overdue flight until live settlement marks it handled.
  function awaitingSettlement(id, entry, routes, at) {
    if (entry.dep >= at || entry.dep < at - 14 * DAY || S.ran?.[id] ||
        S.early?.[id] || S.cxl?.[id] || dvCx(id) || S.dispatch5?.[id]?.kind === 'cancel') return false;
    const parts = id.split(':');
    const dir = Number(parts.pop()), slot = Number(parts.pop()), day = Number(parts.pop());
    const active = routes.get(parts.join(':'));
    if (!active) return false;
    const {route, geometry} = active;
    if (slot >= nD(route, day) || entry.dep < route.created) return false;
    const departure = dayStart(day) + (rdp(route,geometry,slot,day) + dir * (geometry.b + geometry.turn)) * MIN;
    return entry.dep === departure;
  }

  function advance(at) {
    const previous = S.booking6.entries || {};
    const entries = {};
    let total = 0;
    const activeRoutes = new Map();
    const fleet = new Map(S.fleet.map(f => [f.reg,f]));
    for (const route of S.routes || []) {
      const aircraft = fleet.get(route.reg);
      const type = aircraft && TY[aircraft.code];
      if (!type || isCg(type)) continue;
      const geometry = geom(route,type);
      if (!geometry) continue;
      activeRoutes.set(String(route.id), {route, geometry});
      const baseline = bkExp(route,aircraft,type,at);
      for (const flight of bkFlights(route,aircraft,type,geometry,at,BKW)) {
        if (advanced(flight.dep)) continue;
        total += baseline.rev * bkSf(route,flight.dep) * legacyShare(route,flight.dep,at) * ffFac(flight.id,route,flight.dep);
      }
      for (const flight of schedule(route,geometry,at,horizon)) {
        if (!advanced(flight.dep)) continue;
        const share = bkShare(route,flight.dep,at);
        if (!share) continue;
        const existing = previous[flight.id];
        const old = existing?.dep === flight.dep ? existing : {share:0, cash:0, pax:0};
        const increment = Math.max(0,share-old.share);
        let cash = old.cash;
        let pax = old.pax;
        if (increment > 0) {
          // Integrate only the portion sold since the previous refresh. A fare
          // change can split that portion before the next accounting tick.
          const segments = ffSeg(flight.id,route,flight.dep) || [[0,1]];
          const salesFactor = bkSf(route,flight.dep);
          for (const [index,[start,fare]] of segments.entries()) {
            const end = segments[index+1]?.[0] ?? 1;
            const portion = Math.max(0,Math.min(end,share)-Math.max(start,old.share));
            const demand = Math.exp(-FFK*(fare-1));
            const sold = Math.max(0,Math.min(Math.max(0,baseline.seats-pax), baseline.pax*salesFactor*demand*portion*grounding442.demand(at)));
            pax += sold;
            cash += baseline.pax > 0 ? sold * (baseline.rev/baseline.pax) * fare : 0;
          }
        }
        entries[flight.id] = {dep:flight.dep, share:Math.max(old.share,share),cash,pax};
        total += cash;
      }
    }
    for (const [id, entry] of Object.entries(previous)) {
      if (entries[id] || !awaitingSettlement(id, entry, activeRoutes, at)) continue;
      entries[id] = entry;
      total += entry.cash;
    }
    S.booking6.entries = entries;
    return total;
  }

  bkAdv = function(at) { return activated() ? advance(at) : legacyAdvance(at); };
  bkTick = function(at, settled = false) {
    if (!activated()) return legacyTick(at);
    if (!settled && S.bkT && at-S.bkT < 30000) return false;
    const total = advance(at);
    const change = total - (S.advA || 0);
    S.advA = total;
    S.bkT = at;
    if (Math.abs(change) >= .000001) LG('Advance ticket sales').cash += change/1e6;
    // Saves retain progress even when demand rounds to zero.
    return true;
  };

  function enable(at) {
    if (activated()) return false;
    const baseline = S.advA ?? legacyAdvance(at);
    S.booking6 = {since:at, entries:{}};
    S.advA = baseline;
    return true;
  }
  function editable(route, dep, at) {
    return dep <= at + (advanced(dep) ? horizon : BKW) && at >= opens(route,dep) && dep > at+BKCL;
  }
  return Object.freeze({activated,advanced,enable,editable,opens,schedule,horizon,maxForecast});
})();

