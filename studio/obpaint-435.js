/* Off Blocks livery shop (ATR 72 and jets). Loaded after the game script; uses S, TY, money, toast, log, save, render. */
(()=>{'use strict';
const BASE='studio/';
const host=document.createElement('div');host.id='obp';document.body.appendChild(host);
const root=host.attachShadow({mode:'open'});let ready=false;
root.innerHTML="<style>\n:host{all:initial}#wrap{position:fixed;inset:0;z-index:900;overflow:auto;background:var(--bg,#0a1016);color:var(--tx,#d9e3ec);font:15px system-ui,sans-serif;display:none}\nmain{max-width:1100px;margin:auto;padding:0 12px 24px}\nh1{font-size:18px;margin:0;padding:12px 0 8px;display:flex;justify-content:space-between;align-items:center;gap:8px}\n#stage{position:sticky;top:0;background:var(--bg,#0a1016);z-index:2;padding-bottom:4px}\ncanvas.v{width:100%;display:block;border-radius:10px;margin-bottom:6px;background:#222a36}\n@media (min-width:900px){#stage{position:static}}\n@media (max-height:560px){#stage{position:static}}\nnav{display:flex;gap:6px;overflow-x:auto;margin:6px 0 10px}\nbutton{background:var(--panel,#111a23);color:var(--tx,#d9e3ec);border:1px solid var(--line,#223140);border-radius:8px;padding:8px 12px;font:inherit;white-space:nowrap}\nbutton[aria-pressed=true]{border-color:var(--teal,#2dd4bf);background:rgba(45,212,191,.18)}\n.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}\n.grid button{padding:6px 4px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;white-space:normal}\n.grid canvas{max-width:100%;border-radius:4px}\n.row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}\nlabel{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mut,#7d91a4)}\ninput[type=text],select{background:var(--panel,#111a23);color:var(--tx,#d9e3ec);border:1px solid var(--line,#223140);border-radius:8px;padding:8px;font:inherit}\ninput[type=color]{width:72px;height:40px;border:0;background:none;padding:0}\n.sw{display:flex;gap:2px}.sw i{width:24px;height:24px;border-radius:4px;display:block}\nsection[hidden]{display:none}\n#ownbox{background:var(--panel,#111a23);border:1px solid var(--line,#223140);border-radius:12px;padding:10px;margin-bottom:10px;max-width:520px}#ownimg{display:block;width:100%;min-height:60px}#own{width:100%;margin-top:6px;border-color:var(--teal,#2dd4bf);font-weight:700}#own:disabled{opacity:.45}\n.price{font-size:11px;font-weight:700;color:var(--amber,#fbbf24)}.price.ok{color:var(--teal,#2dd4bf)}\n#acs{display:flex;gap:6px;overflow-x:auto;margin:0 0 8px}#acs button{font-size:13px}\n#buybar{position:sticky;bottom:0;background:var(--bg,#0a1016);padding:8px 0;z-index:3}\n#buy{width:100%;height:48px;font-weight:700;background:var(--teal,#2dd4bf);color:#06201c;border:0}#buy:disabled{opacity:.45}\n.note{font-size:12px;color:var(--mut,#7d91a4);margin:4px 0}</style><div id=\"wrap\"><main>\n<h1><button id=\"back\">&#8249; Back</button><span>Livery shop <small id=\"mdl\" style=\"color:var(--mut,#7d91a4);font-weight:400\">ATR 72</small></span><button id=\"rand\">Surprise me</button></h1>\n<div class=\"note\" id=\"wallet\"></div><div id=\"acs\"></div><div id=\"ownbox\"><b>Your airline livery</b><img id=\"ownimg\" alt=\"Your airline livery\"><button id=\"own\"></button></div><div class=\"note\"><b>Or a new design</b></div><div id=\"stage\"><canvas class=\"v\" id=\"hero\" width=\"1600\" height=\"800\"></canvas>\n<canvas class=\"v\" id=\"side\" width=\"1600\" height=\"520\"></canvas></div>\n<p id=\"msg\">Loading\u2026</p>\n<nav id=\"tabs\"></nav><section data-t=\"Looks\"><div class=\"grid\" id=\"presets\"></div></section>\n<section data-t=\"Scheme\"><div class=\"grid\" id=\"schemes\"></div></section>\n<section data-t=\"Colours\"><div class=\"row\">\n<label>Main<input type=\"color\" id=\"c1\"></label><label>Second<input type=\"color\" id=\"c2\"></label><label>Accent<input type=\"color\" id=\"c3\"></label></div>\n<div class=\"grid\" id=\"palettes\"></div></section>\n<section data-t=\"Tail\"><div class=\"row\"><label>Mark size<input type=\"range\" id=\"size\" min=\"0.6\" max=\"1.4\" step=\"0.05\"></label></div><div class=\"grid\" id=\"marks\"></div></section>\n<section data-t=\"Name\"><div class=\"row\">\n<div class=\"note\" id=\"nm\"></div></div><div class=\"row\">\n<label>Font<select id=\"font\"></select></label>\n<label>Position<select id=\"pos\"><option value=\"front\">Front</option><option value=\"big\">Large, along the side</option></select></label>\n<label>Name colour<select id=\"ncol\"><option value=\"auto\">Automatic</option><option value=\"w\">White</option><option value=\"c1\">Main</option><option value=\"c2\">Second</option><option value=\"c3\">Accent</option></select></label></div></section>\n<section data-t=\"Details\"><div class=\"row\" id=\"details\"></div></section>\n<div id=\"buybar\"><button id=\"buy\"></button><div class=\"note\" id=\"bnote\"></div></div></main>\n</div>";
for(const t of['click','input','change'])host.addEventListener(t,e=>e.stopPropagation());

const $=i=>root.getElementById(i);
const WHITE='#eef0f2';
const rgbv=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const mix=(a,b,k)=>{const A=rgbv(a),B=rgbv(b);return'#'+A.map((v,i)=>Math.round(v*(1-k)+B[i]*k).toString(16).padStart(2,'0')).join('')};
const lum=h=>{const[r,g,b]=rgbv(h);return(.299*r+.587*g+.114*b)/255};
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const at=document.createElement('canvas');at.width=4096;at.height=1300;const g=at.getContext('2d',{willReadFrequently:true});
let st,detail,cm;
const JM={"A19N":{"dir":"m/A19N/","name":"Airbus A319neo","jet":1,"reg":[0.708,0.506],"pos":null,"k":1,"sx":1.086,"u0":0.44776119402985076,"fin":[[982,72],[972,121],[917,336],[862,552],[807,758],[120,758],[728,121],[796,72]],"cut":[1196,466],"box":[22.8,7,979,0]},"A20N":{"dir":"m/A20N/","name":"Airbus A320neo","jet":1,"reg":[0.73,0.49],"pos":null,"k":1,"sx":0.978,"u0":0.44776119402985076,"fin":[[982,72],[972,121],[917,336],[862,552],[807,758],[120,758],[728,121],[796,72]],"cut":[1326,466],"box":[23.1,25.4,978.6,0]},"A21L":{"dir":"m/A21L/","name":"Airbus A321LR","jet":1,"reg":[0.764,0.499],"pos":null,"k":1,"sx":0.826,"u0":0.44776119402985076,"fin":[[982,72],[972,121],[917,336],[862,552],[807,758],[120,758],[728,121],[796,72]],"cut":[1514,452],"box":[23.5,49.1,978.2,0]},"A21N":{"dir":"m/A21N/","name":"Airbus A321neo","jet":1,"reg":[0.764,0.499],"pos":null,"k":1,"sx":0.826,"u0":0.44776119402985076,"fin":[[982,72],[972,121],[917,336],[862,552],[807,758],[120,758],[728,121],[796,72]],"cut":[1514,452],"box":[23.5,49.1,978.2,0]},"A21X":{"dir":"m/A21X/","name":"Airbus A321XLR","jet":1,"reg":[0.764,0.499],"pos":null,"k":1,"sx":0.826,"u0":0.44776119402985076,"fin":[[982,72],[972,121],[917,336],[862,552],[807,758],[120,758],[728,121],[796,72]],"cut":[1514,452],"box":[23.5,49.1,978.2,0]},"A318":{"dir":"m/A318/","name":"Airbus A318","jet":1,"reg":[0.689,0.508],"pos":null,"k":1,"sx":1.168,"u0":0.44776119402985076,"fin":[[982,72],[972,115],[902,381],[848,574],[794,758],[120,758],[783,115],[849,72]],"cut":[1050,466],"box":[43.5,-9.1,958.4,0]},"A319":{"dir":"m/A319/","name":"Airbus A319","jet":1,"reg":[0.708,0.506],"pos":null,"k":1,"sx":1.086,"u0":0.44776119402985076,"fin":[[982,72],[972,121],[917,336],[862,552],[807,758],[120,758],[728,121],[796,72]],"cut":[1196,465],"box":[22.8,8,979,0]},"A320":{"dir":"m/A320/","name":"Airbus A320","jet":1,"reg":[0.732,0.502],"pos":null,"k":1,"sx":0.978,"u0":0.44776119402985076,"fin":[[982,72],[972,121],[917,336],[862,552],[807,758],[120,758],[728,121],[796,72]],"cut":[1326,464],"box":[23.1,25.4,978.6,0]},"A321":{"dir":"m/A321/","name":"Airbus A321","jet":1,"reg":[0.764,0.484],"pos":null,"k":1,"sx":0.826,"u0":0.44776119402985076,"fin":[[982,72],[972,121],[917,336],[862,552],[807,758],[120,758],[728,121],[796,72]],"cut":[1514,450],"box":[23.5,50.1,978.2,0]},"B37M":{"dir":"m/B37M/","name":"Boeing 737 MAX 7","jet":1,"reg":[0.733,0.507],"pos":null,"k":1,"sx":0.989,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,725],[733,105],[783,72]],"cut":[1245,487],"box":[22.9,6,978.8,0]},"B38M":{"dir":"m/B38M/","name":"Boeing 737 MAX 8","jet":1,"reg":[0.753,0.499],"pos":null,"k":1,"sx":0.891,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,725],[733,105],[783,72]],"cut":[1380,487],"box":[23.2,23.2,978.5,0]},"B39M":{"dir":"m/B39M/","name":"Boeing 737 MAX 9","jet":1,"reg":[0.766,0.487],"pos":null,"k":1,"sx":0.835,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,725],[733,105],[783,72]],"cut":[1472,487],"box":[22.4,33.5,978.2,0]},"B3XM":{"dir":"m/B3XM/","name":"Boeing 737 MAX 10","jet":1,"reg":[0.772,0.482],"pos":null,"k":1,"sx":0.803,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,725],[733,105],[783,72]],"cut":[1514,482],"box":[23.5,39.1,978.2,0]},"B736":{"dir":"m/B736/","name":"Boeing 737-600","jet":1,"reg":[0.701,0.517],"pos":null,"k":1,"sx":1.127,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,726],[733,105],[783,72]],"cut":[1076,484],"box":[52.7,-8,948.2,0]},"B737":{"dir":"m/B737/","name":"Boeing 737-700","jet":1,"reg":[0.72,0.514],"pos":null,"k":1,"sx":1.046,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,726],[733,105],[783,72]],"cut":[1158,484],"box":[22.7,-6.8,979.1,0]},"B738":{"dir":"m/B738/","name":"Boeing 737-800","jet":1,"reg":[0.756,0.494],"pos":null,"k":1,"sx":0.891,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,726],[733,105],[783,72]],"cut":[1358,484],"box":[23.2,21.9,978.5,0]},"B739":{"dir":"m/B739/","name":"Boeing 737-900ER","jet":1,"reg":[0.766,0.482],"pos":null,"k":1,"sx":0.835,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,726],[733,105],[783,72]],"cut":[1448,484],"box":[23.4,32.2,978.3,0]},"B73J":{"dir":"m/B73J/","name":"Boeing 737-900","jet":1,"reg":[0.766,0.482],"pos":null,"k":1,"sx":0.835,"u0":0.44776119402985076,"fin":[[982,72],[978,105],[823,758],[120,758],[-129,726],[733,105],[783,72]],"cut":[1448,484],"box":[23.4,32.2,978.3,0]},"B763":{"dir":"m/B763/","jet":1,"name":"Boeing 767-300ER","reg":[0.74,0.52],"pos":null,"k":1,"sx":0.872,"u0":0.44776119402985076,"fin":[[982,72],[974,98],[708,758],[120,758],[-86,724],[784,98],[837,72]],"cut":[1460,477],"box":[23.4,36.4,977.3,0]},"B77W":{"dir":"m/B77W/","jet":1,"name":"Boeing 777-300ER","reg":[0.789,0.46],"pos":null,"k":1,"sx":0.789,"u0":0.44776119402985076,"fin":[[982,72],[740,758],[120,758],[-72,728],[819,104],[887,72]],"cut":[1514,439],"box":[23.5,53.1,977.1,0]},"B789":{"dir":"m/B789/","jet":1,"name":"Boeing 787-9","reg":[0.741,0.472],"pos":null,"k":1,"sx":0.865,"u0":0.44776119402985076,"fin":[[982,72],[767,672],[735,758],[120,758],[-78,726],[821,105],[888,72]],"cut":[1513,467],"box":[23.5,45.1,978.2,0]},"B752":{"dir":"m/B752/","jet":1,"name":"Boeing 757-200","reg":[0.758,0.453],"pos":null,"k":1,"sx":0.739,"u0":0.44776119402985076,"fin":[[982,72],[978,103],[873,404],[742,758],[120,758],[-67,726],[771,103],[816,72]],"cut":[1498,483],"box":[23.5,38.9,978.2,0]},"B744":{"dir":"m/B744/","jet":1,"name":"Boeing 747-400","reg":[0.745,0.628],"pos":null,"k":1,"sx":0.872,"u0":0.44776119402985076,"fin":[[982,72],[868,634],[839,758],[120,758],[-39,728],[685,95],[720,72]],"cut":[1514,466],"box":[23.5,47.1,977.1,0]},"B762":{"dir":"m/B762/","jet":1,"name":"Boeing 767-200ER","reg":[0.712,0.53],"pos":null,"k":1,"sx":0.991,"u0":0.44776119402985076,"fin":[[982,72],[974,98],[708,758],[120,758],[-86,724],[784,98],[837,72]],"cut":[1288,477],"box":[23,16.8,977.7,0]},"B764":{"dir":"m/B764/","jet":1,"name":"Boeing 767-400ER","reg":[0.764,0.509],"pos":null,"k":1,"sx":0.779,"u0":0.44776119402985076,"fin":[[982,72],[974,98],[708,758],[120,758],[-86,724],[784,98],[837,72]],"cut":[1513,447],"box":[23.5,51.1,977.2,0]},"B753":{"dir":"m/B753/","jet":1,"name":"Boeing 757-300","reg":[0.784,0.439],"pos":null,"k":1,"sx":0.643,"u0":0.44776119402985076,"fin":[[982,72],[978,103],[873,404],[742,758],[120,758],[-67,726],[771,103],[816,72]],"cut":[1514,431],"box":[23.5,56.1,977.1,0]},"B772":{"dir":"m/B772/","jet":1,"name":"Boeing 777-200ER","reg":[0.762,0.469],"pos":null,"k":1,"sx":0.916,"u0":0.44776119402985076,"fin":[[982,72],[740,758],[120,758],[-72,728],[819,104],[887,72]],"cut":[1475,489],"box":[23.4,34.6,977.2,0]},"B77L":{"dir":"m/B77L/","jet":1,"name":"Boeing 777-200LR","reg":[0.762,0.469],"pos":null,"k":1,"sx":0.916,"u0":0.44776119402985076,"fin":[[982,72],[740,758],[120,758],[-72,728],[819,104],[887,72]],"cut":[1475,489],"box":[23.4,34.6,977.2,0]},"B773":{"dir":"m/B773/","jet":1,"name":"Boeing 777-300","reg":[0.789,0.448],"pos":null,"k":1,"sx":0.789,"u0":0.44776119402985076,"fin":[[982,72],[740,758],[120,758],[-72,728],[819,104],[887,72]],"cut":[1514,439],"box":[23.5,54.1,977.1,0]},"B779":{"dir":"m/B779/","jet":1,"name":"Boeing 777-9","reg":[0.794,0.448],"pos":null,"k":1,"sx":0.76,"u0":0.44776119402985076,"fin":[[982,72],[740,758],[120,758],[-72,728],[819,104],[887,72]],"cut":[1514,425],"box":[22.5,58.1,977.2,0]},"B788":{"dir":"m/B788/","jet":1,"name":"Boeing 787-8","reg":[0.717,0.478],"pos":null,"k":1,"sx":0.959,"u0":0.44776119402985076,"fin":[[982,72],[767,672],[735,758],[120,758],[-78,726],[821,105],[888,72]],"cut":[1446,491],"box":[23.4,30.2,978.3,0]},"B78X":{"dir":"m/B78X/","jet":1,"name":"Boeing 787-10","reg":[0.757,0.478],"pos":null,"k":1,"sx":0.795,"u0":0.44776119402985076,"fin":[[982,72],[767,672],[735,758],[120,758],[-78,726],[821,105],[888,72]],"cut":[1513,434],"box":[22.5,54.1,978.2,0]},"B748":{"dir":"m/B748/","jet":1,"name":"Boeing 747-8I","reg":[0.76,0.62],"pos":null,"k":1,"sx":0.806,"u0":0.44776119402985076,"fin":[[982,72],[868,634],[839,758],[120,758],[-39,728],[685,95],[720,72]],"cut":[1513,439],"box":[23.5,55.1,977.2,0]},"A306":{"dir":"m/A306/","name":"Airbus A300-600","jet":1,"reg":[0.714,0.546],"pos":null,"k":1,"sx":0.968,"u0":0.44776119402985076,"fin":[[982,72],[756,703],[734,758],[120,758],[829,92],[873,72]],"cut":[1405,473],"box":[23.3,31.6,978.4,0]},"A310":{"dir":"m/A310/","name":"Airbus A310-300","jet":1,"reg":[0.68,0.557],"pos":null,"k":1,"sx":1.125,"u0":0.44776119402985076,"fin":[[982,72],[756,758],[120,758],[799,92],[842,72]],"cut":[1235,475],"box":[22.9,9.8,978.9,0]},"A332":{"dir":"m/A332/","name":"Airbus A330-200","jet":1,"reg":[0.734,0.557],"pos":null,"k":1,"sx":0.897,"u0":0.44776119402985076,"fin":[[982,72],[874,419],[805,621],[774,707],[755,758],[120,758],[786,91],[830,72]],"cut":[1480,476],"box":[23.4,38.7,977.2,0]},"A333":{"dir":"m/A333/","name":"Airbus A330-300","jet":1,"reg":[0.748,0.548],"pos":null,"k":1,"sx":0.829,"u0":0.44776119402985076,"fin":[[982,72],[874,413],[774,704],[755,758],[120,758],[786,91],[830,72]],"cut":[1513,439],"box":[23.5,53.1,977.2,0]},"A338":{"dir":"m/A338/","name":"Airbus A330-800","jet":1,"reg":[0.733,0.591],"pos":null,"k":1,"sx":0.897,"u0":0.44776119402985076,"fin":[[982,72],[874,419],[805,621],[774,707],[755,758],[120,758],[786,91],[830,72]],"cut":[1480,474],"box":[23.4,35.7,977.2,0]},"A339":{"dir":"m/A339/","name":"Airbus A330-900","jet":1,"reg":[0.749,0.574],"pos":null,"k":1,"sx":0.829,"u0":0.44776119402985076,"fin":[[982,72],[874,413],[774,704],[755,758],[120,758],[786,91],[830,72]],"cut":[1513,437],"box":[23.5,51.1,977.2,0]},"A342":{"dir":"m/A342/","name":"Airbus A340-200","jet":1,"reg":[0.734,0.561],"pos":null,"k":1,"sx":0.888,"u0":0.44776119402985076,"fin":[[982,72],[874,413],[774,704],[755,758],[120,758],[786,91],[830,72]],"cut":[1514,455],"box":[23.5,48.1,977.1,0]},"A343":{"dir":"m/A343/","name":"Airbus A340-300","jet":1,"reg":[0.748,0.535],"pos":null,"k":1,"sx":0.829,"u0":0.44776119402985076,"fin":[[982,72],[874,413],[774,704],[755,758],[120,758],[786,91],[830,72]],"cut":[1513,429],"box":[23.5,56.1,977.2,0]},"A345":{"dir":"m/A345/","name":"Airbus A340-500","jet":1,"reg":[0.748,0.468],"pos":null,"k":1,"sx":0.798,"u0":0.44776119402985076,"fin":[[982,72],[874,419],[805,621],[774,707],[755,758],[120,758],[786,91],[830,72]],"cut":[1513,439],"box":[23.5,52.1,977.2,0]},"A346":{"dir":"m/A346/","name":"Airbus A340-600","jet":1,"reg":[0.765,0.443],"pos":null,"k":1,"sx":0.717,"u0":0.44776119402985076,"fin":[[982,72],[874,419],[805,621],[774,707],[755,758],[120,758],[786,91],[830,72]],"cut":[1514,402],"box":[23.5,64.1,977.1,0]},"A359":{"dir":"m/A359/","name":"Airbus A350-900","jet":1,"reg":[0.746,0.496],"pos":null,"k":1,"sx":0.847,"u0":0.44776119402985076,"fin":[[982,72],[720,758],[120,758],[782,95],[823,72]],"cut":[1513,444],"box":[23.5,52.1,977.2,0]},"A35K":{"dir":"m/A35K/","name":"Airbus A350-1000","jet":1,"reg":[0.766,0.495],"pos":null,"k":1,"sx":0.765,"u0":0.44776119402985076,"fin":[[982,72],[720,758],[120,758],[783,95],[823,72]],"cut":[1514,409],"box":[22.5,62.1,977.2,0]},"A388":{"dir":"m/A388/","name":"Airbus A380-800","jet":1,"reg":[0.75,0.499],"pos":null,"k":1,"sx":0.939,"u0":0.44776119402985076,"fin":[[982,72],[980,89],[834,406],[753,582],[667,758],[120,758],[772,89],[792,72]],"cut":[1306,492],"box":[23.1,14.1,977.7,0]},"BCS1":{"dir":"m/BCS1/","name":"Airbus A220-100","jet":1,"reg":[0.699,0.516],"pos":null,"k":1,"sx":0.931,"u0":0.44776119402985076,"fin":[[982,72],[808,758],[120,758],[772,110],[828,72]],"cut":[1284,474],"box":[23,16.7,978.7,0]},"BCS3":{"dir":"m/BCS3/","name":"Airbus A220-300","jet":1,"reg":[0.724,0.487],"pos":null,"k":1,"sx":0.842,"u0":0.44776119402985076,"fin":[[982,72],[808,758],[120,758],[772,110],[828,72]],"cut":[1419,474],"box":[23.3,33.8,978.4,0]},"CRJ2":{"dir":"m/CRJ2/","name":"CRJ200","jet":1,"reg":[0.626,0.618],"pos":null,"k":1,"sx":1.028,"u0":0.44776119402985076,"fin":[[982,72],[940,221],[770,758],[120,758],[679,72]],"cut":[1513,391],"box":[23.5,74.1,977.2,0]},"CRJ5":{"dir":"m/CRJ5/","name":"CRJ550","jet":1,"reg":[0.672,0.545],"pos":null,"k":1,"sx":0.835,"u0":0.44776119402985076,"fin":[[673,758],[120,758],[627,72],[982,72]],"cut":[1514,362],"box":[23.5,81.1,977.1,0]},"CRJ7":{"dir":"m/CRJ7/","name":"CRJ700","jet":1,"reg":[0.666,0.545],"pos":null,"k":1,"sx":0.835,"u0":0.44776119402985076,"fin":[[673,758],[120,758],[627,72],[982,72]],"cut":[1514,362],"box":[23.5,81.1,977.1,0]},"CRJ9":{"dir":"m/CRJ9/","name":"CRJ900","jet":1,"reg":[0.706,0.545],"pos":null,"k":1,"sx":0.739,"u0":0.44776119402985076,"fin":[[673,758],[120,758],[627,72],[982,72]],"cut":[1513,331],"box":[23.5,90.1,977.2,0]},"CRJX":{"dir":"m/CRJX/","name":"CRJ1000","jet":1,"reg":[0.72,0.545],"pos":null,"k":1,"sx":0.683,"u0":0.44776119402985076,"fin":[[673,758],[120,758],[627,72],[982,72]],"cut":[1514,312],"box":[23.5,96.1,977.1,0]},"E135":{"dir":"m/E135/","name":"Embraer ERJ-135","jet":1,"reg":[0.643,0.561],"pos":null,"k":1,"sx":0.86,"u0":0.44776119402985076,"fin":[[982,72],[968,155],[842,512],[791,657],[754,758],[120,758],[695,72]],"cut":[1513,384],"box":[23.5,67.1,977.2,0]},"E140":{"dir":"m/E140/","name":"Embraer ERJ-140","jet":1,"reg":[0.667,0.56],"pos":null,"k":1,"sx":0.791,"u0":0.44776119402985076,"fin":[[982,72],[968,155],[842,512],[791,657],[754,758],[120,758],[695,72]],"cut":[1513,360],"box":[23.5,74.1,977.2,0]},"E145":{"dir":"m/E145/","name":"Embraer ERJ-145","jet":1,"reg":[0.678,0.56],"pos":null,"k":1,"sx":0.751,"u0":0.44776119402985076,"fin":[[982,72],[968,155],[842,512],[791,657],[754,758],[120,758],[695,72]],"cut":[1514,346],"box":[23.5,79.1,977.1,0]},"E170":{"dir":"m/E170/","name":"Embraer E170","jet":1,"reg":[0.672,0.596],"pos":null,"k":1,"sx":0.937,"u0":0.44776119402985076,"fin":[[982,72],[979,106],[959,211],[886,584],[866,671],[834,758],[120,758],[843,72]],"cut":[1306,467],"box":[23.1,22,978.7,0]},"E175":{"dir":"m/E175/","name":"Embraer E175","jet":1,"reg":[0.688,0.595],"pos":null,"k":1,"sx":0.884,"u0":0.44776119402985076,"fin":[[982,72],[979,106],[959,211],[886,584],[866,671],[834,758],[120,758],[843,72]],"cut":[1384,466],"box":[22.2,31.3,978.5,0]},"E190":{"dir":"m/E190/","name":"Embraer E190","jet":1,"reg":[0.719,0.589],"pos":null,"k":1,"sx":0.773,"u0":0.44776119402985076,"fin":[[982,72],[979,105],[886,587],[866,672],[834,758],[120,758],[843,72]],"cut":[1482,463],"box":[23.4,42.7,978.2,0]},"E195":{"dir":"m/E195/","name":"Embraer E195","jet":1,"reg":[0.735,0.596],"pos":null,"k":1,"sx":0.725,"u0":0.44776119402985076,"fin":[[982,72],[979,105],[886,587],[866,672],[834,758],[120,758],[843,72]],"cut":[1513,446],"box":[23.5,50.1,978.2,0]},"E290":{"dir":"m/E290/","name":"Embraer E190-E2","jet":1,"reg":[0.719,0.587],"pos":null,"k":1,"sx":0.773,"u0":0.44776119402985076,"fin":[[982,72],[979,105],[886,587],[866,672],[834,758],[120,758],[843,72]],"cut":[1435,464],"box":[23.3,37,978.3,0]},"E295":{"dir":"m/E295/","name":"Embraer E195-E2","jet":1,"reg":[0.747,0.576],"pos":null,"k":1,"sx":0.675,"u0":0.44776119402985076,"fin":[[982,72],[979,105],[886,587],[866,672],[834,758],[120,758],[843,72]],"cut":[1513,432],"box":[23.5,55.1,978.2,0]},"E75X":{"dir":"m/E75X/","name":"Embraer E175-E2","jet":1,"reg":[0.689,0.551],"pos":null,"k":1,"sx":0.884,"u0":0.44776119402985076,"fin":[[982,72],[979,106],[959,211],[886,584],[866,671],[834,758],[120,758],[843,72]],"cut":[1384,466],"box":[23.2,30.3,978.5,0]},"F100":{"dir":"m/F100/","name":"Fokker 100","jet":1,"reg":[0.604,0.574],"pos":null,"k":1,"sx":0.931,"u0":0.44776119402985076,"fin":[[982,152],[691,758],[120,758],[540,152],[663,72],[982,72]],"cut":[1513,364],"box":[23.5,73.1,977.2,0]},"F70":{"dir":"m/F70/","name":"Fokker 70","jet":1,"reg":[0.566,0.574],"pos":null,"k":1,"sx":1.089,"u0":0.44776119402985076,"fin":[[982,152],[691,758],[120,758],[540,152],[663,72],[982,72]],"cut":[1513,411],"box":[22.5,58.1,976.2,0]},"RJ1H":{"dir":"m/RJ1H/","name":"Avro RJ100","jet":1,"reg":[0.734,0.587],"pos":null,"k":1,"sx":1.083,"u0":0.44776119402985076,"fin":[[849,758],[120,758],[638,72],[982,72]],"cut":[1485,457],"box":[23.4,42.8,976.2,0]},"RJ85":{"dir":"m/RJ85/","name":"Avro RJ85","jet":1,"reg":[0.719,0.583],"pos":null,"k":1,"sx":1.175,"u0":0.44776119402985076,"fin":[[849,758],[120,758],[638,72],[982,72]],"cut":[1372,457],"box":[23.2,30.1,977.5,0]},"DH8A":{"dir":"m/DH8A/","name":"Dash 8-100","jet":0,"reg":[0.752,0.62],"pos":null,"k":1,"sx":1.14,"u0":0.44776119402985076,"fin":[[982,134],[740,758],[430,773],[-391,773],[-542,727],[581,72],[974,72]],"cut":[1228,449],"box":[22.9,17.7,977.9,0]},"DH8C":{"dir":"m/DH8C/","name":"Dash 8-300","jet":0,"reg":[0.764,0.62],"pos":null,"k":1,"sx":0.958,"u0":0.44776119402985076,"fin":[[982,134],[740,758],[430,773],[-391,773],[-542,727],[581,72],[974,72]],"cut":[1440,448],"box":[23.4,43.1,977.3,0]},"DH8D":{"dir":"m/DH8D/","name":"Dash 8-400","jet":0,"reg":[0.789,0.46],"pos":null,"k":1,"sx":0.742,"u0":0.44776119402985076,"fin":[[982,134],[781,449],[579,758],[394,773],[-460,773],[-622,727],[555,72],[982,72]],"cut":[1514,383],"box":[23.5,70.1,977.1,0]},"DHC6":{"dir":"m/DHC6/","name":"DHC-6 Twin Otter","jet":0,"reg":[0.792,0.528],"pos":null,"k":1,"sx":1.054,"u0":0.44776119402985076,"fin":[[982,120],[899,613],[847,758],[120,758],[7,748],[-157,698],[626,120],[694,72],[966,72]],"cut":[1106,417],"box":[53.8,-7.2,947,0]},"E120":{"dir":"m/E120/","name":"Embraer EMB-120 Brasilia","jet":0,"reg":[0.747,0.574],"pos":null,"k":1,"sx":1.15,"u0":0.44776119402985076,"fin":[[982,72],[965,157],[718,758],[120,758],[667,72]],"cut":[1321,421],"box":[23.1,38.3,976.6,0]},"F50":{"dir":"m/F50/","name":"Fokker 50","jet":0,"reg":[0.728,0.619],"pos":null,"k":1,"sx":1.03,"u0":0.44776119402985076,"fin":[[982,153],[899,656],[878,758],[120,758],[-116,713],[781,72],[976,72]],"cut":[1294,447],"box":[23,26.9,977.7,0]},"J41":{"dir":"m/J41/","name":"BAe Jetstream 41","jet":0,"reg":[0.759,0.541],"pos":null,"k":1,"sx":0.982,"u0":0.44776119402985076,"fin":[[982,72],[967,168],[822,758],[120,758],[631,168],[723,72]],"cut":[1489,466],"box":[23.4,43.8,977.2,0]},"SB20":{"dir":"m/SB20/","name":"Saab 2000","jet":0,"reg":[0.737,0.553],"pos":null,"k":1,"sx":0.796,"u0":0.44776119402985076,"fin":[[982,72],[970,128],[788,758],[120,758],[-457,722],[727,72]],"cut":[1504,479],"box":[23.5,41,977.2,0]},"SF34":{"dir":"m/SF34/","name":"Saab 340","jet":0,"reg":[0.715,0.536],"pos":null,"k":1,"sx":1.132,"u0":0.44776119402985076,"fin":[[982,72],[974,128],[765,758],[120,758],[-263,717],[747,72]],"cut":[1176,450],"box":[22.8,8.6,978.1,0]},"B712":{"dir":"m/B712/","name":"Boeing 717-200","jet":1,"reg":[0.632,0.566],"pos":null,"k":1,"sx":0.923,"u0":0.44776119402985076,"fin":[[982,101],[657,758],[120,758],[587,101],[638,72],[978,72]],"cut":[1513,360],"box":[23.5,76.1,976.1,0]},"B722":{"dir":"m/B722/","name":"Boeing 727-200","jet":1,"reg":[0.683,0.579],"pos":null,"k":1,"sx":0.873,"u0":0.44776119402985076,"fin":[[982,90],[639,758],[120,758],[408,377],[645,90],[701,72],[970,72]],"cut":[1513,353],"box":[23.5,78.1,977.2,0]},"B732":{"dir":"m/B732/","name":"Boeing 737-200","jet":1,"reg":[0.699,0.519],"pos":null,"k":1,"sx":1.149,"u0":0.44776119402985076,"fin":[[982,72],[978,104],[823,758],[120,758],[-408,719],[783,72]],"cut":[1197,476],"box":[22.8,1.1,978,0]},"B733":{"dir":"m/B733/","name":"Boeing 737-300","jet":1,"reg":[0.72,0.509],"pos":null,"k":1,"sx":1.05,"u0":0.44776119402985076,"fin":[[982,72],[978,104],[823,758],[120,758],[-408,719],[783,72]],"cut":[1310,476],"box":[22.1,17.1,977.6,0]},"B734":{"dir":"m/B734/","name":"Boeing 737-400","jet":1,"reg":[0.739,0.499],"pos":null,"k":1,"sx":0.96,"u0":0.44776119402985076,"fin":[[982,72],[978,104],[823,758],[120,758],[-408,719],[783,72]],"cut":[1430,476],"box":[23.3,32,977.3,0]},"B735":{"dir":"m/B735/","name":"Boeing 737-500","jet":1,"reg":[0.704,0.51],"pos":null,"k":1,"sx":1.125,"u0":0.44776119402985076,"fin":[[982,72],[978,104],[823,758],[120,758],[-408,719],[783,72]],"cut":[1222,476],"box":[22.9,5.6,977.9,0]},"MD11":{"dir":"m/MD11/","name":"McDonnell Douglas MD-11F","jet":1,"reg":[0.778,0.449],"pos":null,"k":1,"sx":0.95,"u0":0.44776119402985076,"fin":[[982,102],[929,299],[801,758],[120,758],[631,102],[688,72],[979,72]],"cut":[1483,468],"box":[23.4,40.7,977.2,0]},"MD83":{"dir":"m/MD83/","name":"McDonnell Douglas MD-83","jet":1,"reg":[0.681,0.566],"pos":null,"k":1,"sx":0.755,"u0":0.44776119402985076,"fin":[[982,101],[657,758],[120,758],[587,101],[638,72],[978,72]],"cut":[1513,311],"box":[23.5,92.1,977.2,0]},"MD90":{"dir":"m/MD90/","name":"McDonnell Douglas MD-90","jet":1,"reg":[0.685,0.566],"pos":null,"k":1,"sx":0.73,"u0":0.44776119402985076,"fin":[[982,120],[978,153],[654,758],[120,758],[603,120],[654,72],[964,72]],"cut":[1514,317],"box":[23.5,90.1,977.1,0]}};
const ATRC={dir:'',name:'ATR 72',jet:0,reg:[.782,.76],pos:null,k:1,sx:1,u0:12/26.8,fin:null,cut:[1514,453],box:[25,48,975,332]};
const MODELS={AT72:ATRC,AT73:ATRC,AT75:ATRC,AT76:ATRC,...JM};
const X=u=>u*4096,Y=h=>(1-h)*440;
function below(f,col,u0=0){g.beginPath();g.moveTo(X(u0),Y(-.05));for(let u=u0;u<=1.0001;u+=.004)g.lineTo(X(u),Y(f(u)));g.lineTo(X(1),Y(-.05));g.closePath();g.fillStyle=col;g.fill()}
function line(f,col,w,u0=0){g.beginPath();for(let u=u0;u<=1.0001;u+=.004)g[u==u0?'moveTo':'lineTo'](X(u),Y(f(u)));g.lineWidth=w*440;g.strokeStyle=col;g.stroke()}
// region aft of a slanted or curved edge u=f(h)
function aft(f,col){g.beginPath();for(let h=-.05;h<=1.051;h+=.02)g[h<-.04?'moveTo':'lineTo'](X(f(h)),Y(h));g.lineTo(X(1.1),Y(1.05));g.lineTo(X(1.1),Y(-.05));g.closePath();g.fillStyle=col;g.fill()}
const hgrad=(a,b,u0,u1)=>{const r=g.createLinearGradient(X(u0),0,X(u1),0);r.addColorStop(0,a);r.addColorStop(1,b);return r};
// ---------- tail drawing helpers (metres on the fin)
const PX=150,P=(x,z)=>[(x-20.5)*PX,(6-z)*PX];
const path=pts=>pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](...P(...p)));
const bez=(a,c,b)=>Array.from({length:60},(_,i)=>{const s=i/59;return[0,1].map(k=>(1-s)**2*a[k]+2*(1-s)*s*c[k]+s*s*b[k])});
function leaf(a,b,c,d,col){g.beginPath();path([...bez(a,c,b),...bez(b,d,a)]);g.fillStyle=col;g.fill()}
function stroke(pts,col,w){g.beginPath();path(pts);g.strokeStyle=col;g.lineWidth=w*PX;g.lineJoin='round';g.stroke()}
const vgrad=(t,b)=>{const r=g.createLinearGradient(0,0,0,825);r.addColorStop(0,t);r.addColorStop(1,b);return r};
const bgFill=(a,b)=>{g.fillStyle=b?vgrad(a,b):a;g.fillRect(0,0,1125,825)};
// ---------- schemes: fuselage paint, tail background, natural mark, belly colour
const SCHEMES={
sweep:{n:'Tail sweep',mark:'blades',belly:'c1',body({c1,c2,c3}){const f=u=>-.12+1.22*Math.pow(sm(.60,.99,u),1.3);below(u=>f(u)+.17*sm(.60,.66,u),c3,.60);below(u=>f(u)+.085*sm(.60,.66,u),hgrad(c2,c1,.70,.95),.60);below(u=>.145,c1);line(u=>.178,c2,.012)},tail({c1,c2}){bgFill(c2,c1)}},
ribbon:{n:'Ribbons',mark:'ribbons',belly:'c1',body({c1,c2,c3}){const f=u=>.13+.95*Math.pow(sm(.56,1,u),1.8);below(u=>f(u)+.20*sm(.45,.62,u),c3,.45);below(u=>f(u)+.125*sm(.45,.62,u),c2,.45);below(u=>f(u)+.02,hgrad(c1,mix(c1,c2,.25),.5,.9));line(u=>f(u)+.24,'#b2bcc6',.014,.56)},tail({c1,c2}){bgFill(mix(c1,c2,.25),c1)}},
rings:{n:'Slant bands',mark:'rings',belly:'c1',body({c1,c3}){const e=o=>h=>.80-.2*h+.07*Math.sin(h*Math.PI)+o;aft(e(-.030),c3);aft(e(-.012),WHITE);aft(e(0),c1);below(u=>.20,c1);line(u=>.232,c3,.013)},tail({c1,c2}){bgFill(mix(c1,c2,.25),c1)}},
cheat:{n:'Classic stripe',mark:'band',belly:'w',body({c1,c2,c3}){const f=u=>.40+.62*Math.pow(sm(.68,1,u),1.5);line(f,c1,.10);line(u=>f(u)-.085,c2,.035);line(u=>f(u)+.066,c3,.012)},tail({c1}){bgFill(c1)}},
clean:{n:'Clean white',mark:'disc',belly:'w',body(){},tail(){bgFill(WHITE)}},
full:{n:'Full colour',mark:'frangipani',belly:'c1',body({c1,c2}){g.fillStyle=hgrad(c1,mix(c1,c2,.55),.45,1);g.fillRect(0,0,4096,440)},tail({c1,c2}){bgFill(mix(c1,c2,.55),mix(c1,c2,.3))}},
belly:{n:'Deep belly',mark:'waves',belly:'c1',body({c1,c2,c3}){const f=u=>.36+.05*Math.sin(u*9)+.5*sm(.74,1,u);below(u=>f(u)+.045,c3);below(u=>f(u)+.028,WHITE);below(f,c1)},tail({c1,c2}){bgFill(c2,c1)}},
swoosh:{n:'Swoosh',mark:'swift',belly:'w',body({c1,c2}){const up=u=>-.1+1.25*Math.pow(sm(.30,.98,u),1.7),lo=u=>-.1+1.25*Math.pow(sm(.52,1.04,u),1.7);g.beginPath();for(let u=.3;u<=1.001;u+=.004)g.lineTo(X(u),Y(up(u)));for(let u=1;u>=.3;u-=.004)g.lineTo(X(u),Y(lo(u)-.02));g.fillStyle=hgrad(c2,c1,.45,.9);g.fill();line(u=>up(u)+.05,c2,.02,.40)},tail({c1}){bgFill(c1)}},
blocks:{n:'Diagonals',mark:'chevrons',belly:'w',body({c1,c2,c3}){const e=o=>h=>o+.09*h;aft(e(.60),c3);aft(e(.625),WHITE);aft(e(.645),c2);aft(e(.70),WHITE);aft(e(.715),c1)},tail({c1}){bgFill(c1)}},
pins:{n:'Pinstripes',mark:'star',belly:'w',body({c1,c2}){line(u=>.30+.6*Math.pow(sm(.7,1,u),1.6),c1,.022);line(u=>.255+.6*Math.pow(sm(.7,1,u),1.6),c2,.012)},tail({c1,c2}){bgFill(mix(c1,c2,.2),c1)}},
wave:{n:'Big wave',mark:'sunrise',belly:'c1',body({c1,c2,c3}){const f=u=>.10+.06*Math.sin((u-.42)*17)*sm(.3,.55,u)+.85*Math.pow(sm(.55,.97,u),1.4);below(u=>f(u)+.13*sm(.3,.5,u),c3,.28);below(u=>f(u)+.09*sm(.3,.5,u),c2,.28);below(f,c1,.28);below(u=>.10,c1)},tail({c1,c2}){bgFill(c2,c1)}},
rear:{n:'Painted rear',mark:'palm',belly:'w',body({c1,c2,c3}){const e=o=>h=>.67-.11*Math.sin(h*Math.PI*.9)+o;aft(e(-.04),c3);aft(e(-.022),WHITE);aft(e(0),hgrad(c2,c1,.62,.85))},tail({c1,c2}){bgFill(c2,c1)}},
fade:{n:'Horizon fade',mark:'mono',belly:'w',body({c1,c2}){const r=g.createLinearGradient(X(.42),0,X(.88),0);r.addColorStop(0,c2+'00');r.addColorStop(.45,c2);r.addColorStop(1,c1);g.fillStyle=r;g.fillRect(0,0,4096,440)},tail({c1,c2}){bgFill(mix(c1,c2,.2),c1)}},
speed:{n:'Speed lines',mark:'arrow',belly:'w',body({c1,c2,c3}){[[.46,.05,c1],[.53,.034,c2],[.59,.02,c3],[.635,.01,c1]].forEach(([u0,w,c],i)=>{const h=.30-i*.055,f=u=>h+.95*Math.pow(sm(u0,1,u),2.1);for(let u=.22+i*.04;u<1;u+=.004){g.beginPath();g.moveTo(X(u),Y(f(u)));g.lineTo(X(u+.0045),Y(f(u+.0045)));g.lineWidth=w*440*sm(.22+i*.04,.5,u)+1;g.strokeStyle=c;g.stroke()}})},tail({c1}){bgFill(c1)}}};
// ---------- tail marks. Big geometric ones use fin metres, emblems use a unit circle.
const poly=(p,col)=>{g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.closePath();g.fillStyle=col;g.fill()};
const dot=(x,y,r,col)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=col;g.fill()};
const curve=(d,col,w)=>{const p=new Path2D(d);if(w){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke(p)}else{g.fillStyle=col;g.fill(p)}};
const MARKS={
none:['None',null],
blades:['Blades',(a,b,d,c)=>{leaf([22.6,1.2],[26.9,5.3],[23.9,3.9],[24.9,3.1],a);leaf([23.3,1],[27.6,4.4],[25,2.9],[25.9,2.2],b);leaf([24,.8],[28,3.2],[25.8,2],[26.6,1.5],d)},1],
ribbons:['Ribbons',(a,b,d)=>{leaf([21,.9],[27.4,4.9],[24.9,1.7],[25.4,2.9],d);leaf([22.6,.8],[28,3.7],[25.6,1.4],[26.2,2.2],a);stroke(bez([21.2,1.9],[25,2.6],[26.9,5.6]),b,.045)},1],
rings:['Rings',(a,b,d)=>{[.55,1,1.45,1.9,2.35,2.8].forEach((r,k)=>stroke(Array.from({length:80},(_,i)=>{const t=(95+170*i/79)*Math.PI/180;return[26.4+r*Math.cos(t),3.4+r*Math.sin(t)]}),k<2?b:k<4?a:d,.17-.02*k));dot(...P(26.4,3.4),.22*PX,b)},1],
band:['Sash',(a,b,d)=>{stroke([[21,1.2],[28,4.6]],d,.9);stroke([[21,2.05],[28,5.45]],b,.14);dot(...P(25.3,3.9),.55*PX,a)},1],
disc:['Disc',(a,b,d)=>{dot(0,0,1,d);dot(.16,-.16,.68,a);dot(.3,-.3,.34,b)}],
sunburst:['Sunburst',(a,b)=>{for(let i=0;i<16;i++){const t=i*Math.PI/8;poly([[.48*Math.cos(t-.09),.48*Math.sin(t-.09)],[1.15*Math.cos(t),1.15*Math.sin(t)],[.48*Math.cos(t+.09),.48*Math.sin(t+.09)]],a)}dot(0,0,.4,b)}],
sunrise:['Sunrise',(a,b,d)=>{g.beginPath();g.arc(0,.2,.72,Math.PI,0);g.fillStyle=a;g.fill();[0,1,2].forEach(i=>curve(`M-1.3 ${.34+i*.24} Q-.65 ${.2+i*.24} 0 ${.34+i*.24} T1.3 ${.34+i*.24}`,i%2?d:b,.11-i*.02))}],
waves:['Waves',(a,b,d)=>{[[-.55,b,.14],[-.12,a,.26],[.4,d,.2],[.82,b,.08]].forEach(([y,c,w])=>curve(`M-1.6 ${y} C-.9 ${y-.55} -.3 ${y+.5} .3 ${y} S1.2 ${y-.4} 1.7 ${y-.1}`,c,w))}],
palm:['Palm',(a,b,d)=>{curve('M.12 -.35 Q.28 .4 -.02 1.2',a,.13);for(const[x,y,cx,cy]of[[-1,-.15,-.55,-.85],[-.85,-.75,-.3,-1.05],[0,-1.1,-.15,-.85],[.9,-.85,.35,-1.1],[1.1,-.15,.75,-.8],[.7,.3,.65,-.4]])curve(`M.12 -.38 Q${cx} ${cy} ${x} ${y} Q${cx*.6+.1} ${cy*.45} .12 -.3Z`,a);dot(.04,-.24,.1,b);dot(.24,-.2,.1,d)}],
frangipani:['Frangipani',(a,b,d)=>{for(let i=0;i<5;i++){g.save();g.rotate(i*Math.PI*.4);curve('M0 0 C-.55 -.25 -.72 -.95 -.18 -1.08 C.45 -1.2 .62 -.5 0 0Z',WHITE);curve('M0 0 C-.25 -.15 -.3 -.5 -.05 -.56 C.25 -.55 .22 -.2 0 0Z',a);g.restore()}dot(0,0,.12,d)}],
hummingbird:['Hummingbird',(a,b,d)=>{curve('M-.15 .1 C-.05 -.55 .35 -1.05 1.05 -1.2 C.75 -.6 .5 -.1 .2 .2Z',b);curve('M-.55 -.35 C-.2 -.45 .15 -.1 .3 .25 C.45 .55 .7 .8 1.1 1.15 C.5 1 .1 .8 -.1 .5 C-.35 .25 -.45 .05 -.55 -.35Z',a);dot(-.5,-.3,.2,d);curve('M-.66 -.36 L-1.45 -.62',a,.055)}],
swift:['Swift',(a,b,d)=>{curve('M-1.15 .5 C-.45 .35 .1 -.05 1.25 -1.05 C.75 -.1 .45 .2 .2 .35 C.55 .45 .85 .65 1 .95 C.45 .7 .05 .65 -.3 .7 C-.6 .75 -.95 .65 -1.15 .5Z',a);curve('M-.9 .12 C-.3 -.05 .25 -.45 .8 -1.05',b,.07);curve('M-.6 1 C0 .98 .5 1 .9 1.2',d,.06)}],
star:['Star',(a,b,d)=>{const p=(n,r1,r2,rot)=>Array.from({length:n*2},(_,i)=>{const t=i*Math.PI/n+rot,r=i%2?r2:r1;return[r*Math.cos(t),r*Math.sin(t)]});poly(p(8,1.15,.34,0),d);poly(p(4,1.15,.26,-Math.PI/2),a);dot(0,0,.13,b)}],
compass:['Compass',(a,b,d)=>{curve('M-.82 0A.82 .82 0 1 0 .82 0A.82 .82 0 1 0 -.82 0',b,.07);poly([[0,-1.2],[.2,0],[-.2,0]],a);poly([[0,1.2],[.2,0],[-.2,0]],d);poly([[-1.2,0],[0,-.14],[0,.14]],b);poly([[1.2,0],[0,-.14],[0,.14]],b);dot(0,0,.14,b)}],
chevrons:['Chevrons',(a,b,d)=>{[[-.75,b],[-.05,a],[.65,d]].forEach(([x,c])=>poly([[x-.5,-1.1],[x,-1.1],[x+.65,0],[x,1.1],[x-.5,1.1],[x+.15,0]],c))}],
diamond:['Diamonds',(a,b,d)=>{const q=(x,y,r,c)=>poly([[x,y-r],[x+r*.72,y],[x,y+r],[x-r*.72,y]],c);q(0,0,1.15,d);q(0,0,.78,b);q(0,0,.45,a)}],
peaks:['Peaks',(a,b,d)=>{dot(.45,-.5,.3,a);poly([[-1.4,.75],[-.45,-.45],[.45,.75]],b);poly([[-.55,.75],[.4,-.15],[1.4,.75]],d);curve('M-1.5 .98 Q-.7 .8 0 .98 T1.5 .98',a,.11)}],
shell:['Shell',(a,b,d)=>{for(let i=0;i<9;i++){const t=Math.PI*(1.08+i*.105),u=t+.09;curve(`M0 .65 L${1.15*Math.cos(t)} ${.65+1.45*Math.sin(t)} Q${1.32*Math.cos((t+u)/2)} ${.65+1.67*Math.sin((t+u)/2)} ${1.15*Math.cos(u)} ${.65+1.45*Math.sin(u)}Z`,i%2?b:a)}poly([[-.4,.55],[.4,.55],[.28,.92],[-.28,.92]],d)}],
arrow:['Paper plane',(a,b,d)=>{poly([[1.2,-.95],[-1.2,-.15],[-.3,.2]],a);poly([[1.2,-.95],[-.3,.2],[-.15,1]],b);poly([[1.2,-.95],[-.15,1],[.2,.4]],d);curve('M-1.4 .9 Q-.9 .8 -.55 .55',b,.07)}],
globe:['Globe',(a,b)=>{dot(0,0,1,a);for(const r of[.35,.72]){g.beginPath();g.ellipse(0,0,r,1,0,0,7);g.strokeStyle=b;g.lineWidth=.07;g.stroke()}curve('M-1 0H1 M-.86 -.5H.86 M-.86 .5H.86',b,.07)}],
islands:['Islands',(a,b,d)=>{[[-.85,.55,.34,d],[-.3,.12,.27,a],[.22,-.22,.21,b],[.66,-.55,.16,a],[1.02,-.86,.11,b]].forEach(([x,y,r,c])=>dot(x,y,r,c));curve('M-1.2 1 C-.3 1 .9 .2 1.3 -.9',b,.035)}],
checks:['Checks',(a,b,d)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2==0){g.fillStyle=i+j<3?b:i+j<5?a:d;g.fillRect(-1+i*.5,-1+j*.5,.5,.5)}}],
mono:['Initial',(a,b)=>{curve('M-1 0A1 1 0 1 0 1 0A1 1 0 1 0 -1 0',a,.09);g.save();g.scale(.01,.01);const f=FONTS[st.font].a;g.font=`${f[2]||''} ${f[1]} 140px ${f[0]}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=b;g.fillText((st.n1||'A')[0].toUpperCase(),0,6);g.restore()}]};
function tail(){const sc=SCHEMES[st.s],{c1,c2,c3}=st;g.save();g.translate(0,460);g.beginPath();g.rect(0,0,1125,825);g.clip();
sc.tail(st);const light=st.s=='clean';
const a=light?c1:c3,b=light?c2:mix(c3,'#ffffff',.55),d=light?c3:(st.s=='full'?c1:c2);
const id=st.mark=='auto'?sc.mark:st.mark,m=MARKS[id];
if(m&&m[1]){g.save();if(m[2]){const[px,py]=P(25.3,3.6);g.translate(px,py);g.scale(st.size,st.size);g.translate(-px,-py)}else{g.translate(705,340);g.scale(170*st.size,170*st.size)}m[1](a,b,d,c1);g.restore()}
g.restore()}
// ---------- names
const F=(fam,w,style)=>[fam,w,style];
const FONTS={clean:{n:'Clean',a:F('Mont',700),b:F('Mont',500)},wide:{n:'Spaced caps',a:F('Mont',600),b:F('Mont',400),tr:.16},bold:{n:'Heavy',a:F('Archivo',400),b:F('Mont',600,'italic')},tall:{n:'Tall',a:F('Anton',400),b:F('Mont',500),tr:.03},
serif:{n:'Elegant serif',a:F('Serif',700,'italic'),b:F('Mont',500)},classic:{n:'Engraved',a:F('Classic',700),b:F('Classic',700),tr:.06},script:{n:'Script',a:F('Script',400),b:F('Mont',600),sc:1.15},brush:{n:'Brush',a:F('Brush',400),b:F('Mont',600)},tech:{n:'Sport',a:F('Tech',800,'italic'),b:F('Tech',800,'italic')},round:{n:'Rounded',a:F('Round',700),b:F('Round',700)}};
const darkUnder=(x,y,w,h)=>{const d=g.getImageData(x,y,Math.max(1,w),Math.max(1,h)).data;let t=0,n=0;for(let i=0;i<d.length;i+=4*97){t+=.299*d[i]+.587*d[i+1]+.114*d[i+2];n++}return t/n<140};
const POS0={front:[.174,.310,.775,74],rear:[.555,.755,.775,74],big:[.50,.765,.34,270]};const posOf=p=>(cm&&cm.pos&&cm.pos[p])||POS0[p];
function titles(){const f=FONTS[st.font],[u0,u1,base,start]=posOf(st.pos),tr=f.tr||0,sx=(cm&&cm.sx)||1,max=(X(u1)-X(u0))/sx;
if(!st.n1&&!st.n2)return;
let size=start*(f.sc||1),w;const parts=[[st.n1,f.a],[st.n2,f.b]].filter(p=>p[0]);
const set=p=>{g.font=`${p[1][2]||''} ${p[1][1]} ${size}px ${p[1][0]}`;g.letterSpacing=(tr*size)+'px'};
const measure=()=>parts.reduce((t,p)=>(set(p),t+g.measureText(p[0]).width),0)+(parts.length-1)*size*.25;
w=measure();if(w>max){size*=max/w;w=measure()}
const dark=darkUnder(X(u0),Y(base)-size*.7,w*sx,size*.7);
parts.forEach(p=>p[2]=st.ncol!='auto'?(st.ncol=='w'?'#ffffff':st[st.ncol]):dark?'#ffffff':p[0]===st.n2&&st.n1?(lum(st.c2)<.6?st.c2:'#1b2330'):(lum(st.c1)<.55?st.c1:'#1b2330'));
g.save();g.translate(X(u0),0);g.scale(sx,1);let x=0;for(const p of parts){set(p);g.fillStyle=p[2];g.fillText(p[0],x,Y(base));x+=g.measureText(p[0]).width+size*.25}g.restore();g.letterSpacing='0px'}
function regmark(){if(!st.reg)return;g.font='700 54px Mont';const w=g.measureText(st.reg).width,x=X(cm.reg[0]),y=Y(cm.reg[1]);
const sx=cm.sx||1;g.fillStyle=darkUnder(x,y-28,w*sx,28)?'#ffffff':'#1b2330';g.save();g.translate(x,y);g.scale(sx,1);g.fillText(st.reg.toUpperCase(),0,0);g.restore()}
function fuselage(){g.save();g.beginPath();g.rect(0,0,4096,440);g.clip();g.fillStyle=WHITE;g.fillRect(0,0,4096,440);
SCHEMES[st.s].body(st);
if(st.pin=='y'){line(u=>.215,st.c3,.012);line(u=>.195,st.c2,.006)}
if(st.pos=='big')titles();
if(detail)g.drawImage(detail,0,0,4096,440);
if(st.pos!='big')titles();regmark();g.restore()}
// ---------- compositor: lit white and black renders plus a map of where paint goes
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;precision highp int;
uniform highp sampler2D W,K,M,A,T;uniform int cutout;uniform vec3 solid[9];uniform ivec2 size;out vec4 o;
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){ivec2 p=ivec2(int(gl_FragCoord.x),size.y-1-int(gl_FragCoord.y));
 vec3 w=2.*pow(texelFetch(W,p,0).rgb,vec3(2.2)),k=2.*pow(texelFetch(K,p,0).rgb,vec3(2.2));
 vec3 sum=vec3(0);float n=0.;
 for(int j=0;j<4;j++){ivec2 q=p*2+ivec2(j&1,j>>1);
  int id=int(texelFetch(M,q+ivec2(0,size.y*2),0).r*255.+.5);if(id==0)continue;
  ivec3 r=ivec3(texelFetch(M,q,0).rgb*255.+.5);int v=(r.x<<16)|(r.y<<8)|r.z;
  vec2 st=vec2(float(v>>12),float(v&4095))/4095.;vec3 c;
  if(id==1)c=textureLod(A,vec2(st.x,(1.-st.y)*440./1300.),.6).rgb;
  else if(id==2)c=textureLod(A,vec2(st.x*1125./4096.,(460.+(1.-st.y)*825.)/1300.),.6).rgb;
  else c=solid[id];
  sum+=lin(c);n+=1.;}
 vec3 x=n>0.?max(k+sum/n/.8*(w-k),0.):w;x*=1.15;
 x=mix(x,.6+.4*(1.-exp(-(x-.6)/.4)),step(.6,x));
 float al=cutout==1?texelFetch(T,p,0).r:1.;
 o=vec4(srgb(cutout==1&&al>0.?x/max(al,.001):x)*al,al);}`;
const views=[],cuts=[],IC={};
const img=u=>IC[u]||(IC[u]=(async()=>createImageBitmap(await(await fetch(BASE+u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}))());
// Keep the packed 24-bit UV coordinates in byte arrays on phones.
function phoneView(name,c,cutout,preview){
 const ctx=c.getContext('2d'),scratch=document.createElement('canvas'),read=scratch.getContext('2d',{willReadFrequently:true})
 function pixels(im){
  scratch.width=im.width;scratch.height=im.height;read.drawImage(im,0,0)
  const buf=read.getImageData(0,0,im.width,im.height).data;scratch.width=1;return buf
 }
 const light=Array.from({length:256},(_,i)=>2*(i/255)**2.2)
 const linear=light.map((_,i)=>i<11?i/3294.6:((i/255+.055)/1.055)**2.4)
 const gamma=Uint8ClampedArray.from({length:8193},(_,i)=>{
  let x=i/1024;if(x>.6)x=1-.4*Math.exp(- (x-.6)/.4)
  return 255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055)
 })
 let planes
 const api={dir:null,async set(dir){
  if(dir===api.dir)return
  const ims=await Promise.all(['_w.jpg','_k.jpg','_map.png',...(cutout?['_a.png']:[])].map(s=>img(dir+name+s)))
  const {width:w,height:h}=ims[0]
  if(ims[2].width!==2*w||ims[2].height!==4*h)throw Error('Invalid aircraft map dimensions')
  c.width=w;c.height=h;planes=ims.map(pixels);api.dir=dir
 },draw(){
  if(!cm||cm.dir!==api.dir)return
  const col=(k,def)=>({w:WHITE,s:'#bec4cc',c1:st.c1,c2:st.c2,c3:st.c3})[k=='auto'?def:k],sc=SCHEMES[st.s];
const eng=col(st.eng),bel=col(st.belly,sc.belly),spin=col(st.spin),intake=st.eng=='w'?(sc.belly=='w'&&st.s=='clean'?'#bec4cc':st.c1):st.eng=='c3'?st.c1:st.c3;
const sol=[WHITE,WHITE,WHITE,eng,intake,spin,bel,bel,st.eng=='w'?(st.s=='clean'?st.c1:st.c2):eng];

  const solids=sol.map(h=>rgbv(h).map(v=>linear[v]))
  const [white,black,map,mask]=planes,w=c.width,h=c.height,stride=w*8,offset=stride*h*2
  const atlas=g.getImageData(0,0,4096,1286).data,out=ctx.createImageData(w,h),dest=out.data
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
   const alpha=cutout?mask[i]:255;if(!alpha)continue
   let r=0,b=0,green=0,n=0
   for(let j=0;j<4;j++){
    const q=(2*y+(j>>1))*stride+x*8+(j&1)*4,id=map[q+offset]
    if(!id||id>8)continue
    if(id<=2){
     const u=map[q]*16+(map[q+1]>>4),v=4095-((map[q+1]&15)*256+map[q+2])
     const k=4*((id===1?u:Math.floor(u*1125/4096))+4096*(id===1?Math.floor(v*440/4096):460+Math.floor(v*825/4096)))
     r+=linear[atlas[k]];green+=linear[atlas[k+1]];b+=linear[atlas[k+2]]
    }else{r+=solids[id][0];green+=solids[id][1];b+=solids[id][2]}
    n++
   }
   for(let t=0;t<3;t++){
    const a=light[white[i+t]],z=light[black[i+t]],s=t===0?r:t===1?green:b
    const value=(n?z+s/(n*.8)*(a-z):a)*1.15
    const roll=gamma[Math.min(8192,Math.max(0,Math.round(value*1024)))]
    dest[i+t]=alpha===255?roll:Math.round(roll*255/alpha)
   }
   dest[i+3]=alpha
  }
  ctx.putImageData(out,0,0);c.dataset.paintEngine='mobile'
 }}
 if(!preview)(cutout?cuts:views).push(api)
 return api
}

async function view(name,c=$(name),cutout=0,preview=false){if(matchMedia('(pointer:coarse),(max-width:960px),(max-width:1100px) and (max-height:550px)').matches)return phoneView(name,c,cutout,preview);const gl=c.getContext('webgl2',{preserveDrawingBuffer:true});
if(!gl)throw Error('WebGL 2 unavailable');const pr=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(h);gl.attachShader(pr,h)}
gl.linkProgram(pr);gl.useProgram(pr);
const tex=(unit,src,f,mf)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mf||f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);return t};
const T=[0,1,2,4].map(u=>tex(u,null,gl.NEAREST));['W','K','M'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(pr,n),i));
const A=tex(3,null,gl.LINEAR,gl.LINEAR_MIPMAP_LINEAR);gl.uniform1i(gl.getUniformLocation(pr,'A'),3);gl.uniform1i(gl.getUniformLocation(pr,'T'),4);gl.uniform1i(gl.getUniformLocation(pr,'cutout'),cutout);
const api={dir:null,async set(dir){if(api.dir===dir)return;
const ims=await Promise.all(['_w.jpg','_k.jpg','_map.png'].concat(cutout?['_a.png']:[]).map(s=>img(dir+name+s)));
if(cutout){c.width=ims[0].width;c.height=ims[0].height}
[0,1,2].concat(cutout?[4]:[]).forEach((u,i)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,T[u==4?3:u]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ims[i])});api.dir=dir},
draw(){if(api.dir!==(cm&&cm.dir))return;gl.useProgram(pr);gl.uniform2i(gl.getUniformLocation(pr,'size'),c.width,c.height);
gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,A);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,at);gl.generateMipmap(gl.TEXTURE_2D);
const col=(k,def)=>({w:WHITE,s:'#bec4cc',c1:st.c1,c2:st.c2,c3:st.c3})[k=='auto'?def:k],sc=SCHEMES[st.s];
const eng=col(st.eng),bel=col(st.belly,sc.belly),spin=col(st.spin),intake=st.eng=='w'?(sc.belly=='w'&&st.s=='clean'?'#bec4cc':st.c1):st.eng=='c3'?st.c1:st.c3;
const sol=[WHITE,WHITE,WHITE,eng,intake,spin,bel,bel,st.eng=='w'?(st.s=='clean'?st.c1:st.c2):eng];
gl.uniform3fv(gl.getUniformLocation(pr,'solid'),sol.flatMap(h=>rgbv(h).map(v=>v/255)));gl.viewport(0,0,c.width,c.height);gl.drawArrays(gl.TRIANGLES,0,3)}};
if(!preview)(cutout?cuts:views).push(api);return api}
// ---------- controls
const PAL={'Guava':['#70142f','#cb3e54','#e8948c'],'Reef':['#08223f','#007686','#48bec0'],'Plum gold':['#2c163e','#84225c','#b88e42'],'Flag':['#12305c','#c8102e','#d9a441'],'Lagoon':['#005f6b','#00a3ad','#f2b134'],'Sunset':['#3b1f5e','#e0533d','#f5a623'],'Forest':['#0f3d2e','#2f7d4f','#c9b458'],'Jamaica':['#10251a','#009b3a','#fed100'],'Sky':['#1b3f8b','#3f8fd2','#9fd0f0'],'Coral':['#1f2a44','#f0635a','#f8b4a0'],'Graphite':['#1c1f26','#5a6270','#e0432f'],'Royal':['#14205c','#3a4fbf','#d4af61'],'Lime':['#14342b','#5b8c2a','#b5d33d'],'Magenta':['#3a0f3f','#b5176f','#f28ac0']};
const base={mark:'auto',size:1,pos:'front',ncol:'auto',reg:'',eng:'w',spin:'s',belly:'auto',pin:'n'};
const mk=(s,pal,n1,n2,font,extra)=>({...base,s,c1:PAL[pal][0],c2:PAL[pal][1],c3:PAL[pal][2],n1,n2,font,...extra});
const PRESETS={'Guava Air':mk('sweep','Guava','guava','air','clean'),'Reefhopper':mk('ribbon','Reef','REEFHOPPER','','wide'),'Steelpan':mk('rings','Plum gold','STEELPAN','express','clean'),'Island Link':mk('cheat','Flag','ISLAND','link','bold',{eng:'c1'}),
'Trade Wind':mk('wave','Lagoon','Trade Wind','','script',{pos:'big'}),'Ackee Jet':mk('blocks','Jamaica','ackee','jet','tech'),'Blue Peak':mk('belly','Sky','BLUE PEAK','','classic',{mark:'peaks'}),'Doctor Bird':mk('full','Forest','Doctor Bird','','serif',{mark:'hummingbird',pos:'big'})};
const DETAILS={eng:['Engines',{w:'White',c1:'Main',c2:'Second',c3:'Accent'}],spin:['Propeller hubs',{s:'Silver',w:'White',c1:'Main',c2:'Second',c3:'Accent'}],belly:['Belly fairing',{auto:'Match scheme',w:'White',c1:'Main',c2:'Second',c3:'Accent'}],pin:['Extra pinstripe',{n:'Off',y:'On'}]};
let queued=0,thumbT=0;
function paint(){if(!cm)return;fuselage();tail();views.forEach(f=>f.draw())}
function draw(){bar();if(!queued)queued=requestAnimationFrame(()=>{queued=0;paint()});clearTimeout(thumbT);thumbT=setTimeout(thumbs,250)}
const FIN0=[[0,610],[120,585],[268,510],[420,408],[495,338],[675,115],[765,72],[983,72],[768,757],[120,757],[148,720],[0,720]];
const trace=(c,pts)=>{c.beginPath();pts.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.closePath()};
function markThumb(cv){const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.save();c.scale(cv.width/760,cv.height/720);c.translate(-260,-50);trace(c,cm.fin||FIN0);c.clip();c.drawImage(at,0,460,1125,825,0,0,1125,825);c.restore()}
function schemeThumb(cv){const c=cv.getContext('2d'),s=cv.width/15,M=(x,z)=>[(x-13)*s,(6-z)*s];c.clearRect(0,0,cv.width,cv.height);
c.save();trace(c,(cm.fin||FIN0).map(([x,y])=>M(20.5+x/150,6-y/150)));c.clip();c.drawImage(at,0,460,1125,825,...M(20.5,6),7.5*s,5.5*s);c.restore();
c.save();trace(c,[[12,1.7],[23,1.7],[26.8,1.55],[26.8,1.15],[21.5,-.6],[12,-.8]].map(p=>M(...p)));c.clip();const u0=cm.u0;c.drawImage(at,u0*4096,0,(1-u0)*4096,440,...M(12,1.7),14.8*s,2.5*s);c.restore()}
function thumbs(){const open=root.querySelector('section:not([hidden])').dataset.t;if(open!='Scheme'&&open!='Tail')return;
const keep=st;
if(open=='Scheme')for(const b of $('schemes').children){st={...keep,s:b.dataset.k,n1:'',n2:'',reg:'',mark:'auto',size:1};fuselage();tail();schemeThumb(b.firstChild)}
else for(const b of $('marks').children){st={...keep,mark:b.dataset.k};tail();markThumb(b.firstChild)}
st=keep;fuselage();tail()}
function press(id,v){for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.k==v)}
function sync(){for(const k of['c1','c2','c3','font','pos','ncol','size','eng','spin','belly','pin'])$(k).value=st[k];press('schemes',st.s);press('marks',st.mark);draw()}
function button(parent,key,label,inner,on){const b=document.createElement('button');b.dataset.k=key;if(inner)b.append(inner);const t=document.createElement('span');t.textContent=label;b.append(t);b.onclick=on;$(parent).append(b)}
const cnv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const swatch=cols=>{const d=document.createElement('div');d.className='sw';for(const c of cols){const i=document.createElement('i');i.style.background=c;d.append(i)}return d};
for(const[n,p]of Object.entries(PRESETS))button('presets',n,n,swatch([p.c1,p.c2,p.c3]),()=>{const{n1,n2,reg,...look}=p;Object.assign(st,look);sync()});
for(const[k,v]of Object.entries(SCHEMES))button('schemes',k,v.n,cnv(200,82),()=>{st.s=k;sync()});
for(const[n,p]of Object.entries(PAL))button('palettes',n,n,swatch(p),()=>{[st.c1,st.c2,st.c3]=p;sync()});
button('marks','auto','Match scheme',cnv(95,90),()=>{st.mark='auto';sync()});
for(const[k,v]of Object.entries(MARKS))button('marks',k,v[0],cnv(95,90),()=>{st.mark=k;sync()});
for(const[k,v]of Object.entries(FONTS))$('font').add(new Option(v.n,k));
for(const[k,[n,o]]of Object.entries(DETAILS)){const l=document.createElement('label');l.textContent=n;const s=document.createElement('select');s.id=k;for(const[v,t]of Object.entries(o))s.add(new Option(t,v));l.append(s);$('details').append(l)}
function tab(t){for(const s of root.querySelectorAll('section'))s.hidden=s.dataset.t!=t;for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.textContent==t);if(ready)thumbs()}
for(const s of root.querySelectorAll('section')){const b=document.createElement('button');b.textContent=s.dataset.t;b.onclick=()=>tab(b.textContent);$('tabs').append(b)}
tab('Looks');
for(const k of['c1','c2','c3','font','pos','ncol','size','eng','spin','belly','pin'])$(k).oninput=e=>{st[k]=k=='size'?+e.target.value:e.target.value;draw()};
const pick=o=>{const a=Object.keys(o);return a[Math.random()*a.length|0]};
$('rand').onclick=()=>{const p=PAL[pick(PAL)];Object.assign(st,{s:pick(SCHEMES),c1:p[0],c2:p[1],c3:p[2],mark:pick(MARKS),font:pick(FONTS),pos:'front',ncol:'auto',size:1,eng:Math.random()<.3?'c1':'w',belly:'auto',pin:'n'});sync()};

