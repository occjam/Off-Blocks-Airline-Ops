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
const api=parent.ops,land=api.land(),time=m=>new Date(m*60000).toISOString().slice(11,16)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let s,focusId,filter='All',hub='All bases',windowStart,layer='Flights',view='Overview',zoom=1,fleet,confirmAction
const flights=()=>s.list,get=id=>flights().find(f=>f.id===id),reg=i=>esc(s.fleet[i].reg)
const groundShort=f=>f.groundShortages.map(g=>GROUND_LABELS[g.role]+' · '+g.missing+' '+(g.missing===1?'agent':'agents')+' short').join(' · ')
const GROUND_LABELS={ck:'Customer service',rm:'Ramp',cl:'Cabin service',op:'Operations'}
const groundProfile=f=>f.groundProfile?Object.entries(f.groundProfile).filter(([,n])=>n).map(([role,n])=>GROUND_LABELS[role]+' '+(role==='op'?'1 per 3 flights':n)).join(' · '):''
const badge=f=>'<span class="flight-status"><span class="tag '+f.state+'">'+f.state+(f.awaitingCover?' · Maintenance':'')+(f.late?' +'+f.late+'m':'')+'</span>'+(f.returnRisk?'<span class="tag Delayed" title="'+esc(f.returnRisk)+'">Return at risk</span>':'')+'</span>'
const issues=()=>flights().filter(f=>f.pending),total=()=>issues().length+s.alerts.length
function header(){
return '<header class="ops-workspace-header">'+tabs('view',['Overview','Rotations','Flight board','Briefing','Decisions'],view)+'<div class="tools">'+clock+time(s.n)+' UTC'+btn('go:ov','Home','link')+'</div></header>'
}
function brief(){
return '<section class="hero daily"><div><label>'+esc(s.name)+' &nbsp; / &nbsp; v439 RC5</label><h1>Operations Control Centre</h1><div class="line"><b>'+total()+' to review</b><span>'+s.fleet.length+' aircraft · Next 24 hours</span>'+btn('view:Briefing','Daily brief ↗','link')+btn('challenge','Dispatch Challenges','link')+btn('passenger-recovery','Passenger Recovery','link')+'</div></div></section>'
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
 fleet=s.fleet.map(x=>x.type)
 for(const f of flights()){f.code=esc(f.code);f.tail=esc(f.tail);f.reason=esc(f.reason)}
 if(!get(focusId))focusId=(issues()[0]||flights()[0])?.id
 windowStart??=Math.floor(s.n/60)*60
 const grid=(a,b)=>'<div class="grid"><div>'+a+'</div><aside>'+b+'</aside></div>'
 const log='<section><div class="cap"><h2>Decision log</h2></div>'+(s.log.map(x=>'<p>'+new Date(x.time*60000).toISOString().slice(5,16).replace('T',' ')+' UTC · '+esc(x.msg)+'</p>').join('')||'<p>No decisions recorded here yet.</p>')+'</section>'
 main.innerHTML=header()+'<article>'+(['Overview','Briefing'].includes(view)?brief():'')+metrics()+(view==='Overview'?grid(mapPanel()+selected()+(focusId?gantt(true):''),queue()+board(true)):view==='Rotations'?gantt()+selected()+impact():view==='Flight board'?board():view==='Briefing'?impact()+grid(board(true),queue()):grid(queue(),log))+'<footer>v439 RC5 · UTC · Rolling 24 hours plus active flights · Forecasts may change with crew availability, events and strikes</footer></article>'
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
function details(id){
 const info=api.info(id)
 if(!info)return modal('Schedule updated','Flight unavailable')
 const {a,other,seats}=info
 focusId=id;draw()
 modal(esc(a.code)+' · '+route(a),badge(a)+'<p>'+esc(a.tail)+' · '+new Date(a.dep*60000).toISOString().slice(5,10)+' · STD '+time(a.dep)+' UTC'+(a.at?' · ETA '+time(a.at+a.dur):'')+'</p><p>'+esc([a.reason,a.returnRisk].filter(Boolean).join(' · '))+'</p>'+(groundShort(a)?'<p class="amber" data-ground-shortage>'+esc(groundShort(a))+'</p>':'')+(groundProfile(a)?'<p>Ground staffing for '+esc(a.groundType)+' · '+esc(groundProfile(a))+'</p>':'')+''+(a.passenger&&(a.can&&!a.user||a.swapOpen)?btn('dispatch:'+id,a.can?'Plan recovery':'Swap aircraft','primary'):'')+btn('rotation','View rotation','link')+btn('go:gnd','Ground control ↗','link')+(a.held?btn('policy','Spare policy','link'):'')+(a.can?'<p>'+other+' alternative flights · ~'+seats+' seats available for rebooking.</p>'+btn('review:'+id,a.user?'Restore flight':'Cancel flight','primary'):(a.swapOpen&&a.passenger?'<p>You can still swap to an eligible spare before departure. Other decisions close one hour before scheduled departure.</p>':'<p>Only eligible flights that have yet to depart can be changed.</p>')))
 confirmAction=[id,a]
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]')
 if(!el)return
 const [k,...rest]=el.dataset.do.split(':'),v=rest.join(':')
 if(k==='go')return api.go(v)
 if(k==='alert'){const alert=s.alerts[Number(v)];if(alert)api.go(alert.page,alert);return}
 if(k==='dispatch'){
 if(dlg.open)dlg.close();if(document.querySelector('#dispatch'))return;const panel=document.createElement('iframe')
 panel.id='dispatch';panel.title='Disruption management'
 panel.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99999;background:#071521'
 panel.src='dispatch.v436.html#'+encodeURIComponent(v)
 window.exitPlan=()=>{panel.remove();draw()}
 document.body.append(panel);return
 }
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
 if(k==='view'){view=v;filter='All';hub='All bases'}
 if(k==='metric'){view=v==='Review'?'Decisions':'Flight board';filter=v;hub='All bases'}
 if(k==='filter')filter=v
 if(k==='rotation'){view='Rotations';windowStart=Math.floor(get(focusId).dep/60)*60}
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
document.addEventListener('change',e=>{if(e.target.matches('select')){hub=e.target.value;draw()}})
const crewFlight=api.takeCrewFlight();
if(crewFlight&&api.info(crewFlight))details(crewFlight);else draw();
setInterval(()=>{if(!document.hidden&&!dlg.open&&!document.activeElement.matches('select,button'))draw()},15000)

