// Provider lookup tables. NASA GIBS GPM_Precipitation_Rate.xml gives lower rate
// bounds in mm/h. RainViewer rainviewer_api_colors_table.csv gives dBZ and phase.
const nasaPrecipitationColors445 = [
  [0x00764e, 0.1], [0x00784b, 0.1059], [0x007b48, 0.1122], [0x007e45, 0.1189],
  [0x008142, 0.1259], [0x00833e, 0.1334], [0x00863a, 0.1413], [0x008936, 0.1496],
  [0x008c32, 0.1585], [0x008e2e, 0.1679], [0x009129, 0.1778], [0x009424, 0.1884],
  [0x00971f, 0.1995], [0x00991a, 0.2113], [0x009c14, 0.2239], [0x009f0f, 0.2371],
  [0x00a209, 0.2512], [0x00a503, 0.2661], [0x03a700, 0.2818], [0x09aa00, 0.2985],
  [0x10ad00, 0.3162], [0x17b000, 0.335], [0x1eb200, 0.3548], [0x26b500, 0.3758],
  [0x2db800, 0.3981], [0x35bb00, 0.4217], [0x3dbd00, 0.4467], [0x45c000, 0.4732],
  [0x4ec300, 0.5012], [0x56c600, 0.5309], [0x5fc800, 0.5623], [0x68cb00, 0.5957],
  [0x72ce00, 0.631], [0x7bd100, 0.6683], [0x85d400, 0.7079], [0x8fd600, 0.7499],
  [0x99d900, 0.7943], [0xa3dc00, 0.8414], [0xaedf00, 0.8913], [0xb8e100, 0.9441],
  [0xc3e400, 1], [0xcfe700, 1.0593], [0xdaea00, 1.122], [0xe6ec00, 1.1885],
  [0xefed00, 1.2589], [0xf2e600, 1.3335], [0xf5e000, 1.4125], [0xf7d900, 1.4962],
  [0xfad200, 1.5849], [0xfdca00, 1.6788], [0xffc201, 1.7783], [0xffb904, 1.8836],
  [0xffb006, 1.9953], [0xffa809, 2.1135], [0xffa00c, 2.2387], [0xff980f, 2.3714],
  [0xff9011, 2.5119], [0xff8814, 2.6607], [0xff8117, 2.8184], [0xff7a1a, 2.9854],
  [0xff731c, 3.1623], [0xff6c1f, 3.3497], [0xff6522, 3.5481], [0xff5f25, 3.7584],
  [0xff5927, 3.9811], [0xff532a, 4.217], [0xff4d2d, 4.4668], [0xff4730, 4.7315],
  [0xff4233, 5.0119], [0xff342c, 5.3088], [0xff2626, 5.6234], [0xff2020, 5.9566],
  [0xff1a1a, 6.3096], [0xff1313, 6.6834], [0xff0d0d, 7.0795], [0xff0707, 7.4989],
  [0xff0101, 7.9433], [0xfa0000, 8.414], [0xf30000, 8.9125], [0xed0000, 9.4406],
  [0xe70000, 10], [0xe10000, 10.5925], [0xda0000, 11.2202], [0xd40000, 11.885],
  [0xce0000, 12.5893], [0xc80000, 13.3352], [0xc20000, 14.1254], [0xbb0000, 14.9624],
  [0xb50000, 15.8489], [0xaf0000, 16.788], [0xa90000, 17.7828], [0xa20000, 18.8365],
  [0x9c0000, 19.9526], [0x960000, 21.1349], [0x900000, 22.3872], [0x8a0000, 23.7137],
  [0x830000, 25.1189], [0x7d0000, 26.6072], [0x770000, 28.1838], [0x710000, 29.8538],
  [0x6a0000, 31.6228], [0x640000, 33.4966], [0x5e0000, 35.4813], [0x580000, 37.5837],
  [0x520000, 39.8107], [0x4b0000, 42.1697], [0x450000, 44.6684], [0x3f0000, 47.3151],
  [0x390000, 50.1187], [0x330000, 53.0884], [0xb1faee, 0.1], [0xaefaef, 0.1059],
  [0xaaf9ef, 0.1122], [0xa7f8f0, 0.1189], [0xa4f8f1, 0.1259], [0xa1f7f2, 0.1334],
  [0x9ef6f3, 0.1413], [0x9bf5f4, 0.1496], [0x98f4f4, 0.1585], [0x95f1f3, 0.1679],
  [0x92eef2, 0.1778], [0x8febf1, 0.1884], [0x8ce7f0, 0.1995], [0x89e4ef, 0.2113],
  [0x86e0ee, 0.2239], [0x84dded, 0.2371], [0x81d9ec, 0.2512], [0x7ed5ea, 0.2661],
  [0x7cd1e9, 0.2818], [0x79cde8, 0.2985], [0x76c9e6, 0.3162], [0x74c5e5, 0.335],
  [0x71c1e4, 0.3548], [0x6fbde2, 0.3758], [0x6db8e1, 0.3981], [0x6ab4df, 0.4217],
  [0x68b0dd, 0.4467], [0x66abdc, 0.4732], [0x63a7da, 0.5012], [0x61a2d8, 0.5309],
  [0x5f9ed7, 0.5623], [0x5d99d5, 0.5957], [0x5b95d3, 0.631], [0x5990d1, 0.6683],
  [0x578ccf, 0.7079], [0x5587cd, 0.7499], [0x5383cb, 0.7943], [0x517ec9, 0.8414],
  [0x4f7ac7, 0.8913], [0x4d75c5, 0.9441], [0x4f73c4, 1], [0x4d70c5, 1.0593],
  [0x4c6dc6, 1.122], [0x4b6ac7, 1.1885], [0x4a66c9, 1.2589], [0x4963ca, 1.3335],
  [0x485fcb, 1.4125], [0x465ccc, 1.4962], [0x4558cd, 1.5849], [0x4454ce, 1.6788],
  [0x4350d0, 1.7783], [0x424cd1, 1.8836], [0x4048d2, 1.9953], [0x3f44d3, 2.1135],
  [0x3e40d4, 2.2387], [0x3f3dd5, 2.3714], [0x413cd7, 2.5119], [0x433bd8, 2.6607],
  [0x4539d9, 2.8184], [0x4838da, 2.9854], [0x4a37db, 3.1623], [0x4d36dc, 3.3497],
  [0x5035de, 3.5481], [0x5334df, 3.7584], [0x5632e0, 3.9811], [0x5931e1, 4.217],
  [0x5c30e2, 4.4668], [0x5f2fe4, 4.7315], [0x632ee5, 5.0119], [0x662de6, 5.3088],
  [0x6a2be7, 5.6234], [0x6a25e8, 5.9566], [0x6a1fe8, 6.3096], [0x6b19e9, 6.6834],
  [0x6d14e9, 7.0795], [0x6f12e5, 7.4989], [0x7010e1, 7.9433], [0x720fdd, 8.414],
  [0x740dd9, 8.9125], [0x750cd5, 9.4406], [0x770bd1, 10], [0x780acc, 10.5925],
  [0x790ac7, 11.2202], [0x7a0ac1, 11.885], [0x7a09bc, 12.5893], [0x7b09b7, 13.3352],
  [0x7b09b2, 14.1254], [0x7b09ac, 14.9624], [0x7a08a7, 15.8489], [0x7a08a2, 16.788],
  [0x79089d, 17.7828], [0x780898, 18.8365], [0x770792, 19.9526], [0x76078d, 21.1349],
  [0x740788, 22.3872], [0x720683, 23.7137], [0x70067d, 25.1189], [0x6e0678, 26.6072],
  [0x6c0673, 28.1838], [0x69056e, 29.8538], [0x660569, 31.6228], [0x630563, 33.4966],
  [0x5e045d, 35.4813], [0x590456, 37.5837], [0x54044f, 39.8107], [0x4f0448, 42.1697],
  [0x490342, 44.6684], [0x44033c, 47.3151], [0x3f0336, 50.1187], [0x3a0330, 53.0884]
];
const radarRainColors445 = [
  [0x63615914, -10], [0x66635a19, -9], [0x69665c1e, -8], [0x6c685d24, -7], [0x6f6b5f29, -6],
  [0x726e612e, -5], [0x75706234, -4], [0x78736439, -3], [0x7c75653e, -2], [0x7f786744, -1],
  [0x827b6949, 0], [0x857d6a4e, 1], [0x88806c54, 2], [0x8b826d59, 3], [0x8e856f5e, 4],
  [0x92887164, 5], [0x9e93756e, 6], [0xaa9e7978, 7], [0xb6a97e82, 8], [0xc2b4828c, 9],
  [0xcec08796, 10], [0xd2c48ba0, 11], [0xd6c88faa, 12], [0xdacc93b4, 13], [0xded097be, 14],
  [0x88ddeeff, 15], [0x6cd1ebff, 16], [0x51c5e8ff, 17], [0x36bae5ff, 18], [0x1baee2ff, 19],
  [0x00a3e0ff, 20], [0x009ad5ff, 21], [0x0091caff, 22], [0x0088bfff, 23], [0x007fb4ff, 24],
  [0x0077aaff, 25], [0x0070a3ff, 26], [0x00699cff, 27], [0x006295ff, 28], [0x005b8eff, 29],
  [0x005588ff, 30], [0x005180ff, 31], [0x004e78ff, 32], [0x004a70ff, 33], [0x004768ff, 34],
  [0xffee00ff, 35], [0xffe000ff, 36], [0xffd200ff, 37], [0xffc500ff, 38], [0xffb700ff, 39],
  [0xffaa00ff, 40], [0xff9f00ff, 41], [0xff9500ff, 42], [0xff8b00ff, 43], [0xff8100ff, 44],
  [0xff4400ff, 45], [0xf23600ff, 46], [0xe62800ff, 47], [0xd91b00ff, 48], [0xcd0d00ff, 49],
  [0xc10000ff, 50], [0xa80000ff, 51], [0x8f0000ff, 52], [0x760000ff, 53], [0x5d0000ff, 54],
  [0xffaaffff, 55], [0xff9fffff, 56], [0xff95ffff, 57], [0xff8bffff, 58], [0xff81ffff, 59],
  [0xff77ffff, 60], [0xff6cffff, 61], [0xff62ffff, 62], [0xff58ffff, 63], [0xff4effff, 64],
  [0xffffffff, 65], [0xffffffff, 66], [0xffffffff, 67], [0xffffffff, 68], [0xffffffff, 69],
  [0xffffffff, 70], [0xffffffff, 71], [0xffffffff, 72], [0xffffffff, 73], [0xffffffff, 74],
  [0x00ff00ff, 75], [0x00ff00ff, 76], [0x00ff00ff, 77], [0x00ff00ff, 78], [0x00ff00ff, 79],
  [0x00ff00ff, 80], [0x00ff00ff, 81], [0x00ff00ff, 82], [0x00ff00ff, 83], [0x00ff00ff, 84],
  [0x00ff00ff, 85], [0x00ff00ff, 86], [0x00ff00ff, 87], [0x00ff00ff, 88], [0x00ff00ff, 89],
  [0x00ff00ff, 90], [0x00ff00ff, 91], [0x00ff00ff, 92], [0x00ff00ff, 93], [0x00ff00ff, 94],
  [0x00ff00ff, 95]
];
const radarSnowColors445 = [
  [0xceffff0c, -9], [0xcdffff19, -8], [0xccffff26, -7], [0xcbffff33, -6], [0xcbffff3f, -5],
  [0xcaffff4c, -4], [0xc9ffff59, -3], [0xc8ffff66, -2], [0xc7ffff72, -1], [0xc7ffff7f, 0],
  [0xc6ffff8c, 1], [0xc5ffff99, 2], [0xc4ffffa5, 3], [0xc3ffffb2, 4], [0xc3ffffbf, 5],
  [0xc2ffffcc, 6], [0xc1ffffd8, 7], [0xc0ffffe5, 8], [0xbffffff2, 9], [0xbfffffff, 10],
  [0xb8f8ffff, 11], [0xb2f2ffff, 12], [0xabebffff, 13], [0xa5e5ffff, 14], [0x9fdfffff, 15],
  [0x98d8ffff, 16], [0x92d2ffff, 17], [0x8bcbffff, 18], [0x85c5ffff, 19], [0x7fbfffff, 20],
  [0x78b8ffff, 21], [0x72b2ffff, 22], [0x6babffff, 23], [0x65a5ffff, 24], [0x5f9fffff, 25],
  [0x5b9bffff, 26], [0x5898ffff, 27], [0x5595ffff, 28], [0x5292ffff, 29], [0x4f8fffff, 30],
  [0x4b8bffff, 31], [0x4888ffff, 32], [0x4585ffff, 33], [0x4282ffff, 34], [0x3f7fffff, 35],
  [0x3b7bffff, 36], [0x3878ffff, 37], [0x3575ffff, 38], [0x3272ffff, 39], [0x2f6fffff, 40],
  [0x2b6bffff, 41], [0x2868ffff, 42], [0x2565ffff, 43], [0x2262ffff, 44], [0x1f5fffff, 45],
  [0x1b5bffff, 46], [0x1858ffff, 47], [0x1555ffff, 48], [0x1252ffff, 49], [0x0f4fffff, 50],
  [0x0c4bffff, 51], [0x0948ffff, 52], [0x0645ffff, 53], [0x0242ffff, 54], [0x003fffff, 55],
  [0x003bffff, 56], [0x0038ffff, 57], [0x0035ffff, 58], [0x0032ffff, 59], [0x002fffff, 60],
  [0x002bffff, 61], [0x0028ffff, 62], [0x0025ffff, 63], [0x0022ffff, 64], [0x001fffff, 65],
  [0x001bffff, 66], [0x0018ffff, 67], [0x0015ffff, 68], [0x0012ffff, 69], [0x000fffff, 70],
  [0x000cffff, 71], [0x0009ffff, 72], [0x0006ffff, 73], [0x0002ffff, 74], [0x0000ffff, 75],
  [0x0000ffff, 76], [0x0000ffff, 77], [0x0000ffff, 78], [0x0000ffff, 79], [0x0000ffff, 80],
  [0x0000ffff, 81], [0x0000ffff, 82], [0x0000ffff, 83], [0x0000ffff, 84], [0x0000ffff, 85],
  [0x0000ffff, 86], [0x0000ffff, 87], [0x0000ffff, 88], [0x0000ffff, 89], [0x0000ffff, 90],
  [0x0000ffff, 91], [0x0000ffff, 92], [0x0000ffff, 93], [0x0000ffff, 94], [0x0000ffff, 95]
];

