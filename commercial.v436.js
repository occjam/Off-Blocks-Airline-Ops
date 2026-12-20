'use strict';
const api = parent.commercial6;
const root = document.getElementById('app');
const pages = ['Overview','Network','Pricing','Finance','Compare','Bookings','Rivals'];
const symbols = ['overview','routes','pricing','compare','compare','bookings','rivals'];
const metricNames = ['Revenue','Profit','Load','Fare'];
const safe = input => String(input ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const usd = value => (value<0?'−':'') + '$' + Math.abs(Math.round(value)).toLocaleString('en-US');
const short = value => Math.abs(value)>=1000000 ? (value<0?'−':'')+'$'+(Math.abs(value)/1000000).toFixed(2)+'M' : Math.abs(value)>=1000 ? (value<0?'−':'')+'$'+(Math.abs(value)/1000).toFixed(1)+'k' : usd(value);
const percent = value => Math.round(value * 100) + '%';
const utc = value => new Date(value).toLocaleString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' UTC';
const button = (action,label,cls='') => '<button type="button" class="'+cls+'" data-act="'+action+'">'+label+'</button>';
const pair = (label,value,cls='') => '<div class="row pair"><span>'+label+'</span><b class="'+cls+'">'+value+'</b></div>';
const title = (name,controls='') => '<div class="row head"><h2>'+name+'</h2>'+controls+'</div>';
const code = r => safe(r.origin)+' → '+safe(r.dest);
const caption = r => code(r)+' · '+safe(r.city);
const art = r => {const src=api.artwork(r.code);return src?'<img class="jet" src="'+safe(src)+'" alt="">':''};
const entry = new URLSearchParams(location.search);
const landing = entry.get('landing')==='1';
const landingLinks = () => landing ? '<section class="cm-activity-links" aria-label="Commercial activities">'+
  [['cargo','Cargo'],['ads','Advertising'],['loy','Loyalty'],['sims','Travellers']]
    .map(([page,label])=>button('tool:'+page,label)).join('')+'</section>' : '';
const entryPage = {bookings:'Bookings',finance:'Finance'}[entry.get('view')];
let entryRoute = entry.get('route');
let data, current, other, page=entryPage?pages.indexOf(entryPage):0, metric='Profit', period=7, zoom=1, sort='Profit', filter='All', flightId='', factor=null, flash='';
const chosen = () => data.routes.find(r=>r.id===current);
const flight = () => chosen()?.flights.find(f=>f.id===flightId);
const color = r => r.profit<0?'bad':r.seats && r.pax/r.seats<.8?'warn':'good';
function selectRoute(id) {
  if (current===id) return;
  if (id===other) other=current;
  current=id;
  revenueDraft=null;revenueView=null;revenueMessage='';configuredKey='';
  selectedRival='';rivalNotice='';rivalQuote=null;
  bookingPage=0;bookingFlight='';bookingConfirmation=false;
  flightId='';
  factor=null;
  flash='';
}

function refresh() {
  data=api.snapshot();
  reviewSignals=null;scorePage=0;
  if(!data?.routes.length) return;
  if (!chosen()) {
    const selected = data.routes.find(route=>String(route.id)===entryRoute);
    selectRoute((selected||data.routes[0]).id);
    entryRoute = null;
  }
  if(!data.routes.some(r=>r.id===other) || other===current) other=data.routes.find(r=>r.id!==current)?.id;
  if(!flight()) {
    const next=chosen().flights.find(f=>!f.closed) || chosen().flights[0];
    flightId=next?.id || '';
    factor=null;
  }
}

function perReturn(r,key) {
  return r.frequency?(key==='Revenue'?r.rev:r.profit)*7/30/r.frequency:0;
}
function value(r,key) {
  if(key==='Fare') return r.base;
  if(key==='Load') return r.seats?r.pax/r.seats:0;
  return perReturn(r,key)*r.daily.slice(0,period).reduce((sum,count)=>sum+count,0);
}
function fmt(v,key){return key==='Load'?percent(v):key==='Fare'?usd(v):short(v)}
function total(key) {
  const sum=fn=>data.routes.reduce((total,r)=>total+fn(r),0);
  if(key==='Load') return sum(r=>r.pax*r.frequency)/(sum(r=>r.seats*r.frequency)||1);
  if(key==='Fare') return sum(r=>r.base*r.pax*r.frequency)/(sum(r=>r.pax*r.frequency)||1);
  return sum(r=>value(r,key));
}

function selector(id, selected, list=data.routes) {
  return '<select id="'+id+'" aria-label="'+(id==='secondary'?'Comparison route':'Selected route')+'">'+list.map(r=>'<option value="'+safe(r.id)+'" '+(r.id===selected?'selected':'')+'>'+caption(r)+'</option>').join('')+'</select>';
}
function toggle(values, selected, action) {
  return '<div class="seg">'+values.map(x=>button(action+':'+x,action==='period'?x+' days':x,String(x)===String(selected)?'on':'')).join('')+'</div>';
}
function kpis() {
  const labels=['Revenue estimate','Operating contribution','Expected load','Base fare'];
  return '<div class="kpis">'+metricNames.map((name,i)=>button('metric:'+name,'<small>'+labels[i]+'</small><strong>'+fmt(total(name),name)+'</strong>',metric===name?'active':'')).join('')+'</div>';
}
function routeDetails(r) {
  return '<section class="panel detail"><small>Selected route</small><h2>'+code(r)+'</h2><div class="mut">'+safe(r.from)+' to '+safe(r.city)+'</div><div class="miniSky">'+art(r)+'</div>'+
    pair('Aircraft',safe(r.model))+pair('Base fare / market reference',usd(r.base)+' / '+usd(r.reference))+pair('Expected load',fmt(value(r,'Load'),'Load'))+
    pair(period+'-day operating contribution',usd(value(r,'Profit')),color(r))+button('page:2','Review departure fare','primary full')+'</section>';
}
let reviewSignals, scoreSort='contribution', scorePage=0;
const scoreSize=10;
const scoreNet=row=>row.rev-row.cost;
const scoreLoad=row=>row.seats?percent(row.pax/row.seats):'—';

function overview(route) {
  reviewSignals ??= api.commercialSignals(data.routes);
  const actionList='<section class="panel cm-actions">'+title('Routes to review')+
    (reviewSignals.map((signal,index)=>{
      const item=data.routes.find(row=>row.id===signal.id);
      let heading, detail, label;
      if(signal.kind==='loss'){
        heading=code(item)+' · Operating loss';
        detail=usd(signal.contribution)+' contribution across '+signal.flights+' settled flights in the current window.';
        label='Review finances';
      } else if(signal.kind==='booking'){
        heading=(signal.dir?safe(item.dest)+' → '+safe(item.origin):code(item))+' · Low expected load';
        detail=percent(signal.load)+' expected load · '+utc(signal.dep)+(signal.protection?' · '+safe(signal.protection):'');
        label='Review booking';
      } else {
        heading=safe(signal.origin)+' → '+safe(signal.destination)+' · Rival fare gap';
        detail='Your '+usd(signal.own)+' ticket is '+usd(Math.abs(signal.gap))+(signal.gap>0?' above':' below')+
          ' the rival average of '+usd(signal.average)+', including departure tax.';
        label='Review rivals';
      }
      return '<article><div><h3>'+heading+'</h3><p>'+detail+'</p></div>'+button('commercial-review:'+index,label,'ghost')+'</article>';
    }).join('')||'<p>No routes meet the review thresholds right now.</p>')+'</section>';
  return '<div class="cm-map-feature">'+mapPanel(true)+selectedService(route)+'</div><div class="cm-overview">'+actionList+commercialRouteResults(route)+'</div>'+commercialScorecard();
}

function commercialRouteResults(route) {
  const {recent,lifetime,since,start,partial}=route.settled;
  const date=value=>new Date(value).toISOString().slice(0,10);
  const tracking=!since?'Tracking begins when the simulation next runs.':partial?
    'Partial history from '+utc(since)+'.':'From '+date(start)+' UTC, including today.';
  const facts=row=>pair('Flights',String(row.fl))+pair('Revenue',usd(row.rev))+
    pair('Flight contribution',usd(scoreNet(row)),scoreNet(row)<0?'bad':'')+pair('Load',scoreLoad(row));
  const baseline=key=>perReturn(route,key)*route.daily.slice(0,7).reduce((sum,count)=>sum+count,0);
  return '<section class="panel cm-selected">'+title(code(route))+
    '<div class="cm-windows"><div><h3>Settled · 7 UTC days</h3><p class="mut">'+tracking+'</p>'+
    (recent.fl?facts(recent):'<p>No tracked flights settled in this window.</p>')+'</div>'+
    '<div><h3>Forecast · Next 7 UTC days</h3><p class="mut">Scheduled service starting tomorrow.</p>'+
    pair('Revenue estimate',usd(baseline('Revenue')))+pair('Contribution estimate',usd(baseline('Profit')))+
    pair('Expected load',route.seats?percent(value(route,'Load')):'—')+'</div></div>'+
    (lifetime.fl?'<details><summary>Lifetime results</summary>'+facts(lifetime)+'</details>':'')+
    '<p class="mut cm-foot">Flight contribution is flight revenue less flight operating costs. Forecasts use baseline economics.</p></section>';
}

function commercialScorecard() {
  const field=row=>scoreSort==='load'?row.seats?row.pax/row.seats:0:scoreNet(row);
  const rows=data.routes.slice().sort((a,b)=>{
    const x=a.settled.recent,y=b.settled.recent;
    return Number(!x.fl)-Number(!y.fl) || (scoreSort==='load'?field(y)-field(x):field(x)-field(y));
  });
  const start=scorePage*scoreSize;
  const pages=Math.ceil(rows.length/scoreSize);
  return '<section class="panel cm-scorecard">'+title('Settled results by route',
    '<label>Sort by <select id="cm-sort"><option value="contribution"'+(scoreSort==='contribution'?' selected':'')+'>Lowest contribution</option>'+
    '<option value="load"'+(scoreSort==='load'?' selected':'')+'>Highest load</option></select></label>')+
    '<table><thead><tr><th scope="col">Route</th><th scope="col">Flights</th><th scope="col">Load</th><th scope="col">Contribution</th></tr></thead><tbody>'+
    rows.slice(start,start+scoreSize).map(row=>{
      const recent=row.settled.recent;
      return '<tr><th scope="row">'+button('route:'+data.routes.indexOf(row),code(row),row.id===current?'chosen':'')+
        '</th><td>'+recent.fl+'</td><td>'+scoreLoad(recent)+'</td><td class="'+(scoreNet(recent)<0?'bad':'')+'">'+
        (recent.fl?usd(scoreNet(recent)):'—')+'</td></tr>';
    }).join('')+'</tbody></table>'+
    (pages>1?'<div class="row cm-pages">'+(scorePage?button('commercial-prev','Previous','ghost'):'<span></span>')+
      '<span>'+(scorePage+1)+' of '+pages+'</span>'+(scorePage+1<pages?button('commercial-next','Next','ghost'):'<span></span>')+'</div>':'')+
    '</section>';
}

function commercialAction(action,argument) {
  if(action==='commercial-prev'){scorePage--;return}
  if(action==='commercial-next'){scorePage++;return}
  const signal=reviewSignals?.[Number(argument)];
  if(!signal)return;
  selectRoute(signal.id);
  if(signal.kind==='loss')page=3;
  if(signal.kind==='rival'){page=6;rivalsReverse=signal.reverse;selectedRival='';rivalQuote=null}
  if(signal.kind==='booking'){
    page=5;bookingDays=1;bookingStatus='All';
    const index=api.bookings(signal.id,1)?.rows.findIndex(row=>row.id===signal.flightId) ?? -1;
    bookingFlight=index>=0?signal.flightId:'';
    bookingPage=index>=0?Math.floor(index/12):0;
    bookingNotice=index<0?'The departure is outside the current booking window.':'';
  }
  window.scrollTo(0,0);
}


function selectedService(route) {
  const fallback = api.artwork(route.code);
  const metricLabel = {Revenue:period+'-day revenue estimate', Profit:period+'-day contribution estimate', Load:'Expected load', Fare:'Base fare'}[metric];
  return '<section class="panel cm-service"><div class="cm-service-info"><small>Selected service</small><h2>'+code(route)+'</h2><p>'+safe(route.from)+' to '+safe(route.city)+'</p></div>'+
    '<div class="cm-service-art"><img data-cm-aircraft '+(fallback?'src="'+safe(fallback)+'" ':'')+'alt=""></div>'+
    '<div class="cm-service-info"><p class="cm-aircraft-label">'+safe(route.model)+' · '+safe(route.reg)+'</p><div class="cm-service-actions">'+
    button('page:2','Pricing','primary')+button('page:5','Bookings','ghost')+'</div><p class="cm-service-metric">'+metricLabel+' <b>'+fmt(value(route,metric),metric)+'</b></p></div></section>';
}

function mapPanel(featured=false) {
  const xy = ([longitude,latitude])=>[(longitude+180)/.36,(90-latitude)/.36];
  const points=data.routes.flatMap(r=>[xy(r.a),xy(r.b)]);
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
  const width=Math.max(34,maxX-minX+30)/zoom,height=Math.max(30,maxY-minY+24)/zoom;
  const x=(minX+maxX-width)/2,y=(minY+maxY-height)/2;
  const scale=Math.max(width,height)/128;
  const ordered=data.routes.map((r,i)=>({r,i})).sort((a,b)=>Number(a.r.id===current)-Number(b.r.id===current));
  let lines='',pins='';
  for (const {r,i} of ordered) {
    const [a,b]=xy(r.a),[c,d]=xy(r.b);
    const selected=r.id===current;
    lines+='<path class="line '+(selected&&featured?'cm-route-selected':color(r))+'" stroke-width="'+scale*(selected?1.6:.6)+'" fill="none" d="M'+a+' '+b+' Q'+(a+c)/2+' '+((b+d)/2-5*scale)+' '+c+' '+d+'"/>';
    pins+='<g data-act="route:'+i+'" class="pin '+color(r)+(selected&&featured?' cm-pin-selected':'')+'" role="button" tabindex="0" aria-pressed="'+selected+'" aria-label="'+caption(r)+'"><title>'+caption(r)+' · '+fmt(value(r,metric),metric)+'</title><circle cx="'+a+'" cy="'+b+'" r="'+scale+'" style="fill:#ffd07a"/><circle cx="'+c+'" cy="'+d+'" r="'+2*scale+'"/><text x="'+(c+2.6*scale)+'" y="'+(d-1.1*scale)+'" style="font-size:'+4.5*scale+'px" fill="'+(selected?'#89ffdb':'#fff')+'" stroke="#071b2b" stroke-width="'+1.3*scale+'" paint-order="stroke">'+safe(r.dest)+(featured?'':'<tspan class="map-value"> '+fmt(value(r,metric),metric)+'</tspan>')+'</text></g>';
  }
  return '<section class="panel map'+(featured?' cm-feature-map':'')+'">'+title(featured?'Route map':'Network map',toggle(metricNames,metric,'metric'))+'<div class="ocean"><svg class="world" aria-label="Network routes" viewBox="'+[x,y,width,height].join(' ')+'"><path fill="#214459" fill-rule="evenodd" stroke="#3b6479" stroke-width=".25" d="'+api.land()+'"/><path fill="none" stroke="#426378" stroke-width=".2" d="'+api.borders()+'"/>'+lines+pins+'</svg><div class="zoom">'+button('zoom:in','+<span class="sr"> Zoom in</span>')+button('zoom:out','−<span class="sr"> Zoom out</span>')+button('zoom:fit','Fit')+'</div></div><div class="legend"><span class="good">● Healthy</span><span class="warn">● Soft demand</span><span class="bad">● Loss</span></div></section>';
}

function routeTable() {
  const rows=data.routes.map((r,i)=>({r,i})).filter(({r})=>filter!=='Losses'||r.profit<0).sort((a,b)=>value(b.r,sort)-value(a.r,sort));
  return '<section class="panel ledger">'+title('Route forecast',toggle(['All','Losses'],filter,'filter'))+
    '<div class="tr th"><span>Route</span>'+['Fare','Load','Revenue','Profit'].map(k=>button('sort:'+k,k+(k===sort?' ↓':''))).join('')+'<span></span></div>'+
    (rows.map(({r,i})=>'<div class="tr '+(r.id===current?'chosen':'')+'">'+button('route:'+i,code(r),'name')+'<span>'+usd(r.base)+'</span><span>'+fmt(value(r,'Load'),'Load')+'</span><span>'+short(value(r,'Revenue'))+'</span><b class="'+color(r)+'">'+short(value(r,'Profit'))+'</b>'+button('edit:'+i,'Edit','link')+'</div>').join('')||'<p>No routes below break-even.</p>')+'</section>';
}

function scheduleChart() {
  let running=0;
  const series=Array.from({length:period},(_,day)=>{
    let numerator=0,weight=0;
    for(const r of data.routes){
      const count=r.daily[day];
      if(metric==='Profit'||metric==='Revenue') numerator+=perReturn(r,metric)*count;
      else if(metric==='Load'){numerator+=r.pax*count;weight+=r.seats*count}
      else {numerator+=r.base*r.pax*count;weight+=r.pax*count}
    }
    if(metric==='Profit'||metric==='Revenue'){running+=numerator;return running}
    return weight?numerator/weight:null;
  });
  const finite=series.filter(Number.isFinite);
  const low=Math.min(0,...finite),high=Math.max(.01,...finite);
  const pts=series.flatMap((val,i)=>val===null?[]:[[(i+.5)*600/period,156-(val-low)*140/(high-low),val,i]]);
  return '<section class="panel chart">'+title('Scheduled '+metric.toLowerCase(),toggle([7,30],period,'period'))+
    '<p class="mut">Schedule-based estimates by UTC day, starting tomorrow. Revenue and contribution are cumulative.</p><svg class="plot" viewBox="0 0 600 168" preserveAspectRatio="none" aria-label="'+safe(metric)+' projection"><path d="M0 18H600M0 60H600M0 112H600M0 156H600" stroke="var(--line)"/><polyline fill="none" stroke="currentColor" stroke-width="3" points="'+pts.map(([x,y])=>x+','+y).join(' ')+'"/>'+
    pts.map(([x,y,val,i])=>'<circle cx="'+x+'" cy="'+y+'" fill="currentColor" r="4"><title>Day '+(i+1)+' · '+fmt(val,metric)+'</title></circle>').join('')+'</svg>'+
    '<div class="row dates"><span>Tomorrow</span><b>'+(pts.length?fmt(pts.at(-1)[2],metric):'No scheduled service')+'</b><span>Day '+period+'</span></div></section>';
}

function pricing(r) {
  const next=flight();
  if(!next) return '<section class="panel"><p>No scheduled departures in the next 24 hours for '+code(r)+'.</p></section>';
  if(factor===null)factor=next.factor;
  const result=api.estimate(r.id,next.id,factor);
  if(!result)return '<section class="panel"><p>This departure changed. Refresh to select another service.</p></section>';
  const {current: before,proposed,closed,base}=result;
  const options=r.flights.map(f=>'<option value="'+safe(f.id)+'" '+(f.id===next.id?'selected':'')+'>'+safe(f.number)+' · '+utc(f.dep)+' · '+(f.dir?safe(r.dest)+' → '+safe(r.origin):code(r))+(f.closed?' · Closed':'')+'</option>').join('');
  const values=[['Passengers',before.pax,proposed.pax],['Revenue',usd(before.rev),usd(proposed.rev)],['Flight costs',usd(before.cost),usd(proposed.cost)],['Contribution',usd(before.profit),usd(proposed.profit)]];
  return '<section class="panel editor">'+title('Departure fare')+'<div class="two inputs"><div><label for="flight">Departure</label><select id="flight">'+options+'</select>'+
    pair('Route fare',usd(base))+pair('Recurring fare · '+safe(next.number),next.serviceFactor===1?'Uses route fare':usd(base*next.serviceFactor))+pair('Current fare',usd(base*result.factor))+rivalQuoteSummary(base)+pair('Estimated share of bookings so far',percent(result.bookedShare))+
    '<label for="fare-factor">Proposed fare <b>'+usd(base*factor)+'</b></label><input id="fare-factor" type="range" min=".5" max="2" step=".01" value="'+factor+'">'+
    '<div class="tools">'+button('fare:lower','−5%')+button('fare:base','Base fare')+button('fare:higher','+5%')+'</div>'+
    '<div class="tools">'+(factor!==next.serviceFactor?button('service-fare','Save for flight '+safe(next.number),'primary'):'')+(next.serviceFactor!==1?button('service-clear','Use route fare for '+safe(next.number)):'')+'</div>'+
    '<p>A flight number fare applies to future flights with that number. It follows changes to the route fare as a percentage. Existing bookings and manual fares for individual dates keep their prices.</p></div><div><div class="projection"><div>Estimate</div><div>Current</div><div>Proposed</div>'+
    values.map(([label,b,a])=>'<span>'+label+'</span><b>'+b+'</b><b>'+a+'</b>').join('')+'</div>'+
    pair('Change in contribution',usd(proposed.profit-before.profit),proposed.profit<before.profit?'bad':'good')+
    (closed?'<p>This departure is outside its pricing window or closed for check-in.</p>':factor!==result.factor?button('apply','Apply fare to this departure','primary full'):'')+
    '<div role="status">'+safe(flash)+'</div></div></div></section>';
}

function compare(r) {
  if(!other) return '<section class="panel"><p>Add another passenger route to compare.</p></section>';
  const second=data.routes.find(route=>route.id===other);
  return '<section class="panel comparison">'+title('Compare operating estimates')+'<div class="two">'+[r,second].map(t=>'<div><h2>'+code(t)+'</h2><div class="mut">'+safe(t.city)+'</div>'+pair('Base fare',usd(t.base))+pair('Market reference',usd(t.reference))+pair('Expected load',fmt(value(t,'Load'),'Load'))+pair(period+'-day revenue',short(value(t,'Revenue')))+pair(period+'-day contribution',short(value(t,'Profit')),color(t))+'</div>').join('')+'</div></section>';
}

let bookingDays=7, bookingStatus='All', bookingFlight='', bookingPage=0, bookingConfirmation=false, bookingNotice='';
function bookingChart(detail,row){
  if(!detail)return '';
  const plot=detail.curve.map((y,i)=>[12+i*(576/(detail.curve.length-1)),151-y*132]);
  const share=row.share;
  const index=detail.curve.findIndex(y=>y>=share);
  const [x,y]=plot[index===-1?plot.length-1:index];
  return '<section class="panel chart">'+title('Expected booking pace')+
  '<p>Modelled share of demand over the sales window. The marker shows estimated progress.</p>'+
  '<svg class="plot" viewBox="0 0 600 165" role="img" aria-label="Modelled booking pace, '+percent(share)+' through the sales curve">'+
  '<path d="M12 20H588M12 86H588M12 151H588" stroke="var(--line)"/>'+
  '<polyline fill="none" stroke="currentColor" stroke-width="3" points="'+plot.map(p=>p.join(',')).join(' ')+'"/>'+
  '<circle cx="'+x+'" cy="'+y+'" r="6" fill="currentColor"/></svg>'+
  '<div class="row dates"><span>Sales open</span><span>Check-in closes</span></div>'+
  '<div class="cabins">'+detail.cabins.map(c=>pair(safe(c.name)+' · forecast',c.expected+' / '+c.seats)).join('')+'</div></section>';
}

function bookingsPage(route){
  const data=api.bookings(route.id,bookingDays);
  if(!data)return '<section class="panel"><p>Booking information is unavailable for this route.</p></section>';
  const filtered=data.rows.filter(row=>bookingStatus==='All'||row.status===bookingStatus);
  const limit=12;
  bookingPage=Math.min(bookingPage,Math.max(0,Math.ceil(filtered.length/limit)-1));
  const visible=filtered.slice(bookingPage*limit,(bookingPage+1)*limit);
  const row=visible.find(flight=>flight.id===bookingFlight)||visible[0];
  bookingFlight=row?.id||'';
  const counts=['Selling','Forecast','Closed','Cancelled'].map(status=>[status,data.rows.filter(r=>r.status===status).length]);
  const direction=f=>f.dir?safe(route.dest)+' → '+safe(route.origin):code(route);
  const detail=row?api.bookingDetail(route.id,row.id):null;
  const selected=row?'<section class="panel detail">'+title('Departure detail')+'<h2>'+direction(row)+'</h2><p>'+utc(row.dep)+' · '+safe(row.status)+'</p>'+
    pair('Seats',row.seats)+pair('Estimated travellers booked',row.status==='Cancelled'?'—':row.booked)+pair('Estimated load at departure',row.status==='Cancelled'||!row.seats?'—':percent(row.expected/row.seats))+
    pair('Sales open',utc(row.opens))+pair('Advance sales for this flight',row.cash===null?'—':usd(row.cash))+(detail?.appliedLoad!=null?pair('Estimated load with current fare',percent(detail.appliedLoad)):'')+(row.editable?button('booking-edit','Review departure fare','primary full'):'')+'</section>':'';
  return '<div class="work booking-tools"><section class="panel">'+title('Forward sales',toggle([1,7,30],bookingDays,'booking-days'))+
    '<p>'+counts.map(([key,count])=>key+' '+count).join(' · ')+'</p>'+
    pair('Airline-wide advance ticket sales',usd(data.advance))+
    '<div class="booking-filters">'+toggle(['All','Selling','Forecast','Closed','Cancelled'],bookingStatus,'booking-status')+'</div></section>'+
    '<section class="panel booking-setting">'+title(data.enabled?'Seven-day sales enabled':'24-hour sales window')+
    (data.enabled?'<p>Eligible future flights open for sale up to seven days ahead. Forecasts extend to 30 days.</p>':
    '<p>Enable seven-day sales for eligible future departures. Sales already scheduled within 24 hours keep their current window.</p>'+
    (bookingConfirmation?button('booking-confirm','Confirm for this airline','primary')+button('booking-dismiss','Cancel','ghost'):button('booking-enable','Enable seven-day sales','primary')))+
    '<div role="status">'+safe(bookingNotice)+'</div></section></div>'+
    '<div class="work booking-work"><section class="panel booking-board">'+title('Scheduled departures')+
    (visible.map((flight,index)=>button('booking-pick:'+index,'<b>'+direction(flight)+'</b><span>'+utc(flight.dep)+'</span><span class="booking-tag">'+flight.status+'</span>',flight===row?'active':'')).join('')||
    '<p>No matching departures in this window.</p>')+
    (filtered.length>limit?'<div class="row booking-pages">'+(bookingPage?button('booking-prev','Previous'):'<span></span>')+
    '<span>'+(bookingPage+1)+' of '+Math.ceil(filtered.length/limit)+'</span>'+(visible.at(-1)!==filtered.at(-1)?button('booking-next','Next'):'<span></span>')+'</div>':'')+
    '</section>'+selected+'</div>'+
    (row?bookingChart(detail,row):'')+
    '<p class="mut">Booking counts and cabin loads use the airline simulation. Longer forecasts assume today’s schedule and aircraft.</p>';
}

function bookingAction(action,argument) {
  if(action==='booking-days'){bookingDays=Number(argument);bookingPage=0}
  if(action==='booking-status'){bookingStatus=argument;bookingPage=0}
  if(action==='booking-next')bookingPage++;
  if(action==='booking-prev')bookingPage--;
  if(action==='booking-pick'){
    const rows=api.bookings(current,bookingDays).rows.filter(row=>bookingStatus==='All'||row.status===bookingStatus);
    bookingFlight=rows[bookingPage*12+Number(argument)]?.id||'';
  }
  if(action==='booking-edit'){flightId=bookingFlight;factor=null;flash='';page=2;window.scrollTo(0,0)}
  if(action==='booking-enable')bookingConfirmation=true;
  if(action==='booking-dismiss')bookingConfirmation=false;
  if(action==='booking-confirm'){bookingNotice=api.enableBookings().message;bookingConfirmation=false;refresh()}
}


let rivalsReverse=false, selectedRival='', rivalSort='Share', rivalNotice='', rivalQuote=null;
const rivalTime=minutes=>minutes.length?minutes.slice(0,8).map(safe).join(' · ')+(minutes.length>8?' +'+(minutes.length-8):''):'—';
const countValue=x=>Math.round(x).toLocaleString('en-US');

function rivalComparison(route) {
  const market=api.competitorMarket(route.id,rivalsReverse);
  if(!market)return '<section class="panel"><p>Market data is unavailable for this service.</p></section>';
  const {own,rivals,average,otherDemand}=market;
  const ordered=rivals.slice().sort((a,b)=>rivalSort==='Fare'?a.fare-b.fare:rivalSort==='Frequency'?b.weekly-a.weekly:b.share-a.share);
  const selected=ordered.find(row=>row.id===selectedRival)||ordered[0];
  selectedRival=selected?.id||'';
  const routeGroups=new Map();
  for(const entry of api.contestedRoutes()){
    const item=data.routes.find(row=>row.id===entry.id);
    if(!item)continue;
    const key=[item.origin,item.dest].sort().join('/');
    if(!routeGroups.has(key))routeGroups.set(key,{item,count:entry.rivals});
  }
  const markets=[...routeGroups.values()].filter(entry=>entry.count).sort((a,b)=>b.count-a.count);
  const metrics='<div class="kpis rival-kpis">'+[
    ['Your route average',usd(own.fare)],['Rival average',average===null?'—':usd(average)],
    ['Your demand share',percent(own.share)],['Direct competitors',String(rivals.length)]
  ].map(([name,value])=>'<div class="panel"><small>'+name+'</small><strong>'+value+'</strong></div>').join('')+'</div>';
  const gap=average===null?'':own.fare-average;
  const comparison=title('Carrier comparison',toggle(['Share','Fare','Frequency'],rivalSort,'rival-sort'))+
    '<p class="mut">Ticket estimates include departure taxes. Market share uses all modelled passenger demand, including '+percent(otherDemand)+' that does not choose a listed carrier.</p>'+
    '<div class="carrier-row carrier-head"><span>Carrier</span><span>Ticket</span><span>Weekly flights</span><span>Weekly seats</span><span>Share</span></div>'+
    '<div class="carrier-row carrier-own"><b>'+safe(own.name)+'</b><span>'+usd(own.fare)+'</span><span>'+countValue(own.weekly)+'</span><span>'+countValue(own.seats)+'</span><b>'+percent(own.share)+'</b></div>'+
    (ordered.map((row,i)=>'<div class="carrier-row '+(row===selected?'active':'')+'">'+button('rival-pick:'+i,safe(row.name),'carrier-name')+'<span>'+usd(row.fare)+'</span><span>'+countValue(row.weekly)+'</span><span>'+countValue(row.seats)+'</span><b>'+percent(row.share)+'</b></div>').join('')||'<p>No direct rival service on this airport pair.</p>');
  return '<section class="panel rival-overview">'+title(safe(market.origin)+' → '+safe(market.destination),toggle(['Outbound','Return'],rivalsReverse?'Return':'Outbound','rival-direction'))+
    (average!==null?'<div class="mut">'+(Math.abs(gap)<.5?'Your average ticket matches the rival average.':'Your average ticket is '+usd(Math.abs(gap))+(gap<0?' below':' above')+' the rival average.')+'</div>':'')+'</section>'+
    metrics+'<div class="work rivals-work"><section class="panel rival-comparison">'+comparison+'</section>'+
    '<section class="panel rival-detail">'+(selected?title(safe(selected.name))+
      '<small>'+safe(selected.type)+'</small>'+pair('Aircraft',selected.models.map(safe).join(', '))+
      pair('Modelled on-time rate',Math.round(selected.otp)+'%')+pair('Hubs',selected.hubs.map(safe).join(', ')||'—')+
      pair('Rival departures · '+safe(market.origin)+' local',rivalTime(selected.departures))+
      pair('Your departures · '+safe(market.origin)+' local',rivalTime(own.departures))+
      pair('Onward routes at '+safe(market.destination),selected.onward.slice(0,8).map(safe).join(', ')+(selected.onward.length>8?' +'+(selected.onward.length-8):'')||'—')+
      '<p class="mut">Departure times are representative. Onward routes show the carrier’s network at the airport.</p>'+
      button('rival-fare:match','Preview match','primary full')+button('rival-fare:below','Preview 5% below','ghost full')+
      '<div role="status">'+safe(rivalNotice)+'</div>':title('Your service')+
      pair('Representative departures · local',rivalTime(own.departures))+pair('Market reference ticket',usd(market.reference)))+'</section></div>'+
    '<section class="panel rival-markets">'+title('Contested routes')+(markets.length?markets.slice(0,12).map(({item,count})=>button('rival-route:'+data.routes.indexOf(item),code(item)+'<span>'+count+' '+(count===1?'rival':'rivals')+'</span>',item===route?'active':'')).join(''):'<p>No direct competitors across your scheduled passenger routes.</p>')+'</section>'+
    '<section class="panel rival-links">'+title('Review your options')+
    button('rival-go:tt','Timetable','ghost')+button('rival-go:flm','Fleet','ghost')+button('rival-go:ads','Advertising','ghost')+'</section>';
}

function rivalAction(action,arg) {
  if(action==='rival-go'){api.competitorGo(arg);return}
  if(action==='rival-route'){selectRoute(data.routes[Number(arg)].id);rivalsReverse=false;}
  if(action==='rival-direction'){rivalsReverse=arg==='Return';selectedRival='';}
  if(action==='rival-sort')rivalSort=arg;
  if(action==='rival-pick'){
    const market=api.competitorMarket(current,rivalsReverse);
    const ordered=market.rivals.slice().sort((a,b)=>rivalSort==='Fare'?a.fare-b.fare:rivalSort==='Frequency'?b.weekly-a.weekly:b.share-a.share);
    selectedRival=ordered[Number(arg)]?.id||'';
  }
  rivalNotice='';
  if(action==='rival-fare'){
    refresh();
    const offer=api.competitorOffer(current,rivalsReverse,selectedRival,arg);
    if(!offer||offer.message){rivalNotice=offer?.message||'This fare is no longer available.';return}
    flightId=offer.flightId;factor=offer.factor;rivalQuote={flightId, ...offer};flash='';
    page=2;window.scrollTo(0,0);
  }
}

function rivalQuoteSummary(base) {
  if(rivalQuote?.flightId!==flightId)return '';
  return pair('Rival target ticket',usd(rivalQuote.targetTicket))+
    pair('Proposed ticket incl. taxes',usd(base*factor+rivalQuote.tax))+
    '<p class="mut">Compared with '+safe(rivalQuote.name)+'. Flight fare steps may round the target.</p>';
}


let revenueDraft=null, revenueView=null, revenueMessage='', configuredKey='';
const revenueHelp={
 legacy:'Uses your current Smart Pricing settings.',
 manual:'Pauses automatic changes. Existing departure fares stay in place.',
 occupancy:'Chooses the fare projected to fill the most seats, then favours better contribution.',
 revenue:'Chooses the highest projected ticket revenue after the management fee.',
 profit:'Chooses the highest projected flight contribution after costs and the fee.',
 premium:'Looks for a fare at least 108% of the route base while meeting your limits.',
 leader:'Targets a total ticket about 2% below the cheapest listed rival.',
 defensive:'Lowers your fare toward the frequency-weighted rival average when you are above it.',
 custom:'Uses your upper and lower expected load triggers and the price adjustment below.'
};
function automaticPricing(route){
  const model=revenueView||api.revenueView(route.id);
  if(!model)return '<section class="panel"><p>Choose a scheduled passenger route to manage fares.</p></section>';
  if(!configuredKey)configuredKey=JSON.stringify(model.saved);
  const config=revenueDraft||model.saved;
  const options=Object.entries(model.names).map(([value,label])=>'<option value="'+value+'" '+(config.mode===value?'selected':'')+'>'+label+'</option>').join('');
  const number=(key,label,min,max)=>'<label>'+label+'<input type="number" name="'+key+'" min="'+min+'" max="'+max+'" step="1" required value="'+config[key]+'"></label>';
  const settings='<section class="panel revenue-settings">'+title('Strategy for '+code(route))+
    '<form id="strategy-form"><label for="strategy-mode">Objective</label><select id="strategy-mode" name="mode">'+options+'</select>'+
    '<p class="mut">'+revenueHelp[config.mode]+(config.mode==='legacy'?' Current preset is '+safe(model.legacy)+'.':'')+'</p>'+
    '<div class="strategy-fields">'+number('min','Minimum (% of base)',50,200)+number('max','Maximum (% of base)',50,200)+
    number('step','Maximum change (points)',1,50)+number('limit','Changes per UTC day per flight',1,8)+number('floor','Minimum contribution margin (%)',-50,80)+
    '<label class="strategy-check"><input type="checkbox" name="protect" '+(config.protect?'checked':'')+'>Leave departures with premium cabins on manual pricing</label></div>'+
    '<fieldset><legend>Custom triggers</legend><div class="strategy-fields">'+number('low','Lower fare at load (%)',0,98)+number('high','Raise fare at load (%)',1,100)+number('adjustment','Adjustment (%)',1,50)+'</div></fieldset>'+
    '<div class="row strategy-actions">'+button('revenue-preview','Preview strategy','ghost')+button('revenue-save','Save route strategy','primary')+'</div>'+
    '<div role="status">'+safe(revenueMessage||model.message)+'</div></form></section>';
  const forecast='<section class="panel revenue-samples">'+title('Next 24 hours · fare preview')+
    '<p>Saved strategy · '+safe(model.names[model.saved.mode])+'. This preview uses '+safe(model.names[(model.config||model.saved).mode])+'.</p>' +
    '<p class="mut">Automation reviews eligible departures about every ten minutes. A '+percent(model.fee)+' fee applies to flights it reprices. Manual fares, launch fares and closed flights are protected.</p>'+
    (model.rows.map(item=>'<div class="strategy-example"><div><b>'+utc(item.dep)+'</b><small>'+(item.dir?safe(route.dest)+' → '+safe(route.origin):code(route))+'</small></div>'+
    '<div><b>'+usd(item.factor*route.base)+(item.proposal&&item.proposal.factor!==item.factor?' → '+usd(item.proposal.factor*route.base):'')+'</b><small>'+safe(item.reason)+'</small>'+(item.current?'<small>Expected load '+percent(item.current.pax/item.current.seats)+(item.proposal&&item.proposal.factor!==item.factor?' → '+percent(item.proposal.pax/item.proposal.seats):'')+'</small>':'')+'</div>'+
    (item.proposal?'<div><b>'+usd(item.proposal.profit)+'</b><small>Contribution · '+usd(item.proposal.fee)+' fee</small></div>':'')+'</div>').join('')||
    '<p>No scheduled departures in the next 24 hours.</p>')+'</section>';
  const log='<section class="panel revenue-log">'+title('Pricing activity')+
    (model.log.map(item=>'<div class="strategy-example"><div><b>'+utc(item.time)+'</b><small>Departure '+utc(item.dep)+'</small></div>'+
    '<div><b>'+usd(item.from)+' → '+usd(item.to)+'</b><small>'+safe(item.reason||model.names[item.mode])+'</small></div>'+
    '<div><b>'+usd(item.profit)+'</b><small>Projected contribution change</small><small>'+usd(item.fee)+' estimated management fee</small></div></div>').join('')||'<p>No automatic fare changes recorded for this route.</p>')+'</section>';
  return '<div class="work revenue-work">'+settings+forecast+'</div>'+log;
}

function revenueAction(action){
  const form=document.querySelector('#strategy-form');
  if(!form||!form.reportValidity())return;
  const data=new FormData(form);
  const raw={mode:data.get('mode'),protect:data.has('protect')};
  for(const field of ['min','max','step','limit','floor','low','high','adjustment'])raw[field]=Number(data.get(field));
  revenueDraft=raw;
  revenueView=api.revenueView(current,raw);
  if(action==='revenue-preview'){revenueMessage=revenueView?.message||'Preview ready.';return}
  const outcome=api.saveRevenue(current,raw,configuredKey);
  revenueMessage=outcome.message;
  if(outcome.ok){
    revenueDraft=null;revenueView=api.revenueView(current);
    configuredKey=JSON.stringify(revenueView.saved);
  }
}


function render() {
  if (!data?.routes.length) {
    root.innerHTML='<main><div class="row heading"><h1>Commercial Control Centre</h1>'+button('close',landing?'Home':'Back to game')+'</div><section class="panel cm-empty"><p>Schedule a passenger route to see fares and revenue estimates.</p>'+(landing?button('tool:routes','Plan a route','primary'):'')+'</section>'+landingLinks()+'</main>';
    return;
  }
  const r=chosen();
  const heading=['Commercial Control Centre','Network performance','Fare simulator','Financial analysis','Route comparison','Advanced Bookings','Competitor Intelligence','Automated Pricing'][page];
  const content=[()=>overview(r),()=>'<div class="work network-work">'+mapPanel()+routeDetails(r)+'</div>'+routeTable(),()=>pricing(r),()=>'<div class="cm-finance">'+commercialRouteResults(r)+kpis()+scheduleChart()+routeTable()+'</div>',()=>compare(r),()=>bookingsPage(r),()=>rivalComparison(r),()=>automaticPricing(r)][page]();
  root.innerHTML='<header><div class="bar"><div class="brand">Off Blocks</div><nav aria-label="Commercial">'+pages.map((label,i)=>'<button type="button" data-act="page:'+i+'" '+(i===page?'class="active" aria-current="page"':'')+'>'+icon(symbols[i])+'<span>'+label+'</span></button>').join('')+'</nav><div class="rtools">'+button('refresh','Refresh')+button('close',landing?'Home':'Exit')+'</div></div></header><main><div class="row heading"><div><small>Commercial · '+safe(data.airline)+'</small><h1>'+heading+'</h1></div>'+(page!==0&&page!==2&&page!==5&&page!==6&&page!==7?toggle([7,30],period,'period'):'')+'</div>'+
     '<div class="route-picker">'+selector('primary',current)+button('page:7','Auto pricing','auto-launch')+(page===4&&other?selector('secondary',other,data.routes.filter(t=>t.id!==current)):'')+'</div>'+(page===0?landingLinks():'')+content+
     '<footer>Route forecasts use baseline operating economics. Departure pricing estimates appear in Pricing.</footer></main>';
  if(page===0)api.paintRoute(r.reg,root.querySelector('[data-cm-aircraft]'));
}

function icon(name){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+({overview:'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',routes:'M3 4l6-2 6 3 6-2v17l-6 2-6-3-6 2zM9 2v17M15 5v17',pricing:'M3 3h9l10 10-9 9L3 12zM8 8h.1',bookings:'M4 5h16v15H4zM8 2v6m8-6v6M4 10h16M8 14h3m2 0h3',rivals:'M2 7h20M2 17h20M6 3l-4 4 4 4m12 2 4 4-4 4',compare:'M4 20V9h4v11zm7 0V4h4v16zm7 0v-7h4v7z'}[name])+'"/></svg>'}

function activate(event) {
  const target=event.target.closest('[data-act]');
  if(!target) return;
  const [action,argument]=target.dataset.act.split(':');
  if(action.startsWith('booking-')){bookingAction(action,argument);render();return}
  if(action.startsWith('rival-')){rivalAction(action,argument);render();return}
  if(action.startsWith('commercial-')){commercialAction(action,argument);render();return}
  if(action.startsWith('revenue-')){revenueAction(action);render();return}
  if(action==='close')return api.close();
  if(action==='tool')return api.openTool(argument);
  if(action==='refresh'){refresh();factor=null;flash='';rivalQuote=null;revenueDraft=null;revenueView=null;revenueMessage='';configuredKey='';}
  if(action==='page'){rivalQuote=null;page=Number(argument);window.scrollTo(0,0)}
  if(action==='route'||action==='edit'){selectRoute(data.routes[argument].id);if(action==='edit'){page=2;window.scrollTo(0,0)}}
  if(action==='period') period=Number(argument);
  if(action==='metric') metric=argument;
  if(action==='sort') sort=argument;
  if(action==='filter') filter=argument;
  if(action==='zoom') zoom=argument==='fit'?1:Math.max(.65,Math.min(2.25,zoom*(argument==='in'?1.25:.8)));
  if(action==='fare'&&flight()) factor=argument==='base'?1:Math.max(.5,Math.min(2,Math.round(factor*(argument==='lower'?.95:1.05)*100)/100));
  if((action==='service-fare'||action==='service-clear')&&flight()){
    const outcome=api.applyServiceFare(current,flightId,flight().serviceFactor,action==='service-clear'?1:factor);
    flash=outcome.message;
    if(outcome.ok){refresh();factor=null;rivalQuote=null}
  }
  if(action==='apply'&&flight()&&!flight().closed){
    const outcome=api.apply(current,flightId,flight().factor,factor);
    flash=outcome.message;
    if(outcome.ok){refresh();factor=null;rivalQuote=null}
  }
  render();
}
document.addEventListener('submit',event=>{if(event.target.id==='strategy-form'){event.preventDefault();revenueAction('revenue-preview');render()}});
document.addEventListener('click',activate);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape') api.close();
  if(event.target.matches?.('.pin')&&[' ','Enter'].includes(event.key)){event.preventDefault();activate(event)}
});
document.addEventListener('change',event=>{
  const {id,value}=event.target;
  if(id==='cm-sort'){scoreSort=value;scorePage=0;}
  else if(id==='primary') selectRoute(data.routes.find(r=>String(r.id)===value).id);
  else if(id==='secondary') other=data.routes.find(r=>String(r.id)===value).id;
  else if(id==='flight'){flightId=value;factor=null;flash='';rivalQuote=null}
  else if(id==='fare-factor') factor=Number(value);
  else return;
  render();
  document.getElementById(id)?.focus({preventScroll:true});
});
window.addEventListener('commercial-resume',()=>{refresh();render()});
if(api){refresh();render()}
else root.innerHTML='<main><p>Open Commercial from the game menu.</p></main>';

