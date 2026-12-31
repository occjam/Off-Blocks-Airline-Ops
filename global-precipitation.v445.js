const globalPrecipitation445 = (() => {
  const layer = 'IMERG_Precipitation_Rate_30min';
  const gibs = 'https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/';
  const coverageUrl = 'https://tilecache.rainviewer.com/v2/coverage/0/256/2/';
  const frameMaxAge = 12 * 60 * 60 * 1000;
  const noaaMaxAge = 90 * 60000;
  const width = 3600, height = 1800, coverageSize = 1024;
  const worldBounds = [-180,-90,180,90];
  let frame = null, coverage = null, nextPoll = 0, pending = false, failed = false;
  let noaa = null, noaaPending = false, noaaFailed = false, noaaPoll = 0;
  let detail = null, detailPending = false, detailRequest = null, detailRetry = 0;

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d', {willReadFrequently: true});
  }

  function image(url, timeoutMs = 12000) {
    return new Promise((resolve, reject) => {
      const tile = new Image();
      const timeout = setTimeout(() => {
        reject(new Error('Weather tile timed out'));
        tile.removeAttribute('src');
      }, timeoutMs);
      tile.crossOrigin = 'anonymous';
      tile.onload = () => { clearTimeout(timeout); resolve(tile); };
      tile.onerror = () => { clearTimeout(timeout); reject(new Error('Weather tile unavailable')); };
      tile.src = url;
    });
  }

  async function latestTime() {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const url = gibs + '1.0.0/' + layer + '/default/2km/all/' + yesterday + 'T00:00:00Z.xml';
    const response = await fetch(url, {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error('Global weather timestamp unavailable');
    const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
    const times = [...xml.getElementsByTagName('Domain')].flatMap(node =>
      (node.textContent.match(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ/g) || []).map(Date.parse));
    const time = Math.max(...times);
    if (time <= Date.now() - frameMaxAge || time > Date.now()) {
      throw new Error('Global weather frame is outside the current observation window');
    }
    return time;
  }

  async function loadFrame(time) {
    const draw = surface(width, height);
    const timestamp = new Date(time).toISOString().replace('.000Z', 'Z');
    const url = gibs + layer + '/default/' + timestamp + '/2km/3/';
    // Level 3 spans 36° per tile. Render at IMERG's native 0.1° grid.
    const columns = 10, rows = 5, span = width / columns;
    const scratch = document.createElement('canvas');
    // Keep the request burst small on phones and colour each tile before resizing.
    let next = 0;
    async function paintTiles() {
      while (next < columns * rows) {
        const index = next++, row = Math.floor(index / columns), col = index % columns;
        const tile = await image(url + row + '/' + col + '.png');
        draw.drawImage(weatherPalette445.remapImage(tile, true, scratch), col * span, row * span, span, span);
      }
    }
    await Promise.all(Array.from({length: 6}, paintTiles));
    return {time, full: draw.canvas, offshore: null, globe: null};
  }

  async function loadCoverage() {
    const draw = surface(coverageSize, coverageSize);
    await Promise.all(Array.from({length: 16}, async (_, index) => {
      const x = index % 4, y = Math.floor(index / 4);
      const tile = await image(coverageUrl + x + '/' + y + '/0/0_0.png');
      draw.drawImage(tile, x * 256, y * 256, 256, 256);
    }));
    return draw.getImageData(0, 0, coverageSize, coverageSize).data;
  }

  function blendCoverage(next, mask) {
    const {width, height} = next.full;
    const [west,south,east,north] = next.bounds || worldBounds;
    const draw = surface(width, height);
    const pixels = next.full.getContext('2d').getImageData(0, 0, width, height);
    const maskColumns = Uint16Array.from({length:width}, (_, x) => {
      const longitude = west + (x + .5) * (east-west) / width;
      return Math.floor((longitude+180) * coverageSize / 360) * 4 + 3;
    });
    for (let y = 0; y < height; y++) {
      const latitude = north - (y + .5) * (north-south) / height;
      if (Math.abs(latitude) >= 85) continue;
      const mercatorY = Math.floor(coverageSize * (1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2);
      for (let x = 0; x < width; x++) {
        const alpha = (y * width + x) * 4 + 3;
        const sample = mercatorY * coverageSize * 4 + maskColumns[x];
        pixels.data[alpha] = pixels.data[alpha] * mask[sample] / 255;
      }
    }
    draw.putImageData(pixels, 0, 0);
    next.offshore = draw.canvas;
    next.globe = null;
  }

  async function updateNasa(redraw) {
    if (pending || Date.now() < nextPoll) return;
    pending = true;
    nextPoll = Date.now() + 15 * 60000;
    const mask = coverage ? Promise.resolve(coverage) : loadCoverage().then(value => coverage = value).catch(() => null);
    try {
      const time = await latestTime();
      const next = frame?.time === time ? frame : await loadFrame(time);
      coverage = await mask;
      frame = next;
      failed = false;
    } catch {
      failed = true;
      nextPoll = Date.now() + 60000;
    } finally {
      pending = false;
      redraw();
    }
  }

  function activeNasa() {
    return frame && Date.now() - frame.time < frameMaxAge ? frame : null;
  }

  function activeNoaa() {
    return noaa && Date.now() - noaa.time < noaaMaxAge ? noaa : null;
  }

  let noaaWorker, requestId = 0;
  const noaaRequests = new Map();
  function requestNoaa(time, bounds) {
    if (!noaaWorker) {
      noaaWorker = new Worker('noaa-weather.v446.js');
      noaaWorker.onmessage = ({data}) => {
        const task = noaaRequests.get(data.id);
        if (!task) return;
        clearTimeout(task.timer);
        noaaRequests.delete(data.id);
        if (data.error) task.reject(Error(data.error));
        else task.resolve(data);
      };
      noaaWorker.onerror = () => stopNoaaWorker(Error('NOAA reader failed'));
    }
    return new Promise((resolve, reject) => {
      const id = ++requestId;
      const timer = setTimeout(() => stopNoaaWorker(Error('NOAA reader timed out')), 45000);
      noaaRequests.set(id, {resolve, reject, timer});
      noaaWorker.postMessage({id, time, bounds});
    });
  }
  function stopNoaaWorker(error) {
    noaaWorker?.terminate();
    noaaWorker = null;
    for (const task of noaaRequests.values()) {
      clearTimeout(task.timer);
      task.reject(error);
    }
    noaaRequests.clear();
  }

  async function updateNoaa(redraw) {
    if (noaaPending || Date.now() < noaaPoll) return;
    noaaPending = true;
    noaaPoll = Date.now() + 120000;
    try {
      const {time, packed} = await requestNoaa(noaa?.time);
      if (packed) {
        noaa = {time, packed, bounds:worldBounds};
        detail = null;
      }
      noaaFailed = false;
    } catch {
      noaaFailed = true;
    } finally {
      noaaPending = false;
      redraw();
    }
  }

  function update(redraw) {
    updateNasa(redraw);
    updateNoaa(redraw);
  }

  function composite(source, nasa) {
    if (source.composite && source.nasaTime === nasa?.time && source.mask === coverage) {
      return source.composite;
    }
    const {width:w,height:h,data:encoded} = source.packed;
    const [west,south,east,north] = source.bounds;
    const draw = surface(w,h);
    if (nasa) {
      draw.drawImage(nasa.full, (west+180)*10, (90-north)*10, (east-west)*10, (north-south)*10, 0,0,w,h);
    }
    const pixels = draw.getImageData(0,0,w,h);
    weatherPalette445.blendRainRates(pixels.data,encoded);
    draw.putImageData(pixels,0,0);
    const blended = {full:draw.canvas,offshore:null,globe:null,bounds:source.bounds};
    if (coverage) blendCoverage(blended,coverage);
    source.nasaTime = nasa?.time;
    source.mask = coverage;
    source.composite = blended;
    return blended;
  }

  function current() {
    const nasa = activeNasa(), source = activeNoaa();
    if (source) {
      if (nasa) nasa.offshore = nasa.globe = null;
      return composite(source,nasa);
    }
    if (nasa && !nasa.offshore && coverage) blendCoverage(nasa,coverage);
    return nasa;
  }

  function forViewport(viewport, redraw) {
    const source = activeNoaa();
    if (!source || viewport.east-viewport.west>36 || viewport.north-viewport.south>36) return current();
    const includes = ([west,south,east,north]) => viewport.west>=west && viewport.east<=east &&
      viewport.south>=south && viewport.north<=north;
    if (detail?.time===source.time && includes(detail.bounds)) return composite(detail,activeNasa());
    const lon = Math.max(-160,Math.min(160,Math.round((viewport.east+viewport.west)/20)*10));
    const lat = Math.max(-70,Math.min(70,Math.round((viewport.north+viewport.south)/20)*10));
    const bounds = [lon-20,lat-20,lon+20,lat+20];
    if (includes(bounds)) {
      const key = source.time+'/'+lon+'_'+lat;
      if (detailRequest?.key!==key) detailRequest={key,since:performance.now()};
      if (!detailPending && Date.now()>=detailRetry && performance.now()-detailRequest.since>=350) {
        detailPending = true;
        requestNoaa(source.time,bounds).then(({packed})=>{
          if (noaa?.time===source.time && detailRequest?.key===key) detail={time:source.time,packed,bounds};
        }).catch(()=>{detailRetry=Date.now()+15000;}).finally(()=>{
          detailPending=false;
          redraw();
        });
      }
    }
    return current();
  }

  function globeTextures(active, viewport) {
    const [west,south,east,north] = active.bounds || worldBounds;
    const wholeWorld = viewport.east-viewport.west >= 360;
    const snap = (value, direction) => Math[direction](value/5)*5;
    const left = wholeWorld ? west : snap(viewport.west,'floor');
    const right = wholeWorld ? east : snap(viewport.east,'ceil');
    const bottom = Math.max(south,snap(viewport.south,'floor'));
    const top = Math.min(north,snap(viewport.north,'ceil'));
    const key = [left,bottom,right,top].join('/');
    if (active.globe?.key !== key) {
      const texWidth = Math.min(wholeWorld ? 1440 : 1800, Math.ceil((right-left)*active.full.width/(east-west)));
      const texHeight = Math.max(1,Math.round(texWidth*(top-bottom)/(right-left)));
      const scale = texWidth/(right-left);
      const texture = surface(texWidth,texHeight);
      const pixels = canvas => {
        texture.clearRect(0,0,texWidth,texHeight);
        for(const shift of east-west===360 ? [-360,0,360] : [0]){
          if(east+shift>left&&west+shift<right){
            texture.drawImage(canvas,(west+shift-left)*scale,(top-north)*scale,
              (east-west)*scale,(north-south)*scale);
          }
        }
        return texture.getImageData(0,0,texWidth,texHeight);
      };
      active.globe = {key,left,right,bottom,top,wholeWorld,full:pixels(active.full),
        offshore:active.offshore ? pixels(active.offshore) : null};
    }
    return active.globe;
  }

  function status() {
    const nasa=activeNasa(), source=activeNoaa();
    const labels=[];
    if (source) labels.push('NOAA · '+formatTime(source.time));
    else if (noaaFailed) labels.push('NOAA unavailable');
    if (nasa) labels.push('NASA satellite · '+formatTime(nasa.time));
    else if (!source && (failed||frame)) labels.push('NASA satellite unavailable');
    return labels.join(' · ') || 'Satellite precipitation loading';
  }

  function formatTime(time) {
    const date = new Date(time);
    const day = date.toLocaleDateString('en-GB', {day:'numeric',month:'short',timeZone:'UTC'});
    return day + ' ' + date.toISOString().slice(11, 16) + 'Z';
  }

  return {update, forViewport, status, formatTime, globeTextures};
})();
