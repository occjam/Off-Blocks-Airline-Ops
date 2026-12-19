const morningRush = (() => {
  'use strict';

  const start = 460;
  const budget = 24000;
  const targets = Object.freeze({carried:240, connections:35});
  const titles = Object.freeze({wait:'Wait for assigned aircraft',spare:'Assign the spare',lease:'Hire aircraft and crew',cancel:'Cancel the flight'});
  const departures = [
    {id:'OB201',route:'KIN → MIA',scheduled:490,block:110,booked:148,connections:42,connectionCutoff:540,
      situation:'The assigned 737 is grounded. Maintenance expects to release it at 12:00 UTC.',
      recovery:{wait:{delay:230,cost:18400},spare:{delay:20,seats:132,cost:8060},lease:{delay:180,cost:30200},cancel:{cost:12580}}},
    {id:'OB306',route:'KIN → PTY',scheduled:525,block:115,booked:116,connections:36,connectionCutoff:615,
      situation:'The inbound aircraft is late. The earliest it can leave again is 10:30 UTC.',
      recovery:{wait:{delay:105,cost:10800},spare:{delay:15,seats:132,cost:5900},lease:{delay:180,cost:27000},cancel:{cost:9860}}}
  ];

  const empty = () => ({version:1, choices:[null,null], finished:false});
  const isComplete = state => state.choices.every(choice => choice !== null);

  function restore(value) {
    if (!value || value.version !== 1 || !Array.isArray(value.choices) || value.choices.length !== departures.length ||
        typeof value.finished !== 'boolean' ||
        value.choices.some((choice,i) => choice !== null &&
          (typeof choice !== 'string' || !Object.hasOwn(departures[i].recovery,choice))) ||
        value.choices.filter(choice => choice === 'spare').length > 1 ||
        (value.finished && !isComplete(value))) return null;
    return {version:1, choices:value.choices.slice(), finished:value.finished};
  }

  function choose(state,index,choice) {
    if (state.finished || typeof choice !== 'string' || !Object.hasOwn(departures[index]?.recovery || {},choice)) return state;
    if (choice === 'spare' && state.choices.some((item,i) => i !== index && item === 'spare')) return state;
    const choices = state.choices.slice();
    choices[index] = choice;
    return {...state,choices};
  }

  function outcome(flight,choice) {
    const plan = flight.recovery[choice];
    const cancelled = choice === 'cancel';
    const dep = cancelled ? null : flight.scheduled + plan.delay;
    const carried = cancelled ? 0 : Math.min(flight.booked,plan.seats ?? flight.booked);
    const connections = !cancelled && dep <= flight.connectionCutoff ? Math.min(carried,flight.connections) : 0;
    return {choice,dep,arr:cancelled?null:dep+flight.block,delay:cancelled?null:plan.delay,carried,
      disrupted:flight.booked-carried,connections,missed:flight.connections-connections,cost:plan.cost};
  }

  function summary(state) {
    const rows = departures.map((flight,i) => state.choices[i] ? outcome(flight,state.choices[i]) : null);
    const total = {carried:0, disrupted:0, connections:0, missed:0, cost:0, passengerMinutes:0, closedAt:start};
    for (const [i,row] of rows.entries()) {
      if (!row) continue;
      for (const key of ['carried','disrupted','connections','missed','cost']) total[key] += row[key];
      total.passengerMinutes += row.carried * (row.delay || 0);
      total.closedAt = Math.max(total.closedAt,row.arr ?? departures[i].scheduled);
    }
    const averageDelay = total.carried ? Math.round(total.passengerMinutes / total.carried) : null;
    const goals = {carried:total.carried>=targets.carried, connections:total.connections>=targets.connections, cost:total.cost<=budget};
    return {rows,total,averageDelay,goals};
  }

  function finish(state) {
    return isComplete(state) ? {...state,finished:true} : state;
  }

  return Object.freeze({start,budget,targets,titles,departures,empty,restore,choose,summary,outcome,finish,isComplete});
})();