// ---------- game side: ownership is per registration, payment in game money
const FREE_S=['cheat','clean'],FREE_M=['band','disc','none'],P_S=.25,P_M=.075,P_JOB=.15,P_OWN=.1,TYPES=Object.keys(MODELS);
const KEYS=['s','c1','c2','c3','mark','size','font','pos','ncol','eng','spin','belly','pin','n1','n2','reg'];
let loading=null,cur=null;
const eligible=()=>(S.fleet||[]).filter(f=>!f.pend&&TY[f.code]&&TYPES.includes(f.code)&&(typeof psOpen!=='function'||psOpen(f.code)));
const words=()=>{const a=String(S.name||'').trim().split(/\s+/);return a.length>1?[a.slice(0,-1).join(' '),a[a.length-1]]:[a[0]||'',''] };
const owned=(f,k)=>!!(f.dzOwn&&f.dzOwn[k]);
const priceS=(f,k)=>FREE_S.includes(k)||owned(f,'s:'+k)?0:P_S;
const priceM=(f,m,s)=>m=='auto'||FREE_M.includes(m)||m==SCHEMES[s].mark||owned(f,'m:'+m)?0:P_M;
const extra=f=>priceS(f,st.s)+priceM(f,st.mark,st.s),cost=f=>P_JOB+extra(f);
const inOwn=f=>obKey(f)===null&&f.lv==null;
const busy=f=>f.mx&&f.mx.until>now();
const design=()=>Object.fromEntries(KEYS.map(k=>[k,st[k]]));
const same=(a,b)=>!!a&&!!b&&KEYS.every(k=>a[k]===b[k]);
async function useModel(f){const m=MODELS[f.code];if(!m||m===cm&&views[0]&&views[0].dir===m.dir)return;ready=false;$('msg').textContent='Loading '+m.name+'…';cm=m;$('mdl').textContent=m.name;$('spin').parentElement.hidden=!!m.jet;
detail=await img(m.dir+'detail.png');await Promise.all(views.concat(cuts).map(v=>v.set(m.dir)));ready=true;$('msg').textContent=''}
function setAircraft(f){cur=f;if(MODELS[f.code]!==cm){cm=MODELS[f.code];$('mdl').textContent=cm.name}const[n1,n2]=words();const look=f.dz||company(f.reg,f.manufacturerLivery==='airline');
st={...base,...look,n1,n2,reg:f.reg};press('acs',f.reg);const im=$('ownimg');im.removeAttribute('src');picture(f.code,company(f.reg,f.manufacturerLivery==='airline')).catch(()=>lvMake(f.code,'s',LV(),true)).then(u=>{if(u&&cur===f)im.src=u});$('nm').textContent='Name on the aircraft: '+S.name+' (locked)';sync()}
function tag(btn,txt,free){let e=btn.querySelector('.price');if(!e){e=document.createElement('small');e.className='price';btn.append(e)}e.textContent=txt;e.classList.toggle('ok',free)}
function bar(){if(!cur)return;const f=cur,c=cost(f);
for(const b of $('schemes').children){const k=b.dataset.k,p=priceS(f,k);tag(b,p?'+'+money(p):FREE_S.includes(k)?'Included':'Owned',!p)}
for(const b of $('marks').children){const k=b.dataset.k,p=priceM(f,k,st.s);tag(b,p?'+'+money(p):k=='auto'||k==SCHEMES[st.s].mark||FREE_M.includes(k)?'Included':'Owned',!p)}
$('wallet').textContent='Cash '+money(S.cash)+' · each registration is painted and paid for separately'+(obBare(f)?' · '+f.reg+' is factory white':'');
const b=$('buy'),done=same(f.dz,design());
b.disabled=!ready||busy(f)||done||c>S.cash;
b.textContent=busy(f)?f.reg+' is in work':done?f.reg+' already wears this':c>S.cash?'Not enough cash · '+money(c):'Paint this design on '+f.reg+' · '+money(c);
$('bnote').textContent=busy(f)||done?'':money(P_JOB)+' paint job'+(extra(f)?' + '+money(extra(f))+' premium':'')+' · '+fmtD(6*MIN)+' out of service';
const o=$('own'),has=inOwn(f);o.disabled=busy(f)||has||P_OWN>S.cash;o.textContent=has?'Already wearing it':busy(f)?'In work':P_OWN>S.cash?'Not enough cash · '+money(P_OWN):'Paint '+f.reg+' · '+money(P_OWN)}
function paintOwn(){const f=(S.fleet||[]).find(x=>x.reg===cur.reg),n=now();if(!f||busy(f)||inOwn(f)||P_OWN>S.cash)return bar();
LG('Repaint').cash-=P_OWN;delete f.dz;delete f.sl;delete f.lv;f.pt=1;f.mx={kind:'R',until:n+6*MIN,from:n,cost:P_OWN,why:'Being painted'};cur=f;
log('Painting '+f.reg+' in airline colours for '+money(P_OWN));save();toast(f.reg+' is being painted');bar();render()}
function buy(){const f=(S.fleet||[]).find(x=>x.reg===cur.reg);if(!f)return toast('That aircraft has left the fleet',1);const c=cost(f),n=now();
if(busy(f))return toast('Aircraft is in work',1);if(c>S.cash)return toast('Not enough cash',1);
f.dzOwn=f.dzOwn||{};if(priceS(f,st.s))f.dzOwn['s:'+st.s]=1;if(priceM(f,st.mark,st.s))f.dzOwn['m:'+st.mark]=1;
LG('Livery').cash-=c;f.pt=1;f.dz=design();delete f.sl;f.mx={kind:'R',until:n+6*MIN,from:n,cost:c,why:'Being painted'};cur=f;
log('Painting '+f.reg+' in a new design for '+money(c));save();toast(f.reg+' is being painted');bar();render();pic(f)}
// ---------- fleet pictures (transparent side view, made when first needed)
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')
function company(reg='',applyAirlinePaint=false){
 const d=S.setupPaint||{s:'cheat',c1:LV().c1,c2:LV().c2,c3:'#d9a441',mark:'none'}
 const white=d.blank&&!applyAirlinePaint;
 return {...base,...d,font:d.font||'clean',n1:white&&d.resetName===S.name?'':S.name,n2:'',reg,
 ...(applyAirlinePaint&&d.blank&&d.s==='clean'?{s:'cheat'}:{}),
 ...(white?{c1:WHITE,c2:WHITE,c3:WHITE}:{})}
}
function pic(f){
 return '<img data-lvc="'+esc(f.code)+'|s||1" data-obreg="'+esc(f.reg||'')+'|'+esc(f.code)+'" alt="'+esc(f.code)+'" style="width:100%;display:block">'
}
const cutC=document.createElement('canvas'),out=document.createElement('canvas')
out.width=1000;out.height=380
const pictures=new Map(),waiting=new Map(),pending=new WeakMap()
let cutter,fonts
async function renderCut(c,d){
 const m=MODELS[c]
 cutter??=await view('cut',cutC,1,true)
 if(prevCode!==c){for(const k of Object.keys(IC))if(k.startsWith('m/')&&!k.startsWith(m.dir))delete IC[k];prevCode=c}
 const [layer]=await Promise.all([img(m.dir+'detail.png'),cutter.set(m.dir),fonts??=loadFaces()])
 const saved=[cm,st,detail]
 try{
  cm=m;st={...base,...d};detail=layer
  fuselage();tail();cutter.draw()
  const g=out.getContext('2d'),[x,y,right]=m.box,w=right-x
  g.clearRect(0,0,1000,380);g.drawImage(cutC,x,y,w,w*cutC.height/cutC.width)
 }finally{[cm,st,detail]=saved}
 const blob=await new Promise(r=>out.toBlob(r,'image/png'))
 if(!blob)throw Error('Aircraft export failed')
 const url=URL.createObjectURL(blob)
 pictures.set(JSON.stringify([c,d]),url)
 if(pictures.size>48){
  const visible=new Set(Array.from(document.images,i=>i.src))
  for(const [key,src] of pictures)if(!visible.has(src)&&src!==url){pictures.delete(key);URL.revokeObjectURL(src);if(pictures.size<=48)break}
 }
 return url
}
function picture(c,d){
 const key=JSON.stringify([c,d])
 if(pictures.has(key))return Promise.resolve(pictures.get(key))
 if(!waiting.has(key)){
  const job=chain.then(()=>renderCut(c,d)).finally(()=>waiting.delete(key))
  chain=job.catch(()=>{})
  waiting.set(key,job)
 }
 return waiting.get(key)
}
const observer=new IntersectionObserver(entries=>{
 for(const {target:el,isIntersecting} of entries)if(isIntersecting){
  observer.unobserve(el)
  const task=pending.get(el)
  if(task&&el.isConnected)task()
 }
},{rootMargin:'240px'})
function decorate(el){
 const tag=el.dataset.lvc,[c,v,rid]=tag.split('|')
 const reg=(el.dataset.obreg||'').split('|')[0],f=reg&&S.fleet.find(x=>x.reg===reg&&x.code===c)
 if(rid||el.dataset.failedPaint===tag||f&&(f.sl||obBare(f)))return false
 if(!MODELS[c])return false
 const d=f?.dz||company(reg,f?.manufacturerLivery==='airline'),key=JSON.stringify([c,d])
 if(el.dataset.paint===key)return true
 el.dataset.paint=key
 el.style.opacity='';if(!el.dataset.painted)el.src='img/clean/'+(MODELS[c].dir?c:'AT76')+'_side.webp'
 const apply=url=>{if(el.isConnected&&el.dataset.lvc===tag&&el.dataset.paint===key){el.src=url;el.dataset.painted=c}}
 if(pictures.has(key)){apply(pictures.get(key));return true}
 pending.set(el,()=>picture(c,d).then(apply).catch(err=>{
  if(el.isConnected&&el.dataset.lvc===tag){el.dataset.failedPaint=tag;lvScan()}
  console.warn('Using standard aircraft artwork',c,err)
 }))
 // The Home hero must paint even if a containing frame is outside the viewport.
 if(el.closest('.dSky')){
  observer.unobserve(el)
  const task=pending.get(el)
  pending.delete(el)
  task()
 }else observer.observe(el)
 return true
}


