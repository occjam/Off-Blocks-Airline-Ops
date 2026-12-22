const $=s=>document.querySelector(s),dlg=$('dialog'),main=$('main')
const svg=(p,w=18)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'
const plane='<path fill="currentColor" stroke="none" d="M1 10.9 9 10 5 2h2.7l6.6 7.6 6.1.2q5 2.2 0 4.4l-6.1.2L7.7 22H5l4-8-8-.9L0 10l1-3 2 3.6Z"/>'
const icons=[svg('<path d="M14 6a6 6 0 0 0-7 7l-5 5 4 4 5-5a6 6 0 0 0 7-7l-4 3-3-3z"/>'),svg('<path d="M7 16a5 5 0 1 1 0-10 6 6 0 0 1 11 3 4 4 0 0 1 0 7h-2m-3-5-4 6h4l-3 5"/>'),svg('<circle cx="10" cy="7" r="4"/><path d="M2 21v-3q1-6 8-5t8 5v3M17 4q6 3 0 6m2 4 3 4v3"/>')]
const arrow=svg('<path d="m9 6 6 6-6 6"/>',15)
const clock=svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',16)
const reset=svg('<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',16)
const btn=(cmd,txt,cls='',title='')=>'<button type="button" data-do="'+cmd+'" class="'+cls+'" '+(title?'aria-label="'+title+'" title="'+title+'"':'')+'>'+txt+'</button>'
const tabs=(key,arr,value)=>'<div class="seg">'+arr.map(x=>btn(key+':'+x,x,x===value?'active':'')).join('')+'</div>'
const route=f=>f.o+' <span class="arr">→</span> '+f.d
const matches=(f,k)=>k==='All'||(k==='Maintenance'?f.held:f.state===k)
const etd=f=>f.awaitingCover?'Awaiting cover':f.at===null?'—':time(f.at)
function board(short=false){
 const list=flights().filter(f=>short||(matches(f,filter)&&(hub==='All bases'||f.home===hub))).sort((a,b)=>a.dep-b.dep)
 return '<section class="board"><div class="cap"><h2>Flight board <i>'+list.length+'</i></h2>'+(short?btn('view:Flight board','All flights ↗','link'):'<div class="tools">'+btn('go:board','Airport departures','link')+'<select aria-label="Filter by home base">'+['All bases',...new Set(flights().map(f=>f.home))].map(x=>'<option '+(hub===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>')+'</div>'+(!short?tabs('filter',['All','Airborne','Upcoming','Maintenance','Diverted','Delayed','Scheduled','Cancelled'],filter):'')+'<div class="row th"><span>Flight</span><span>Route</span><span>Aircraft</span><span>STD</span><span>ETD</span><span>Status</span></div>'+(list.length?list.slice(0,short?6:Infinity).map(f=>btn('open:'+f.id,'<b>'+f.code+'</b><span>'+route(f)+'</span><span>'+f.tail+'</span><span>'+time(f.dep)+'</span><b>'+etd(f)+'</b>'+badge(f),'row')).join(''):'<p>No flights match these filters.</p>')+'</section>'
}
function gantt(single=false){
 const length=480,now=(s.n-windowStart)/length*100
 let chart='<div class="track"><small>Aircraft</small><div class="hours">'+Array.from({length:8},(_,i)=>'<small>'+time(windowStart+60*i)+'</small>').join('')+'</div></div>'
 fleet.forEach((t,i)=>{
 if(single&&reg(i)!==get(focusId)?.tail)return; const list=flights().filter(f=>f.tail===reg(i))
 let chips=list.map(f=>{
 const start=f.at??f.dep,left=(start-windowStart)/length*100,w=(f.awaitingCover?Math.max(10,f.late):f.dur)/length*100
 if(left>=100||left+w<=0)return '';let box='<div style="left:'+left+'%;width:'+w+'%">'+btn('open:'+f.id,'<b>'+f.code+'</b> '+f.o+'–'+f.d,'block '+f.state,f.code+' '+f.o+' to '+f.d+' '+f.state)+'</div>'
 if(f.late&&true)box='<span class="slip" style="left:'+((f.dep-windowStart)/length*100)+'%;width:'+f.late/length*100+'%"></span>'+box
 return box
 }).join('')
 chart+='<div class="track '+(get(focusId)?.tail===reg(i)?'highlight':'')+'"><span class="tail"><b>'+reg(i)+'</b> <small>'+t+'</small></span><div class="lane">'+(s.fleet[i].until>s.n?'<span class="mx" style="left:'+((s.n-windowStart)/length*100)+'%;width:'+((s.fleet[i].until-s.n)/length*100)+'%">Maintenance</span>':'')+(!list.length&&!(s.fleet[i].until>s.n)?'<small class="ready">No legs</small>':'')+chips+(now>=0&&now<=100?'<span class="now" style="left:'+now+'%"></span>':'')+'</div></div>'
 })
 return '<section class="gantt '+(single?'solo':'')+'"><div class="cap"><h2>'+(single?'Selected rotation':'Aircraft rotations')+'</h2><div class="tools">'+(single?btn('view:Rotations','All aircraft ↗','link'):'')+btn('back','‹','icon','Earlier hours')+btn('now',time(s.n)+' UTC','link')+btn('next','›','icon','Later hours')+'</div></div><div class="chart">'+chart+'</div><div class="legend"><span class="mint">● Airborne</span><span class="blue">● Planned</span><span class="amber">● Delayed</span><span class="red">● Maintenance</span></div></section>'
}
function overviewFlights(key){
 return flights().filter(f=>f.state!=='Cancelled'&&
  (f.at??f.dep)<windowStart+480&&Math.max((f.at??f.dep)+f.dur,f.awaitingCover?s.n:0)>windowStart&&
  (key==='All'||(key==='Decisions'?(f.pending||crewWeather.get(f.id)?.deadline>s.n*60000):matches(f,key))))
}
function overviewTimeline(){
 const choices=[['All','All aircraft',s.fleet.length],['Airborne','Airborne'],['Delayed','Delayed'],['Decisions','Decisions due']]
 const metrics='<div class="metrics occ-filters" role="group" aria-label="Filter aircraft rotations">'+choices.map(([key,label,count])=>
  '<button type="button" data-do="occ-filter:'+key+'" aria-pressed="'+(rotationFilter===key)+'" class="'+(rotationFilter===key?'lit ':'')+
  (key==='Airborne'?'mint':key==='All'?'':'amber')+'"><small>'+label+'</small><strong>'+(count??overviewFlights(key).length)+'</strong></button>').join('')+'</div>'
 const rows=overviewFlights(rotationFilter)
 const percent=m=>Math.max(0,Math.min(100,(m-windowStart)/4.8))
 const marker=s.n>=windowStart&&s.n<windowStart+480?'<span class="now" aria-hidden="true" style="left:'+percent(s.n)+'%"></span>':''
 const tracks=s.fleet.map(t=>{
  const legs=rows.filter(f=>f.tail===esc(t.reg))
  if(rotationFilter!=='All'&&!legs.length)return ''
  const mx=t.until>s.n&&s.n<windowStart+480&&t.until>windowStart
  const chips=legs.map(f=>{
   const at=f.at??f.dep,left=percent(at),width=percent(Math.max(at+f.dur,f.awaitingCover?s.n+5:at+5))-left
   const status=f.awaitingCover?'Awaiting cover':f.returnRisk?'Return at risk':crewWeather.get(f.id)?.deadline>s.n*60000?'Weather decision':f.state
   return '<div style="left:'+left+'%;width:'+width+'%"><button type="button" data-do="occ-select:'+f.id+'" aria-pressed="'+(focusId===f.id)+
    '" title="'+f.code+' '+f.o+' to '+f.d+' · '+status+'" class="block '+esc(f.state)+(status==='Weather decision'||f.returnRisk?' occ-warning':'')+
    '"><b>'+f.code+' '+f.o+'–'+f.d+'</b><small>'+status+'</small></button></div>'
  }).join('')
  return '<div class="track'+(mx?' occ-mx':'')+'"><span class="tail"><b>'+esc(t.reg)+'</b><small>'+esc(t.type)+'</small></span><div class="lane">'+
   (mx?'<span class="mx" style="left:'+percent(s.n)+'%;width:'+(percent(t.until)-percent(s.n))+'%">Maintenance</span>':'')+
   (!legs.length&&!mx?'<small class="ready">No legs in this window</small>':'')+chips+marker+'</div></div>'
 }).join('')
 return metrics+'<section class="gantt occ-timeline"><div class="cap"><div><h2>Aircraft rotations</h2><small class="mut">'+esc(s.base)+' · Times UTC</small></div><div class="tools">'+
  btn('back','‹','icon','Earlier hours')+btn('now','Now · '+time(s.n)+' UTC','link')+btn('next','›','icon','Later hours')+'</div></div>'+
  '<div class="chart"><div class="track"><small>Aircraft</small><div class="hours">'+Array.from({length:8},(_,i)=>'<small>'+time(windowStart+60*i)+'</small>').join('')+
  '</div></div>'+tracks+'</div>'+(tracks?'':'<p>No aircraft match this filter in the displayed hours.</p>')+
  '<div class="legend"><span class="mint">● Airborne</span><span class="blue">● Scheduled</span><span class="amber">● Delayed / decision</span><span class="red">● Maintenance</span></div></section>'
}
function overviewSelection(inDecisions=false){
 const f=get(focusId)
 overviewSwap=null
 if(!f)return '<section><div class="cap"><h2>Selected flight</h2></div><p>Select a flight block to see its next action.</p></section>'
 const weather=crewWeather.get(f.id)
 const deadline=weather?.deadline>s.n*60000
 let actions='',facts=''
 if(deadline){
  actions='<p>'+esc(weather.dst+' · '+weather.action)+' · Crew deadline <b>'+time(weather.deadline/60000)+' UTC</b></p><div class="tools">'+
   occWeather439.crewActions(weather,btn)+btn('occ-airport:'+weather.dst,'Airport weather plan','link')+'</div>'
 }else if(f.held&&f.swapOpen&&f.passenger){
  const quote=api.quote(f.id,0,0)
  const plan=quote?.plans.filter(p=>p.kind==='swap').sort((a,b)=>a.delay-b.delay)[0]
  if(plan){
   overviewSwap={quote,plan}
   const returning=quote.returnLeg,ready=plan.end/60000+plan.turn
   const impact=returning?.cancelled?'Cancelled':returning?(ready>returning.dep?'Spare ready '+time(ready)+' UTC · +'+Math.ceil(ready-returning.dep)+' min':'Spare ready before scheduled departure'):'No paired return'
   facts='<div class="facts"><div><small>Eligible spare</small><b>'+esc(plan.reg)+'</b></div><div><small>Earliest departure</small><b>'+time(plan.dep/60000+plan.delay)+
    ' UTC</b></div><div><small>Return '+(returning?esc(returning.code)+' · '+time(returning.dep)+' UTC':'leg')+'</small><b>'+impact+'</b></div></div>'+
    (returning&&!returning.cancelled?'<p>Return remains assigned to '+esc(returning.tail)+'. Review its cover separately.</p>':'')
   actions='<div class="tools">'+btn('occ-swap','Confirm aircraft swap','primary')+btn('dispatch:'+f.id,'Compare recovery options','link')+'</div>'
  }else actions='<p>No eligible spare is currently available.</p>'
 }else if(inDecisions&&f.pending&&f.can&&f.passenger)actions=btn('dispatch:'+f.id,'Plan recovery','primary')
 return '<section class="occ-selection"><div class="cap"><h2>'+f.code+' · '+route(f)+'</h2>'+badge(f)+'</div><div class="occ-selection-body"><p>'+
  f.tail+' · '+esc(f.model)+' · Scheduled '+time(f.dep)+' UTC'+(f.at!=null?' · Estimated arrival '+time(f.at+f.dur)+' UTC':'')+'</p>'+
  ([f.reason,f.returnRisk,groundShort(f)].some(Boolean)?'<p>'+[f.reason,esc(f.returnRisk||''),esc(groundShort(f))].filter(Boolean).join(' · ')+'</p>':'')+
  facts+actions+(overviewMessage?'<p role="status">'+esc(overviewMessage)+'</p>':'')+btn('open:'+f.id,'Flight details','link')+
  (inDecisions?btn('occ-flight:'+f.id,'View on aircraft timeline','link'):occBoardReturn?btn('occ-board-back','Back to Flight Board','link'):'')+'</div></section>'
}
function actionable(){
 return flights().flatMap(f=>{
  const wx=crewWeather.get(f.id)
  if(wx?.deadline>s.n*60000)return [{f,at:wx.deadline/60000,label:wx.action,
   limit:'Crew deadline '+time(wx.deadline/60000)+' UTC',fallback:'At the deadline, the crew reassesses conditions and may approach, hold or divert.'}]
  if(f.held&&f.swapOpen&&f.passenger)return [{f,at:f.dep,label:f.awaitingCover?'Awaiting aircraft cover':'Maintenance conflict',
   limit:(f.awaitingCover?'Scheduled ':'Departs ')+time(f.dep)+' UTC',fallback:'The flight waits for eligible cover or aircraft release.'}]
  if(f.pending&&f.can&&f.passenger)return [{f,at:f.dep-60,label:'Review flight recovery',
   limit:'Recovery cutoff '+time(f.dep-60)+' UTC',fallback:'The schedule and automatic dispatch rules continue to apply.'}]
  return []
 }).sort((a,b)=>a.at-b.at)
}
function desktopDecisions(items,log,historyOpen){
 const queue='<section><div class="cap"><h2>Action queue <i>'+items.length+'</i></h2></div><div class="occ-decision-queue">'+
  (items.length?items.map(({f,label,limit,fallback})=>'<button type="button" class="issue" data-do="occ-decision:'+f.id+'" aria-pressed="'+
   (f.id===focusId)+'"><span><small>'+f.code+' · '+limit+'</small><b>'+label+'</b><span>'+route(f)+'</span><small>'+fallback+'</small></span>'+arrow+'</button>').join(''):
   '<p>No flight decisions pending.</p>')+'</div></section>'
 return '<div class="occ-decision-layout">'+queue+overviewSelection(true)+'</div><details class="occ-history"'+(historyOpen?' open':'')+
  '><summary>Decision history <small>'+log.length+'</small></summary>'+logMarkup(log)+'</details>'+
  '<div class="occ-recovery-links">'+btn('challenge','Dispatch Challenges','link')+btn('passenger-recovery','Passenger Recovery','link')+
  btn('policy','Automatic spares · '+(s.rec?'On':'Off'),'link')+'</div>'
}
const logMarkup=log=>log.map(x=>'<p>'+new Date(x.time*60000).toISOString().slice(5,16).replace('T',' ')+' UTC · '+esc(x.msg)+'</p>').join('')||
 '<p>No decisions recorded here yet.</p>'
const api=parent.ops,land=api.land(),time=m=>new Date(m*60000).toISOString().slice(11,16)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let s,focusId,filter='All',hub='All bases',windowStart,layer='Flights',view='Overview',zoom=1,fleet,confirmAction
const flights=()=>s.list,get=id=>flights().find(f=>f.id===id),reg=i=>esc(s.fleet[i].reg)
const groundShort=f=>f.groundShortages.map(g=>GROUND_LABELS[g.role]+' · '+g.missing+' '+(g.missing===1?'agent':'agents')+' short').join(' · ')
const GROUND_LABELS={ck:'Customer service',rm:'Ramp',cl:'Cabin service',op:'Operations'}
const groundProfile=f=>f.groundProfile?Object.entries(f.groundProfile).filter(([,n])=>n).map(([role,n])=>GROUND_LABELS[role]+' '+(role==='op'?'1 per 3 flights':n)).join(' · '):''
const badge=f=>'<span class="flight-status"><span class="tag '+f.state+'">'+f.state+(f.awaitingCover?' · Maintenance':'')+(f.late?' +'+f.late+'m':'')+'</span>'+(f.returnRisk?'<span class="tag Delayed" title="'+esc(f.returnRisk)+'">Return at risk</span>':'')+'</span>'
const issues=()=>flights().filter(f=>f.pending),total=()=>issues().length+s.alerts.length
let returnToHomeBoard=false;
const radarRequest=api.takeRadarWeather?.();
const desktopTabs=['Overview','Flight Board','Decisions','Weather']
const phoneTabs=['Overview','Rotations','Flight board','Briefing','Decisions']
let crewWeather=new Map(),rotationFilter='All',overviewSwap,overviewMessage='',desktopOverview=false,desktopMode=!!api.weatherDesktop?.()
let occBoardDirection='dep',occBoardTargets=new Map(),occBoardReturn='',decisionFocus;
function header(){
return '<header class="ops-workspace-header">'+tabs('view',desktopMode?desktopTabs:phoneTabs,view)+'<div class="tools">'+clock+time(s.n)+' UTC'+
 (desktopMode&&!radarRequest&&!returnToHomeBoard?'':btn(radarRequest?'go:map':'go:ov',radarRequest?'Back to Flight Radar':returnToHomeBoard?'Back to Flight Board':'Home','link'))+'</div></header>'
}
function brief(){
return '<section class="hero daily"><div><label>'+esc(s.name)+' &nbsp; / &nbsp; v440</label><h1>Operations Control Centre</h1><div class="line"><b>'+total()+' to review</b><span>'+s.fleet.length+' aircraft · Next 24 hours</span>'+btn('view:Briefing','Daily brief ↗','link')+btn('challenge','Dispatch Challenges','link')+btn('passenger-recovery','Passenger Recovery','link')+'</div></div></section>'
}
function metrics(){
return '<div class="metrics">'+['All','Airborne','Delayed','Cancelled','Review','Maintenance'].map((k,i)=>btn('metric:'+k,'<small>'+(['Flights','Airborne','Delayed','Cancelled','To review','MX conflicts'][i])+'</small><strong>'+(i===4?total():flights().filter(f=>matches(f,k)).length)+'</strong>',(i===1?'mint':i===3?'red':i?'amber':'')+(view==='Flight board'&&filter===k?' lit':''))).join('')+'</div>'
}
function queue(){
const rows=issues().map(f=>['open:'+f.id,f.code+' · '+route(f),esc([f.reason,f.returnRisk,groundShort(f)].filter(Boolean).join(' · '))]).concat(s.alerts.map((a,i)=>['alert:'+i,a.title,esc(a.msg)]))
return '<section class="queue"><div class="cap"><h2>Needs attention <i>'+total()+'</i></h2>'+btn('view:Decisions','Review','link')+'</div>'+(rows.length?(view==='Overview'?rows.slice(0,4):rows).map(([cmd,h,b])=>btn(cmd,'<span class="grow"><b>'+h+'</b><small>'+b+'</small></span>'+arrow,'issue')).join(''):'<p class="clear">No active alerts</p>')+'<div class="foot">'+btn('policy','Automatic spares · '+(s.rec?'On':'Off'),'link')+btn('go:mxt','Fleet maintenance ↗','link')+'</div></section>'
}
function selected(){
const f=get(focusId)
if(!f)return '<section><p>No flights in this window. '+btn('go:'+(fleet.length?'routes':'used'),fleet.length?'Plan a route':'Find aircraft','primary')+'</p></section>'
return '<section class="selected"><div class="cap"><h2>'+f.code+' &nbsp; '+route(f)+'</h2>'+badge(f)+'</div><div class="pick"><div class="jet" id="livery"></div><div><b>'+f.tail+' · '+f.f.code+'</b><small>'+(f.awaitingCover?etd(f):f.at===null?'Cancelled':time(f.at)+' → '+time(f.at+f.dur)+' UTC')+'</small></div>'+btn('open:'+f.id,'Details','primary')+(f.passenger&&(f.can&&!f.user||f.swapOpen)?btn('dispatch:'+f.id,f.can?'Recovery':'Swap aircraft','primary'):'')+'</div></section>'
}
function impact(){
return '<section class="impact"><div class="cap"><h2>Operational impact</h2>'+btn('go:board','Airport board ↗','link')+'</div><div class="facts">'+[['Known departure delay',flights().reduce((v,f)=>v+f.late,0)+' min'],['Diverted',flights().filter(f=>f.state==='Diverted').length],['In maintenance',s.fleet.filter(x=>x.until>s.n).length],['Automatic spares',s.rec?'On':'Off']].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div></section>'
}
function mapPanel(){
const sel=get(focusId),pts=Object.keys(s.coords).length?Object.values(s.coords):[[0,0]],axis=i=>pts.map(p=>p[i]),mid=i=>(Math.max(...axis(i))+Math.min(...axis(i)))/2
const scale=Math.min(620/Math.max(3,Math.max(...axis(0))-Math.min(...axis(0))),350/Math.max(3,Math.max(...axis(1))-Math.min(...axis(1))))
const pos=k=>[391+(s.coords[k][0]-mid(0))*scale,245-(s.coords[k][1]-mid(1))*scale]
const transform='translate('+(391-(mid(0)+180)*scale)+' '+(245-(90-mid(1))*scale)+') scale('+scale*.36+')'
let paths='',air='',marks='',seen=new Set()
for(let f of [...flights()].sort((a,b)=>Number(a===sel)-Number(b===sel))){


 if(layer==='Delays'&&!f.pending||layer==='Airborne'&&f.state!=='Airborne')continue
 if(!s.coords[f.o]||!s.coords[f.d])continue;const [x,y]=pos(f.o),[a,b]=pos(f.d),pick=f.id===sel?.id,stroke=pick?'#fff':f.state==='Cancelled'?'#fe8791':f.late?'#ffbc56':f.state==='Airborne'?'#32eccb':'#74aaff'
 const mx=(x+a)/2+22,my=(y+b)/2-28
 const path='M'+x+' '+y+' Q'+mx+' '+my+' '+a+' '+b
 paths+='<g data-do="select:'+f.id+'"><path d="'+path+'" fill="none" stroke="'+stroke+'" stroke-width="'+(pick?3:1.8)+'" '+(f.state==='Airborne'?'':'stroke-dasharray="6 5"')+'/><path d="'+path+'" fill="none" stroke="transparent" stroke-width="16"/></g>'
 if(f.state==='Airborne'){
 let t=(s.n-f.at)/f.dur,u=1-t
 air+='<g data-do="select:'+f.id+'" transform="translate('+(x*u*u+2*u*t*mx+a*t*t)+' '+(y*u*u+2*u*t*my+b*t*t)+') rotate('+(Math.atan2((my-y)*u+(b-my)*t,(mx-x)*u+(a-mx)*t)*180/Math.PI)+')" color="'+stroke+'"><circle r="15" fill="#06202c"/><g transform="translate(-11 -12)">'+plane+'</g></g>'
 }
 for(let k of [f.o,f.d]){
 if(seen.has(k))continue;seen.add(k)
const [xx,yy]=pos(k),dx=0,dy=yy<60?23:-13
 marks+='<g data-do="port:'+k+'"><circle cx="'+xx+'" cy="'+yy+'" r="'+(k===s.base?7:4)+'" fill="#0b1b28" stroke="#e2fffd" stroke-width="2"/><text x="'+(xx+dx)+'" y="'+(yy+dy)+'">'+k+'</text></g>'
 }
 }
 return '<section class="map"><div class="cap"><h2>Flight map</h2>'+tabs('layer',['Flights','Airborne','Delays'],layer)+'</div><div class="ocean"><svg viewBox="0 0 783 490" style="transform:scale('+zoom+');transform-origin:47% 46%"><defs><pattern id="grid" width="58" height="44" patternUnits="userSpaceOnUse"><path d="M58 0H0V44" stroke="#7798b7" opacity=".14" fill="none"/></pattern></defs><path d="'+land+'" transform="'+transform+'" fill="#224859" stroke="#426576" stroke-width=".075" fill-rule="evenodd"/><rect width="100%" height="100%" fill="url(#grid)"/>'+paths+air+marks+'</svg><div class="zoom">'+btn('zoom:+','+','icon','Zoom in')+btn('zoom:-','−','icon','Zoom out')+'</div><div class="legend"><span class="mint">● Airborne</span><span class="amber">● Delayed</span><span>● Selected</span></div></div></section>'
}
function draw(){
 s=api.snapshot()
 desktopMode=!!api.weatherDesktop?.()
 if(!(desktopMode?desktopTabs:phoneTabs).includes(view))view=view.toLowerCase()==='flight board'?(desktopMode?'Flight Board':'Flight board'):'Overview'
 const weather=desktopMode?api.weatherSnapshot():null
 desktopOverview=desktopMode&&view==='Overview'
 if(desktopMode&&view==='Weather'){
  main.innerHTML=header()+'<article class="occ-desktop-tab"><h1>Weather</h1>'+occWeather439.render(s,weather,btn,esc)+'</article>';return
 }
 if(desktopMode&&view==='Flight Board'){
  const scroll=$('.home439-board-scroll')?.scrollTop||0
  occBoardTargets=new Map()
  main.innerHTML=header()+'<article id="occ-desktop-board" class="occ-desktop-tab">'+api.hubBoard(s,occBoardDirection,occBoardTargets)+'</article>'
  $('.home439-board-scroll').scrollTop=scroll
  return
 }
 fleet=s.fleet.map(x=>x.type)
 for(const f of flights()){f.code=esc(f.code);f.tail=esc(f.tail);f.reason=esc(f.reason)}
 windowStart??=Math.floor(s.n/60)*60
 const grid=(a,b)=>'<div class="grid"><div>'+a+'</div><aside>'+b+'</aside></div>'
 const log='<section><div class="cap"><h2>Decision log</h2></div>'+logMarkup(s.log)+'</section>'
 if(desktopMode)crewWeather=new Map(weather.crew.map(item=>[item.id,item]))
 if(desktopMode&&view==='Decisions'){
  const items=actionable(),selection=get(decisionFocus)?decisionFocus:items[0]?.f.id
  focusId=get(selection)?selection:undefined
  decisionFocus=focusId
  const historyOpen=$('.occ-history')?.open
  main.innerHTML=header()+'<article class="occ-desktop-tab"><h1>Decisions</h1>'+desktopDecisions(items,s.log.filter(entry=>!entry.airport),historyOpen)+'</article>'
  return
 }
 if(desktopOverview){
  if(!get(focusId))focusId=(rotationFilter==='All'&&overviewFlights('Decisions')[0]||overviewFlights(rotationFilter)[0])?.id
  main.innerHTML=header()+'<article class="occ-overview"><div class="occ-title"><div><label>'+esc(s.name)+'</label><h1>OCC Overview</h1></div></div>'+
   overviewTimeline()+'<div class="occ-focus">'+overviewSelection()+log+'</div></article>'
  return
 }
 if(!get(focusId))focusId=(issues()[0]||flights()[0])?.id
 main.innerHTML=header()+'<article>'+(['Overview','Briefing'].includes(view)?brief():'')+metrics()+(view==='Overview'?grid(mapPanel()+selected()+(focusId?gantt(true):''),queue()+board(true)):view==='Rotations'?gantt()+selected()+impact():view==='Flight board'?board():view==='Briefing'?impact()+grid(board(true),queue()):grid(queue(),log))+'<footer>v440 · UTC · Rolling 24 hours plus active flights · Forecasts may change with crew availability, events and strikes</footer></article>'
 const box=$('#livery')
 if(box){
 const aircraft=get(focusId).f
 const img=api.image(aircraft)
 const paint=()=>{if(img?.naturalWidth)box.replaceChildren(img.cloneNode())}
 if(img){img.onload=paint;paint()}else box.textContent=aircraft.code
 }
}
function modal(title,body){
 dlg.innerHTML='<div class="cap"><h2>'+title+'</h2>'+btn('close','×','icon','Close')+'</div><div class="body">'+body+'</div>'
 if(!dlg.open)dlg.showModal()
}
function homeBoardDetails(flight,withinOCC=false){
 draw();
 modal(esc(flight.code)+' · '+esc(flight.from+' → '+flight.to),'<p>'+esc(flight.status)+'</p><p>'+esc(flight.tail+' · Scheduled '+(flight.arrival?'arrival ':'departure ')+flight.scheduled)+'</p>'+
  (flight.estimate?'<p>'+esc(flight.estimate)+'</p>':'')+btn(withinOCC?'occ-board-back':'go:ov','Back to Flight Board','link'));
}
function details(id){
 const info=api.info(id)
 if(!info)return modal('Schedule updated','Flight unavailable')
 const {a,other,seats}=info
 focusId=id;draw()
 modal(esc(a.code)+' · '+route(a),badge(a)+'<p>'+esc(a.tail)+' · '+new Date(a.dep*60000).toISOString().slice(5,10)+' · STD '+time(a.dep)+' UTC'+(a.at?' · ETA '+time(a.at+a.dur):'')+'</p><p>'+esc([a.reason,a.returnRisk].filter(Boolean).join(' · '))+'</p>'+(groundShort(a)?'<p class="amber" data-ground-shortage>'+esc(groundShort(a))+'</p>':'')+(groundProfile(a)?'<p>Ground staffing for '+esc(a.groundType)+' · '+esc(groundProfile(a))+'</p>':'')+''+(a.passenger&&(a.can&&!a.user||a.swapOpen)?btn('dispatch:'+id,a.can?'Plan recovery':'Swap aircraft','primary'):'')+btn('rotation','View rotation','link')+btn('go:gnd','Ground control ↗','link')+(a.held?btn('policy','Spare policy','link'):'')+(a.can?'<p>'+other+' alternative flights · ~'+seats+' seats available for rebooking.</p>'+btn('review:'+id,a.user?'Restore flight':'Cancel flight','primary'):(a.swapOpen&&a.passenger?'<p>You can still swap to an eligible spare before departure. Other decisions close one hour before scheduled departure.</p>':'<p>Only eligible flights that have yet to depart can be changed.</p>')))
 confirmAction=[id,a]
}
function openDispatch(id,fromHome=false){
 if(dlg.open)dlg.close();if(document.querySelector('#dispatch'))return;const panel=document.createElement('iframe')
 panel.id='dispatch';if(fromHome)panel.dataset.homeReturn='1';panel.title='Disruption management'
 panel.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99999;background:#071521'
 panel.src='dispatch.v436.html#'+encodeURIComponent(id)
 window.exitPlan=()=>{panel.remove();if(fromHome)api.go('ov');else draw()}
 document.body.append(panel);return
}
document.addEventListener('click',e=>{
 const entry=desktopMode&&e.target.closest('[data-home-flight],[data-home-board-row],[data-home-board-direction]')
 if(entry){
  if(entry.dataset.homeBoardDirection){
   occBoardDirection=entry.dataset.homeBoardDirection
   draw();$('[data-home-board-direction="'+occBoardDirection+'"]')?.focus({preventScroll:true});return
  }
  const key=entry.dataset.homeFlight||entry.dataset.homeBoardRow,flight=occBoardTargets.get(key)
  if(!flight)return
  occBoardReturn=key
  if(get(flight.id))showTimeline(flight.id)
  else homeBoardDetails(flight,true)
  return
 }
 const el=e.target.closest('[data-do]')
 if(!el)return
 const [k,...rest]=el.dataset.do.split(':'),v=rest.join(':')
 if(k==='wx-resume'||k==='wx-crew'){
  const ok=occWeather439.command(api,k,v)
  if(desktopMode&&k==='wx-crew')overviewMessage=ok?'Crew instruction recorded.':'Crew instruction unavailable. Check the weather and current deadline.'
  draw()
  if(desktopMode&&k==='wx-crew')focusOverviewSelection()
  return
 }
 if(k==='occ-flight'&&desktopMode)return showTimeline(v)
 if(k==='occ-decision'&&desktopMode){
  decisionFocus=v;view='Decisions';overviewMessage='';draw();focusOverviewSelection();return
 }
 if(k==='occ-airport'&&desktopMode){occWeather439.select(v);view='Weather';draw();$('#occ-weather-airport')?.focus();return}
 if(k==='occ-board-back'&&desktopMode){
  if(dlg.open)dlg.close()
  view='Flight Board';draw()
  const button=Array.from(main.querySelectorAll('[data-home-flight]')).find(item=>item.dataset.homeFlight===occBoardReturn)
  occBoardReturn='';button?.focus();return
 }
 if(k==='occ-swap'&&desktopMode&&overviewSwap){
  const {quote,plan}=overviewSwap
  overviewMessage=api.commit(quote,plan)?'Aircraft swap saved.':'Swap could not be saved. Review the refreshed timing and cover.'
  draw();focusOverviewSelection();return
 }
 if(k==='occ-select'){
  focusId=v;overviewMessage='';draw()
  document.querySelector('[data-do="occ-select:'+v+'"]')?.focus({preventScroll:true});return
 }
 if(k==='occ-filter'){
  rotationFilter=v;overviewMessage=''
  const rows=overviewFlights(v);if(!rows.some(f=>f.id===focusId))focusId=rows[0]?.id
  draw();document.querySelector('[data-do="occ-filter:'+v+'"]')?.focus({preventScroll:true});return
 }
 if(k==='go')return api.go(v)
 if(k==='alert'){const alert=s.alerts[Number(v)];if(alert)api.go(alert.page,alert);return}
 if(k==='dispatch')return openDispatch(v);
 if(k==='challenge')return api.challenge()
 if(k==='passenger-recovery')return api.passengerRecovery()
 if(k==='open')return details(v)
 if(k==='policy'){confirmAction=['policy',s.rec];return modal('Automatic spare aircraft','<p>This affects every eligible maintenance conflict. When enabled, the game looks for available cover at dispatch. A forecast does not reserve an aircraft.</p>'+btn('apply',s.rec?'Disable across fleet':'Enable across fleet','primary'))}
 if(k==='review'){
 const a=confirmAction[1]
 return modal(esc(a.code)+' · '+route(a),'<p>'+(a.user?'Return this leg to the schedule?':'Cancel this leg? The game attempts to rebook passengers. Some may be unable to travel.'+(a.dep-s.n<720?' Short notice applies.':''))+'</p>'+btn('apply',a.user?'Confirm restoration':'Confirm cancellation','primary'))
 }
 if(k==='apply'){const ok=api.apply(...confirmAction);draw();return modal(ok?'Decision saved':'Decision not saved',ok?esc(s.log[0].msg):'Check your storage and reload the latest schedule before trying again.')}
 dlg.close()
 if(k==='close')return
 if(k==='view'){view=v;filter='All';hub='All bases';overviewMessage='';occBoardReturn=''}
 if(k==='metric'){view=v==='Review'?'Decisions':'Flight board';filter=v;hub='All bases'}
 if(k==='filter')filter=v
 if(k==='rotation'){
  if(desktopMode)return showTimeline(focusId)
  view='Rotations';windowStart=Math.floor(get(focusId).dep/60)*60
 }
 if(k==='layer')layer=v
 if(k==='zoom')zoom=Math.max(1,Math.min(3,zoom+(v==='+'?.25:-.25)))
 if(k==='select'){focusId=v;windowStart=Math.floor(get(v).dep/60)*60}
 if(k==='port')return modal(v,flights().filter(f=>f.o===v||f.d===v).map(f=>btn('open:'+f.id,f.code+' · '+route(f)+' · '+time(f.dep),'issue')).join(''))
 if(['now','next','back'].includes(k)){const base=Math.floor(s.n/60)*60;windowStart=k==='now'?base:Math.max(base-1440,Math.min(base+1020,windowStart+(k==='next'?240:-240)))}
 draw()
 if(['view','metric','rotation'].includes(k)){
  scrollTo(0,0)
  if(k==='view')$('.ops-workspace-header [data-do="view:'+view+'"]')?.focus({preventScroll:true})
 }
})
function showTimeline(id){
 const flight=get(id)
 if(!flight)return details(id)
 if(dlg.open)dlg.close()
 view='Overview';focusId=id;overviewMessage='';rotationFilter='All'
 windowStart=Math.floor((flight.at??flight.dep)/60)*60
 draw()
 const block=Array.from(main.querySelectorAll('[data-do^="occ-select:"]')).find(button=>button.dataset.do==='occ-select:'+id)
 if(block)block.focus()
 else focusOverviewSelection()
}
function focusOverviewSelection(){
 const h=$('.occ-selection h2')
 if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
document.addEventListener('submit',e=>{if(e.target.id==='occ-weather-plan'){e.preventDefault();occWeather439.apply(api,new FormData(e.target));draw();$('#occ-weather-plan [type=submit]')?.focus({preventScroll:true})}});
document.addEventListener('change',e=>{if(e.target.id==='occ-weather-airport'){occWeather439.select(e.target.value);draw();$('#occ-weather-airport')?.focus({preventScroll:true});return}if(e.target.matches('select')){hub=e.target.value;draw()}})
document.addEventListener('input',e=>{if(e.target.form?.id==='occ-weather-plan')occWeather439.preview(s,e.target.form,btn,esc)})
const crewFlight=api.takeCrewFlight();
const homeFlight=api.takeHomeFlight?.();
if(radarRequest){
 if(radarRequest.id)details(radarRequest.id);else {view='Weather';draw()}
}else if(homeFlight){
 const flight=api.info(homeFlight.id)?.a;
 returnToHomeBoard=!!homeFlight.board;
 if(homeFlight.swap&&flight?.passenger&&flight.swapOpen&&flight.held){focusId=flight.id;draw();openDispatch(flight.id,true);}
 else if(!flight&&homeFlight.board)homeBoardDetails(homeFlight.board);
 else details(homeFlight.id);
}else if(crewFlight&&api.info(crewFlight))details(crewFlight);else draw();
setInterval(()=>{
 if(document.hidden||dlg.open||$('#dispatch'))return
 const active=document.activeElement
 if(desktopOverview){
  const command=active.dataset.do
  draw()
  if(command)Array.from(main.querySelectorAll('[data-do]')).find(button=>button.dataset.do===command)?.focus({preventScroll:true})
  else if(active.matches('.occ-selection h2'))focusOverviewSelection()
 }else if(view==='Weather'?occWeather439.refreshAllowed()&&!active.matches('select,input'):!active.matches('select,button'))draw()
},15000)
window.addEventListener('resize',()=>{if(!dlg.open&&desktopMode!==!!api.weatherDesktop?.())draw()})

