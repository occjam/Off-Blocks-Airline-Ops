importScripts('vendor/h5wasm/h5wasm.js');

const archive = 'https://noaa-enterprise-rainrate-pds.s3.amazonaws.com/';
const frameAge = 90 * 60000;
const world = [-180, -90, 180, 90];
let active;
let jobs = Promise.resolve();

async function listFrames(at) {
  const folder = new Date(at).toISOString().slice(0, 13).replace(/[-T]/g, '/');
  const prefix = 'BLEND/RainRate-Blend-INST/' + folder + '/RRQPE-INST-GLB-5_';
  const response = await fetch(archive + '?list-type=2&prefix=' + encodeURIComponent(prefix), {
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw Error('NOAA frame listing unavailable');
  return [...(await response.text()).matchAll(/<Key>(BLEND\/RainRate-Blend-INST\/\d{4}\/\d{2}\/\d{2}\/\d{2}\/RRQPE-INST-GLB-5_v\d+r\d+_blend_s(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})\d{3}_e\d+_c\d+\.nc)<\/Key>/g)]
    .map(([, key, year, month, day, hour, minute]) => ({
      key, time: Date.parse(year + '-' + month + '-' + day + 'T' + hour + ':' + minute + ':00Z')
    }));
}

function raster(file, bounds, width, height) {
  const [west, south, east, north] = bounds;
  const step = (east - west) / width;
  const stride = Math.round(step * 50);
  const data = new Uint8ClampedArray(width * height * 4);
  const firstRow = Math.max(0, Math.ceil((north - 70) / step - .5));
  const endRow = Math.min(height, Math.floor((north + 60) / step + .5));
  if (endRow <= firstRow) return {width, height, data};

  const latitude = north - (endRow - .5) * step;
  const rowStart = Math.max(0, Math.round((latitude + 60) * 50 - .001));
  const colStart = Math.round((west + 180 + step / 2) * 50 - .001);
  const ranges = [
    [rowStart, Math.min(6501, rowStart + (endRow - firstRow) * stride), stride],
    [colStart, Math.min(18000, colStart + width * stride), stride]
  ];
  const rain = file.get('RRQPE').slice(ranges);
  const flags = file.get('DQF').slice(ranges);
  if (rain.length !== width * (endRow - firstRow) || rain.length !== flags.length) {
    throw Error('Unexpected NOAA raster dimensions');
  }
  for (let y = firstRow; y < endRow; y++) {
    const row = (endRow - 1 - y) * width;
    for (let x = 0; x < width; x++) {
      const pixel = (y * width + x) * 4;
      const index = row + x;
      if (flags[index] !== 0 || rain[index] < 0) continue;
      data[pixel] = rain[index];
      data[pixel + 1] = 255;
    }
  }
  featherCoverage(data, width, height, Math.round(.25 / step));
  return {width, height, data};
}

function featherCoverage(data, width, height, radius) {
  const span = radius * 2 + 1;
  const horizontal = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let x = 0; x < radius; x++) sum += data[(row + x) * 4 + 1];
    for (let x = 0; x < width; x++) {
      if (x + radius < width) sum += data[(row+x+radius) * 4 + 1];
      if (x > radius) sum -= data[(row+x-radius-1) * 4 + 1];
      horizontal[row + x] = sum / (Math.min(width - 1, x + radius) - Math.max(0, x - radius) + 1);
    }
  }
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let y = 0; y < radius; y++) sum += horizontal[y * width + x];
    for (let y = 0; y < height; y++) {
      if (y + radius < height) sum += horizontal[(y+radius) * width + x];
      if (y > radius) sum -= horizontal[(y-radius-1) * width + x];
      const flag = (y * width + x) * 4 + 1;
      if (data[flag]) data[flag] = sum / (y >= radius && y < height-radius ? span
        : Math.min(height - 1, y + radius) - Math.max(0, y - radius) + 1);
    }
  }
}

async function refresh(knownTime) {
  const now = Date.now();
  const listing = await Promise.allSettled([listFrames(now), listFrames(now - 3600000)]);
  const newest = listing.flatMap(result => result.status === 'fulfilled' ? result.value : [])
    .filter(frame => frame.time <= now && now - frame.time < frameAge)
    .sort((a, b) => b.time - a.time)[0];
  if (!newest) throw Error('No current NOAA frame');

  if (active?.time === newest.time) {
    return knownTime === newest.time ? {time: newest.time}
      : {time: newest.time, packed: raster(active.file, world, 3600, 1800)};
  }
  const response = await fetch(archive + newest.key, {signal: AbortSignal.timeout(18000)});
  if (!response.ok) throw Error('NOAA frame unavailable');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const {FS} = await h5wasm.ready;
  const filename = '/' + newest.time + '.nc';
  FS.writeFile(filename, bytes);
  let file, packed;
  try {
    file = new h5wasm.File(filename, 'r');
    packed = raster(file, world, 3600, 1800);
  } catch (error) {
    file?.close();
    FS.unlink(filename);
    throw error;
  }
  if (active) {
    active.file.close();
    FS.unlink(active.filename);
  }
  active = {...newest, file, filename};
  return {time: newest.time, packed};
}

self.onmessage = ({data: {id, time, bounds}}) => {
  jobs = jobs.then(async () => {
    try {
      if (bounds && active?.time !== time) throw Error('NOAA frame changed');
      const result = bounds ? {time, packed: raster(active.file, bounds, 2000, 2000)}
        : await refresh(time);
      self.postMessage({id, ...result}, result.packed ? [result.packed.data.buffer] : []);
    } catch (error) {
      self.postMessage({id, error: error.message});
    }
  });
};