async function loadFaces(){
const faces=[['Mont','mont.ttf',{weight:'100 900'}],['Mont','monti.ttf',{weight:'100 900',style:'italic'}],['Anton','anton.ttf'],['Archivo','archivo.ttf'],['Serif','serif.woff2',{weight:'700',style:'italic'}],['Script','script.woff2'],['Brush','brush.woff2'],['Classic','classic.woff2',{weight:'700'}],['Tech','tech.woff2',{weight:'800',style:'italic'}],['Round','round.woff2',{weight:'700'}]];
await Promise.all(faces.map(async([n,f,d])=>{const x=new FontFace(n,`url(${BASE}fonts/${f})`,d||{});document.fonts.add(await x.load())}));
}
function load(){return loading||(loading=(async()=>{await (fonts??=loadFaces());await view('hero');await view('side');ready=true;$('msg').textContent=''
})().catch(e=>{loading=null;$('msg').textContent='Could not load the livery shop: '+e.message;throw e}))}
async function open(reg,code){const list=eligible();
if(!list.length)return toast('Add an aircraft of an open model to your fleet first, then paint it here.',1);
if(code&&!reg){const m=list.find(x=>x.code===code);if(!m)return toast('You don\'t own a '+(MODELS[code]?MODELS[code].name:'')+' yet. Add one to your fleet first.',1);reg=m.reg}
$('wrap').style.display='block';$('acs').textContent='';
for(const f of list)button('acs',f.reg,f.reg,null,async()=>{setAircraft(f);await useModel(f);setAircraft(f);sync();thumbs()});
const f=list.find(x=>x.reg===reg)||list.find(x=>x.reg===(cur&&cur.reg))||list[0];
setAircraft(f);try{await load();await useModel(f);setAircraft(f);sync();thumbs()}catch(e){}}
$('back').onclick=()=>{$('wrap').style.display='none';render()};
$('buy').onclick=buy;$('own').onclick=paintOwn;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-obp-open]');if(!b)return;e.stopPropagation();open(null,b.dataset.obpOpen&&b.dataset.obpOpen!=='1'?b.dataset.obpOpen:null)},true);
const catalogue=['B38M','A20N','AT76',...TYPES.filter(k=>!['B38M','A20N','AT76'].includes(k))]
let sample='B38M',angle='side',sequence=0,chain=Promise.resolve(),fontReady
const stages={};let prevCode
async function previewLayer(code,v,design,target,token){
 const model=MODELS[code];if(prevCode!==code){for(const k of Object.keys(IC))if(k.startsWith('m/')&&!k.startsWith(model.dir))delete IC[k];prevCode=code}
 if(!stages[v]){
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=v==='hero'?800:520
 const engine=await view(v,canvas,0,true)
 stages[v]={canvas,engine}
 }
 const {canvas,engine}=stages[v]
 fontReady??=Promise.all([['mont.ttf','normal'],['monti.ttf','italic']].map(async([file,style])=>{
 const face=new FontFace('Mont','url(studio/fonts/'+file+')',{weight:'100 900',style})
 document.fonts.add(await face.load())
 }))
 const [layer]=await Promise.all([img(model.dir+'detail.png'),engine.set(model.dir),fontReady])
 if(token!==sequence||!target.isConnected)return
 const saved=[cm,st,detail]
 try{
 cm=model;st=design;detail=layer
 fuselage();tail();engine.draw()
 const ctx=target.getContext('2d')
 target.width=canvas.width;target.height=canvas.height;ctx.drawImage(canvas,0,0);target.dataset.engine=canvas.dataset.paintEngine||"webgl"
 }finally{[cm,st,detail]=saved}
}
const factory=()=>({c1:'#163950',c2:'#2dd4bf',c3:'#ffbf54',s:'clean',mark:'none',blank:true})
class StartPaint extends HTMLElement{
 connectedCallback(){
 this.d={...factory(),...S.setupPaint}
 this.innerHTML='<div class="spHead"><b>Airline livery</b><button type="button" data-reset>Reset to white</button></div><div class="spPreview"><img alt="Factory white aircraft" src="img/clean/'+(MODELS[sample].dir?sample:'AT76')+'_side.webp"><canvas hidden></canvas></div><div class="spHead"><select aria-label="Preview aircraft">'+catalogue.map(c=>'<option value="'+c+'">'+esc(TY[c]?.[1]||MODELS[c].name)+' · '+c+'</option>').join('')+'</select><button type="button" data-angle></button></div><small role="status"></small><div class="spColors"></div><div class="spFields"><label>Pattern<select data-key="s">'+Object.keys(SCHEMES).map(k=>'<option value="'+k+'">'+SCHEMES[k].n+'</option>').join('')+'</select></label><label>Tail mark<select data-key="mark"><option value="none">None</option><option value="auto">Match pattern</option>'+Object.keys(MARKS).filter(k=>k!=='none'&&k!=='auto').map(k=>'<option value="'+k+'">'+MARKS[k][0]+'</option>').join('')+'</select></label></div>'
 const q=s=>this.querySelector(s)
 q('select').value=sample
 q('select').onchange=e=>{sample=e.target.value;this.preview()}
 q('button[data-angle]').onclick=()=>{angle=angle==='side'?'hero':'side';this.preview()}
 q('[data-reset]').onclick=()=>{this.d={...factory(),resetName:document.getElementById('ac_nm')?.value.trim()};this.commit()}
 this.querySelectorAll('[data-key]').forEach(el=>el.onchange=()=>this.change(el.dataset.key,el.value))
 for(const [k,label] of [['c1','Main colour'],['c2','Accent colour'],['c3','Detail colour']]){
 const row=document.createElement('div')
 row.innerHTML='<label>'+label+'<input type="color" aria-label="'+label+'"></label>'+['#f8fafc','#163950','#0074c9','#793ed4','#d6234a','#ff791d','#ffbf54','#27b478','#2dd4bf'].map(col=>'<button type="button" title="'+label+' '+col+'" aria-label="'+label+' '+col+'" data-col="'+col+'" style="--paint:'+col+'"></button>').join('')
 row.dataset.channel=k
 row.querySelector('input').oninput=e=>this.change(k,e.target.value)
 row.querySelectorAll('button').forEach(b=>b.onclick=()=>this.change(k,b.dataset.col))
 q('.spColors').append(row)
 }
 const frame=document.createElement('section')
frame.className='cdStage'
const heads=this.querySelectorAll('.spHead')
heads[0].querySelector('b').outerHTML='<b data-modelname></b>'
const enlarge=document.createElement('button')
enlarge.type='button';enlarge.dataset.enlarge='';enlarge.textContent='⤢ Enlarge'
heads[0].append(enlarge)
const preview=q('.spPreview')
frame.append(heads[0],preview,heads[1],q('small'))
this.prepend(frame)
const modal=document.createElement('dialog')
modal.className='cdZoom'
modal.innerHTML='<div class="spHead"><b></b><button type="button">Close ×</button></div><canvas></canvas>'
frame.append(modal)
enlarge.onclick=()=>{
 const src=preview.querySelector('canvas'),dst=modal.querySelector('canvas')
 if(src.hidden)return
 dst.width=src.width;dst.height=src.height;dst.getContext('2d').drawImage(src,0,0)
 modal.querySelector('b').textContent=q('[data-modelname]').textContent
 modal.showModal()
}
modal.querySelector('button').onclick=()=>modal.close()
const edit=document.createElement('section');edit.className='cdEdit'
edit.append(q('.spColors'),q('.spFields'))
const advanced=document.createElement('details')
advanced.innerHTML='<summary>Advanced paint settings</summary><div class="spFields"></div>'
for(const [key,title,options] of [['font','Lettering',{clean:'Clean',wide:'Spaced capitals'}],['pos','Name position',{front:'Forward',rear:'Rear',big:'Large'}],['eng','Engines',{w:'White',c1:'Main',c2:'Accent',c3:'Detail'}],['belly','Belly fairing',{auto:'Match pattern',w:'White',c1:'Main',c2:'Accent',c3:'Detail'}],['pin','Pinstripes',{n:'Off',y:'On'}]]){
 const label=document.createElement('label')
 label.innerHTML=title+'<select data-key="'+key+'">'+Object.entries(options).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select>'
 const sel=label.querySelector('select')
 sel.onchange=()=>this.change(key,sel.value)
 advanced.querySelector('div').append(label)
}
edit.append(advanced,heads[0].querySelector('[data-reset]'))
this.append(edit)

 this.syncFields();this.preview()
 }
 change(k,v){
 if(['c1','c2','c3'].includes(k)&&this.d.s==='clean'){this.d.s='cheat';if(k==='c3')this.d.mark='auto'}
 this.d[k]=v;this.d.blank=false;this.commit()
 }
 syncFields(){
 this.querySelectorAll('[data-key]').forEach(el=>el.value=this.d[el.dataset.key]??({font:'clean',eng:'w',pos:'front',belly:'auto',pin:'n'})[el.dataset.key])
 for(const row of this.querySelectorAll('[data-channel]')){
 const col=this.d[row.dataset.channel];row.querySelector('input').value=col
 row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(!this.d.blank&&b.dataset.col===col)))
 }
 }
 commit(){
 const d=this.d
 S.setupPaint={...d}
 const p=({clean:'none',sweep:'sweep',belly:'belly',wave:'wave',fade:'fade',ribbon:'wave',full:'top',blocks:'chev',rings:'band',speed:'flash',pins:'cheat2',swoosh:'sweep',rear:'lower'})[d.s]||'cheat'
 S.lv={...S.lv,c1:d.blank?'#ffffff':d.c1,c2:d.blank?'#ffffff':d.c2,c3:d.c3,p,l:LVL.some(m=>m[0]===d.mark)?d.mark:'none'}
 S.livery=S.lv.c1;save();this.syncFields();this.preview()
 }
 preview(){
 const id=++sequence,v=angle,c=sample,d=this.d,cv=this.querySelector('canvas'),note=this.querySelector('small')
 const name=document.getElementById('ac_nm')?.value.trim()||''
 const isWhite=d.blank&&(!name||d.resetName===name)
 const style={...base,...d,font:d.font||'clean',n1:isWhite?'':name,n2:'',reg:'',...(d.blank?{c1:WHITE,c2:WHITE,c3:WHITE}:{})}
 this.querySelector('[data-modelname]').textContent=TY[c]?.[1]||MODELS[c].name;this.querySelector('button[data-angle]').textContent=v==='side'?'Front ¾ view':'Side view'
 const next=this.closest('#createDesk')?.querySelector('footer .pri')
 if(next)next.disabled=true
 note.textContent='Updating preview…'
 clearTimeout(this.timer)
 this.timer=setTimeout(()=>{
 chain=chain.then(async()=>{
 if(id!==sequence||!this.isConnected)return
 await previewLayer(c,v,style,cv,id)
 if(id!==sequence||!this.isConnected)return
 this.querySelector('img').hidden=true;cv.hidden=false;cv.dataset.model=c;cv.dataset.view=v
 cv.setAttribute('aria-label',(TY[c]?.[1]||c)+' · '+(name||'Livery preview'))
 note.textContent=(isWhite?'Factory white':'Live preview')+' · No purchase or repaint charge'
 }).catch(err=>{if(id===sequence)note.textContent='Preview unavailable · '+err.message;console.warn('Preview',err)}).finally(()=>{if(next&&id===sequence)next.disabled=false})
 },65)
 }
}
customElements.define('ob-start-paint',StartPaint)
document.addEventListener('input',e=>{if(e.target.id==='ac_nm'){const el=document.querySelector('ob-start-paint');if(el){if(el.d.resetName){delete el.d.resetName;el.commit()}else el.preview()}}})




window.OBP={open,pic,eligible,decorate};lvScan();
})();