const weatherPalette445 = (() => {
  // Match the approved mockup. The sources have separate intensity stops
  // because IMERG supplies rain rate and RainViewer supplies reflectivity.
  const rain = [
    [18,104,40], [22,143,48], [24,185,57], [78,207,46],
    [164,217,35], [240,223,43], [251,149,29], [237,52,37]
  ];
  const snow = [
    [18,77,158], [23,98,194], [30,136,231],
    [37,166,250], [53,192,255], [84,217,255]
  ];
  const satelliteStops = [.22,.55,1.3,3.2,5,7,15,26];
  const rainStops = [8,16,26,34,42,46,50,54];
  const snowStops = [2,10,18,26,35,45];
  const rgbOf = hex => [hex >>> 16, (hex >>> 8) & 255, hex & 255];

  function color(value, stops, palette) {
    const right = stops.findIndex(stop => stop >= value);
    if (right <= 0) return right === 0 ? palette[0] : palette.at(-1);
    const left = right - 1, weight = (value - stops[left]) / (stops[right] - stops[left]);
    return palette[left].map((channel, i) => Math.round(channel + (palette[right][i] - channel) * weight));
  }

  const satellite = new Map(nasaPrecipitationColors445.map(([rgb, rate]) => [
    rgb, {rgb:rgbOf(rgb), paint:color(rate, satelliteStops, rain), strength:Math.min(1, Math.max(0, (rate - .12) / .10))}
  ]));
  const radarByAlpha = new Map(), radar = new Map();
  for (const [table, stops, palette] of [[radarRainColors445, rainStops, rain], [radarSnowColors445, snowStops, snow]]) {
    for (const [rgba, dbz] of table) {
      const alpha = rgba & 255, rgb = rgbOf(rgba >>> 8);
      const entry = {rgb, paint:color(dbz, stops, palette), strength:1};
      radar.set(rgba, entry);
      if (!radarByAlpha.has(alpha)) radarByAlpha.set(alpha, []);
      radarByAlpha.get(alpha).push(entry);
    }
  }

  function nearest(r,g,b,alpha,entries) {
    // Canvas can lose a little RGB precision when reading translucent pixels.
    const tolerance = 3 + 2 * (255 / alpha) ** 2;
    let best = null, distance = tolerance;
    for (const entry of entries) {
      const [red,green,blue] = entry.rgb;
      const error = (r-red)**2 + (g-green)**2 + (b-blue)**2;
      if (error < distance) { best = entry; distance = error; }
    }
    return best;
  }

  function remap(data, isSatellite) {
    const fuzzy = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i+3];
      if (!alpha) continue;
      const r = data[i], g = data[i+1], b = data[i+2], rgb = (r << 16) | (g << 8) | b;
      const rgba = ((rgb << 8) | alpha) >>> 0;
      let entry = isSatellite ? satellite.get(rgb) : radar.get(rgba);
      if (!entry) {
        if (!fuzzy.has(rgba)) {
          fuzzy.set(rgba, nearest(r,g,b,alpha,isSatellite ? satellite.values() : radarByAlpha.get(alpha) || []));
        }
        entry = fuzzy.get(rgba);
      }
      if (!entry) continue;
      data.set(entry.paint, i);
      data[i+3] = alpha * entry.strength;
    }
  }

  function remapImage(image, isSatellite, canvas = document.createElement('canvas')) {
    const width = image.naturalWidth, height = image.naturalHeight;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const context = canvas.getContext('2d', {willReadFrequently:true});
    context.clearRect(0, 0, width, height);
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, width, height);
    remap(pixels.data, isSatellite);
    context.putImageData(pixels, 0, 0);
    return canvas;
  }

  const rainRates = Array.from({length:256}, (_, i) => {
    const rate = i === 255 ? 26 : i / 10;
    return [...color(rate, satelliteStops, rain), Math.round(235 * Math.min(1, Math.max(0, (rate-.12)/.1)))];
  });

  function blendRainRates(base, encoded) {
    for (let i = 0; i < base.length; i += 4) {
      const weight = encoded[i+1] / 255;
      if (!weight) continue;
      const rain = rainRates[encoded[i]];
      const localAlpha = rain[3] * weight, baseAlpha = base[i+3] * (1-weight);
      const alpha = localAlpha + baseAlpha;
      if (alpha) {
        for (let channel = 0; channel < 3; channel++) {
          base[i+channel] = (rain[channel]*localAlpha + base[i+channel]*baseAlpha) / alpha;
        }
      }
      base[i+3] = alpha;
    }
  }

  return {remap, remapImage, blendRainRates};
})();
