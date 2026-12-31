const radarImagery445 = (() => {
  const regional = [
    {file:'imagery-caribbean.webp',bounds:[-86,18,-73,30]},
    {file:'imagery-europe.webp',bounds:[7,31,22,44]},
    {file:'imagery-pacific.webp',bounds:[-163,15,-150,26]},
  ];
  const world = [-180,-90,180,90];
  const tiles = new Map();
  let revision = 0, cached = null;

  function request(file) {
    const existing = tiles.get(file);
    if (existing) {
      tiles.delete(file);
      tiles.set(file,existing);
      return existing;
    }
    const image = new Image();
    image.onload = () => {revision++;tileRedraw();};
    image.src = 'radar439/'+file;
    tiles.set(file,image);
    if (tiles.size>52) tiles.delete(tiles.keys().next().value);
    return image;
  }

  function paint(context, image, source, view, width, height) {
    const [west,south,east,north] = source;
    const [left,bottom,right,top] = view;
    const x0 = Math.max(west,left), x1 = Math.min(east,right);
    const y0 = Math.min(north,top), y1 = Math.max(south,bottom);
    if (x1<=x0 || y0<=y1 || !image.naturalWidth) return;
    const sx = image.naturalWidth/(east-west), sy = image.naturalHeight/(north-south);
    const dx = width/(right-left), dy = height/(top-bottom);
    context.drawImage(image,(x0-west)*sx,(north-y0)*sy,(x1-x0)*sx,(y0-y1)*sy,
      (x0-left)*dx,(top-y0)*dy,(x1-x0)*dx,(y0-y1)*dy);
  }

  function draw(context, view, width, height, scale, wrapped = false) {
    if (!IMG.sat?.ok) return;
    const [left,bottom,right,top] = view;
    const shifts = wrapped ? [-360,0,360] : [0];
    for (const shift of shifts) {
      paint(context,IMG.sat.im,[world[0]+shift,world[1],world[2]+shift,world[3]],view,width,height);
    }
    // All imagery is from the same July Blue Marble composite.
    if (scale<16 || right-left>85 || top-bottom>65) return;
    for (const shift of shifts) {
      for (let lon=Math.max(-108,Math.floor((left-shift)/6)*6);lon<Math.min(-48,right-shift);lon+=6) {
        for (let lat=Math.max(0,Math.floor(bottom/6)*6);lat<Math.min(54,top);lat+=6) {
          paint(context,request('sat-detail-'+lon+'-'+lat+'.webp'),[lon+shift,lat,lon+6+shift,lat+6],view,width,height);
        }
      }
      for (const {file,bounds:[west,south,east,north]} of regional) {
        if (west+shift>=right || east+shift<=left || south>=top || north<=bottom) continue;
        paint(context,request(file),[west+shift,south,east+shift,north],view,width,height);
      }
    }
  }

  function globeTexture(viewport, scale, pixelRatio) {
    if (!IMG.sat?.ok) return null;
    const wraps = viewport.east-viewport.west>=360;
    const step = Math.max(.25, Math.min(5,(viewport.east-viewport.west)/8));
    const snap = (value,method) => Math[method](value/step)*step;
    const west = wraps ? -180 : snap(viewport.west,'floor');
    const east = wraps ? 180 : snap(viewport.east,'ceil');
    const north = Math.min(90,snap(viewport.north,'ceil')), south = Math.max(-90,snap(viewport.south,'floor'));
    const density = Math.min(240,Math.max(4,2**Math.ceil(Math.log2(scale * pixelRatio))));
    const resolution = Math.min(density, 2048/Math.max(east-west,north-south));
    const width = Math.max(2,Math.round((east-west)*resolution)), height = Math.max(2,Math.round((north-south)*resolution));
    const key = [west,south,east,north,width,height,scale>=16,revision].join('/');
    if (cached?.key !== key) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d',{willReadFrequently:true});
      context.imageSmoothingQuality = 'high';
      draw(context,[west,south,east,north],width,height,scale,true);
      cached = {key,west,south,east,north,wraps,width,height,data:context.getImageData(0,0,width,height).data};
    }
    return cached;
  }

  return {draw,globeTexture};
})();
