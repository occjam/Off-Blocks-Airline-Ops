const main=document.querySelector('main'),dlg=document.querySelector('dialog')
const fmt=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US'),time=t=>t==null?'—':String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const btn=(id,txt,cl='',disabled=false)=>`<button data-id="${id}" class="${cl}" ${disabled?'disabled':''}>${txt}</button>`
const icon=(d,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
const plane=icon('M2 10l8 1 4-8h2l-2 8h6q4 1 0 2h-6l2 8h-2l-4-8-8 1 1-2z',24)
const mark=icon('M4 19h16M4 14L18 4m-7 0h7v7',22)
const cols=['Flight profit','Extra cost','Delay','On board']
const delayText=d=>d==null?'Cancelled':d?'+'+d+' min':'On time'
const metric=(l,v,cl='')=>`<div class="metric"><small>${l}</small><strong class="${cl}">${v}</strong></div>`
function tabs(key,ls,sel){return '<div class="tabs">'+ls.map((n,i)=>btn(key+i,n,i===sel?'active':'')).join('')+'</div>'}

const api=parent.parent.ops,id=decodeURIComponent(location.hash.slice(1))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let data=api.quote(id),pane=0,pick=0,sort=0,zoom=1,layer=0,shift=0
const clock=t=>new Date(t*60000).toISOString().slice(11,16)
const close=()=>parent.exitPlan()
const backLabel=window.frameElement?.dataset.homeReturn==='1'?'Home':'Ops'
function modal(title,body){dlg.innerHTML=`<div class="cap"><h2>${title}</h2>${btn('close','×','sq')}</div><div class="inset">${body}</div>`;dlg.showModal()}
function flightmap(p){
const {s,a}=data,c=s.coords,o=c[a.o],d=c[a.d],dx=x=>(x-o[0]+540)%360-180
if(!o||!d)return '<section><p>Map unavailable for this flight. Recovery options remain available.</p></section>'
const scale=Math.min(480/Math.max(1,Math.abs(dx(d[0]))),272/Math.max(1,Math.abs(d[1]-o[1])),55)*zoom
const X=352-dx(d[0])*scale/2,Y=196+(d[1]-o[1])*scale/2
const pos=k=>[X+dx(c[k][0])*scale,Y-(c[k][1]-o[1])*scale]
const pts=new Set([a.o,a.d])
let paths=''
for(const f of [...(layer?[]:s.list.slice(0,150)),a]){
 if(!c[f.o]||!c[f.d])continue;const [x,y]=pos(f.o),[u,v]=pos(f.d)
 if(f!==a&&f.id===id)continue
 pts.add(f.o);pts.add(f.d)
 paths+=`<path d="M${x} ${y} Q${(x+u)/2+22} ${(y+v)/2-25} ${u} ${v}" stroke="${f===a?p.kind==='cancel'?'#ff9096':'#40e3ce':'#578ba5'}" stroke-width="${f===a?4:1}" fill="none"/>`
}
return `<section><div class="cap"><h2>Flight map</h2>${tabs('m',['Network',esc(a.code)],layer)}</div><div class="sea"><svg viewBox="0 0 704 392"><defs><path id="land" d="${api.land()}" fill="#215265" stroke="#427486" stroke-width=".06" fill-rule="evenodd"/></defs>${[-360,0,360].map(w=>`<use href="#land" transform="translate(${X+(w-o[0]-180)*scale} ${Y-(90-o[1])*scale}) scale(${scale*.36})"/>`).join('')}${paths}${[...pts].reverse().map(k=>{const [x,y]=pos(k);return `<g data-id="port${k}" transform="translate(${x} ${y})"><circle r="7" fill="#092032" stroke="#acf7eb" stroke-width="3"/><text y="-14">${k}</text></g>`}).join('')}</svg><div class="zoom">${btn('plus','+','sq',zoom>=1.75)}${btn('minus','−','sq',zoom<=.5)}</div><div class="key">${times(p)}</div></div></section>`
}
const times=p=>p.delay==null?'Cancelled':clock(p.dep/60000+p.delay)+' → '+clock(p.end/60000)+' UTC'
function rotation(p){
const {s,a,plans}=data,start=Math.floor(a.dep/60)*60-60+shift
const bar=(t,len,l,cls,i)=>{const left=Math.max(0,t-start),right=Math.min(420,t-start+len);return right<=left?'':`<button class="block ${cls}" style="left:${left/4.2}%;width:${(right-left)/4.2}%" data-id="${i}">${esc(l)}</button>`}
const rows=[...s.fleet].sort((x,y)=>Number(y.reg===p.reg)-Number(x.reg===p.reg))
if(p.kind==='lease')rows.unshift({reg:'Charter',type:p.type})
return `<section><div class="cap"><h2>Aircraft rotations</h2><div>${btn('back','‹','sq')}${btn('center','STD','ghost')}${btn('next','›','sq')}</div></div><div class="track"><small>UTC</small><div class="hours">${Array.from({length:7},(_,i)=>'<span>'+clock(start+i*60)+'</span>').join('')}</div></div>${rows.map(f=>{
 const i=plans.findIndex(b=>b.kind!=='lease'&&b.reg===f.reg)
 let v=f.until>s.n?bar(s.n,f.until-s.n,'Maintenance','mx','info'):''
 for(const b of s.list)if(b.id!==id&&b.tail===f.reg&&b.at!=null)v+=bar(b.at,b.dur,b.code,'blue','info')
 if(f.reg===(p.kind==='lease'?'Charter':p.reg))v+=bar(a.dep+p.delay,p.dur,a.code+' · '+a.d,'fly','confirm')
 return `<div class="track">${btn('p'+i,esc(f.reg)+'<span>'+esc(f.type)+'</span>','tail',i<0)}<div class="lane">${v||'<span>No movement in view</span>'}</div></div>`}).join('')}<p class="legend">Select an eligible registration to preview it. Other flights show current timings.</p></section>`
}
function compare(){
const plans=[...data.plans].sort((a,b)=>sort===0?b.profit-a.profit:sort===1?(a.delay??9999)-(b.delay??9999):b.pax-a.pax||a.cost-b.cost)
const peak=Math.max(1,...plans.map(a=>Math.abs(a.profit)))
return `<section><div class="cap"><h2>Compare outcomes</h2>${tabs('s',['Profit','Speed','Seats'],sort)}</div><div class="finance labels"><span>Option</span><span>Passengers</span><span>Delay</span><span>Expense</span><span>Flight profit</span></div>${plans.map(a=>btn('p'+data.plans.indexOf(a),`<b>${esc(a.name)}</b><span>${a.pax} / ${data.total}</span><span>${delayText(a.delay)}</span><span>${fmt(a.cost)}</span><div class="profit ${a.profit<0?'bad':'good'}">${fmt(a.profit)}<div><i style="width:${100*Math.abs(a.profit)/peak}%"></i></div></div>`,'finance '+(a===data.plans[pick]?'active':''))).join('')}<p class="legend">Scheduled profit ${fmt(data.base)} · Estimates in USD. Final bookings, rebooking and operating conditions may change the result.</p></section>`
}
function swapImpact(p){
 if(p.kind!=='swap')return '';
 const {returnLeg:r}=data;
 const departure=clock(p.dep/60000+p.delay);
 let impact='No paired return for this leg.';
 if(r){
  const leg=esc(r.code+' · '+r.o+' → '+r.d);
  const ready=p.end/60000+p.turn;
  const slip=Math.max(0,Math.ceil(ready-r.dep));
  const timing=slip?'This spare finishes turnaround at '+clock(ready)+' UTC (+'+slip+' min).':'This spare finishes turnaround before scheduled departure.';
  impact=leg+' · '+clock(r.dep)+' UTC. '+(r.cancelled?'Return is cancelled.':timing+' Return is assigned to '+esc(r.tail)+' and needs a separate decision.');
 }
 return '<div class="line"><span>'+(p.hold?'Departure with hold':'Earliest departure')+'</span><b>'+departure+' UTC</b></div><div class="line"><span>Return leg</span><b>'+impact+'</b></div>';
}
function draw(){
 if(!data){main.innerHTML=btn('exit','Flight unavailable · Back to '+backLabel,'primary');return}
 const {a,s,plans,total,prior,hold,care}=data,p=plans[pick],saved=JSON.parse(prior)
 if(!p){main.innerHTML='<section class="summary"><div class="inset"><h2>No eligible spare aircraft</h2><p>Check aircraft location, maintenance and schedule conflicts.</p>'+btn('refresh','Refresh','ghost')+btn('exit','Return to Ops','primary')+'</div></section>';return}
 const next=s.list.find(b=>b.id!==id&&b.tail===(p.kind==='swap'?p.reg:a.f.reg)&&b.dep>a.dep&&b.at!==null)
 const risk=!next?'None in view':esc(next.code)+' · '+(p.kind==='cancel'?'Review cover':delayText(Math.max(0,Math.round(p.end/60000-next.dep+30))))
 const metrics=`<div class="metrics">${[fmt(p.profit),fmt(p.cost),delayText(p.delay),p.pax+' / '+total].map((v,i)=>metric(cols[i],v,i===0?p.profit<0?'bad':'good':i===2?'warn':'')).join('')}</div>`
 const options=`<section class="options"><div class="cap"><h2>Recovery options</h2><span>${plans.length} eligible</span></div>${plans.map((b,i)=>btn('p'+i,`<div><b>${esc(b.name)}</b><span>${delayText(b.delay)} · ${b.pax} pax</span></div><b class="end">${fmt(b.cost)}</b>`,'choice '+(pick===i?'active':''))).join('')}</section>`
 main.innerHTML=`<header>${btn('exit','‹ '+backLabel,'ghost')}<b>${data.swapOnly?"Aircraft swap":"Disruption management"}</b><div class="spacer"></div><small>v443</small><b>${clock(s.n)} UTC</b>${btn('policy',s.rec?'Auto spares':'Manual','ghost')}${btn('refresh','Refresh','ghost')}</header><article><section class="flight"><div><small>${esc(a.code)} / ${clock(a.dep)} UTC</small><h1>${a.o} → ${a.d}</h1><span>${total} passengers forecast</span></div><div class="airframe"><span>${esc(a.f.reg+' · '+a.f.code)}</span></div><div class="fault"><small>${esc(a.state)}</small><b>${esc(a.reason||'Scheduled service')}</b><span>${new Date(a.dep*60000).toISOString().slice(0,10)}</span></div></section>${saved?'<div class="saved">Confirmed · '+esc(saved.name)+' '+times(saved)+(!data.swapOnly||saved.kind==='swap'?btn('undo','Remove plan','ghost'):'')+'</div>':''}<div class="workspace">${tabs('v',['Flight map','Rotations','Financials'],pane)}<b>${esc(p.name)} · <em>${fmt(p.profit)}</em></b>${btn('details','Plan details ↓','ghost')}</div><div class="layout"><div class="col">${[flightmap,rotation,compare][pane](p)}${pane===2?'':options}</div><div class="col side"><section class="summary"><div class="cap"><h2>Proposed plan</h2><small>${esc(a.code)}</small></div><div class="inset"><h3>${esc(p.name)}</h3><p>${p.left?p.left+' may need rebooking':'Forecast demand covered'} · USD estimate</p>${metrics}<div class="line"><span>Flight</span><b>${times(p)}</b></div>${swapImpact(p)}<div class="line"><span>Next assignment*</span><b class="warn">${risk}</b></div>${btn('hold','Extra hold · '+hold+' min ›','setting',p.delay==null)}${btn('care','Care · '+['Rebooking only','Meals','Hotel + meals'][care]+' ›','setting',!p.left)}${btn('confirm','Review decision →','primary')}<p>* Forecast with 30 min turnaround. Review onward cover separately.</p></div></section></div></div></article>`
 const img=api.image(a.f);if(img){const copy=img.cloneNode();copy.className='jet';document.querySelector('.airframe').prepend(copy)}
}
function refresh(h=data.hold,c=data.care){const old=data.plans[pick];data=api.quote(id,h,c);pick=data?Math.max(0,data.plans.findIndex(p=>p.kind===old?.kind&&p.reg===old?.reg)):0;draw()}
document.addEventListener('click',e=>{
const k=e.target.closest('[data-id]')?.dataset.id;if(!k)return
if(dlg.open)dlg.close()
if(k==='exit')return close()
if(k==='close'||!data)return
if(k==='refresh')return refresh()
const p=data.plans[pick],i=Number(k.slice(1))
if(k==='confirm'||k==='undo')return modal(k==='undo'?'Remove saved plan?':'Confirm '+esc(p.name)+'?',(k==='undo'?'<p>Return to normal dispatch rules.</p>':`<p>${esc(data.a.code)} · ${times(p)} · ${p.left} to rebook · ${fmt(p.aid)} optional care · Estimated profit ${fmt(p.profit)}</p>${swapImpact(p)}<p>Replaces any prior plan. Eligibility is checked again at settlement. Standard dispatch rules apply if cover becomes unavailable.</p>`)+btn(k==='undo'?'remove':'apply','Confirm decision','primary'))
if(k==='apply'||k==='remove'){if(api.commit(data,k==='apply'?p:null))return close();return modal('Decision not saved','Refresh and check eligibility, schedule and local storage.')}
if(k==='hold'||k==='care')return modal(k==='hold'?'Extra hold':'Passenger care',(k==='hold'?[0,15,30,45,60].map(n=>n+' min'):['Rebooking only','Meals · $15 each','Hotel and meals · $110 each']).map((x,j)=>btn(k[0]+j,x,'choice')).join(''))
if(k==='policy')return modal('Fleet spare policy','<p>Allow automatic spare searches for maintenance conflicts across the fleet? Your confirmed plans take priority. Wet lease policy is separate.</p>'+btn('toggle',data.s.rec?'Disable automatic spares':'Enable automatic spares','primary'))
if(k==='toggle'){if(!api.apply('policy',data.s.rec))return modal('Policy changed','Refresh to review.');return refresh()}
if(/^h\d/.test(k))return refresh(i*15)
if(/^c\d/.test(k))return refresh(data.hold,i)
if(k==='details')return document.querySelector('.summary').scrollIntoView()
if(k.startsWith('port'))return modal(k.slice(4),data.s.list.filter(a=>[a.o,a.d].includes(k.slice(4))).map(a=>'<p>'+esc(a.code)+' · '+a.o+' → '+a.d+' · '+clock(a.dep)+' UTC</p>').join(''))
if(k==='info')return modal('Rotation','Blue shows other flights. Stripes show maintenance. Select a registration to change cover.')
if(/^p\d/.test(k))pick=i
if(/^v\d/.test(k))pane=i
if(/^m\d/.test(k))layer=i
if(/^s\d/.test(k))sort=i
if(k==='plus')zoom+=.25
if(k==='minus')zoom-=.25
if(k==='back')shift-=180
if(k==='next')shift+=180
if(k==='center')shift=0
draw()
if(/^v\d/.test(k))document.querySelector('.workspace').scrollIntoView()
})
draw()
