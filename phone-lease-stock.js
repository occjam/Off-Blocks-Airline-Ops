(() => {
  'use strict';

  // The portfolio is stable. Only the advertised tails change from week to week.
  const profiles = {
    cwl: { air: ['ATR, Dash 8, E-Jets and A320 family', 'AT42 AT76 DH8C DH8D E170 E175 E190 A319 A320', 'B737', 5] },
    trw: {
      air: ['ATR, Dash 8, CRJ and E-Jets', 'AT42 AT76 DH8A DH8C DH8D CRJ7 CRJ9 E170 E175 E190 E195', 'SF34 E145', 5],
      frt: ['ATR and Dash 8 freighters', 'AT7F DH4F', '', 1]
    },
    nor: {
      air: ['A330, A350, 777 and 787', 'A332 A333 A339 A359 A35K B77W B788 B789', 'B772 B78X', 5],
      frt: ['767 and 777 freighters', 'B76F B77F', 'A33F', 2]
    },
    irb: {
      air: ['A319, A320 and 737 NG', 'A319 A320 A321 B737 B738 B739', 'B752', 5],
      frt: ['737 and A321 conversions', 'B38F A21F', 'B75F', 2]
    },
    usl: {
      air: ['E-Jets, CRJ, 737 NG and 737 MAX', 'E175 E190 CRJ9 B737 B738 B38M B39M', 'A320', 5],
      frt: ['737 conversions', 'B38F', 'B75F', 2],
      biz: ['Citation midsize jets', 'C56X C680 C68P', 'C750', 2]
    },
    sgp: { air: ['A320neo family and 737 MAX', 'A20N A21N B38M B39M', 'A320 B738', 5] },
    cnl: {
      air: ['A320 family, 737 and A330', 'A320 A20N A21N B738 B38M A332 A333 A339', 'C919 B789', 6],
      frt: ['737 and A321 conversions', 'B38F A21F', '', 2]
    },
    gul: {
      air: ['A320neo family, A330, A350 and 777', 'A20N A21N A333 A339 A359 B77W B789', 'A35K', 6],
      frt: ['777 and A330 freighters', 'B77F A33F', '', 2]
    },
    shn: {
      air: ['A320 family, 737 and 787', 'A320 A20N A321 A21N B738 B38M B788 B789', 'A332 B77W', 6],
      frt: ['737 and A321 conversions', 'B38F A21F', 'B76F', 2]
    },
    mer: {
      air: ['A220, E2, A320neo family, 737 MAX, A350 and 787', 'BCS1 BCS3 E290 E295 A20N A21N B38M B39M A359 A35K B789 B78X', 'A339', 7],
      frt: ['767 and 777 freighters', 'B76F B77F', '', 2],
      biz: ['Phenom, Citation and Gulfstream', 'E55P C700 GA5C GA6C G280', 'GLF5', 2]
    },
    sky: {
      air: ['Older A320 family, 737 Classics and NG, plus regional aircraft', 'DH8A DH8C CRJ2 E145 A319 A320 B733 B734 B735 B737 B738', 'B752 B763 B772', 6],
      frt: ['Older 737 and 757 conversions', 'B38F B75F', '', 2],
      biz: ['Older Citation and Gulfstream models', 'C680 GLF4', 'GLF5', 2]
    }
  };

  for (const categories of Object.values(profiles)) {
    for (const [category, [name, core, occasional, limit]] of Object.entries(categories)) {
      categories[category] = { name, core: new Set(core.split(' ')), occasional: new Set(occasional ? occasional.split(' ') : []), limit };
    }
  }

  const profile = (lessor, category) => profiles[lessor]?.[category];
  let last;

  function rotate(stock, week, categoryOf) {
    const leaseStock = stock.filter(l => l.kind === 'lease');
    const key = week + '|' + leaseStock.map(l => l.id).join(',');
    if (last?.key !== key) {
      const offers = new Map();
      const groups = { air: [], frt: [], biz: [] };
      for (const listing of leaseStock) groups[categoryOf(listing.t)].push(listing);

      for (const [lessor, categories] of Object.entries(profiles)) {
        const rules = LESM[lessor];
        for (const [category, fleet] of Object.entries(categories)) {
          const candidates = groups[category].filter(l =>
            !offers.has(l.id) && rules.cats.includes(l.t[2]) &&
            l.age <= rules.maxAge && l.age >= (rules.minAge || 0));
          const ranked = candidates.map(l => ({
            listing: l, rank: rng(hstr(lessor + '|' + week + '|' + l.id))()
          })).sort((a, b) => a.rank - b.rank);
          const occasional = rng(hstr(category + '|' + lessor + '|' + week))() < 0.34
            ? ranked.find(({ listing }) => fleet.occasional.has(listing.t[0])) : null;
          const counts = new Map();
          let filled = 0;
          for (const { listing } of ranked) {
            if (filled >= fleet.limit - Number(!!occasional)) break;
            const code = listing.t[0];
            const count = counts.get(code) || 0;
            if (!fleet.core.has(code) || count >= 2) continue;
            offers.set(listing.id, lessor);
            counts.set(code, count + 1);
            filled++;
          }
          if (occasional) offers.set(occasional.listing.id, lessor);
        }
      }
      last = { key, offers };
    }
    return stock.filter(l => l.kind !== 'lease' || last.offers.has(l.id)).map(l =>
      l.kind === 'lease' ? { ...l, les: last.offers.get(l.id) } : l);
  }

  window.phoneLeaseStock = Object.freeze({ profile, rotate });
})();
