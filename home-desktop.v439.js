(() => {
  'use strict';
  const media=matchMedia('(min-width: 961px) and (min-height: 551px) and (pointer: fine)');
  const esc=deskEscape;
  const clock=minutes=>uTime(minutes*MIN);
  const active=flight=>!['Airborne','Diverted','Cancelled'].includes(flight.state);
  const caption=flight=>`${flight.code} · ${clock(flight.dep)} · ${flight.o} → ${flight.d}`;
  const normalize=text=>String(text).replace(/ Open Ops, Ground(?: to (?:respond|decide))?\./,'');
  const routeLabel=airport=>AP[airport]?.city||airport;
  let reportsOpen=false, homeBack='', destinations=new Map(), legacy=[];
  let boardDirection='dep', boardTargets=new Map(), returnRow=null, boardHTML='';

  function collect(snapshot, previousAlerts){
    const alerts=[];
    for(const flight of snapshot.list){
      if(!active(flight))continue;
      if(flight.held||flight.awaitingCover){
        alerts.push({key:'cover:'+flight.id,kind:'flight',id:flight.id,swap:true,urgent:true,severe:true,
          title:flight.code+' needs aircraft cover',detail:caption(flight)+' · '+flight.tail+' in maintenance'});
      }
      for(const shortage of flight.groundShortages){
        const role=GROUND_TEAMS_439[shortage.role];
        if(!role||!S.hubs.includes(flight.o))continue;
        alerts.push({key:'ground:'+flight.id+':'+shortage.role,kind:'ground',hub:flight.o,role:shortage.role,
          urgent:true,title:flight.code+' short '+shortage.missing+' '+role.name.toLowerCase()+' '+(shortage.missing===1?role.unit:role.plural),detail:caption(flight)});
      }
    }
    const structured=new Set();
    const severity=new Map(previousAlerts.map(([tone,message])=>[normalize(message),tone==='rd']));
    for(const [index,alert] of snapshot.alerts.entries()){
      const message=normalize(alert.msg), severe=severity.get(message)??/overdue|strike|blocked/i.test(message);
      structured.add(message);
      alerts.push({key:'ops:'+index+':'+message,kind:'ops',alert,urgent:severe,severe,title:message,
        detail:alert.page==='mxt'?'Fleet · Maintenance':alert.title});
    }
    for(const [tone,message] of previousAlerts){
      if(structured.has(normalize(message)))continue;
      const action=hmAlertInfo([tone,message]);
      alerts.push({key:'legacy:'+message,kind:'legacy',action,urgent:tone==='rd',severe:tone==='rd',title:message});
    }
    return alerts.sort((a,b)=>Number(!!b.severe)-Number(!!a.severe)||Number(b.urgent)-Number(a.urgent));
  }

  function tiles(value,row){
    let delay=Math.min(row,7)*48;
    const words=String(value).toUpperCase().split(' ').map(word=>'<span>'+Array.from(word,letter=>{
      const tile='<i style="--home-tile-delay:'+delay+'ms">'+esc(letter)+'</i>';
      delay+=22;
      return tile;
    }).join('')+'</span>');
    return '<span class="home439-sr">'+esc(value)+'</span><span class="home439-tiles" aria-hidden="true">'+words.join('')+'</span>';
  }

  function boardRows(snapshot,direction,targets){
    const time=snapshot.n*MIN, day=dayIdx(time), from=dayStart(day);
    const outbound=direction==='dep', hub=S.base;
    const flights=new Map(snapshot.list.map(flight=>[flight.id,flight]));
    return bdRows(hub,direction,false,{from,to:dayStart(day+1)}).map((row,index)=>{
      const flight=flights.get(row.id), key=row.id+'|'+row.t;
      const [status,tone]=!row.cx&&flight?.held?['Awaiting cover','am']:
        !outbound&&flight?.returnRisk?['Awaiting inbound','am']:bdStat(row,direction,time);
      const date=uTime(row.t), scheduled=date.split(' ')[0];
      const tail=flight?.tail||row.reg;
      const city=routeLabel(row.far);
      const from=outbound?hub:row.far,to=outbound?row.far:hub;
      const estimate=bdEta(row,direction,time);
      targets.set(key,{id:row.id,code:row.fn,from,to,tail,scheduled:date,status,estimate,arrival:!outbound});
      return '<tr data-home-board-row="'+esc(key)+'"><td class="home439-board-time">'+tiles(scheduled,index)+'</td>'+
        '<td><button type="button" class="home439-flight-button" data-home-flight="'+esc(key)+'" aria-label="'+esc('Open '+row.fn+' in OCC')+'">'+tiles(row.fn,index)+'</button></td>'+
        '<td class="home439-board-city">'+tiles(city,index)+'<small>'+esc(row.far+' · '+tail)+'</small></td>'+
        '<td><span class="home439-board-status '+esc(tone)+'">'+esc(status)+'</span>'+(estimate?'<small>'+esc(estimate)+'</small>':'')+'</td></tr>';
    }).join('');
  }

  function boardPanel(snapshot,direction,targets){
    const outbound=direction==='dep';
    const label=outbound?'Departures':'Arrivals';
    const rows=boardRows(snapshot,direction,targets);
    const tabs=[['dep','Departures'],['arr','Arrivals']].map(([value,title])=>
      '<button type="button" data-home-board-direction="'+value+'" aria-pressed="'+(direction===value)+'">'+title+'</button>').join('');
    const date=bdDate(snapshot.n*MIN), zone=clock(snapshot.n).slice(5).trim();
    return '<section class="dBox home439-board" aria-labelledby="home439-board-title"><div class="home439-board-head"><div><h2 id="home439-board-title">Flight Board</h2>'+
      '<p>'+esc(routeLabel(S.base)+' · '+S.base+' · '+date+' (UTC day) · Times '+zone)+'</p></div><div class="home439-board-switch" role="group" aria-label="Flight board direction">'+tabs+'</div></div>'+
      '<div class="home439-board-scroll" role="region" aria-label="'+label+'" tabindex="0"><table aria-label="'+esc(label+' · '+S.base)+'"><thead><tr><th scope="col">Time</th><th scope="col">Flight</th><th scope="col">'+(outbound?'To':'From')+'</th><th scope="col">Status</th></tr></thead><tbody>'+
      (rows||'<tr><td colspan="4" class="mut">No '+label.toLowerCase()+' at this hub today.</td></tr>')+'</tbody></table></div></section>';
  }

  function alertButtons(alerts){
    if(!alerts.length)return '<p class="mut">No active warnings.</p>';
    return alerts.map(alert=>'<button type="button" class="dIssue'+(alert.severe?' dRed':'')+'" data-home-issue="'+esc(alert.key)+'"><span><strong>'+esc(alert.title)+'</strong>'+
      (alert.detail?'<small>'+esc(alert.detail)+'</small>':'')+'</span><span aria-hidden="true">›</span></button>').join('');
  }

  function alertPanel(alerts){
    const count=alerts.filter(alert=>alert.urgent).length;
    return '<section class="dBox home439-panel home439-alerts"><div class="home439-panelhead"><h2>Needs attention</h2>'+
      (count?'<span class="home439-count">'+count+' urgent</span>':'')+'</div><div class="home439-alert-list">'+alertButtons(alerts)+'</div></section>';
  }

  function currentPanels(){
    const snapshot=ops.snapshot();
    const alerts=collect(snapshot,legacy);
    destinations=new Map(alerts.map(alert=>[alert.key,alert]));
    boardTargets=new Map();
    boardHTML=boardPanel(snapshot,boardDirection,boardTargets);
    return boardHTML+alertPanel(alerts);
  }

  function dashboard({hero,metrics,prior,onboarding,projects,compact}){
    legacy=prior;
    return '<section id="dDash" class="home439-desktop'+(compact?' dCompact':'')+'">'+hero+
      '<details class="home439-reports" '+(reportsOpen?'open':'')+'><summary><b>Airline reports</b><small>Cash, flight result, load factor and on-time performance</small></summary><div id="dMetrics">'+metrics+'</div></details>'+
      '<div id="home439-panels">'+currentPanels()+'</div>'+projects+onboarding+'</section>';
  }

  function refresh(){
    const panels=document.getElementById('home439-panels');
    if(!panels||panels.contains(document.activeElement)||document.querySelector('#dDrawer[open]'))return;
    const prior=boardHTML;
    currentPanels();
    if(boardHTML!==prior){
      const scroll=panels.querySelector('.home439-board-scroll')?.scrollTop||0;
      panels.firstElementChild.outerHTML=boardHTML;
      panels.querySelector('.home439-board-scroll').scrollTop=scroll;
    }
    const refreshed=alertPanel([...destinations.values()]);
    const holder=document.createElement('template');
    holder.innerHTML=refreshed;
    if(!panels.lastElementChild.isEqualNode(holder.content.firstElementChild))panels.lastElementChild.replaceWith(holder.content.firstElementChild);
  }

  function drawerAlerts(){
    return alertButtons([...destinations.values()]);
  }

  function openIssue(issue){
    if(issue.kind==='flight'){ops.openHomeFlight(issue.id,issue.swap);return;}
    if(issue.kind==='ground'){
      homeBack='crew';
      people437.focusGround(issue.hub,issue.role);
      return;
    }
    if(issue.kind==='ops'){
      const {alert}=issue;
      homeBack=alert.page;
      ops.go(alert.page,alert);
      if(alert.page==='mxt')requestAnimationFrame(()=>{
        if(tab!=='mxt')return;
        const field=document.querySelector('#mxplan [data-mxplan="reg"]');
        field?.focus({preventScroll:true});
        field?.scrollIntoView({block:'nearest'});
      });
      return;
    }
    if(issue.action.go)issue.action.go[1]();
    else hmSheet({t:issue.action.t,b:issue.title,c:issue.action.c,i:issue.action.i});
  }

  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-home-issue],[data-home-flight],[data-home-board-direction],[data-home-board-row]');
    if(!button||tab!=='ov'||!media.matches)return;
    event.preventDefault();
    if(button.dataset.homeIssue){
      const issue=destinations.get(button.dataset.homeIssue);
      if(!issue)return;
      const drawer=button.closest('#dDrawer');
      if(drawer?.open)drawer.close();
      openIssue(issue);
    }else if(button.dataset.homeBoardDirection){
      const direction=button.dataset.homeBoardDirection;
      if(boardDirection===direction)return;
      boardDirection=direction;render();
      document.querySelector('[data-home-board-direction="'+direction+'"]')?.focus({preventScroll:true});
    }else{
      const key=button.dataset.homeFlight||button.dataset.homeBoardRow;
      const row=boardTargets.get(key);
      if(!row)return;
      returnRow=key;
      ops.openHomeFlight(row.id,false,row);
    }
  });
  document.addEventListener('toggle',event=>{
    if(event.target.matches?.('.home439-reports'))reportsOpen=event.target.open;
  },true);

  const before=render;
  render=function(){
    const result=before.apply(this,arguments);
    if(tab==='ov'&&returnRow){
      const key=returnRow;returnRow=null;
      if(media.matches)requestAnimationFrame(()=>{
        if(tab!=='ov')return;
        const board=document.querySelector('.home439-board');
        const row=[...board?.querySelectorAll('[data-home-flight]')||[]].find(control=>control.dataset.homeFlight===key);
        const target=row||board?.querySelector('[aria-pressed="true"]');
        target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});
      });
    }
    if(homeBack&&tab!==homeBack)homeBack='';
    if(homeBack&&media.matches){
      const view=document.getElementById('view');
      if(view&&!view.querySelector('[data-home-back]')){
        const back='<button type="button" class="home439-back" data-t="ov" data-home-back>Back to Home</button>';
        const generic=view.querySelector('button[data-nbk]');
        if(generic)generic.outerHTML=back;
        else view.insertAdjacentHTML('afterbegin',back);
      }
    }
    return result;
  };
  media.addEventListener('change',()=>{if(tab==='ov'||homeBack)render();});
  window.desktopHome439={media,dashboard,refresh,drawerAlerts,boardPanel};
})();
