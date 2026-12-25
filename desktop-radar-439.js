const desktopRadar439 = (() => {
  const active = () => weatherOps439.desktop.matches;
  const tiles = new Map();
  let selectedStorm = null;
  let returnView = null;
  const storms = () => evAll(now()).filter(event => event.k === 'hur' && now()<event.b);
  const fmtUtc = value => new Date(value).toISOString().slice(11,16)+' UTC';

  function mapTiles(context,W,H) {
    const scale = MS.k;
    const level = scale > 42 ? 'detail' : 'regional';
    let drawn = 0;
    const left = MS.cx-W/(2*scale), right = MS.cx+W/(2*scale);
    const bottom = MS.cy-H/(2*scale), top = MS.cy+H/(2*scale);
    for (let lon=Math.max(-108,Math.floor(left/6)*6); lon<Math.min(-48,right); lon+=6) {
      for (let lat=Math.max(0,Math.floor(bottom/6)*6); lat<Math.min(54,top); lat+=6) {
        const key = level+'-'+lon+'-'+lat;
        let image = tiles.get(key);
        if (!image) {
          image = new Image();
          image.onload = tileRedraw;
          image.src = 'radar439/sat-'+key+'.webp';
          tiles.set(key,image);
          if (tiles.size>80) tiles.delete(tiles.keys().next().value);
        }
        if (!image.naturalWidth) continue;
        const x = (lon-left)*scale, y = (top-lat-6)*scale;
        context.drawImage(image,x,y,6*scale+.25,6*scale+.25);
        drawn++;
      }
    }
    return drawn;
  }

  function stormMarkup() {
    if (!active()) return '';
    const n = now();
    return storms().map(event => {
      const {lon,lat} = weatherOps439.stormCentre(event,n);
      const [x,y,visible] = P(lon,lat);
      if (!visible || x < -80 || y < -80 || x > MS.W+80 || y > MS.H+80) return '';
      const windRadius = event.r1/111;
      const wind = '<ellipse cx="'+x+'" cy="'+y+'" rx="'+windRadius*MS.k/Math.cos(lat*RAD)+'" ry="'+windRadius*MS.k+'" class="radar439-wind"/>';
      let forecast = '';
      if (selectedStorm === event.id) {
        const points = [0,6,12,24,36,48].map((hours,index) => {
          const centre = weatherOps439.stormCentre(event,n+hours*HRMS);
          return {centre,radius:[.10,.26,.42,.64,.86,1.1][index]};
        });
        const sides = direction => points.map(({centre,radius}) => P(centre.lon-radius*.4*direction,centre.lat+radius*direction).slice(0,2).join(','));
        const line = points.map(({centre})=>P(centre.lon,centre.lat).slice(0,2).join(',')).join(' ');
        forecast = '<polygon class="radar439-cone" points="'+[...sides(1),...sides(-1).reverse()].join(' ')+'"/><polyline class="radar439-forecast" points="'+line+'"/>';
      }
      return '<g pointer-events="none">'+wind+forecast+'<circle class="radar439-storm-marker" cx="'+x+'" cy="'+y+'" r="9"/><path class="radar439-storm-eye" d="M'+(x-5)+' '+(y+3)+'q1 -9 10 -7q-1 9 -10 7Z"/><text class="radar439-storm-name" x="'+(x+13)+'" y="'+(y+4)+'">'+insEsc(event.nm)+'</text></g>';
    }).join('');
  }

  function selectStorm(id) {
    const event = storms().find(item=>item.id===id);
    if (!event) return;
    const opening = selectedStorm!==id;
    selectedStorm = opening ? id : null;
    MSEL = null;
    if (opening) {
      const centre = weatherOps439.stormCentre(event,now()+18*HRMS);
      MS.cx=centre.lon;MS.cy=centre.lat;MS.proj='flat';
      MS.k=Math.max(4, Math.min(MS.W/14,MS.H/10));
    }
    mapUpdate();
  }

  function tapStorm(x,y) {
    if (!active()) return false;
    const near = storms().find(event => {
      const centre = weatherOps439.stormCentre(event,now());
      const [sx,sy,visible] = P(centre.lon,centre.lat);
      return visible && Math.hypot(x-sx,y-sy) < 16;
    });
    if (!near) return false;
    selectStorm(near.id);
    return true;
  }

  function weatherCard() {
    if (!active()) return;
    const events = storms();
    const current = MSEL?.fl || MSEL?.rv || MSEL?.dl ? null : events.find(event=>event.id===selectedStorm);
    const buttons = events.map(event=>'<button type="button" data-wxr="storm:'+insEsc(event.id)+'" aria-pressed="'+(current===event)+'"><strong>'+insEsc(event.nm)+'</strong><small>Category '+event.sev+'</small></button>').join('');
    const track = current ? '<p>Shaded wind area · dashed forecast track<br>Forecast cone shows where the centre may travel.</p>' : '';
    radarSet('radar439-weather','<div class="radar439-storms">'+buttons+track+
      (current?'<button type="button" data-wxr="ops">Manage airport restrictions →</button>':'')+'</div>');
  }

  function selectionButtons(flight) {
    if (!active()) return null;
    const id = String(flight.lid||'').split('#')[0];
    const decision = weatherOps439.crew(id);
    return '<button type="button" data-wxr="clear" aria-label="Clear aircraft selection">Clear</button>'+
      (id?'<button type="button" data-wxr="flight:'+insEsc(id)+'">Open flight in OCC →</button>':'')+
      (decision?'<small>'+insEsc(decision.action)+(decision.deadline?' · Crew decision '+fmtUtc(decision.deadline):'')+'</small>':'');
  }

  function remember() {
    returnView = {cx:MS.cx,cy:MS.cy,k:MS.k,R:MS.R,proj:MS.proj,selected:MSEL?{...MSEL}:null,storm:selectedStorm};
  }

  function restore() {
    if (!returnView) return;
    const {selected,storm,...viewport} = returnView;
    Object.assign(MS,viewport);
    MSEL=selected;selectedStorm=storm;returnView=null;
  }

  document.addEventListener('click',event=>{
    const button = event.target.closest('#flight-radar [data-wxr]');
    if (!button || !active()) return;
    const command = button.dataset.wxr;
    if (command.startsWith('storm:')) selectStorm(command.slice(6));
    else if (command==='clear') {MSEL=null;radar.follow='';mapInfo();mapUpdate();}
    else {
      remember();
      ops.openRadarWeather(command.startsWith('flight:')?command.slice(7):null);
    }
  });
  return {active,mapTiles,weatherCard,selectionButtons,stormMarkup,tapStorm,restore};
})();
