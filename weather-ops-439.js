// Weather plans use the airline save and the normal flight timeline.
const weatherOps439 = (() => {
  const desktop = matchMedia('(min-width: 961px) and (min-height: 551px) and (pointer: fine)');
  const empty = {airports:{}, crew:{}};
  const state = () => S.weatherOps439 || empty;
  const ensure = () => S.weatherOps439 ||= {airports:{}, crew:{}};
  const crew = id => state().crew[id];
  const validMinute = value => Number.isFinite(value);
  const day = 1440 * MIN;
  const stormCentre = (event,time) => {
    if (!desktop.matches && !S.weatherOps439) return {lon:event.lon,lat:event.lat};
    const elapsed = Math.max(-36,Math.min(96,(time-event.a)/(60*MIN)));
    return {lon:event.lon+elapsed*.12,lat:event.lat+elapsed*.04};
  };

  function pausedUntil(airport, departure, nowAt) {
    let result = departure;
    let held = false;
    for (const pause of state().airports[airport] || []) {
      if (result < pause.from) continue;
      const until = pause.released ?? Math.max(pause.reopening, nowAt + MIN);
      if (result >= until) continue;
      result = until;
      held = pause.released == null;
    }
    return {at:result, held};
  }

  function airportWeather(airport, time) {
    const event = evOn(time).find(item => item.k === 'hur' && evQ(item,airport,time) > 0);
    const reading = Date.now()-WX.apt < 45*MIN ? WX.ap[airport] : null;
    const thunder = reading?.w >= 95;
    return {restricted:Boolean(event || thunder), clear:Boolean(reading && reading.s < 2 && !event && !thunder),
      label:event?.nm || (thunder ? 'Thunderstorm' : reading?.tx || 'Weather unavailable'), event};
  }

  function plans() {
    const airports = new Set((S.routes || []).flatMap(route => [route.o,route.d]));
    const n = now();
    return [...airports].sort().map(code => {
      const pause = state().airports[code]?.at(-1);
      const weather = airportWeather(code,n);
      const next = weather.event?.b || Math.ceil((n+120*MIN)/MIN)*MIN;
      return {code, city:AP[code]?.city || code, weather:weather.label, restricted:weather.restricted,
        paused:!!pause && pause.released == null, review:pause?.review ?? Math.ceil((n+30*MIN)/MIN)*MIN,
        reopening:pause?.reopening ?? next, initial:pause?.initial ?? next, from:pause?.from};
    });
  }

  function applyAirport(code, paused, review, reopening) {
    const n = now();
    if (!desktop.matches || LOCKED || RLD || !SK || !plans().some(item => item.code === code)) return false;
    const previous = S.weatherOps439;
    const previousLog = S.occLog;
    const current = state().airports[code] || [];
    const last = current.at(-1);
    const active = last && last.released == null;
    if (paused && (!validMinute(review) || !validMinute(reopening) || review < Math.floor(n/MIN)*MIN || reopening <= n || review > reopening || reopening > n+7*day)) return false;
    if (!paused && (!active || airportWeather(code,n).restricted)) return false;
    const retained = current.filter(item => item.released == null || item.released >= n-14*day);
    const updated = paused ? {from:active ? last.from : n, review, reopening, initial:active ? last.initial : reopening} : {...last,released:n};
    if (active) retained.pop();
    retained.push(updated);
    S.weatherOps439 = {...state(),airports:{...state().airports,[code]:retained}};
    const label = paused ? active ? 'Departure pause updated' : 'Departures paused' : 'Departures resumed';
    S.occLog = [{time:n/MIN,msg:code+' · '+label,airport:code},...(previousLog||[])].slice(0,30);
    FLC.clear();
    const revision = SAVT;
    save();
    if (RLD || revision === SAVT) {
      if (previous) S.weatherOps439 = previous;
      else delete S.weatherOps439;
      if (previousLog) S.occLog=previousLog;
      else delete S.occLog;
      FLC.clear();
      return false;
    }
    return true;
  }

  function alternate(destination, type, n) {
    const source = AP[destination];
    if (!source || !type) return null;
    let best = null;
    for (const airport of Object.values(AP)) {
      if (airport.iata === destination || !airport.paved || airport.tier > (type[2] === 'Wide' ? 1 : 2)) continue;
      if (eff(airport.iata) < type[11] || Math.abs(airport.lat-source.lat)>8 || Math.abs(airport.lon-source.lon)>10) continue;
      const km = gcKm(airport,source);
      if (km < 40 || km > Math.min(900,type[9]*1.852*.2) || (best && best.km <= km)) continue;
      if (airportWeather(airport.iata,n).restricted || wxSev(airport.iata) >= 2) continue;
      best = {code:airport.iata,km};
    }
    return best;
  }

  function reason(record, action, n, label) {
    record.action = action;
    S.occLog = [{time:n/MIN,msg:record.code+' · '+label},...(S.occLog||[])].slice(0,30);
  }

  function advance(record, route, aircraft, type, n, requested) {
    const weather = airportWeather(record.dst,n);
    if ((!requested || requested === 'approach') && weather.clear && eff(record.dst)>=type[11]) {
      record.arrival = Math.max(record.eta,n+3*MIN);
      record.deadline = null;
      reason(record,'Approach attempted',n,'Crew attempted approach at '+record.dst+' after conditions improved.');
      return true;
    }
    const alternateAirport = alternate(record.dst,type,n);
    if ((requested === 'hold' || !requested) && n < record.holdUntil && alternateAirport) {
      record.started ??= n;
      record.deadline = record.holdUntil;
      reason(record,'Holding',n,'Crew holding for '+weather.label.toLowerCase()+' at '+record.dst+'.');
      return true;
    }
    if (requested === 'hold' || requested === 'approach') return false;
    if (alternateAirport) {
      const diversion = dvMake(record.id,route,aircraft,type,record.dir,record.dep,record.eta,
        {div:alternateAirport,hold:0,ev:weather.label,weatherTurn:n});
      if (diversion) {
        record.deadline = null;
        reason(record,'Diverted to '+alternateAirport.code,n,'Crew diverted to '+alternateAirport.code+' because '+record.dst+' was unavailable.');
        return true;
      }
    }
    if (requested) return false;
    record.deadline = n+5*MIN;
    if (record.action !== 'Alternate required') reason(record,'Alternate required',n,'No eligible alternate found. Crew coordinating recovery.');
    return true;
  }

  function applyCrew(id, choice) {
    if (!desktop.matches || LOCKED || RLD || !SK || !['approach','hold','divert'].includes(choice)) return false;
    const record = crew(id);
    const n = now();
    if (!record || record.deadline == null || n >= record.deadline) return false;
    const route = S.routes.find(item => item.id === record.route);
    const aircraft = S.fleet.find(item => item.reg === record.tail);
    if (!route || !aircraft || !advance(record,route,aircraft,TY[aircraft.code],n,choice)) return false;
    FLC.clear();
    save();
    return !RLD;
  }

  function tick(n) {
    if (LOCKED || RLD || !SK || (!desktop.matches && !S.weatherOps439)) return false;
    let changed = false;
    const airportSet = new Set();
    for (const route of S.routes) {
      airportSet.add(route.o);
      airportSet.add(route.d);
    }
    const restricted = new Set([...airportSet].filter(airport => airportWeather(airport,n).restricted));
    if (restricted.size && desktop.matches) {
      for (const aircraft of S.fleet) {
        if (aircraft.mx?.until > n) continue;
        const routes = S.routes.filter(route => route.reg === aircraft.reg && (restricted.has(route.o)||restricted.has(route.d)));
        if (!routes.length) continue;
        const chain = flChain(aircraft,dayIdx(n));
        for (const item of Object.values(chain)) {
          if (item.atd > n || item.ata < n || item.ata > n+25*MIN || item.airportPaused || crew(item.lid) || S.ran?.[item.lid] || S.dvs?.[item.lid]) continue;
          const [routeId,,index,direction] = item.lid.split(':').map(Number);
          const route = routes.find(entry => entry.id === routeId);
          if (!route || !restricted.has(direction ? route.o : route.d)) continue;
          const dst = direction ? route.o : route.d;
          const deadline = Math.max(n,Math.min(n+5*MIN,item.ata-2*MIN));
          const type = TY[aircraft.code];
          const distance = gcKm(AP[route.o],AP[route.d])/1.852;
          const holdMinutes = Math.max(0,Math.min(25,Math.floor((type[9]-distance)*60/type[8])-30));
          ensure().crew[item.lid] = {id:item.lid,route:route.id,dir:direction,tail:aircraft.reg,model:type[1],
            code:ownFlightNo(route,index,direction),dst,dep:item.atd,eta:item.ata,deadline,holdUntil:deadline+holdMinutes*MIN,
            action:'Awaiting decision'};
          changed = true;
        }
      }
    }
    for (const record of Object.values(state().crew)) {
      if (record.eta < n-14*day) {
        delete state().crew[record.id];
        changed = true;
        continue;
      }
      if (record.deadline == null || record.deadline > n) continue;
      const route = S.routes.find(item => item.id === record.route);
      const aircraft = S.fleet.find(item => item.reg === record.tail);
      if (!route || !aircraft || S.cxl?.[record.id] || S.ran?.[record.id] || S.dvs?.[record.id]) {
        record.deadline = null;
        record.action = 'Decision closed';
        changed = true;
        continue;
      }
      if (advance(record,route,aircraft,TY[aircraft.code],n)) changed = true;
    }
    if (changed) FLC.clear();
    return changed;
  }

  const arrival = (id, original, n) => {
    const record = crew(id);
    if (!record) return original;
    if (record.deadline != null) return Math.max(original,record.eta,record.deadline+MIN,n+MIN);
    return record.arrival || original;
  };
  const managedWeather = (id, weather, airport, n) => {
    const record = crew(id);
    if (record?.started) return {hold:Math.max(0,Math.round(((record.arrival || n)-record.eta)/MIN))};
    if (record) return null;
    if (desktop.matches && weather?.div && airportWeather(airport,n).restricted) return {...weather,div:null};
    return weather;
  };
  const decisions = () => Object.values(state().crew).slice(-30).reverse();
  return {desktop, pausedUntil, tick, applyAirport, applyCrew, plans, crew, decisions, arrival, managedWeather, airportWeather,stormCentre};
})();
