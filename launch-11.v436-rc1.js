const launch11=(()=>{
  'use strict';
  function record(route,leg,e,arr){
    const progress=S.launch11;
    if(progress?.mode!=='active'||progress.result||route.o!==S.base||e.cgT!=null||e.rtb)return;
    const key=leg.id.slice(0,leg.id.lastIndexOf(':'));
    const entries=progress.outbound ||= {};
    if(!leg.dir){
      entries[key]={passengers:e.pax,revenue:e.rev,cost:e.cost,arr};
      for(const k of Object.keys(entries).slice(0,-40))delete entries[k];
      return;
    }
    const outbound=entries[key];
    if(!outbound)return;
    progress.result={origin:route.o,dest:route.d,arr,passengers:outbound.passengers+e.pax,
      revenue:outbound.revenue+e.rev,cost:outbound.cost+e.cost};
    delete progress.outbound;
  }
  function change(mode){
    if(LOCKED||RLD||!SK||cloudSaving435||!['active','skip'].includes(mode))return false;
    const previous=S.launch11;
    S.launch11={...previous,mode};
    try{persist435(S);return true;}catch(error){if(previous)S.launch11=previous;else delete S.launch11;return false;}
  }
  function milestones(){
    const passenger=f=>TY[f.code]&&!isCg(TY[f.code]);
    const tail=S.fleet.some(passenger);
    const pending=S.orders.some(passenger);
    const routes=S.routes.filter(r=>r.o===S.base&&S.fleet.some(f=>f.reg===r.reg&&passenger(f)));
    const permits=routes.length>0||Object.keys(S.rights||{}).some(code=>code!==S.base&&AP[code]&&trOk(S.base,code));
    return {tail,pending,route:routes.length>0,permits,result:S.launch11?.result};
  }
  function card(){
    if(!S.base||!S.hubs?.length||LOCKED||!NETOK)return '';
    const p=S.launch11;
    if(p?.mode!=='active'){
      if(!p&&S.stat.fl>=10)return '';
      return '<section class="card planning-panel" id="launch-guide"><h3>First-week operating plan</h3>'+
        '<p>Set up and fly your first passenger round trip from '+deskEscape(S.base)+'.</p>'+
        '<button type="button" data-launchguide="active">'+(p?.mode==='skip'?'Resume plan':'Start plan')+'</button></section>';
    }
    const m=milestones(),r=m.result;
    const steps=[
      [m.tail,'Acquire a passenger aircraft',m.pending&&!m.tail?'Aircraft on order. Wait for delivery.':'Buy or lease one from the Market.','used',m.pending&&!m.tail?'View aircraft':'Open Market'],
      [m.permits,'Secure permits and traffic rights','Choose a destination and check both permissions in the route planner.','routes','Open route planner'],
      [m.route,'Schedule passenger service','Assign a delivered aircraft and choose departure times.','routes','Manage routes'],
      [!!r,'Complete an outbound and its return','Both legs of the same rotation must land while the plan is active.','board','View flight board']
    ];
    const next=steps.findIndex(step=>!step[0]);
    return '<section class="card planning-panel" id="launch-guide"><h3>First-week operating plan</h3>'+
      (r?'<p><b>Round trip complete · '+deskEscape(r.origin)+' → '+deskEscape(r.dest)+' → '+deskEscape(r.origin)+'</b></p>'+
      '<p>'+r.passengers+' passengers across both legs · '+usd(r.revenue)+' revenue · '+usd(r.cost)+' costs · '+usd(r.revenue-r.cost)+' contribution.</p>':
      '<p>Follow the steps at your own pace.</p>')+
      '<ol class="launch-steps">'+steps.map(([done,title,help,link,cta],i)=>'<li><b>'+title+'</b><span>'+
        (done?'Complete':i===next?help:'')+'</span>'+(i===next?'<div><button type="button" data-t="'+(m.pending&&i===0?'fleet':link)+
          '">'+cta+'</button></div>':'')+'</li>').join('')+'</ol>'+
      '<button type="button" data-launchguide="skip">'+(r?'Close plan':'Skip for now')+'</button></section>';
  }
  document.addEventListener('click',event=>{
    const btn=event.target.closest('button[data-launchguide]');
    if(btn){if(change(btn.dataset.launchguide))render();else toast('The first-week plan could not be saved.',1);}
  });
  return {record,card,milestones};
})();
