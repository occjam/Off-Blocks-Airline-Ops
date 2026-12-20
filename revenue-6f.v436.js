const revenue6 = (() => {
  'use strict';
  const defaults={mode:'legacy', min:85, max:135, step:10, limit:2, floor:0, low:60, high:85, adjustment:10, protect:false};
  const modes=['legacy','manual','occupancy','revenue','profit','premium','leader','defensive','custom'];
  const names={
    legacy:'Existing Smart Pricing',manual:'Manual',occupancy:'Maximise occupancy',revenue:'Maximise revenue',
    profit:'Maximise profit',premium:'Premium',leader:'Market leader',defensive:'Defensive',custom:'Custom'
  };
  const round=value=>Math.round(value*100)/100;
  function validate(raw){
    if(!raw || !modes.includes(raw.mode) || typeof raw.protect!=='boolean')return null;
    const limits={min:[50,200],max:[50,200],step:[1,50],limit:[1,8],floor:[-50,80],low:[0,98],high:[1,100],adjustment:[1,50]};
    for(const [key,[min,max]] of Object.entries(limits)){
      if(!Number.isInteger(raw[key])||raw[key]<min||raw[key]>max)return null;
    }
    if(raw.min>raw.max || raw.low>=raw.high)return null;
    return {mode:raw.mode,protect:raw.protect,...Object.fromEntries(Object.keys(limits).map(key=>[key,raw[key]]))};
  }
  function policy(route){return validate(route.rm6)||{...defaults}}
  function aircraftFor(route){
    const aircraft=S.fleet.find(item=>item.reg===route.reg);
    const type=aircraft&&TY[aircraft.code];
    if(!type||isCg(type))return null;
    const geometry=geom(route,type);
    return geometry&&{aircraft,type,geometry};
  }
  function flights(route,geometry,at){
    return booking6.schedule(route,geometry,at,BKW).filter(f=>f.dep>at).sort((a,b)=>a.dep-b.dep);
  }
  function rivalTarget(route,flight,mode){
    const o=flight.dir?route.d:route.o,d=flight.dir?route.o:route.d;
    const tax=psc(o),reference=refFare(nm(o,d),o,d);
    const offers=aiComps(o,d,reference,tax).filter(x=>x.freq>0&&Number.isFinite(x.fare));
    if(!offers.length)return null;
    const cheapest=Math.min(...offers.map(item=>item.fare));
    const total=offers.reduce((sum,item)=>sum+item.freq,0);
    const average=offers.reduce((sum,item)=>sum+item.fare*item.freq,0)/total;
    return ((mode==='leader'?cheapest*.98:average)-tax)/route.fare;
  }
  function model(route,flight,item,at){
    const {aircraft,type}=item;
    const base=econ(route,aircraft,type,flight.dir,rng(hs(flight.id))(),flight.dep);
    bkApply(route,base,flight.dep);
    if(!base.seats || !base.pax)return null;
    const demand=ffDb(route,flight.id,flight.dep,base.bk);
    if(!demand)return null;
    const entry=S.ff?.[flight.id];
    const share=bkShare(route,flight.dep,at);
    const historic=ffSeg(flight.id,route,flight.dep)||[[0,1]];
    const current=ffCur(flight.id,route,flight.dep);
    const forecast=(factor)=>{
      const changing=factor!==current;
      let result={pax:base.pax,rev:base.rev};
      if(entry||changing){
        const segments=historic.map(segment=>segment.slice());
        const last=segments.at(-1);
        if(changing){
          if(last[0]>=share-1e-6)last[1]=factor;
          else segments.push([share,factor]);
        }
        result=ffCalc(segments,demand,base.seats,base.pax,base.rev);
      }
      const cost=base.cost+((base.cb?.pxs||0)+(base.cb?.cat||0))*(result.pax/base.pax-1);
      const fee=changing||entry?.a ? result.rev*FFFEE : 0;
      return {factor,seats:base.seats,pax:Math.round(result.pax),revenue:result.rev,fee,profit:result.rev-cost-fee};
    };
    return {forecast,current};
  }
  function evaluate(route,flight,item,config,at){
    const entry=S.ff?.[flight.id];
    const factor=ffCur(flight.id,route,flight.dep);
    const unchanged=reason=>({id:flight.id,dep:flight.dep,dir:flight.dir,factor,reason});
    if(config.mode==='legacy')return unchanged('Uses your existing Smart Pricing preset');
    if(config.mode==='manual')return unchanged('Manual strategy holds this fare');
    if(flight.cancelled||!booking6.editable(route,flight.dep,at))return unchanged('Sales closed');
    if(entry?.lock)return unchanged('Manual fare protected');
    if(serviceFareConfigured(route,flight.id,flight.dep))return unchanged('Flight number fare protected');
    if(config.protect && ['PY','J','F'].some(cabin=>cfgOf(item.aircraft)[cabin]>0))return unchanged('Premium cabins protected');
    if((S.stat.fl||0)<BKL||bkLaunch(route,flight.dep))return unchanged('Launch fare protected');
    const utcDay=Math.floor(at/DAY);
    if(entry?.rm6Day===utcDay&&entry.rm6Count>=config.limit)return unchanged('Daily change limit reached');
    const forecast=model(route,flight,item,at);
    if(!forecast)return unchanged('No usable demand estimate');
    const current=forecast.forecast(factor);
    const result=(reason,proposal=current)=>({...unchanged(reason),current,proposal});
    const low=Math.max(config.min,Math.ceil(factor*100-config.step-1e-6));
    const high=Math.min(config.max,Math.floor(factor*100+config.step+1e-6));
    if(low>high)return result('Current fare is too far outside the configured limits');
    const feasible=x=>x.revenue>0&&x.profit/x.revenue>=config.floor/100;
    let target;
    if(config.mode==='custom'){
      const load=current.pax/current.seats;
      if(load>=config.high/100)target=factor*(1+config.adjustment/100);
      else if(load<=config.low/100)target=factor*(1-config.adjustment/100);
      else return result('Expected load is between your triggers');
    }
    if(config.mode==='leader'||config.mode==='defensive'){
      target=rivalTarget(route,flight,config.mode);
      if(target===null)return result('No direct rival fare');
      if(config.mode==='defensive'&&target>=factor)return result('Your fare is already below the rival average');
    }

    const candidates=[];
    const add=percentage=>{
      if(percentage<low||percentage>high||candidates.some(item=>item.factor===percentage/100))return;
      const value=forecast.forecast(percentage/100);
      if(feasible(value))candidates.push(value);
    };
    if(target!==undefined)add(Math.min(high,Math.max(low,Math.round(target*100))));
    else{
      const stride=Math.max(1,Math.ceil((high-low)/18));
      for(let pct=low;pct<=high;pct+=stride)add(pct);
      add(high);add(Math.round(factor*100));
      if(config.mode==='premium')add(Math.max(low,108));
    }
    if(config.mode==='premium') {
      for(let i=candidates.length-1;i>=0;i--)if(candidates[i].factor<1.08)candidates.splice(i,1);
    }
    if(!candidates.length)return result('No fare meets the limits and margin floor');
    const score=entry=>config.mode==='occupancy'?entry.pax:config.mode==='revenue'?entry.revenue-entry.fee:entry.profit;
    candidates.sort((a,b)=>score(b)-score(a)||b.profit-a.profit||Math.abs(a.factor-factor)-Math.abs(b.factor-factor));
    const next=candidates[0];
    if(next.factor===factor)return result('Current fare meets the objective');
    if(target===undefined&&config.mode!=='premium'&&factor>=low/100&&factor<=high/100&&feasible(current)&&score(next)<=score(current))
      return result('No improvement after fees');
    const reasons={
      occupancy:'Highest projected passenger count within your limits',
      revenue:'Highest projected revenue after the fee within your limits',
      profit:'Highest projected contribution within your limits',
      premium:'Meets the premium fare target and your limits',
      leader:'Moves toward the cheapest rival fare target',
      defensive:'Moves down toward the rival average',
      custom:target>factor?'Expected load reached your upper trigger':'Expected load reached your lower trigger'
    };
    return result(reasons[config.mode],next);
  }

  function preview(route,config,at){
    const item=aircraftFor(route);
    if(!item)return [];
    return flights(route,item.geometry,at).slice(0,8).map(flight=>evaluate(route,flight,item,config,at));
  }

  function tick(at){
    if(S.rm6Time&&at-S.rm6Time<10*MIN)return false;
    if(!NETOK||RLD||!SK||LOCKED||cloudSaving435)return false;
    const routes=S.routes.filter(route=>!['legacy','manual'].includes(policy(route).mode));
    if(!routes.length)return false;
    if((+localStorage.getItem(SK+'_t')||0)!==SAVT)return false;
    // Rotate the route batch so large airlines spread work across ticks.
    S.rm6Time=at;
    const offset=(S.rm6Offset||0)%routes.length;
    const length=Math.min(32,routes.length);
    S.rm6Offset=(offset+length)%routes.length;
    let changed=false;
    for(let i=0;i<length;i++){
      const route=routes[(offset+i)%routes.length];
      const item=aircraftFor(route);
      if(!item)continue;
      const config=policy(route);
      const upcoming=flights(route,item.geometry,at);
      const start=upcoming.length>8?(Math.floor(at/(10*MIN))*8)%upcoming.length:0;
      const batch=upcoming.slice(start).concat(upcoming.slice(0,start)).slice(0,8);
      for(const flight of batch){
        const result=evaluate(route,flight,item,config,at);
        if(!result.proposal||result.proposal.factor===result.factor)continue;
        ffSet(route,flight.id,flight.dep,result.proposal.factor,1);
        const entry=S.ff[flight.id],utcDay=Math.floor(at/DAY);
        entry.rm6Count=entry.rm6Day===utcDay?(entry.rm6Count||0)+1:1;
        entry.rm6Day=utcDay;
        (S.rm6Log??=[]).unshift({route:route.id,dep:flight.dep,time:at,dir:flight.dir,
          from:round(result.factor*route.fare),to:round(result.proposal.factor*route.fare),fee:result.proposal.fee,
          profit:result.proposal.profit-result.current.profit,mode:config.mode,reason:result.reason});
        if(S.rm6Log.length>80)S.rm6Log.length=80;
        changed=true;
      }
    }
    return changed;
  }
  return Object.freeze({defaults:Object.freeze(defaults),names:Object.freeze(names),validate,policy,preview,tick});
})();

