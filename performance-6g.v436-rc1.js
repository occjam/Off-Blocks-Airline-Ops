const performance6 = (() => {
  const days = 7;
  const windowStart = at => (Math.floor(at / DAY) - days + 1) * DAY;
  const empty = () => ({rev:0, cost:0, pax:0, seats:0, fl:0});

  function record(route, flight, arrived, at) {
    if (!S.cm6Since || arrived < S.cm6Since || arrived < windowStart(at) || arrived > at || flight.cgT != null) return;
    const day = Math.floor(arrived / DAY);
    const history = (route.cm6Days || []).filter(row => row.day >= Math.floor(windowStart(at) / DAY) && row.day <= Math.floor(at / DAY));
    let row = history.find(item => item.day === day);
    if (!row) {
      row = {day, ...empty()};
      history.push(row);
    }
    row.rev += flight.rev;
    row.cost += flight.cost;
    row.pax += flight.pax;
    row.seats += flight.seats;
    row.fl++;
    route.cm6Days = history;
  }

  function settled(route, at) {
    const start = Math.max(windowStart(at), S.cm6Since || at);
    const recent = empty();
    for (const row of route.cm6Days || []) {
      if (row.day < Math.floor(start / DAY) || row.day > Math.floor(at / DAY)) continue;
      for (const key of Object.keys(recent)) recent[key] += row[key];
    }
    return {recent, lifetime:{...empty(), ...route.st}, since:S.cm6Since || null, start,
      partial:!S.cm6Since || S.cm6Since > windowStart(at)};
  }

  function signals(routes, at, bookingRows, currentLoad, market) {
    const losses = [], bookings = [], rivals = [];
    for (const route of routes) {
      const {rev,cost,fl} = route.settled.recent;
      if (fl >= 5 && cost > rev) losses.push({kind:'loss', id:route.id, contribution:rev-cost, flights:fl});

      const weak = bookingRows(route.id)
        .filter(row => row.status === 'Selling' && row.editable && row.dep >= at + 90 * MIN)
        .map(row => {
          const load = currentLoad(route.id, row);
          return load && {...load, dep:row.dep, dir:row.dir, flightId:row.id};
        })
        .filter(row => row && row.load < .70)
        .sort((a,b) => a.load-b.load || a.dep-b.dep)[0];
      if (weak) bookings.push({kind:'booking', id:route.id, ...weak});

      const gaps = [false,true].flatMap(reverse => {
        const result = market(route.id, reverse);
        if (!result || !(result.average > 0) || !Number.isFinite(result.own.fare)) return [];
        const gap = result.own.fare - result.average;
        return Math.abs(gap) >= Math.max(25, result.average * .15) ?
          [{kind:'rival',id:route.id,reverse,gap,own:result.own.fare,average:result.average,
            origin:result.origin,destination:result.destination}] : [];
      });
      gaps.sort((a,b) => Math.abs(b.gap)-Math.abs(a.gap));
      if (gaps.length) rivals.push(gaps[0]);
    }
    losses.sort((a,b) => a.contribution-b.contribution);
    bookings.sort((a,b) => a.dep-b.dep || a.load-b.load);
    rivals.sort((a,b) => Math.abs(b.gap)-Math.abs(a.gap));
    return [...losses.slice(0,2), ...bookings.slice(0,2), ...rivals.slice(0,2)];
  }

  return Object.freeze({record,settled,signals});
})();
