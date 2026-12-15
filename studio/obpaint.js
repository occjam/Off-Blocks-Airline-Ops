/* Off Blocks livery shop (ATR 72). Loaded after the game script; uses S, TY, money, toast, log, save, render. */
(()=>{'use strict';
const BASE='studio/';
const host=document.createElement('div');host.id='obp';document.body.appendChild(host);
const root=host.attachShadow({mode:'open'});let ready=false;
root.innerHTML="<style>\n:host{all:initial}#wrap{position:fixed;inset:0;z-index:900;overflow:auto;background:var(--bg,#0a1016);color:var(--tx,#d9e3ec);font:15px system-ui,sans-serif;display:none}\nmain{max-width:1100px;margin:auto;padding:0 12px 24px}\nh1{font-size:18px;margin:0;padding:12px 0 8px;display:flex;justify-content:space-between;align-items:center;gap:8px}\n#stage{position:sticky;top:0;background:var(--bg,#0a1016);z-index:2;padding-bottom:4px}\ncanvas.v{width:100%;display:block;border-radius:10px;margin-bottom:6px;background:#222a36}\n@media (min-width:900px){#stage{position:static}}\n@media (max-height:560px){#stage{position:static}}\nnav{display:flex;gap:6px;overflow-x:auto;margin:6px 0 10px}\nbutton{background:var(--panel,#111a23);color:var(--tx,#d9e3ec);border:1px solid var(--line,#223140);border-radius:8px;padding:8px 12px;font:inherit;white-space:nowrap}\nbutton[aria-pressed=true]{border-color:var(--teal,#2dd4bf);background:rgba(45,212,191,.18)}\n.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}\n.grid button{padding:6px 4px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;white-space:normal}\n.grid canvas{max-width:100%;border-radius:4px}\n.row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}\nlabel{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mut,#7d91a4)}\ninput[type=text],select{background:var(--panel,#111a23);color:var(--tx,#d9e3ec);border:1px solid var(--line,#223140);border-radius:8px;padding:8px;font:inherit}\ninput[type=color]{width:72px;height:40px;border:0;background:none;padding:0}\n.sw{display:flex;gap:2px}.sw i{width:24px;height:24px;border-radius:4px;display:block}\nsection[hidden]{display:none}\n#ownbox{background:var(--panel,#111a23);border:1px solid var(--line,#223140);border-radius:12px;padding:10px;margin-bottom:10px;max-width:520px}#ownimg{display:block;width:100%;min-height:60px}#own{width:100%;margin-top:6px;border-color:var(--teal,#2dd4bf);font-weight:700}#own:disabled{opacity:.45}\n.price{font-size:11px;font-weight:700;color:var(--amber,#fbbf24)}.price.ok{color:var(--teal,#2dd4bf)}\n#acs{display:flex;gap:6px;overflow-x:auto;margin:0 0 8px}#acs button{font-size:13px}\n#buybar{position:sticky;bottom:0;background:var(--bg,#0a1016);padding:8px 0;z-index:3}\n#buy{width:100%;height:48px;font-weight:700;background:var(--teal,#2dd4bf);color:#06201c;border:0}#buy:disabled{opacity:.45}\n.note{font-size:12px;color:var(--mut,#7d91a4);margin:4px 0}</style><div id=\"wrap\"><main>\n<h1><button id=\"back\">&#8249; Back</button><span>Livery shop <small style=\"color:var(--mut,#7d91a4);font-weight:400\">ATR 72</small></span><button id=\"rand\">Surprise me</button></h1>\n<div class=\"note\" id=\"wallet\"></div><div id=\"acs\"></div><div id=\"ownbox\"><b>Your airline livery</b><img id=\"ownimg\" alt=\"Your airline livery\"><button id=\"own\"></button></div><div class=\"note\"><b>Or a new design</b></div><div id=\"stage\"><canvas class=\"v\" id=\"hero\" width=\"1600\" height=\"800\"></canvas>\n<canvas class=\"v\" id=\"side\" width=\"1600\" height=\"520\"></canvas></div>\n<p id=\"msg\">Loading\u2026</p>\n<nav id=\"tabs\"></nav><section data-t=\"Looks\"><div class=\"grid\" id=\"presets\"></div></section>\n<section data-t=\"Scheme\"><div class=\"grid\" id=\"schemes\"></div></section>\n<section data-t=\"Colours\"><div class=\"row\">\n<label>Main<input type=\"color\" id=\"c1\"></label><label>Second<input type=\"color\" id=\"c2\"></label><label>Accent<input type=\"color\" id=\"c3\"></label></div>\n<div class=\"grid\" id=\"palettes\"></div></section>\n<section data-t=\"Tail\"><div class=\"row\"><label>Mark size<input type=\"range\" id=\"size\" min=\"0.6\" max=\"1.4\" step=\"0.05\"></label></div><div class=\"grid\" id=\"marks\"></div></section>\n<section data-t=\"Name\"><div class=\"row\">\n<div class=\"note\" id=\"nm\"></div></div><div class=\"row\">\n<label>Font<select id=\"font\"></select></label>\n<label>Position<select id=\"pos\"><option value=\"front\">Front</option><option value=\"big\">Large, along the side</option></select></label>\n<label>Name colour<select id=\"ncol\"><option value=\"auto\">Automatic</option><option value=\"w\">White</option><option value=\"c1\">Main</option><option value=\"c2\">Second</option><option value=\"c3\">Accent</option></select></label></div></section>\n<section data-t=\"Details\"><div class=\"row\" id=\"details\"></div></section>\n<div id=\"buybar\"><button id=\"buy\"></button><div class=\"note\" id=\"bnote\"></div></div></main>\n</div>";
for(const t of['click','input','change'])host.addEventListener(t,e=>e.stopPropagation());

const $=i=>root.getElementById(i);
const WHITE='#eef0f2';
const rgbv=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const mix=(a,b,k)=>{const A=rgbv(a),B=rgbv(b);return'#'+A.map((v,i)=>Math.round(v*(1-k)+B[i]*k).toString(16).padStart(2,'0')).join('')};
const lum=h=>{const[r,g,b]=rgbv(h);return(.299*r+.587*g+.114*b)/255};
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const at=document.createElement('canvas');at.width=4096;at.height=1300;const g=at.getContext('2d',{willReadFrequently:true});
let st,detail;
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
const POS={front:[.174,.310,.775,74],rear:[.555,.755,.775,74],big:[.50,.765,.34,270]};
function titles(){const f=FONTS[st.font],[u0,u1,base,start]=POS[st.pos],tr=f.tr||0,max=X(u1)-X(u0);
if(!st.n1&&!st.n2)return;
let size=start*(f.sc||1),w;const parts=[[st.n1,f.a],[st.n2,f.b]].filter(p=>p[0]);
const set=p=>{g.font=`${p[1][2]||''} ${p[1][1]} ${size}px ${p[1][0]}`;g.letterSpacing=(tr*size)+'px'};
const measure=()=>parts.reduce((t,p)=>(set(p),t+g.measureText(p[0]).width),0)+(parts.length-1)*size*.25;
w=measure();if(w>max){size*=max/w;w=measure()}
const dark=darkUnder(X(u0),Y(base)-size*.7,w,size*.7);
parts.forEach(p=>p[2]=st.ncol!='auto'?(st.ncol=='w'?'#ffffff':st[st.ncol]):dark?'#ffffff':p[0]===st.n2&&st.n1?(lum(st.c2)<.6?st.c2:'#1b2330'):(lum(st.c1)<.55?st.c1:'#1b2330'));
let x=X(u0);for(const p of parts){set(p);g.fillStyle=p[2];g.fillText(p[0],x,Y(base));x+=g.measureText(p[0]).width+size*.25}g.letterSpacing='0px'}
function regmark(){if(!st.reg)return;g.font='700 54px Mont';const w=g.measureText(st.reg).width,x=X(.782),y=Y(.76);
g.fillStyle=darkUnder(x,y-28,w,28)?'#ffffff':'#1b2330';g.fillText(st.reg.toUpperCase(),x,y)}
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
uniform sampler2D W,K,M,A,T;uniform int cutout;uniform vec3 solid[9];uniform ivec2 size;out vec4 o;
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
const views=[],cuts=[];
const img=async u=>createImageBitmap(await(await fetch(BASE+u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
async function view(name,c=$(name),cutout=0){const gl=c.getContext('webgl2',{preserveDrawingBuffer:true});
const pr=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(h);gl.attachShader(pr,h)}
gl.linkProgram(pr);gl.useProgram(pr);
const ims=await Promise.all(['_w.jpg','_k.jpg','_map.png'].concat(cutout?['_a.png']:[]).map(s=>img(name+s)));
const tex=(unit,src,f,mf)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mf||f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);return t};
['W','K','M'].forEach((n,i)=>{tex(i,ims[i],gl.NEAREST);gl.uniform1i(gl.getUniformLocation(pr,n),i)});
const A=tex(3,null,gl.LINEAR,gl.LINEAR_MIPMAP_LINEAR);gl.uniform1i(gl.getUniformLocation(pr,'A'),3);
gl.uniform2i(gl.getUniformLocation(pr,'size'),c.width,c.height);gl.uniform1i(gl.getUniformLocation(pr,'cutout'),cutout);if(cutout){tex(4,ims[3],gl.NEAREST);gl.uniform1i(gl.getUniformLocation(pr,'T'),4)}
(cutout?cuts:views).push(()=>{gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,A);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,at);gl.generateMipmap(gl.TEXTURE_2D);
const col=(k,def)=>({w:WHITE,s:'#bec4cc',c1:st.c1,c2:st.c2,c3:st.c3})[k=='auto'?def:k],sc=SCHEMES[st.s];
const eng=col(st.eng),bel=col(st.belly,sc.belly),spin=col(st.spin),intake=st.eng=='w'?(sc.belly=='w'&&st.s=='clean'?'#bec4cc':st.c1):st.eng=='c3'?st.c1:st.c3;
const sol=[WHITE,WHITE,WHITE,eng,intake,spin,bel,bel,st.eng=='w'?(st.s=='clean'?st.c1:st.c2):eng];
gl.uniform3fv(gl.getUniformLocation(pr,'solid'),sol.flatMap(h=>rgbv(h).map(v=>v/255)));gl.viewport(0,0,c.width,c.height);gl.drawArrays(gl.TRIANGLES,0,3)})}
// ---------- controls
const PAL={'Guava':['#70142f','#cb3e54','#e8948c'],'Reef':['#08223f','#007686','#48bec0'],'Plum gold':['#2c163e','#84225c','#b88e42'],'Flag':['#12305c','#c8102e','#d9a441'],'Lagoon':['#005f6b','#00a3ad','#f2b134'],'Sunset':['#3b1f5e','#e0533d','#f5a623'],'Forest':['#0f3d2e','#2f7d4f','#c9b458'],'Jamaica':['#10251a','#009b3a','#fed100'],'Sky':['#1b3f8b','#3f8fd2','#9fd0f0'],'Coral':['#1f2a44','#f0635a','#f8b4a0'],'Graphite':['#1c1f26','#5a6270','#e0432f'],'Royal':['#14205c','#3a4fbf','#d4af61'],'Lime':['#14342b','#5b8c2a','#b5d33d'],'Magenta':['#3a0f3f','#b5176f','#f28ac0']};
const base={mark:'auto',size:1,pos:'front',ncol:'auto',reg:'',eng:'w',spin:'s',belly:'auto',pin:'n'};
const mk=(s,pal,n1,n2,font,extra)=>({...base,s,c1:PAL[pal][0],c2:PAL[pal][1],c3:PAL[pal][2],n1,n2,font,...extra});
const PRESETS={'Guava Air':mk('sweep','Guava','guava','air','clean'),'Reefhopper':mk('ribbon','Reef','REEFHOPPER','','wide'),'Steelpan':mk('rings','Plum gold','STEELPAN','express','clean'),'Island Link':mk('cheat','Flag','ISLAND','link','bold',{eng:'c1'}),
'Trade Wind':mk('wave','Lagoon','Trade Wind','','script',{pos:'big'}),'Ackee Jet':mk('blocks','Jamaica','ackee','jet','tech'),'Blue Peak':mk('belly','Sky','BLUE PEAK','','classic',{mark:'peaks'}),'Doctor Bird':mk('full','Forest','Doctor Bird','','serif',{mark:'hummingbird',pos:'big'})};
const DETAILS={eng:['Engines',{w:'White',c1:'Main',c2:'Second',c3:'Accent'}],spin:['Propeller hubs',{s:'Silver',w:'White',c1:'Main',c2:'Second',c3:'Accent'}],belly:['Belly fairing',{auto:'Match scheme',w:'White',c1:'Main',c2:'Second',c3:'Accent'}],pin:['Extra pinstripe',{n:'Off',y:'On'}]};
let queued=0,thumbT=0;
function paint(){fuselage();tail();views.forEach(f=>f())}
function draw(){bar();if(!queued)queued=requestAnimationFrame(()=>{queued=0;paint()});clearTimeout(thumbT);thumbT=setTimeout(thumbs,250)}
const FIN=[[0,610],[120,585],[268,510],[420,408],[495,338],[675,115],[765,72],[983,72],[768,757],[120,757],[148,720],[0,720]];
const trace=(c,pts)=>{c.beginPath();pts.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.closePath()};
function markThumb(cv){const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.save();c.scale(cv.width/760,cv.height/720);c.translate(-260,-50);trace(c,FIN);c.clip();c.drawImage(at,0,460,1125,825,0,0,1125,825);c.restore()}
function schemeThumb(cv){const c=cv.getContext('2d'),s=cv.width/15,M=(x,z)=>[(x-13)*s,(6-z)*s];c.clearRect(0,0,cv.width,cv.height);
c.save();trace(c,FIN.map(([x,y])=>M(20.5+x/150,6-y/150)));c.clip();c.drawImage(at,0,460,1125,825,...M(20.5,6),7.5*s,5.5*s);c.restore();
c.save();trace(c,[[12,1.7],[23,1.7],[26.8,1.55],[26.8,1.15],[21.5,-.6],[12,-.8]].map(p=>M(...p)));c.clip();const u0=12/26.8;c.drawImage(at,u0*4096,0,(1-u0)*4096,440,...M(12,1.7),14.8*s,2.5*s);c.restore()}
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
const FREE_S=['cheat','clean'],FREE_M=['band','disc','none'],P_S=.25,P_M=.075,P_JOB=.15,P_OWN=.1,TYPES=['AT72','AT73','AT75','AT76'];
const KEYS=['s','c1','c2','c3','mark','size','font','pos','ncol','eng','spin','belly','pin','n1','n2','reg'];
let loading=null,cur=null;
const eligible=()=>(S.fleet||[]).filter(f=>!f.pend&&TY[f.code]&&TYPES.includes(f.code));
const words=()=>{const a=String(S.name||'').trim().split(/\s+/);return a.length>1?[a.slice(0,-1).join(' '),a[a.length-1]]:[a[0]||'',''] };
const owned=(f,k)=>!!(f.dzOwn&&f.dzOwn[k]);
const priceS=(f,k)=>FREE_S.includes(k)||owned(f,'s:'+k)?0:P_S;
const priceM=(f,m,s)=>m=='auto'||FREE_M.includes(m)||m==SCHEMES[s].mark||owned(f,'m:'+m)?0:P_M;
const extra=f=>priceS(f,st.s)+priceM(f,st.mark,st.s),cost=f=>P_JOB+extra(f);
const inOwn=f=>obKey(f)===null&&f.lv==null;
const busy=f=>f.mx&&f.mx.until>now();
const design=()=>Object.fromEntries(KEYS.map(k=>[k,st[k]]));
const same=(a,b)=>!!a&&!!b&&KEYS.every(k=>a[k]===b[k]);
function setAircraft(f){cur=f;const[n1,n2]=words();const look=f.dz||{...base,s:'cheat',c1:LV().c1,c2:LV().c2,c3:'#d9a441',font:'clean'};
st={...base,...look,n1,n2,reg:f.reg};press('acs',f.reg);const im=$('ownimg');im.removeAttribute('src');lvMake(f.code,'s',LV(),true).then(u=>{if(u&&cur===f)im.src=u});$('nm').textContent='Name on the aircraft: '+S.name+' (locked)';sync()}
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
const cache={},queue=[],cutC=document.createElement('canvas'),out=document.createElement('canvas');cutC.width=1514;cutC.height=453;out.width=1000;out.height=380;
const keyOf=d=>KEYS.map(k=>d[k]).join('|');
function pic(f){const k=keyOf(f.dz);if(!(k in cache)){cache[k]='';queue.push({k,d:f.dz});pump()}
return '<img alt="" data-obp="'+esc(k)+'" src="'+(cache[k]||'img/clean/AT76_side.webp')+'" style="width:100%;display:block">'}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
let pumping=false;
async function pump(){if(pumping||!queue.length)return;pumping=true;
try{await load();
while(queue.length){const{k,d}=queue.shift(),keep=st;st={...base,...d};fuselage();tail();cuts.forEach(f=>f());
const g2=out.getContext('2d');g2.clearRect(0,0,1000,380);g2.drawImage(cutC,25,48,950,950*453/1514);st=keep;
if(st){fuselage();tail();views.forEach(f=>f())}
const blob=await new Promise(r=>out.toBlob(r,'image/png'));cache[k]=URL.createObjectURL(blob);
document.querySelectorAll('img[data-obp]').forEach(i=>{if(i.dataset.obp===k)i.src=cache[k]})}
}catch(e){queue.length=0;for(const k in cache)if(!cache[k])delete cache[k];console.warn('livery picture',e)}
pumping=false}
function load(){return loading||(loading=(async()=>{
const faces=[['Mont','mont.ttf',{weight:'100 900'}],['Mont','monti.ttf',{weight:'100 900',style:'italic'}],['Anton','anton.ttf'],['Archivo','archivo.ttf'],['Serif','serif.woff2',{weight:'700',style:'italic'}],['Script','script.woff2'],['Brush','brush.woff2'],['Classic','classic.woff2',{weight:'700'}],['Tech','tech.woff2',{weight:'800',style:'italic'}],['Round','round.woff2',{weight:'700'}]];
await Promise.all(faces.map(async([n,f,d])=>{const x=new FontFace(n,`url(${BASE}fonts/${f})`,d||{});document.fonts.add(await x.load())}));
detail=await img('detail.png');await view('hero');await view('side');await view('cut',cutC,1);ready=true;$('msg').textContent=''
})().catch(e=>{loading=null;$('msg').textContent='Could not load the livery shop: '+e.message;throw e}))}
async function open(reg){const list=eligible();
if(!list.length)return toast('The livery shop paints ATR 72s. Add one to your fleet first.',1);
$('wrap').style.display='block';$('acs').textContent='';
for(const f of list)button('acs',f.reg,f.reg,null,()=>setAircraft(f));
const f=list.find(x=>x.reg===reg)||list.find(x=>x.reg===(cur&&cur.reg))||list[0];
setAircraft(f);try{await load();sync();thumbs()}catch(e){}}
$('back').onclick=()=>{$('wrap').style.display='none';render()};
$('buy').onclick=buy;$('own').onclick=paintOwn;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-obp-open]');if(!b)return;e.stopPropagation();open()},true);
window.OBP={open,pic,eligible};
})();
