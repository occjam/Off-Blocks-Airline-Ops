const lastConnection = (() => {
  'use strict';

  const start = 20 * 60 + 40;
  const inbound = {flight:'OB118',route:'POS → KIN',arrival:20*60+56,early:21*60+8,late:21*60+18};
  const targets = {kept:40, delay:14, overnight:16, cost:7600};
  const fares = {overnight:150, partner:210, delayPerMinute:2};
  const departures = [
    {id:'OB412',route:'KIN → MIA',scheduled:21*60,latest:21*60+40,local:112,
      early:16,late:20,partnerSeats:18,partnerDep:21*60+30},
    {id:'OB254',route:'KIN → NAS',scheduled:21*60+3,latest:21*60+12,local:82,
      early:12,late:16,partnerSeats:10,partnerDep:21*60+10}
  ];
  const titles = {depart:'Depart on time', short:'Hold for first group', full:'Hold for both groups', rebook:'Reserve partner seats'};
  const empty = () => ({version:1,choices:[null,null],finished:false});
  const isComplete = state => state.choices.every(choice => choice !== null);
  const connectionCount = (flight,dep) => (dep>=inbound.early?flight.early:0)+(dep>=inbound.late?flight.late:0);

  function outcome(flight,choice) {
    if(!Object.hasOwn(titles,choice))return null;
    const dep = choice==='short' ? inbound.early : choice==='full' ? inbound.late : flight.scheduled;
    if(dep>flight.latest)return null;
    const kept = connectionCount(flight,dep);
    const rebooked = choice==='rebook' ? Math.min(flight.partnerSeats,connectionCount(flight,flight.partnerDep)-kept) : 0;
    const overnight = flight.early+flight.late-kept-rebooked;
    const delay = dep-flight.scheduled;
    const localMinutes = flight.local*delay;
    const cost = localMinutes*fares.delayPerMinute+overnight*fares.overnight+rebooked*fares.partner;
    return {choice,dep,kept,rebooked,overnight,delay,localMinutes,cost};
  }

  function valid(index,choice) {
    return typeof choice==='string' && !!departures[index] && !!outcome(departures[index],choice);
  }

  function restore(value) {
    if(!value||value.version!==1||typeof value.finished!=='boolean'||!Array.isArray(value.choices)||
      value.choices.length!==departures.length||value.choices.some((choice,i)=>choice!==null&&!valid(i,choice))||
      (value.finished&&!isComplete(value))) return null;
    return {version:1,choices:value.choices.slice(),finished:value.finished};
  }

  function choose(state,index,choice) {
    if(state.finished||!valid(index,choice))return state;
    const choices = state.choices.slice();
    choices[index] = choice;
    return {...state,choices};
  }

  function summary(state) {
    const rows = departures.map((flight,i)=>state.choices[i]?outcome(flight,state.choices[i]):null);
    const total = {kept:0,rebooked:0,overnight:0,localMinutes:0,localPassengers:0,cost:0,closedAt:start};
    for(const [i,row] of rows.entries()){
      if(!row)continue;
      for(const key of ['kept','rebooked','overnight','localMinutes','cost'])total[key]+=row[key];
      total.localPassengers+=departures[i].local;
      total.closedAt=Math.max(total.closedAt,row.dep,row.rebooked?departures[i].partnerDep:start);
    }
    const averageDelay = total.localPassengers ? total.localMinutes/total.localPassengers : 0;
    return {rows,total,averageDelay,goals:{
      kept:total.kept>=targets.kept,delay:averageDelay<=targets.delay,
      overnight:total.overnight<=targets.overnight,cost:total.cost<=targets.cost
    }};
  }

  function finish(state) {
    return isComplete(state)?{...state,finished:true}:state;
  }

  return Object.freeze({start,inbound,targets,departures,titles,empty,isComplete,restore,choose,outcome,summary,finish});
})();
