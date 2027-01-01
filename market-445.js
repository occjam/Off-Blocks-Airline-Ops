/* Market redesign (staging): illustrated cards, lease-only at start, buying used unlocks at Level BUYLV */
(function(){
  const BUYLV=3;
  const LLK={sky:1,trw:1,cwl:1,irb:2,usl:2,shn:3,gul:3,sgp:4,cnl:4,nor:5,mer:6};
  const lesLocked=id=>{try{return !DEV&&lvLevel()<(LLK[id]||1)}catch(e){return false}};
  let ORIG=null;
  let nextLeaseWeek=false;
  const phoneStock=()=>window.desktopFleet439?.media.matches?undefined:window.phoneLeaseStock;
  function leaseInventory(source){
    const week=mIdx()+Number(nextLeaseWeek);
    return phoneStock().rotate(source(week,true),week,catOf).filter(l=>!S.sold[l.id]);
  }
  const dev=()=>{try{return !!DEV}catch(e){return false}};
  const lvl=()=>{try{return lvLevel()}catch(e){return 1}};
  const buyLocked=()=>!dev()&&lvl()<BUYLV;
  const WS={"cols":8,"rows":20,"tw":500,"th":188,"idx":{"A19N":0,"A201":1,"A20N":2,"A211":3,"A21F":4,"A21L":5,"A21N":6,"A21X":7,"A306":8,"A30B":9,"A30F":10,"A310":11,"A312":12,"A318":13,"A319":14,"A31F":15,"A320":16,"A321":17,"A332":18,"A333":19,"A338":20,"A339":21,"A33F":22,"A342":23,"A343":24,"A345":25,"A346":26,"A359":27,"A35F":28,"A35K":29,"A388":30,"AT42":31,"AT43":32,"AT44":33,"AT45":34,"AT46":35,"AT4F":36,"AT72":37,"AT73":38,"AT75":39,"AT76":40,"AT7F":41,"AT7P":42,"AT7Q":43,"B37M":44,"B38F":45,"B38M":46,"B39M":47,"B3XM":48,"B712":49,"B722":50,"B732":51,"B733":52,"B734":53,"B735":54,"B736":55,"B737":56,"B738":57,"B739":58,"B73J":59,"B744":60,"B748":61,"B752":62,"B753":63,"B75F":64,"B762":65,"B763":66,"B764":67,"B76F":68,"B772":69,"B773":70,"B777":71,"B779":72,"B77F":73,"B77L":74,"B77W":75,"B787":76,"B788":77,"B789":78,"B78X":79,"BCS1":80,"BCS3":81,"C208":82,"C25A":83,"C25B":84,"C25C":85,"C25M":86,"C510":87,"C56X":88,"C680":89,"C68A":90,"C68P":91,"C700":92,"C750":93,"C75P":94,"C919":95,"CRJ2":96,"CRJ5":97,"CRJ7":98,"CRJ9":99,"CRJX":100,"DH1F":101,"DH2F":102,"DH3F":103,"DH4F":104,"DH8A":105,"DH8B":106,"DH8C":107,"DH8D":108,"DHC6":109,"E120":110,"E135":111,"E140":112,"E145":113,"E170":114,"E175":115,"E190":116,"E195":117,"E290":118,"E295":119,"E45X":120,"E55P":121,"E75L":122,"E75X":123,"F100":124,"F50":125,"F70":126,"G280":127,"GA4C":128,"GA5C":129,"GA6C":130,"GA7C":131,"GA8C":132,"GLF4":133,"GLF5":134,"GLF6":135,"J19N":136,"J20N":137,"J21N":138,"J220":139,"J318":140,"J319":141,"J320":142,"J321":143,"J41":144,"L410":145,"M11P":146,"MD11":147,"MD83":148,"MD90":149,"RJ1H":150,"RJ85":151,"SB20":152,"SF34":153,"T154":154}};
  const wimg=(c,st)=>{const i=WS.idx[c];if(i==null)return '<img src="'+offBlocksSrc(c)+'" alt="" style="width:100%;'+(st||'')+'">';const x=(i%WS.cols)/(WS.cols-1)*100,y=Math.floor(i/WS.cols)/(WS.rows-1)*100;return '<span class="w5" role="img" aria-label="'+c+'" style="background-position:'+x+'% '+y+'%;'+(st||'')+'"></span>'};

  /* repossessed aircraft (bank Asset-sale listings): show the previous operator's colours.
     Previous operator = fictional game airline picked deterministically from the listing id; art is pre-rendered (img/hangar/rp-sheet-*.webp). */
  const RP={"tw":480,"th":180,"cols":6,"types":["A19N","A201","A20N","A211","A21L","A21N","A21X","A306","A30B","A310","A312","A318","A319","A320","A321","A332","A333","A338","A339","A342","A343","A345","A346","A359","A35K","A388","AT42","AT76","B37M","B38M","B39M","B3XM","B712","B722","B732","B733","B734","B735","B736","B737","B738","B739","B73J","B744","B748","B752","B753","B762","B763","B764","B772","B773","B779","B77L","B77W","B788","B789","B78X","BCS1","BCS3","C208","C919","CRJ2","CRJ5","CRJ7","CRJ9","CRJX","DH8A","DH8C","DH8D","DHC6","E120","E135","E140","E145","E170","E175","E190","E195","E290","E295","E75X","F100","F50","F70","J41","M11P","MD83","MD90","RJ1H","RJ85","SB20","SF34","T154"],"sheets":[{"f":"rp-sheet-1.webp","rows":47,"ops":[0,1,2]},{"f":"rp-sheet-2.webp","rows":47,"ops":[3,4,5]}]};
  const RPOPS=['Halcyon Airways','Bluewater Air','Sunridge Airlines','Costa Azul Air','Northern Crest Airlines','Tern Island Air'];
  const isRepo=l=>!!(l&&l.kind==='sale'&&l.seller&&l.seller.k==='bnk');
  const rpOp=l=>(l.seller&&l.seller.po!=null)?l.seller.po:Math.abs(hstr(String(l.id)+'|prevop'))%RPOPS.length;
  const isEx=l=>!!(l&&l.kind==='sale'&&l.seller&&l.seller.k==='dlr'&&l.seller.po!=null);
  /* dedicated repossession photos: bank sale + exact aircraft code + exact previous operator (cells of repossessions-illustrations.jpg, 200% x 100%) */
  const RPPH={'AT42|Bluewater Air':0,'CRJ2|Tern Island Air':1};
  /* full repossession fleet atlas (7 cols x 6 rows of 3:2 tiles, original JPEG): 'code|operator' -> [col,row] */
  const RPFA={"J41|Tern Island Air":[0,0],"J41|Northern Crest Airlines":[1,0],"E120|Tern Island Air":[2,0],"SF34|Tern Island Air":[3,0],"SF34|Northern Crest Airlines":[4,0],"CRJ7|Sunridge Airlines":[5,0],"F100|Sunridge Airlines":[6,0],"B732|Halcyon Airways":[0,1],"A201|Sunridge Airlines":[1,1],"A320|Costa Azul Air":[2,1],"A321|Sunridge Airlines":[3,1],"A310|Tern Island Air":[4,1],"B789|Tern Island Air":[5,1],"M11P|Halcyon Airways":[6,1],"A388|Tern Island Air":[0,2],"DHC6|Tern Island Air":[1,2],"CRJ9|Tern Island Air":[2,2],"DH8D|Bluewater Air":[3,2],"E190|Tern Island Air":[4,2],"E190|Halcyon Airways":[5,2],"BCS1|Tern Island Air":[6,2],"B737|Costa Azul Air":[0,3],"B734|Costa Azul Air":[1,3],"B38M|Bluewater Air":[2,3],"A21X|Tern Island Air":[3,3],"A21N|Costa Azul Air":[4,3],"A342|Sunridge Airlines":[5,3],"A30B|Tern Island Air":[6,3],"B772|Bluewater Air":[0,4],"B773|Halcyon Airways":[1,4],"CRJ5|Costa Azul Air":[2,4],"E290|Bluewater Air":[3,4],"C919|Costa Azul Air":[4,4],"A312|Tern Island Air":[5,4],"B763|Sunridge Airlines":[6,4],"A332|Halcyon Airways":[0,5],"A333|Costa Azul Air":[1,5]};
  /* market fleet art atlas (9 cols x 6 rows of 3:2 tiles): 'code|operator' -> [col,row] */
  const RPFB={"AT42|Northern Crest Airlines":[0,0],"CRJ5|Tern Island Air":[1,0],"DH8D|Northern Crest Airlines":[2,0],"F100|Northern Crest Airlines":[3,0],"E190|Bluewater Air":[4,0],"BCS1|Bluewater Air":[5,0],"B38M|Costa Azul Air":[6,0],"B789|Costa Azul Air":[7,0],"CRJ9|Sunridge Airlines":[8,0],"A21X|Sunridge Airlines":[0,1],"A312|Sunridge Airlines":[1,1],"A310|Sunridge Airlines":[2,1],"B763|Halcyon Airways":[3,1],"A332|Sunridge Airlines":[4,1],"A30B|Sunridge Airlines":[5,1],"A333|Sunridge Airlines":[6,1],"B772|Halcyon Airways":[7,1],"A388|Sunridge Airlines":[8,1],"DH8C|Tern Island Air":[0,2],"AT76|Bluewater Air":[1,2],"A319|Sunridge Airlines":[2,2],"B722|Halcyon Airways":[3,2],"B739|Halcyon Airways":[4,2],"A306|Sunridge Airlines":[5,2],"A343|Sunridge Airlines":[6,2],"DH8C|Northern Crest Airlines":[7,2],"E75X|Bluewater Air":[8,2],"MD83|Halcyon Airways":[0,3],"A20N|Costa Azul Air":[1,3],"B738|Costa Azul Air":[2,3],"A21L|Sunridge Airlines":[3,3],"B764|Halcyon Airways":[4,3],"A345|Sunridge Airlines":[5,3],"A35K|Sunridge Airlines":[6,3],"A318|Sunridge Airlines":[7,3],"B712|Bluewater Air":[8,3],"E195|Bluewater Air":[0,4],"B737|Halcyon Airways":[1,4],"BCS3|Bluewater Air":[2,4],"E295|Bluewater Air":[3,4],"A320|Sunridge Airlines":[4,4],"A339|Sunridge Airlines":[5,4],"A359|Sunridge Airlines":[6,4],"B744|Halcyon Airways":[7,4],"E140|Tern Island Air":[8,4],"E170|Bluewater Air":[0,5],"E175|Bluewater Air":[1,5],"F70|Northern Crest Airlines":[2,5],"B788|Halcyon Airways":[3,5],"DH8A|Tern Island Air":[4,5],"E145|Tern Island Air":[5,5],"F50|Tern Island Air":[6,5],"B752|Halcyon Airways":[7,5],"A211|Sunridge Airlines":[8,5]};
  /* rotation art atlas (8 cols x 4 rows of 3:2 tiles): 'code|operator' -> [col,row] */
  const RPFC={"A19N|Sunridge Airlines":[0,0],"A20N|Sunridge Airlines":[1,0],"A21N|Sunridge Airlines":[2,0],"A338|Sunridge Airlines":[3,0],"CRJX|Sunridge Airlines":[4,0],"AT76|Northern Crest Airlines":[5,0],"DHC6|Northern Crest Airlines":[6,0],"RJ1H|Northern Crest Airlines":[7,0],"RJ85|Northern Crest Airlines":[0,1],"B39M|Costa Azul Air":[1,1],"B73J|Costa Azul Air":[2,1],"B752|Costa Azul Air":[3,1],"B753|Costa Azul Air":[4,1],"B788|Costa Azul Air":[5,1],"MD83|Costa Azul Air":[6,1],"T154|Costa Azul Air":[7,1],"B733|Halcyon Airways":[0,2],"B734|Halcyon Airways":[1,2],"B735|Halcyon Airways":[2,2],"B736|Halcyon Airways":[3,2],"B738|Halcyon Airways":[4,2],"B73J|Halcyon Airways":[5,2],"B753|Halcyon Airways":[6,2],"B762|Halcyon Airways":[7,2],"B77L|Halcyon Airways":[0,3],"B77W|Halcyon Airways":[1,3],"B789|Halcyon Airways":[2,3],"B78X|Halcyon Airways":[3,3],"B748|Halcyon Airways":[4,3],"MD90|Halcyon Airways":[5,3],"E135|Tern Island Air":[6,3],"SB20|Tern Island Air":[7,3]};
  function rpPhoto(l,op){
    const ex=isEx(l);if(!isRepo(l)&&!ex)return null;const k=l.t[0]+'|'+RPOPS[op],lab=l.t[1]+(ex?', ex-fleet':', repossessed')+', in '+RPOPS[op]+' colours';
    if(k in RPPH)return '<span class="rpp" role="img" aria-label="'+lab+'" data-rp="'+RPOPS[op]+'" data-rpp="'+l.t[0]+'" style="background-image:url(img/hangar/repossessions-illustrations.jpg);background-position:'+(RPPH[k]*100)+'% 50%"></span>';
    if(k in RPFA){const c=RPFA[k];return '<span class="rpp rpa" role="img" aria-label="'+lab+'" data-rp="'+RPOPS[op]+'" data-rpp="'+l.t[0]+'" style="background-image:url(img/hangar/repossession-fleet-atlas.jpg);background-size:700% 600%;background-position:'+(c[0]*100/6)+'% '+(c[1]*100/5)+'%"></span>';}
    if(k in RPFB){const c=RPFB[k];return '<span class="rpp rpb" role="img" aria-label="'+lab+'" data-rp="'+RPOPS[op]+'" data-rpp="'+l.t[0]+'" style="background-image:url(img/hangar/market-fleet-art.jpg);background-size:900% 600%;background-position:'+(c[0]*12.5)+'% '+(c[1]*20)+'%"></span>';}
    if(k in RPFC){const c=RPFC[k];return '<span class="rpp rpc" role="img" aria-label="'+lab+'" data-rp="'+RPOPS[op]+'" data-rpp="'+l.t[0]+'" style="background-image:url(img/hangar/market-rotation-art.jpg);background-size:800% 400%;background-position:'+(c[0]*100/7)+'% '+(c[1]*100/3)+'%"></span>';}
    return null;
  }

  /* ---------- dealer scenes: seller backdrop + separate aircraft layer + "View illustration" overlay (dealer pages only) ---------- */
  const SCN={'Skyline Aircraft Sales':[0,'forest aircraft sales apron'],'Aerotrade Brokers':[1,'rainy terminal apron'],'Redline Aircraft Trading':[2,'desert hangar apron'],'Atlas Aviation Remarketing':[3,'Mediterranean hangar apron'],'Cirrus Point Aircraft Trading':[4,'coastal workshop apron']};
  const BB={"ob":{"A19N":[26,975,344],"A201":[26,975,328],"A20N":[26,975,328],"A211":[26,974,306],"A21L":[26,974,307],"A21N":[26,974,307],"A21X":[26,974,307],"A306":[26,974,322],"A30B":[26,974,324],"A310":[26,975,342],"A312":[26,975,342],"A318":[47,954,358],"A319":[26,975,343],"A320":[26,975,328],"A321":[26,974,306],"A332":[26,974,317],"A333":[26,974,303],"A338":[26,974,317],"A339":[26,974,303],"A342":[26,974,308],"A343":[26,974,300],"A345":[26,974,304],"A359":[26,974,304],"A35K":[26,974,294],"A388":[26,974,339],"AT42":[26,974,336],"AT76":[26,974,311],"B38M":[26,974,331],"B39M":[26,975,322],"B712":[26,973,283],"B722":[26,974,280],"B732":[26,974,349],"B733":[25,974,336],"B734":[26,974,323],"B735":[26,974,346],"B736":[56,944,358],"B737":[26,974,357],"B738":[26,975,332],"B739":[26,974,323],"B73J":[26,974,323],"B744":[26,974,309],"B748":[26,974,301],"B752":[26,974,317],"B753":[26,974,300],"B762":[26,974,336],"B763":[26,974,319],"B764":[26,974,305],"B772":[26,974,321],"B773":[26,974,302],"B77L":[26,974,321],"B77W":[26,974,303],"B788":[26,974,325],"B789":[26,974,311],"B78X":[26,974,302],"BCS1":[26,975,335],"BCS3":[26,975,321],"C919":[37,963,355],"CRJ2":[26,973,289],"CRJ5":[26,974,283],"CRJ7":[26,974,283],"CRJ9":[26,974,273],"CRJX":[26,974,267],"DH8A":[26,974,339],"DH8C":[26,974,316],"DH8D":[26,974,289],"DHC6":[63,937,358],"E120":[26,973,315],"E135":[26,973,291],"E140":[26,974,283],"E145":[26,974,278],"E170":[26,975,331],"E175":[26,974,323],"E190":[26,974,313],"E195":[26,974,305],"E290":[26,974,318],"E295":[26,975,301],"E75X":[26,975,324],"F100":[26,973,284],"F50":[26,974,330],"F70":[26,974,299],"J41":[26,974,311],"M11P":[26,974,315],"MD83":[26,973,267],"MD90":[26,974,269],"RJ1H":[26,973,317],"RJ85":[26,973,328],"SB20":[26,974,315],"SF34":[26,974,341],"T154":[42,1000,335]},"tiles":{"A19N":[[12,468,165],[12,468,165],[12,468,165],[12,468,165],[12,468,165],[12,468,165]],"A201":[[12,468,157],[12,468,157],[12,468,157],[12,468,157],[12,468,157],[12,468,157]],"A20N":[[12,468,158],[12,468,158],[12,468,158],[12,468,158],[12,468,158],[12,468,158]],"A211":[[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147]],"A21L":[[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147]],"A21N":[[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147]],"A21X":[[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147]],"A306":[[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155]],"A30B":[[12,468,156],[12,468,156],[12,468,156],[12,468,156],[12,468,156],[12,468,156]],"A310":[[12,468,164],[12,468,164],[12,468,164],[12,468,164],[12,468,164],[12,468,164]],"A312":[[12,468,164],[12,468,164],[12,468,164],[12,468,164],[12,468,164],[12,468,164]],"A318":[[22,458,172],[22,458,172],[22,458,172],[22,458,172],[22,458,172],[22,458,172]],"A319":[[12,468,165],[12,468,165],[12,468,165],[12,468,165],[12,468,165],[12,468,165]],"A320":[[12,468,157],[12,468,157],[12,468,157],[12,468,157],[12,468,157],[12,468,157]],"A321":[[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147]],"A332":[[12,468,152],[12,468,152],[12,468,152],[12,468,152],[12,468,152],[12,468,152]],"A333":[[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145]],"A338":[[12,468,154],[12,468,154],[12,468,154],[12,468,154],[12,468,154],[12,468,154]],"A339":[[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147]],"A342":[[12,468,148],[12,468,148],[12,468,148],[12,468,148],[12,468,148],[12,468,148]],"A343":[[12,468,144],[12,468,144],[12,468,144],[12,468,144],[12,468,144],[12,468,144]],"A345":[[12,467,146],[12,467,146],[12,467,146],[12,467,146],[12,467,146],[12,467,146]],"A359":[[12,467,146],[12,467,146],[12,467,146],[12,467,146],[12,467,146],[12,467,146]],"A35K":[[12,467,141],[12,467,141],[12,467,141],[12,467,141],[12,467,141],[12,467,141]],"A388":[[12,468,163],[12,468,163],[12,468,163],[12,468,163],[12,468,163],[12,468,163]],"AT42":[[12,468,157],[12,468,157],[12,468,157],[12,468,157],[12,468,157],[12,468,157]],"AT76":[[12,468,146],[12,468,146],[12,468,146],[12,468,146],[12,468,146],[12,468,146]],"B38M":[[12,468,159],[12,468,159],[12,468,159],[12,468,159],[12,468,159],[12,468,159]],"B39M":[[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155]],"B712":[[12,467,135],[12,467,135],[12,467,135],[12,467,135],[12,467,135],[12,467,135]],"B722":[[12,467,134],[12,467,134],[12,467,134],[12,467,134],[12,467,134],[12,467,134]],"B732":[[12,468,168],[12,468,168],[12,468,168],[12,468,168],[12,468,168],[12,468,168]],"B733":[[12,468,161],[12,468,161],[12,468,161],[12,468,161],[12,468,161],[12,468,161]],"B734":[[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155]],"B735":[[12,468,166],[12,468,166],[12,468,166],[12,468,166],[12,468,166],[12,468,166]],"B736":[[27,453,172],[27,453,172],[27,453,172],[27,453,172],[27,453,172],[27,453,172]],"B737":[[12,468,171],[12,468,171],[12,468,171],[12,468,171],[12,468,171],[12,468,171]],"B738":[[12,468,159],[12,468,159],[12,468,159],[12,468,159],[12,468,159],[12,468,159]],"B739":[[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155]],"B73J":[[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155]],"B744":[[12,468,149],[12,468,149],[12,468,149],[12,468,149],[12,468,149],[12,468,149]],"B748":[[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145]],"B752":[[12,468,152],[12,468,152],[12,468,152],[12,468,152],[12,468,152],[12,468,152]],"B753":[[12,468,144],[12,468,144],[12,468,144],[12,468,144],[12,468,144],[12,468,144]],"B762":[[12,468,162],[12,468,162],[12,468,162],[12,468,162],[12,468,162],[12,468,162]],"B763":[[12,468,153],[12,468,153],[12,468,153],[12,468,153],[12,468,153],[12,468,153]],"B764":[[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147]],"B772":[[12,468,154],[12,468,154],[12,468,154],[12,468,154],[12,468,154],[12,468,154]],"B773":[[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145]],"B77L":[[12,468,154],[12,468,154],[12,468,154],[12,468,154],[12,468,154],[12,468,154]],"B77W":[[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145]],"B788":[[12,468,156],[12,468,156],[12,468,156],[12,468,156],[12,468,156],[12,468,156]],"B789":[[12,468,150],[12,468,150],[12,468,150],[12,468,150],[12,468,150],[12,468,150]],"B78X":[[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145]],"BCS1":[[12,468,161],[12,468,161],[12,468,161],[12,468,161],[12,468,161],[12,468,161]],"BCS3":[[12,468,154],[12,468,154],[12,468,154],[12,468,154],[12,468,154],[12,468,154]],"C919":[[18,463,171],[18,463,171],[18,463,171],[18,463,171],[18,463,171],[18,463,171]],"CRJ2":[[12,467,136],[12,467,136],[12,467,136],[12,467,136],[12,467,136],[12,467,136]],"CRJ5":[[12,467,132],[12,467,132],[12,467,132],[12,467,132],[12,467,132],[12,467,132]],"CRJ7":[[12,467,132],[12,467,132],[12,467,132],[12,467,132],[12,467,132],[12,467,132]],"CRJ9":[[12,467,128],[12,467,128],[12,467,128],[12,467,128],[12,467,128],[12,467,128]],"CRJX":[[12,467,125],[12,467,125],[12,467,125],[12,467,125],[12,467,125],[12,467,125]],"DH8A":[[12,468,161],[12,468,161],[12,468,161],[12,468,161],[12,468,161],[12,468,161]],"DH8C":[[12,468,150],[12,468,150],[12,468,150],[12,468,150],[12,468,150],[12,468,150]],"DH8D":[[12,468,138],[12,468,138],[12,468,138],[12,468,138],[12,468,138],[12,468,138]],"DHC6":[[27,453,172],[27,453,172],[27,453,172],[27,453,172],[27,453,172],[27,453,172]],"E120":[[12,467,151],[12,467,151],[12,467,151],[12,467,151],[12,467,151],[12,467,151]],"E135":[[12,467,139],[12,467,139],[12,467,139],[12,467,139],[12,467,139],[12,467,139]],"E140":[[12,467,135],[12,467,135],[12,467,135],[12,467,135],[12,467,135],[12,467,135]],"E145":[[12,467,133],[12,467,133],[12,467,133],[12,467,133],[12,467,133],[12,467,133]],"E170":[[12,468,159],[12,468,159],[12,468,159],[12,468,159],[12,468,159],[12,468,159]],"E175":[[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155],[12,468,155]],"E190":[[12,468,151],[12,468,151],[12,468,151],[12,468,151],[12,468,151],[12,468,151]],"E195":[[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147],[12,468,147]],"E290":[[12,468,153],[12,468,153],[12,468,153],[12,468,153],[12,468,153],[12,468,153]],"E295":[[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145],[12,468,145]],"E75X":[[12,468,156],[12,468,156],[12,468,156],[12,468,156],[12,468,156],[12,468,156]],"F100":[[12,467,136],[12,467,136],[12,467,136],[12,467,136],[12,467,136],[12,467,136]],"F50":[[12,468,157],[12,468,157],[12,468,157],[12,468,157],[12,468,157],[12,468,157]],"F70":[[12,467,143],[12,467,143],[12,467,143],[12,467,143],[12,467,143],[12,467,143]],"J41":[[12,468,150],[12,468,150],[12,468,150],[12,468,150],[12,468,150],[12,468,150]],"M11P":[[12,468,151],[12,468,151],[12,468,151],[12,468,151],[12,468,151],[12,468,151]],"MD83":[[12,467,127],[12,467,127],[12,467,127],[12,467,127],[12,467,127],[12,467,127]],"MD90":[[12,467,128],[12,467,128],[12,467,128],[12,467,128],[12,467,128],[12,467,128]],"RJ1H":[[12,467,151],[12,467,151],[12,467,151],[12,467,151],[12,467,151],[12,467,151]],"RJ85":[[12,467,156],[12,467,156],[12,467,156],[12,467,156],[12,467,156],[12,467,156]],"SB20":[[12,468,151],[12,468,151],[12,468,151],[12,468,151],[12,468,151],[12,468,151]],"SF34":[[12,468,164],[12,468,164],[12,468,164],[12,468,164],[12,468,164],[12,468,164]],"T154":[[20,480,161],[20,480,161],[20,480,161],[20,480,161],[20,480,161],[20,480,161]]}};
  const dealerScn=()=>{try{return isBuy()&&MKS.sel&&SCN[MKS.sel]?SCN[MKS.sel]:null}catch(e){return null}};
  function photoSpec(code,opn){const k=code+'|'+opn;
    if(k in RPPH)return{f:'repossessions-illustrations.jpg',size:'200% 100%',pos:(RPPH[k]*100)+'% 50%'};
    if(k in RPFA){const c=RPFA[k];return{f:'repossession-fleet-atlas.jpg',size:'700% 600%',pos:(c[0]*100/6)+'% '+(c[1]*20)+'%'}}
    if(k in RPFB){const c=RPFB[k];return{f:'market-fleet-art.jpg',size:'900% 600%',pos:(c[0]*12.5)+'% '+(c[1]*20)+'%'}}
    if(k in RPFC){const c=RPFC[k];return{f:'market-rotation-art.jpg',size:'800% 400%',pos:(c[0]*100/7)+'% '+(c[1]*100/3)+'%'}}
    return null}
  const exSpec=l=>isEx(l)?photoSpec(l.t[0],RPOPS[rpOp(l)]):null;
  /* backdrop layer + shadow layer + aircraft layer; the aircraft is placed from its measured cut-out box so it sits on the apron and stays fully in frame */
  function sceneHtml(l){
    const sc=SCN[l.seller.n];if(!sc)return null;const code=l.t[0],ex=isEx(l),op=ex?rpOp(l):-1;
    const f=0.6+0.3*Math.min(1,Math.sqrt((l.t[4]||l.t[3]||100)/450)),G=0.84;
    let bx,W0,H0;
    if(ex){bx=BB.tiles[code]&&BB.tiles[code][op];W0=RP.tw;H0=RP.th}else{bx=BB.ob[code];W0=1000;H0=375}
    let air='';
    if(bx){const s=f/(bx[1]-bx[0]),left=((1-f)/2-bx[0]*s)*100,top=(G*2/3-bx[2]*s)/(2/3)*100,w=W0*s*100;
      if(ex){const si=RP.sheets.findIndex(x=>x.ops.indexOf(op)>=0),ti=RP.types.indexOf(code);
        if(si>=0&&ti>=0){const sh=RP.sheets[si],i=sh.ops.indexOf(op)*RP.types.length+ti,x=(i%RP.cols)/(RP.cols-1)*100,y=Math.floor(i/RP.cols)/(sh.rows-1)*100;
          air='<span class="sc5a" aria-hidden="true" style="left:'+left.toFixed(2)+'%;top:'+top.toFixed(2)+'%;width:'+w.toFixed(2)+'%;aspect-ratio:'+W0+'/'+H0+';background-image:url(img/hangar/'+sh.f+');background-size:'+(RP.cols*100)+'% '+(sh.rows*100)+'%;background-position:'+x+'% '+y+'%"></span>'}}
      else air='<img class="sc5a" alt="" aria-hidden="true" loading="lazy" src="img/'+code+'_side.webp" style="left:'+left.toFixed(2)+'%;top:'+top.toFixed(2)+'%;width:'+w.toFixed(2)+'%">'}
    const shw=f*0.98*100,sl=(100-shw)/2;
    return '<span class="sc5" role="img" aria-label="'+l.t[1]+(ex?', ex-fleet, in '+RPOPS[op]+' colours':' in Off Blocks livery')+', at '+l.seller.n+' ('+sc[1]+')"><span class="sc5b" style="background-position:'+(sc[0]*25)+'% 0"></span><i class="sc5s" style="left:'+sl.toFixed(2)+'%;width:'+shw.toFixed(2)+'%;top:'+(G*100-1.6)+'%"></i>'+air+'</span>'}
  const ilBtn=(l,cls)=>{const sp=exSpec(l),lab=sp?'View illustration':'View larger';return '<button type="button" class="dl5i'+(cls||'')+'" data-il5="'+String(l.id).replace(/"/g,'&quot;')+'" aria-haspopup="dialog" aria-label="'+lab+': '+l.t[1]+(isEx(l)?', ex-'+RPOPS[rpOp(l)]:'')+'">'+lab+'</button>'};
  function dealerCard(x){const t=x.t,l=x.rep,ex=isEx(l);
    return '<div class="mk5t dl5"><button type="button" class="dl5m" data-mk5ty="'+t[0]+'"><span class="im5">'+sceneHtml(l)+'</span><span class="tx5"><b>'+t[1]+'</b><small>'+(t[3]===t[4]?t[3]:t[3]+'–'+t[4])+' seats · '+(t[9]||0).toLocaleString()+' km</small>'+(ex?'<small class="rp5t">'+(x.n>1?'Shown in '+RPOPS[rpOp(l)]+' colours':'Ex-fleet · '+RPOPS[rpOp(l)])+'</small>':'')+'<em>'+x.n+' for sale · from '+money(x.lo)+'</em></span><span class="go">&rsaquo;</span></button>'+ilBtn(l,' dl5ic')+'</div>'}
  /* illustration overlay (modal): never a buy action; Esc / Close / backdrop close and focus returns to the opener */
  let ilOpen=null;
  function closeIl(){const m=document.getElementById('il5');if(!m)return;const inv=ilOpen&&ilOpen.inv,id=ilOpen&&ilOpen.id;m.remove();ilOpen=null;document.removeEventListener('keydown',ilKey,true);
    let el=inv&&inv.isConnected?inv:null;if(!el&&id){el=[...document.querySelectorAll('[data-il5]')].find(b=>b.dataset.il5===id)||null}if(el){try{el.focus({preventScroll:true})}catch(e){el.focus()}}}
  function ilKey(e){if(!document.getElementById('il5'))return;if(e.key==='Escape'||e.key==='Esc'){e.preventDefault();e.stopPropagation();closeIl()}else if(e.key==='Tab'){e.preventDefault();const c=document.getElementById('il5-x');if(c)c.focus()}}
  function showIl(id,inv){const l=(()=>{try{return market_().find(x=>String(x.id)===id)}catch(e){return null}})();if(!l||!l.seller)return;
    const ex=isEx(l),sp=exSpec(l),op=ex?RPOPS[rpOp(l)]:null;
    const art=sp?'<span class="il5p" role="img" aria-label="'+l.t[1]+', ex-fleet, in '+op+' colours" style="background-image:url(img/hangar/'+sp.f+');background-size:'+sp.size+';background-position:'+sp.pos+'"></span>':(sceneHtml(l)||'');
    const m=document.createElement('div');m.id='il5';m.className='il5';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','il5-t');
    m.innerHTML='<div class="il5c"><div class="il5h"><b id="il5-t">'+l.t[1]+'</b><button type="button" id="il5-x" aria-label="Close illustration">Close</button></div><div class="il5a">'+art+'</div><div class="il5f">'+(ex?'Ex-fleet &middot; <b>'+op+'</b> &middot; ':'')+l.seller.n+(sp?'':' &middot; scene preview')+'</div></div>';
    m.addEventListener('click',ev=>{if(ev.target===m||ev.target.id==='il5-x')closeIl()});
    document.body.appendChild(m);ilOpen={inv,id};document.addEventListener('keydown',ilKey,true);
    const c=document.getElementById('il5-x');if(c)c.focus()}
  (function(){const s=document.createElement('style');s.id='dl5-css';s.textContent=`
.sc5{position:relative;display:block;width:100%;aspect-ratio:3/2;overflow:hidden;border-radius:12px;background:#0b141d}
.im5 .sc5{border-radius:10px}.sc5b{position:absolute;inset:0;background-image:url(img/hangar/dealer-scenes.jpg);background-size:500% 100%;background-repeat:no-repeat}
.sc5s{position:absolute;height:3.4%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(0,0,0,.42),rgba(0,0,0,0) 70%);filter:blur(1px);pointer-events:none}
.sc5a{position:absolute;display:block;max-width:none;height:auto;background-repeat:no-repeat;filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.35));pointer-events:none}
.th.t3 .sc5 .sc5a,.mk5t .im5 .sc5 .sc5a{height:auto;max-height:none}
.th.t3:has(.sc5){aspect-ratio:auto;height:auto;overflow:visible;background:none;border-radius:12px}
.mk5t.dl5{display:block;padding:0;cursor:default}.dl5m{display:flex;align-items:center;gap:12px;width:100%;padding:10px 14px 4px 10px;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer}.dl5m .im5{flex:0 0 44%}
.dl5i{display:inline-block;margin:2px 0 8px 10px;padding:5px 12px;min-height:30px;border:1px solid #2c7a93;border-radius:999px;background:#0b2230;color:#9fe3f2;font:600 12px system-ui,sans-serif;cursor:pointer}.dl5i:focus-visible,.dl5m:focus-visible,#il5-x:focus-visible{outline:2px solid #5be0c8;outline-offset:2px}
.th.t3 .dl5i{margin:8px 0 2px}
.il5{position:fixed;inset:0;z-index:99999;background:rgba(3,10,16,.86);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto}
.il5c{width:min(100%,720px);background:#0e2231;border:1px solid #284e62;border-radius:16px;padding:12px;color:#fff}.il5h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;font-size:17px}
#il5-x{padding:7px 16px;border-radius:999px;border:1px solid #2c7a93;background:#0b2230;color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer}
.il5a .sc5,.il5p{display:block;width:100%;aspect-ratio:3/2;border-radius:12px;background-repeat:no-repeat;background-color:#0b141d}.il5f{margin-top:10px;font-size:13px;color:#b9d2e0}`;
    document.head.appendChild(s)})();
  function rpImg(l,op){
    const ph=rpPhoto(l,op);if(ph)return ph;
    const code=l.t[0],ti=RP.types.indexOf(code),si=RP.sheets.findIndex(s=>s.ops.indexOf(op)>=0);
    if(ti<0||si<0)return wimg(code);
    const s=RP.sheets[si],k=s.ops.indexOf(op),i=k*RP.types.length+ti,x=(i%RP.cols)/(RP.cols-1)*100,y=Math.floor(i/RP.cols)/(s.rows-1)*100;
    return '<span class="rp5" role="img" aria-label="'+l.t[1]+' in '+RPOPS[op]+' colours" data-rp="'+RPOPS[op]+'" style="background-image:url(img/hangar/'+s.f+');background-size:'+(RP.cols*100)+'% '+(s.rows*100)+'%;background-position:'+x+'% '+y+'%"></span>';
  }
  const lvName=n=>{try{return LVT[n-1]}catch(e){return''}};
  const IMG={lease:'img/hangar/k-lease.webp',buy:'img/hangar/k-buy.webp',nw:'img/hangar/k-new.webp'};
  const unit=()=>{try{return S.bill==='week'?'/wk':'/mo'}catch(e){return'/mo'}};
  function css(){
    if(document.getElementById('mk445css'))return;
    const s=document.createElement('style');s.id='mk445css';
    s.textContent=`.mk5{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;width:100%;min-height:150px;margin:0 0 12px;padding:14px 16px;border:1px solid #284e62;border-radius:16px;color:#fff;text-align:left;background-size:cover;background-position:center 45%;position:relative;overflow:hidden;cursor:pointer}
.mk5::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#04101a00 50%,#04101ae6 100%)}
.mk5>*{position:relative}.mk5 b{display:block;font-size:21px;text-shadow:0 1px 6px #000}.mk5 small{display:block;color:#d3e6f2;font-size:13px;margin-top:3px;text-shadow:0 1px 5px #000}
.mk5 .go{font-size:24px;color:#83ebd9;font-weight:700}.mk5 .tag{position:absolute;top:12px;left:14px;background:#0e2a3bd9;border:1px solid #2dd4bf;color:#5eead4;border-radius:999px;font:700 12px system-ui;padding:3px 10px}
.mk5.lk{filter:saturate(.35) brightness(.8);cursor:default}.mk5.lk .tag{border-color:#fbbf24;color:#fbbf24;background:#2a1f06d9}.mk5.lk .go{color:#fbbf24}
.mk5.mk5m{min-height:150px;margin-bottom:10px}.mk5.mk5l{aspect-ratio:3/2;min-height:0;max-width:600px;margin-left:auto;margin-right:auto;align-items:flex-end;border-color:#2c5a70}.mk5l .ph5{position:absolute;inset:0;z-index:0;background-repeat:no-repeat}.mk5l .tx5l{flex:1;min-width:0;position:relative}.mk5l::before{z-index:1;background:linear-gradient(180deg,#04101a22 0%,#04101a40 35%,#04101af0 100%)}.mk5l>*{z-index:2}.mk5l::before{z-index:1}.mk5l.lk .tag{left:auto;right:60px;top:22px}.inf5{position:absolute;top:20px;right:14px;width:38px;height:38px;border-radius:50%;background:#0b141dcc;border:1.5px solid #5eead4;color:#5eead4;font:italic 800 20px Georgia,serif;display:flex;align-items:center;justify-content:center;z-index:3;cursor:pointer}.ov5{position:fixed;inset:0;z-index:99999;background:#000b;display:flex;align-items:flex-end;justify-content:center}.ov5 .sh5{background:#0d1b27;border:1px solid #2c5a70;border-radius:18px 18px 0 0;width:100%;max-width:560px;max-height:86vh;overflow:auto;padding:18px 18px 28px;color:#e6f1f8}.ov5 h3{margin:0 0 4px;font-size:20px}.ov5 .sub5{color:#9fb8c8;font-size:13px;margin-bottom:12px}.ov5 .rw5{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-top:1px solid #1d3a4b;font-size:14px}.ov5 .rw5 b{color:#9fb8c8;font-weight:600;flex:0 0 40%}.ov5 .rw5 span{text-align:right;flex:1}.ov5 .ok5{color:#5eead4}.ov5 .no5{color:#fda4a4}.ov5 button.x5{margin-top:14px;width:100%;padding:12px;border-radius:12px;border:1px solid #2dd4bf;background:#0b141d;color:#5eead4;font-weight:700;font-size:15px}.mk5l .lg5{position:absolute;top:18px;left:14px;min-width:54px;height:44px;font-size:17px;border-radius:9px;background:#0b141dcc;border:1.5px solid #2dd4bf;color:#5eead4;font:800 14px ui-monospace,monospace;display:flex;align-items:center;justify-content:center;padding:0 6px}.mk5l small{max-width:100%}
.chips5{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}.chips5 i{font-style:normal;font:600 12px ui-monospace,monospace;background:#0b141dcc;border:1px solid #2c5a70;color:#d3e6f2;border-radius:999px;padding:3px 9px}
.mk5t{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 10px;padding:10px 14px 10px 10px;border:1px solid #284e62;border-radius:14px;background:radial-gradient(120% 140% at 70% 0,#1a4358,#0e2231);color:#fff;text-align:left;cursor:pointer}.mk5t .im5{flex:0 0 44%}.mk5t .im5 img{width:100%;display:block}.th.t3:has(.rpp){aspect-ratio:3/2;height:auto;background:none;overflow:visible;border-radius:12px;margin:6px 0 2px}.rpp.rpa{background-size:700% 600%}.rpp.rpb{background-size:900% 600%}.rpp.rpc{background-size:800% 400%}.rpp{display:block;width:100%;aspect-ratio:3/2;background-size:200% 100%;background-repeat:no-repeat;background-color:#0b141d;border-radius:12px}.im5 .rpp{border-radius:10px}.rp5{display:block;width:100%;aspect-ratio:480/180;background-repeat:no-repeat}.rp5t{color:#9fb8c8;font-size:12px;margin-top:2px}.rp5l{margin:8px 0 0;font-size:12.5px;color:#9fb8c8}.rp5l b{color:#e6f1f8}.w5{display:block;width:100%;aspect-ratio:500/188;background:url(img/hangar/white-sheet.webp) no-repeat;background-size:800% 2000%}.mk5t .tx5{flex:1;min-width:0}.mk5t b{display:block;font-size:16px}.mk5t small{display:block;color:#a8c6d9;font-size:12.5px;margin-top:2px}.mk5t em{display:block;font:600 12.5px ui-monospace,monospace;color:#5eead4;font-style:normal;margin-top:5px}.mk5t .go{color:#83ebd9;font-size:22px}
.mk5s{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px}.mk5s .card small{display:block;font-size:12px;color:#a8c6d9}`;
    document.head.appendChild(s);
  }
  const leases=()=>{try{return mkMk().filter(l=>l.kind==='lease')}catch(e){return[]}};

  /* ---------- showroom comparison of three Off Blocks demonstration liveries (read-only preview) ---------- */
  const DEMO=[['A21N','Airbus A321neo','White with a flowing teal sweep'],['B38M','Boeing 737 MAX 8','Navy with an angular teal flash'],['E295','Embraer E195-E2','Silver with mint accents']];
  const demoName=(d)=>{try{return (TY[d[0]]&&TY[d[0]][1])||d[1]}catch(e){return d[1]}};
  const demoPos=i=>(i*50)+'% 50%';
  function cmpScreen(){
    css();
    return '<div class="cmp5"><div class="cmp5-h"><button type="button" class="cmp5-back" data-cmp5="back">&lsaquo; Back</button><h3>Off Blocks Showroom</h3></div>'
      +'<p class="cmp5-note">Off Blocks demonstration liveries. Buy new through Airbus, Boeing or Embraer.</p>'
      +'<div class="cmp5-row" role="list" tabindex="0" aria-label="Three demonstration liveries. Swipe or scroll sideways to compare.">'
      +DEMO.map((d,i)=>'<button type="button" role="listitem" class="cmp5-card" data-cmp5="img:'+i+'" aria-haspopup="dialog" aria-label="Enlarge '+demoName(d)+' ('+d[0]+') demonstration livery"><span class="cmp5-img" role="img" aria-label="'+demoName(d)+' in the Off Blocks demonstration livery: '+d[2]+'" style="background-position:'+demoPos(i)+'"></span><em class="cmp5-mk">'+d[1].split(' ')[0]+'</em><b>'+demoName(d)+'</b><small>'+d[0]+' &middot; '+d[2]+'</small></button>').join('')
      +'</div>'+catScreen5()+'</div>'}
  /* Buy-new catalogue (same eligibility as the game: T.filter(t=>!t[17])), grouped by the game's own maker */
  const MKORD=['Airbus','Boeing','Embraer','ATR','De Havilland Canada','COMAC','Gulfstream','Cessna'];
  const CATLB={airliners:'Airliner',freighters:'Freighter',business:'Business jet',light:'Light aircraft'},CATORD=['airliners','freighters','business','light'];
  const esc5=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const SIDE_X={C919:'img/hangar/showroom-c919.webp'};
  const sideSrc=c=>SIDE_X[c]||('img/'+c+'_side.webp');
  function catalog5(){const o=[];for(const t of T){if(t[17])continue;const cat=isCg(t)?'freighters':(['C208','BE35'].includes(t[0])?'light':(BIZJ.includes(t[0])?'business':'airliners'));o.push({code:t[0],name:t[1],maker:t[0]==='C208'?'Cessna':mkOf(t),cat:cat})}
    o.sort((a,b)=>{const ma=MKORD.indexOf(a.maker),mb=MKORD.indexOf(b.maker);return (ma<0?99:ma)-(mb<0?99:mb)||a.maker.localeCompare(b.maker)||CATORD.indexOf(a.cat)-CATORD.indexOf(b.cat)||a.name.localeCompare(b.name,undefined,{numeric:true})});return o}
  const demoIdx=c=>DEMO.findIndex(d=>d[0]===c);const demoIdxS=c=>c==='A21N'?-1:demoIdx(c);
  function mdlCard(m){const di=demoIdxS(m.code);
    const art=di>-1?'<span class="cmp5-img cmp5-tn" role="img" aria-label="'+esc5(m.name)+' in the Off Blocks demonstration livery" style="background-position:'+demoPos(di)+'"></span>':'<span class="cmp5-tn cmp5-sd">'+stImg(m.code,m.name)+'</span>';
    return '<button type="button" class="cmp5-mc" data-cmp5="mdl:'+m.code+'" data-code="'+m.code+'" aria-haspopup="dialog" aria-label="Enlarge '+esc5(m.name)+' ('+m.code+') demonstration livery">'+art+'<b>'+esc5(m.name)+'</b><small>'+m.code+' &middot; '+CATLB[m.cat]+(di>-1?' &middot; featured':'')+'</small></button>'}
  function catScreen5(){const L=catalog5(),mk=[];L.forEach(m=>{if(mk.indexOf(m.maker)<0)mk.push(m.maker)});
    const sel=MKS.cmpMk&&mk.indexOf(MKS.cmpMk)>-1?MKS.cmpMk:'';
    const chips='<button type="button" class="cmp5-chip" data-cmp5="mk:" aria-pressed="'+(!sel)+'">All <i>'+L.length+'</i></button>'+mk.map((n,i)=>'<button type="button" class="cmp5-chip" data-cmp5="mk:'+i+'" aria-pressed="'+(sel===n)+'">'+esc5(n)+' <i>'+L.filter(m=>m.maker===n).length+'</i></button>').join('');
    const groups=mk.filter(n=>!sel||n===sel).map(n=>{const g=L.filter(m=>m.maker===n);return '<section class="cmp5-g" aria-label="'+esc5(n)+'"><h4>'+esc5(n)+' <span>'+g.length+(g.length===1?' model':' models')+'</span></h4><div class="cmp5-grid">'+g.map(mdlCard).join('')+'</div></section>'}).join('');
    return '<h4 class="cmp5-bh">Browse by manufacturer</h4><div class="cmp5-chips" role="group" aria-label="Manufacturer">'+chips+'</div>'+groups}
  let cmpOpen=null;
  function closeCmp(){const m=document.getElementById('cmp5-ov');if(!m)return;const inv=cmpOpen&&cmpOpen.inv,i=cmpOpen&&cmpOpen.i,mc=cmpOpen&&cmpOpen.mc;m.remove();cmpOpen=null;document.removeEventListener('keydown',cmpKey,true);
    let el=inv&&inv.isConnected?inv:[...document.querySelectorAll('[data-cmp5]')].find(b=>b.dataset.cmp5===(mc?'mdl:'+mc:'img:'+i));if(el){try{el.focus({preventScroll:true})}catch(e){el.focus()}}}
  function cmpKey(e){if(!document.getElementById('cmp5-ov'))return;if(e.key==='Escape'||e.key==='Esc'){e.preventDefault();e.stopPropagation();closeCmp()}else if(e.key==='Tab'){e.preventDefault();const c=document.getElementById('cmp5-x');if(c)c.focus()}}
  function showCmp(i,inv){const d=DEMO[i];if(!d)return;const m=document.createElement('div');m.id='cmp5-ov';m.className='il5';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','cmp5-t');
    m.innerHTML='<div class="il5c"><div class="il5h"><b id="cmp5-t">'+demoName(d)+' &middot; '+d[0]+'</b><button type="button" id="cmp5-x" aria-label="Close enlarged livery">Close</button></div><div class="il5a"><span class="cmp5-big" role="img" aria-label="'+demoName(d)+' in the Off Blocks demonstration livery: '+d[2]+'" style="background-position:'+demoPos(i)+'"></span></div><div class="il5f">'+d[2]+' &middot; showroom livery</div></div>';
    m.addEventListener('click',ev=>{if(ev.target===m||ev.target.id==='cmp5-x')closeCmp()});
    document.body.appendChild(m);cmpOpen={inv,i};document.addEventListener('keydown',cmpKey,true);const c=document.getElementById('cmp5-x');if(c)c.focus()}
  function showMdl(code,inv){const m5=catalog5().find(x=>x.code===code)||(()=>{const t=TY[code];return t&&FAMS[mkOf(t)]&&srTypesAir(mkOf(t)).some(x=>x.code===code)?{code:code,name:t[1],maker:mkOf(t),cat:srCat(t),so:1}:null})();if(!m5)return;const di=demoIdxS(code);if(di>-1)return showCmp(di,inv);const m=document.createElement('div');m.id='cmp5-ov';m.className='il5';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','cmp5-t');
    m.innerHTML='<div class="il5c"><div class="il5h"><b id="cmp5-t">'+esc5(m5.name)+' &middot; '+m5.code+'</b><button type="button" id="cmp5-x" aria-label="Close enlarged livery">Close</button></div><div class="il5a"><span class="cmp5-big cmp5-sdbig">'+stImg(code,m5.name,1,!!inv?.closest('.sr5')&&SR.ctx==='phone')+'</span></div><div class="il5f">'+esc5(m5.maker)+' &middot; '+CATLB[m5.cat]+(m5.so?' &middot; Showroom only':'')+' &middot; Off Blocks demonstration livery</div></div>';
    m.addEventListener('click',ev=>{if(ev.target===m||ev.target.id==='cmp5-x')closeCmp()});
    document.body.appendChild(m);stSync();cmpOpen={inv,mc:code};document.addEventListener('keydown',cmpKey,true);const c=document.getElementById('cmp5-x');if(c)c.focus()}
  (function(){const s=document.createElement('style');s.id='cmp5-css';s.textContent=`
.cmp5{container-type:inline-size}.cmp5-h{display:flex;align-items:center;gap:12px;margin:2px 0 4px}.cmp5-h h3{margin:0;font-size:17px}
.cmp5-back{background:none;border:0;color:var(--teal,#5be0c8);padding:6px 0;font-weight:600;font-size:15px;cursor:pointer}
.cmp5-note{margin:2px 0 10px;font-size:12px;color:#9fb8c8}
.cmp5-row{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding:2px 2px 10px}.cmp5-row:focus-visible{outline:2px solid #5be0c8;outline-offset:2px}
.cmp5-card{flex:0 0 82%;scroll-snap-align:center;display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid #284e62;border-radius:14px;background:radial-gradient(120% 140% at 70% 0,#1a4358,#0e2231);color:#fff;text-align:left;cursor:pointer;font:inherit}
.cmp5-card:focus-visible{outline:2px solid #5be0c8;outline-offset:2px}.cmp5-card b{font-size:15px}.cmp5-mk{font-style:normal;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#5be0c8}.cmp5-card small{font-size:12px;color:#a8c6d9}
.cmp5-img,.cmp5-big{display:block;width:100%;aspect-ratio:3/2;border-radius:10px;background-image:url(img/hangar/manufacturer-demo-liveries.jpg);background-size:300% 100%;background-repeat:no-repeat;background-color:#0b141d}
.cmp5-big{border-radius:12px}
@container (min-width:560px){.cmp5-row{overflow:visible;scroll-snap-type:none}.cmp5-card{flex:1 1 0;min-width:0}}
.cmp5-bh{margin:14px 0 6px;font-size:15px}.cmp5-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 8px;-webkit-overflow-scrolling:touch}
.cmp5-chip{flex:0 0 auto;border:1px solid #284e62;border-radius:999px;background:#0b2230;color:#cfe8f2;padding:6px 12px;min-height:34px;font:600 13px system-ui,sans-serif;cursor:pointer}.cmp5-chip i{font-style:normal;opacity:.7;margin-left:3px}.cmp5-chip[aria-pressed=true]{background:#1c6a7e;border-color:#5be0c8;color:#fff}.cmp5-chip:focus-visible{outline:2px solid #5be0c8;outline-offset:2px}
.cmp5-g h4{margin:12px 0 6px;font-size:14px}.cmp5-g h4 span{font-weight:400;font-size:12px;color:#9fb8c8;margin-left:6px}
.cmp5-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@container (min-width:560px){.cmp5-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
.cmp5-mc{display:flex;flex-direction:column;gap:4px;padding:6px;border:1px solid #284e62;border-radius:12px;background:radial-gradient(120% 140% at 70% 0,#1a4358,#0e2231);color:#fff;text-align:left;cursor:pointer;font:inherit;min-width:0}.cmp5-mc:focus-visible{outline:2px solid #5be0c8;outline-offset:2px}
.cmp5-mc b{font-size:13px;line-height:1.2}.cmp5-mc small{font-size:11px;color:#a8c6d9}
.cmp5-tn{display:block;width:100%;aspect-ratio:3/2;border-radius:8px}.cmp5-sd{display:flex;align-items:center;justify-content:center;background:linear-gradient(#1b3a4d,#10202c 70%,#0b151e);overflow:hidden}.cmp5-sd img,.cmp5-sdbig img{display:block;width:96%;height:auto}
.cmp5-sd img[data-st],.cmp5-sdbig img[data-st]{width:100%;height:100%;object-fit:contain}.cmp5-sdbig img[data-st]{height:auto;max-height:80vh}img[data-st]:not([src]){visibility:hidden}
.cmp5-sdbig{display:flex;align-items:center;justify-content:center;background:linear-gradient(#1b3a4d,#10202c 70%,#0b151e)}
html:has(.sr5){scrollbar-gutter:stable}
.sr5-t{margin:2px 0 2px;font-size:17px}.sr5-fam small{color:#9fc3d0}.sr5-card{display:flex;flex-direction:column;gap:4px;padding:6px;border:1px solid #284e62;border-radius:12px;background:radial-gradient(120% 140% at 70% 0,#1a4358,#0e2231);color:#fff;text-align:left;cursor:pointer;font:inherit;min-width:0}.sr5-card[aria-pressed=true]{border-color:#5be0c8}.sr5-card:focus-visible,.sr5-media:focus-visible,.sr5-tabs button:focus-visible,.sr5-go:focus-visible{outline:2px solid #5be0c8;outline-offset:2px}.sr5-card b{font-size:13px;line-height:1.2}.sr5-card small{font-size:11px;color:#a8c6d9}
.sr5-tabs{display:flex;gap:6px;margin:8px 0}.sr5-tabs button{flex:1;padding:8px;min-height:38px;border:1px solid #284e62;border-radius:10px;background:#0b2230;color:#cfe8f2;font:600 14px system-ui,sans-serif;cursor:pointer}.sr5-tabs button[aria-selected=true]{background:#1c6a7e;border-color:#5be0c8;color:#fff}
.sr5-media{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in}.sr5-n3d{margin:6px 0;font-size:12px;color:#9fb8c8}.sr5-facts{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.sr5-facts span{padding:4px 10px;border:1px solid #284e62;border-radius:999px;font-size:12px;color:#cfe8f2}
.sr5-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:12px 0 6px}.sr5-foot small{display:block;font-size:11px;color:#9fb8c8}.sr5-foot b{font-size:18px}.sr5-go{padding:11px 18px;min-height:44px;border:0;border-radius:12px;background:#2dd4bf;color:#04202a;font:700 15px system-ui,sans-serif;cursor:pointer}.sr5-go:disabled{background:#26414d;color:#7f9aa8;cursor:not-allowed}.sr5-lock{font-size:12px;color:#f0cf86;margin:2px 0}
.cmp5-btn{display:inline-block;margin:2px 0 10px;padding:7px 14px;min-height:34px;border:1px solid #2c7a93;border-radius:999px;background:#0b2230;color:#9fe3f2;font:600 13px system-ui,sans-serif;cursor:pointer}.cmp5-btn:focus-visible{outline:2px solid #5be0c8;outline-offset:2px}`;
    document.head.appendChild(s)})();
  /* ---------- Off Blocks Showroom: inside the manufacturer-first New orders / Buy new path ---------- */
  const SR={key:'',maker:'',cat:'',model:null,sel:null,tab:'view',listY:0,ctx:''};
  /* BAe has only retired types, so the stock manufacturer grids skip it. Add its showroom entry (desktop tile, phone card) without touching availability. */
  const SOMK=[{m:'BAe',key:'bae',pos:'36%;--y:34%;--w:28%;--h:14%',fam:2,types:{J41:1,RJ85:1,RJ1H:1}},{m:'Fokker',key:'fokker',pos:'33%;--y:37%;--w:34%;--h:13%',fam:2,types:{F50:1,F70:1,F100:1}},{m:'Saab',key:'saab',pos:'40%;--y:28.5%;--w:28%;--h:12%',fam:1,types:{SF34:1,SB20:1}},{m:'McDonnell Douglas',key:'mcdonnell-douglas',pos:'15.5%;--y:40%;--w:70%;--h:11%',fam:2,types:{MD83:1,MD90:1,M11P:1,MD11:1},cats:['airliners','freighters']}];
  function baeTile(h){if(h.indexOf('fleet439-manufacturers')<0)return h;SOMK.forEach(function(k){if((k.cats||['airliners']).indexOf(DM.cat)<0)return;if(h.indexOf('data-fleet-value="'+k.m+'"')>-1)return;const re=/<button type="button" class="fleet439-tile" data-desktop-fleet="(manufacturer|other)" data-fleet-value="([^"]*)">/g;let pos=-1,m;while((m=re.exec(h))){if(m[1]==='other'||m[2].localeCompare(k.m)>0){pos=m.index;break}}if(pos<0)return;
    const t='<button type="button" class="fleet439-tile" data-desktop-fleet="manufacturer" data-fleet-value="'+k.m+'"><span class="fleet439-manufacturer-art" data-manufacturer="'+k.key+'"><img class="fleet439-factory-exterior" loading="lazy" src="img/fleet-hangar/manufacturer-'+k.key+'-exterior.jpg" alt=""><span class="fleet439-factory-sign" aria-hidden="true" style="--x:'+k.pos+'"><b>'+k.m+'</b></span></span><span class="fleet439-tile-text"><strong>'+k.m+'</strong><small>'+k.fam+(k.fam===1?' family':' families')+' &middot; showroom only</small></span><span class="fleet439-tile-arrow" aria-hidden="true">&rsaquo;</span></button>';h=h.slice(0,pos)+t+h.slice(pos)});return h}
  {const og=mkGroups;mkGroups=function(){const G=og.apply(this,arguments);try{if(MKS.mode!=='used'){SOMK.forEach(function(k){if(!G.some(g=>g.m===k.m))G.push({m:k.m,n:0,p:[],t:k.types,so:1})});G.sort((a,b)=>a.m==='Other manufacturers'?1:b.m==='Other manufacturers'?-1:a.m.localeCompare(b.m))}}catch(e){}return G}}
  let wrapDeskRef=function(){};
  const DM=window.__DM={cat:'',method:'',maker:'',family:'',browsing:false};
  const OTHERM='Other manufacturers',GROUPM='Sukhoi / Irkut / Ilyushin';
  function dmTrack(a,v){try{wrapDeskRef()}catch(e){}if(a==='manufacturer'||a==='market'||a==='category'||a==='method'){SR.model=null;SR.sel=null;SR.tab='view';SR.fam=null}if(a==='home'||a==='hangar'||a==='market'){DM.cat=DM.method=DM.maker=DM.family='';DM.browsing=false}
    else if(a==='category'){DM.cat=v;DM.method=DM.maker=DM.family='';DM.browsing=false}
    else if(a==='method'){DM.method=v;DM.maker=DM.family='';DM.browsing=v==='new'}
    else if(a==='other'||a==='manufacturers'||a==='manufacturer'||a==='all-families'){DM.maker=a==='other'?OTHERM:a==='manufacturer'?v:'';DM.browsing=a==='other'||a==='manufacturers';DM.family=''}
    else if(a==='family'){const p=v.split('|');DM.maker=p[0];DM.family=p[1]||''}
    if(DM.method==='new'&&DM.maker&&!DM.family&&!DM.browsing&&DM.cat)setTimeout(function(){if(!document.querySelector('.sr5'))try{render();window.scrollTo(0,0)}catch(e){}},0)
    if(DM.method==='new'&&DM.browsing&&!DM.maker&&(DM.cat==='airliners'||DM.cat==='freighters'))setTimeout(function(){if(document.querySelector('.fleet439-manufacturers')&&!document.querySelector('[data-fleet-value="'+(DM.cat==='freighters'?'McDonnell Douglas':'BAe')+'"]'))try{render()}catch(e){}},0)}
  const srCat=t=>isCg(t)?'freighters':(['C208','BE35'].includes(t[0])?'light':(BIZJ.includes(t[0])?'business':'airliners'));
  const srMk=(t,ctx)=>ctx==='desktop'&&t[0]==='C208'?'Cessna':mkOf(t);
  const CATPL={airliners:'Airliners',business:'Business & corporate jets',freighters:'Freighters',light:'Light aircraft'};
  function srTypes(maker,ctx,cat){const fx=c=>{const i=FAM.findIndex(f=>f[2].includes(c));return i<0?999:i},fo=c=>{const f=FAM.find(f=>f[2].includes(c));return f?f[2].indexOf(c):0};
    return T.filter(t=>!t[17]&&srMk(t,ctx)===maker).map(t=>({t:t,code:t[0],name:t[1],fam:faOf(t)||'Other',cat:srCat(t)})).filter(m=>!cat||m.cat===cat).sort((a,b)=>fx(a.code)-fx(b.code)||fo(a.code)-fo(b.code)||a.name.localeCompare(b.name,undefined,{numeric:true}))}
  const srArt=(m,big)=>{const di=demoIdxS(m.code);return di>-1?'<span class="'+(big?'cmp5-big':'cmp5-img cmp5-tn')+'" role="img" aria-label="'+esc5(m.name)+' in the Off Blocks demonstration livery" style="background-position:'+demoPos(di)+'"></span>':(big?'<span class="cmp5-big cmp5-sdbig">'+stImg(m.code,m.name,1,SR.ctx==='phone')+'</span>':'<span class="cmp5-tn cmp5-sd">'+stImg(m.code,m.name,0,SR.ctx==='phone')+'</span>')};
  /* ---------- static apron stills (showroom-apron-stills.bin): one pack, fetched once, Blob URLs only for codes on screen ---------- */
  const ST_URL='models/showroom-apron-stills.bin',ST_KEEP=30;
  let STp=null,STidx=null,STk=null,STfail=false;const STurl=new Map();
  function stPack(){if(STp)return STp;STp=fetch(ST_URL).then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.arrayBuffer()}).then(function(b){
    const dv=new DataView(b),hl=dv.getUint32(0,true);if(hl<2||4+hl>b.byteLength)throw new Error('bad header');
    const j=JSON.parse(new TextDecoder('utf-8').decode(new Uint8Array(b,4,hl)));if(!j||j.version!==1||!j.images)throw new Error('bad index');
    STidx=j.images;STk={b:b,base:4+hl};return STk}).catch(function(e){STfail=true;STp=null;console.warn('stills unavailable, using legacy art',e);return null});return STp}
  function stUrl(k,code){const e=STidx&&Object.prototype.hasOwnProperty.call(STidx,code)?STidx[code]:null;if(!e)return null;if(STurl.has(code)){const u=STurl.get(code);STurl.delete(code);STurl.set(code,u);return u.url}
    const s=k.base+e.offset;if(!(e.offset>=0&&e.length>0&&s+e.length<=k.b.byteLength))return null;
    const u={url:URL.createObjectURL(new Blob([k.b.slice(s,s+e.length)],{type:'image/webp'})),w:e.width,h:e.height};STurl.set(code,u);return u.url}
  function stTrim(){if(STurl.size<=ST_KEEP)return;const on={};document.querySelectorAll('img[data-st]').forEach(function(i){on[i.dataset.st]=1});
    for(const c of Array.from(STurl.keys())){if(STurl.size<=ST_KEEP)break;if(on[c])continue;try{URL.revokeObjectURL(STurl.get(c).url)}catch(e){}STurl.delete(c)}}
  function stLegacy(i){const c=i.dataset.st;if(i.dataset.stl)return;i.dataset.stl='1';i.src=sideSrc(c)}
  function stPut(i,k){const u=stUrl(k,i.dataset.st);if(u){i.src=u;const e=STidx[i.dataset.st];if(e&&e.width&&e.height&&i.dataset.big){i.width=e.width;i.height=e.height}}else stLegacy(i)}
  function stSync(){try{const imgs=[].slice.call(document.querySelectorAll('img[data-st]:not([data-sts])'));if(!imgs.length)return;
    if(STfail){imgs.forEach(function(i){i.dataset.sts='1';stLegacy(i)});return}
    if(STk){imgs.forEach(function(i){i.dataset.sts='1';stPut(i,STk)});stTrim();return}
    stPack().then(function(k){const now=[].slice.call(document.querySelectorAll('img[data-st]:not([data-sts])'));
      now.forEach(function(i){i.dataset.sts='1';if(k)stPut(i,k);else stLegacy(i)});stTrim()})}catch(e){console.warn('stSync',e)}}
  document.addEventListener('error',function(ev){
    const image=ev.target;
    if(image?.tagName!=='IMG'||!image.dataset.st)return;
    if(!image.dataset.phoneStill){stLegacy(image);return}
    delete image.dataset.phoneStill;
    stPack().then(pack=>{if(pack)stPut(image,pack);else stLegacy(image)});
  },true);
  // The phone fetches each approved still as needed. The existing pack remains available offline.
  const phoneStills=new Set(["BCS1","BCS3","A30B","A306","A312","A310","A318","A319","A19N","A201","A320","A20N","A211","A321","A21N","A21L","A21X","J318","J319","J320","J321","J19N","J20N","J21N","J220","A332","A333","A338","A339","A342","A343","A345","A346","A359","A35K","A388","A21F","A30F","A31F","A33F","A35F","B789","AT76","B712","B722","B732","B733","B734","B735","B736","B737","B738","B73J","B739","B37M","B38M","B39M","B3XM","B744","B748","B752","B753","B762","B763","B764","B772","B77L","B773","B77W","B779","B788","B78X","B38F","B75F","B76F","B77F","DHC6","DH8A","DH8C","DH8D","DH4F","J41","RJ85","RJ1H","F50","F70","F100","SF34","SB20","MD83","MD90","M11P","MD11"]);
  function stImg(code,name,big,phone){
    const direct=phone&&phoneStills.has(code);
    const src=direct?' src="models/showroom-apron/'+code+'.webp" data-sts="1" data-phone-still="1"'+(big?'':' loading="lazy"'):
      phone?' src="'+sideSrc(code)+'" data-sts="1"'+(big?'':' loading="lazy"'):'';
    return '<img data-st="'+code+'"'+src+(big?' data-big="1"':'')+' alt="'+esc5(name)+' in the Off Blocks demonstration livery" decoding="async">';
  }

  function srLock(t){try{const nl=newLocked();if(nl)return {txt:'New orders unlock at Level '+nl};const a=acLock(t);if(a)return {html:a}}catch(e){}return null}
  function srScreen(ctx,maker,cat){const AIR=!!FAMS[maker];const DHM=(maker==='De Havilland Canada'||maker==='BAe'||maker==='Fokker'||maker==='Saab'||maker==='McDonnell Douglas')&&ctx==='desktop';const key=ctx+'|'+maker+'|'+(AIR&&!DHM?'':cat);if(SR.key!==key){SR.key=key;SR.maker=maker;SR.cat=ctx==='desktop'&&!AIR?cat:'';SR.fam=null;SR.model=null;SR.sel=null;SR.tab='view';SR.listY=0}SR.ctx=ctx;css();
    const all=AIR?(DHM?srTypesAir(maker).filter(m=>m.cat===cat):srTypesAir(maker)):srTypes(maker,ctx,ctx==='desktop'?cat:'');if(SR.model&&!all.find(m=>m.code===SR.model))SR.model=null;if(SR.fam&&!(FAMS[maker]||[]).some(f=>f[0]===SR.fam))SR.fam=null;
    return '<div class="cmp5 sr5">'+(SR.model?srModel(all.find(m=>m.code===SR.model)):AIR?(SR.fam?srFamily(all):srFamilies(all)):srList(all,maker,ctx))+'</div>'}
  /* Airbus Showroom: 12 families / 41 models (build input: airbus-showroom-manifest.json). Types flagged t[17] are showroom-only and never get an order button. */
  const AIRFAM=[["A220",["BCS1","BCS3"]],["A300 / A310",["A30B","A306","A312","A310"]],["A320 family",["A318","A319","A19N","A201","A320","A20N","A211","A321","A21N","A21L","A21X"]],["ACJ corporate jets",["J318","J319","J320","J321","J19N","J20N","J21N","J220"]],["A330",["A332","A333","A338","A339"]],["A340",["A342","A343","A345","A346"]],["A350",["A359","A35K"]],["A380",["A388"]],["A321 P2F freighter",["A21F"]],["A300 / A310 freighter",["A30F","A31F"]],["A330 freighter",["A33F"]],["A350 freighter",["A35F"]]];
  const BOEFAM=[["717",["B712"]],["727",["B722"]],["737 Classic",["B732","B733","B734","B735"]],["737 Next Generation",["B736","B737","B738","B73J","B739"]],["737 MAX",["B37M","B38M","B39M","B3XM"]],["747",["B744","B748"]],["757",["B752","B753"]],["767",["B762","B763","B764"]],["777",["B772","B77L","B773","B77W","B779"]],["787",["B788","B789","B78X"]],["737-800 BCF freighter",["B38F"]],["757-200 PCF freighter",["B75F"]],["767 freighter",["B76F"]],["777 freighter",["B77F"]]];
  /* De Havilland Canada showroom: 5 models in 3 families. Types flagged t[17] (Dash 8-100/-300) are showroom only. On desktop the category filter still applies. */
  const DHCFAM=[["Twin Otter",["DHC6"]],["Dash 8",["DH8A","DH8C","DH8D"]],["Dash 8-400F freighter",["DH4F"]]];
  /* BAe showroom: Jetstream 41 and Avro RJ85/RJ100 (all three are retired types, so showroom only). */
  const BAEFAM=[["Jetstream 41",["J41"]],["Avro RJ",["RJ85","RJ1H"]]];
  /* Fokker showroom: Fokker 50, and Fokker 70 / 100 (retired types, showroom only). */
  const FOKFAM=[["Fokker 50",["F50"]],["Fokker 70 and 100",["F70","F100"]]];
  const MDFAM=[["MD-80 and MD-90",["MD83","MD90"]],["MD-11",["M11P","MD11"]]];
  const SAABFAM=[["Saab 340 and 2000",["SF34","SB20"]]];
  const FAMS={Airbus:AIRFAM,Boeing:BOEFAM,'De Havilland Canada':DHCFAM,BAe:BAEFAM,Fokker:FOKFAM,Saab:SAABFAM,'McDonnell Douglas':MDFAM};
  function srTypesAir(mk){const o=[];(FAMS[mk||SR.maker]||[]).forEach(f=>f[1].forEach(c=>{const t=TY[c];if(t)o.push({t:t,code:c,name:t[1],fam:f[0],cat:srCat(t),so:!!t[17]})}));return o}
  const srSub=m=>m.code+' &middot; '+(m.so?'Showroom only':'from '+money(m.t[13]));
  function srFamilies(all){const g=FAMS[SR.maker].map((f,i)=>{const l=all.filter(m=>m.fam===f[0]);return l.length?{i:i,n:f[0],l:l,o:l.filter(m=>!m.so).length}:null}).filter(Boolean);
    return '<h3 class="sr5-t">'+SR.maker+' Showroom</h3><p class="cmp5-note">'+g.length+' families, '+all.length+' models. Pick a family, then a model. Only current types can be ordered; the rest are showroom only.</p><div class="cmp5-grid sr5-fams">'
     +g.map(x=>'<button type="button" class="sr5-card sr5-fam" data-sr5="f:'+x.i+'" aria-label="'+esc5(x.n)+', '+x.l.length+(x.l.length===1?' model':' models')+'">'+srArt(x.l[0],false)+'<b>'+esc5(x.n)+'</b><small>'+x.l.length+(x.l.length===1?' model':' models')+(x.o?' &middot; '+x.o+' orderable':' &middot; showroom only')+'</small></button>').join('')+'</div>'}
  function srFamily(all){const l=all.filter(m=>m.fam===SR.fam);
    return '<button type="button" class="cmp5-back" data-sr5="fb">&lsaquo; Back to families</button><h3 class="sr5-t">'+esc5(SR.fam)+'</h3><p class="cmp5-note">'+SR.maker+' Showroom &middot; '+l.length+(l.length===1?' model':' models')+'. Select a model to view it.</p><div class="cmp5-grid">'
     +l.map(m=>'<button type="button" class="sr5-card" data-sr5="m:'+m.code+'" data-code="'+m.code+'" aria-pressed="'+(SR.sel===m.code)+'" aria-label="View '+esc5(m.name)+' ('+m.code+')'+(m.so?', showroom only':'')+'">'+srArt(m,false)+'<b>'+esc5(m.name)+'</b><small>'+srSub(m)+'</small></button>').join('')+'</div>'}
  function srList(all,maker,ctx){const cats=[];all.forEach(m=>{if(cats.indexOf(m.cat)<0)cats.push(m.cat)});
    const shown=ctx==='phone'&&SR.cat?all.filter(m=>m.cat===SR.cat):all;
    const chips=ctx==='phone'&&cats.length>1?'<div class="cmp5-chips" role="group" aria-label="Category"><button type="button" class="cmp5-chip" data-sr5="c:" aria-pressed="'+(!SR.cat)+'">All <i>'+all.length+'</i></button>'+cats.map(c=>'<button type="button" class="cmp5-chip" data-sr5="c:'+c+'" aria-pressed="'+(SR.cat===c)+'">'+CATPL[c]+' <i>'+all.filter(m=>m.cat===c).length+'</i></button>').join('')+'</div>':'';
    const fams=[];shown.forEach(m=>{let g=fams.find(f=>f.n===m.fam+(ctx==='phone'&&cats.length>1?'|'+m.cat:''));if(!g){g={n:m.fam+(ctx==='phone'&&cats.length>1?'|'+m.cat:''),fam:m.fam,cat:m.cat,l:[]};fams.push(g)}g.l.push(m)});
    const body=fams.map(g=>'<section class="cmp5-g" aria-label="'+esc5(g.fam)+'"><h4>'+esc5(g.fam)+' <span>'+g.l.length+(g.l.length===1?' model':' models')+(ctx==='phone'&&cats.length>1?' &middot; '+CATPL[g.cat]:'')+'</span></h4><div class="cmp5-grid">'+g.l.map(m=>'<button type="button" class="sr5-card" data-sr5="m:'+m.code+'" data-code="'+m.code+'" aria-pressed="'+(SR.sel===m.code)+'" aria-label="View '+esc5(m.name)+' ('+m.code+')">'+srArt(m,false)+'<b>'+esc5(m.name)+'</b><small>'+m.code+' &middot; from '+money(m.t[13])+'</small></button>').join('')+'</div></section>').join('');
    const head='<h3 class="sr5-t">'+esc5(maker)+' Showroom</h3><p class="cmp5-note">Off Blocks demonstration liveries. Select a model to view it, then continue to order.</p>';
    return (ctx==='desktop'?'':'')+head+chips+body}
  function srModel(m){const t=m.t;
    const tabs='<div class="sr5-tabs" role="tablist" aria-label="Model view"><button type="button" role="tab" id="sr5-tv" data-sr5="t:view" aria-selected="'+(SR.tab==='view')+'">View</button><button type="button" role="tab" id="sr5-ts" data-sr5="t:specs" aria-selected="'+(SR.tab==='specs')+'">Specs</button></div>';
    const facts='<div class="sr5-facts"><span>'+t[3]+' seats</span><span>'+(t[9]||0).toLocaleString()+' nm</span><span>'+t[22]+' m</span></div>';
    let main;
    if(SR.tab==='specs'){let sp='';try{sp=typeof tySpec==='function'?tySpec(t,1):''}catch(e){}main='<div role="tabpanel" aria-labelledby="sr5-ts" class="sr5-specs"><div class="mut" style="font-size:12px;margin:4px 0">'+t[22]+' m long &middot; '+t[21]+' m span &middot; '+t[3]+' seats typical'+(t[23]?' &middot; '+t[23]+' t payload':'')+'</div>'+sp+'</div>'}
    else {const art2d='<button type="button" class="sr5-media" data-cmp5="mdl:'+m.code+'" aria-haspopup="dialog" aria-label="Enlarge '+esc5(m.name)+' artwork">'+srArt(m,true)+'</button>';
      main='<div role="tabpanel" aria-labelledby="sr5-tv">'+art2d+facts+'</div>'}
    const lk=m.so?null:srLock(t);
    const foot=m.so?'<div class="sr5-foot"><div><b>Showroom only</b><small>Not available to order</small></div></div>':'<div class="sr5-foot"><div><small>New from</small><b>'+money(t[13])+'</b></div>'+(lk?'<button type="button" class="sr5-go" disabled>Continue to order</button>':'<button type="button" class="sr5-go" data-sr5="cont">Continue to order</button>')+'</div>'+(lk?(lk.html||'<p class="sr5-lock">'+lk.txt+'</p>'):'');
    return '<button type="button" class="cmp5-back" data-sr5="back">&lsaquo; '+(FAMS[SR.maker]?esc5(m.fam):'Showroom')+'</button><h3 class="sr5-t">'+esc5(m.name)+'</h3><p class="cmp5-note">'+esc5(SR.maker)+' &middot; '+esc5(m.fam)+' &middot; '+CATPL[m.cat]+'</p>'+tabs+main+foot}
  function srDesk(){const maker=DM.maker,cat=DM.cat;const nav='<nav class="fleet439-path" aria-label="Fleet location"><button type="button" data-desktop-fleet="home" data-fleet-value="">&lsaquo; Fleet</button><span aria-hidden="true">/</span><button type="button" data-desktop-fleet="market" data-fleet-value="">Aircraft Market</button><span aria-hidden="true">/</span><button type="button" data-desktop-fleet="category" data-fleet-value="'+cat+'">'+CATPL[cat]+'</button><span aria-hidden="true">/</span><button type="button" data-desktop-fleet="manufacturers" data-fleet-value="">Manufacturers</button></nav>';
    return '<section class="fleet-workspace fleet439-market">'+nav+srScreen('desktop',maker,cat)+'</section>'}
  function srAct(v){const y=window.scrollY;
    if(v.indexOf('m:')===0){SR.listY=y;SR.model=v.slice(2);SR.sel=SR.model;SR.tab='view';render();window.scrollTo(0,0);const e=document.getElementById('sr5-tv');if(e)try{e.focus({preventScroll:true})}catch(x){}}
    else if(v.indexOf('t:')===0){SR.tab=v.slice(2);render();window.scrollTo(0,y);const e=document.getElementById(SR.tab==='specs'?'sr5-ts':'sr5-tv');if(e)try{e.focus({preventScroll:true})}catch(x){}}
    else if(v.indexOf('f:')===0){SR.famY=y;SR.fam=FAMS[SR.maker][+v.slice(2)][0];SR.model=null;SR.sel=null;render();window.scrollTo(0,0);const e=document.querySelector('[data-sr5=fb]');if(e)try{e.focus({preventScroll:true})}catch(x){}}
    else if(v==='fb'){const fi=FAMS[SR.maker].findIndex(f=>f[0]===SR.fam);SR.fam=null;SR.model=null;SR.sel=null;render();window.scrollTo(0,SR.famY||0);const e=document.querySelector('[data-sr5="f:'+fi+'"]');if(e)try{e.focus({preventScroll:true})}catch(x){}}
    else if(v==='back'){SR.model=null;render();window.scrollTo(0,SR.listY);const e=[...document.querySelectorAll('[data-sr5]')].find(b=>b.dataset.sr5==='m:'+SR.sel);if(e)try{e.focus({preventScroll:true})}catch(x){}}
    else if(v.indexOf('c:')===0){SR.cat=v.slice(2);SR.sel=null;render();window.scrollTo(0,y);const e=[...document.querySelectorAll('[data-sr5]')].find(b=>b.dataset.sr5===v);if(e)try{e.focus({preventScroll:true})}catch(x){}}
    else if(v==='cont'){const t=TY[SR.model];if(!t||t[17]||srLock(t)||(FAMS[SR.maker]&&!srTypesAir().find(m=>m.code===SR.model&&!m.so)))return;openDeal('new',SR.model)}}
  const mkHome5=function(){
    css();MKS.cat=null;MKS.les=null;MKS.flow=null;MKS.sel=null;
    if(MKS.cmp)return cmpScreen();
    const stock=mkMk(),minimums=new Map();
    let leaseCount=0,saleCount=0,lo=0;
    for(const listing of stock){
      if(listing.kind!=='lease'){saleCount++;continue}
      leaseCount++;
      const code=listing.t[0],rate=listing.lease;
      if(rate<=0)continue;
      if(!lo||rate<lo)lo=rate;
      if(!minimums.has(code)||rate<minimums.get(code))minimums.set(code,rate);
    }
    const fresh=!(S.fleet.length||(S.orders&&S.orders.length)||(S.routes&&S.routes.length));
    let h='';
    if(fresh){
      const P=((S.unlT&&S.unlT.length)?S.unlT:['A320','B738']).filter(c=>TY[c]&&minimums.has(c));
      if(P.length){
        h+='<h3 style="margin:2px 0 8px">Good first leases</h3><div class="mk5s">'+P.map(c=>{const t=TY[c];return '<div class="card" data-mk5st="'+c+'" style="cursor:pointer;padding:10px;margin:0;text-align:center">'+wimg(c,'height:54px;width:144px;max-width:100%;margin:0 auto')+'<b style="display:block;margin-top:4px;font-size:14px">'+t[1]+'</b><small>'+(t[3]===t[4]?t[3]:t[3]+'–'+t[4])+' seats</small><span class="badge" style="margin-top:4px">lease from '+money(minimums.get(c))+unit()+'</span></div>'}).join('')+'</div>';
      }
      h+='<div class="mut" style="margin:14px 0 8px">Or browse the market</div>';
    }
    h+='<button type="button" class="mk5" data-mk="mode:used" style="background-image:url('+IMG.lease+')"><span class="tag">Open</span><span><b>Lease aircraft</b><small>'+leaseCount+' available'+(lo?' · from '+money(lo)+unit():'')+'</small></span><span class="go">&rsaquo;</span></button>';
    const bl=buyLocked();
    h+='<button type="button" class="mk5'+(bl?' lk':'')+'"'+(bl?' data-lk5="buy"':' data-mk5buy="1"')+' style="background-image:url('+IMG.buy+')"><span class="tag">'+(bl?'&#128274; Level '+BUYLV:'Open')+'</span><span><b>Buy used aircraft</b><small>'+(bl?'Unlocks at Level '+BUYLV+(lvName(BUYLV)?' ('+lvName(BUYLV)+')':'')+'. Lease until then.':saleCount+' for sale')+'</small></span><span class="go">'+(bl?'&#128274;':'&rsaquo;')+'</span></button>';
    let nl=0;try{nl=newLocked()}catch(e){}
    h+=nl?'<button type="button" class="mk5 lk" data-lk5="new" style="background-image:url('+IMG.nw+')"><span class="tag">&#128274; Level '+nl+'</span><span><b>New orders</b><small>Unlocks at Level '+nl+(lvName(nl)?' ('+lvName(nl)+')':'')+'. Manufacturers have long waiting lists.</small></span><span class="go">&#128274;</span></button>'
      :'<button type="button" class="mk5" data-mk="mode:new" style="background-image:url('+IMG.nw+')"><span class="tag">Open</span><span><b>New orders</b><small>Order from the manufacturers</small></span><span class="go">&rsaquo;</span></button>';
    return h;
  };

  /* category screen: airliner / freighter / business jet */
  const CIMG={air:'img/hangar/c-air.webp',frt:'img/hangar/c-frt.webp',biz:'img/hangar/c-biz.webp'};
  const BIZ=['Gulfstream','Citation','Phenom','ACJ corporate jets','Learjet','Falcon','Challenger','Global'];
  const isBiz=t=>{try{return BIZ.indexOf(faOf(t))>=0}catch(e){return false}};
  const open=c=>c==='air'||dev()||!!(S.unl&&S.unl[c]);
  const catOf=t=>{try{if(isBiz(t))return'biz';if(isCg(t))return'frt'}catch(e){}return'air'};
  const CNAME={air:'Airliners',frt:'Freighters',biz:'Business jets'};
  function catScreen(){
    css();
    const all=leases();const n={air:0,frt:0,biz:0},lo={};
    all.forEach(l=>{const c=catOf(l.t);n[c]++;if(l.lease>0&&(!lo[c]||l.lease<lo[c]))lo[c]=l.lease});
    const WHY={frt:'Expand into Cargo in the Shop to lease freighters',biz:'Expand into Business jets in the Shop to unlock them'};
    const card=(c,sub)=>{const ok=open(c)&&n[c]>0,lk=!open(c);return '<button type="button" class="mk5'+(ok?'':' lk')+'"'+(ok?' data-mk5cat="'+c+'"':' data-lk5="'+c+'"')+' style="background-image:url('+CIMG[c]+')"><span class="tag">'+(ok?n[c]+' available':lk?'&#128274; Shop':'None yet')+'</span><span><b>'+CNAME[c]+'</b><small>'+(ok?sub+' · from '+money(lo[c])+unit():lk?WHY[c]:'None on the market right now')+'</small></span><span class="go">'+(ok?'&rsaquo;':lk?'&#128274;':'')+'</span></button>'};
    return '<div class="mut" style="margin:6px 0 10px">What kind of aircraft do you want to lease?</div>'+card('air','Passenger jets and turboprops')+card('frt','Cargo aircraft')+card('biz','Executive jets');
  }

  /* manufacturer page: illustrated list */
  const MFI={'Airbus':'airbus','ATR':'atr','BAe':'bae','Boeing':'boeing','Bombardier':'bombardier','Cessna':'cessna','COMAC':'comac','De Havilland Canada':'de-havilland-canada','Embraer':'embraer','Fokker':'fokker','Gulfstream':'gulfstream','McDonnell Douglas':'mcdonnell-douglas','Saab':'saab','Tupolev':'tupolev'};
  const MFY={"airbus": 48.5, "atr": 35.5, "bae": 41.0, "boeing": 44.5, "bombardier": 35.5, "comac": 38.5, "cessna": 37.0, "de-havilland-canada": 35.5, "embraer": 40.5, "fokker": 43.5, "gulfstream": 39.0, "mcdonnell-douglas": 45.5, "other": 37.0, "saab": 34.5, "tupolev": 40.0};
  const mfPos=k=>{const c=MFY[k]||35,vis=Math.min(1,1.8/2.47),top=Math.max(0,Math.min(1-vis,c/100-vis/2));return Math.round(top/(1-vis)*100)};
  function makersScreen(){
    css();
    const G=mkGroups(),L=leases();
    return '<div class="mut" style="margin:6px 0 10px">'+G.length+' manufacturers</div>'+G.map(g=>{
      const ls=L.filter(l=>mkOf(l.t)===g.m).map(l=>l.lease).filter(x=>x>0),k=MFI[g.m]||'other';
      return '<button type="button" class="mk5 mk5m" data-mk="mk:'+g.m.replace(/"/g,'&quot;')+'" style="background-image:url(img/hangar/mf-'+k+'.webp);background-position:center '+mfPos(k)+'%"><span><b>'+g.m+'</b><small>'+Object.keys(g.t).length+' type'+(Object.keys(g.t).length===1?'':'s')+' · '+g.n+' for lease'+(ls.length?' · from '+money(Math.min.apply(null,ls))+unit():'')+'</small></span><span class="go">&rsaquo;</span></button>'}).join('');
  }

  /* lease flow: category > lessor > aircraft type > listing */
  const lesName=id=>{try{return(LESM[id]||{}).n||'Lessor'}catch(e){return'Lessor'}};
  const HUES=[[8,40,58],[10,48,52],[22,40,66],[14,34,50],[30,36,60],[12,52,64]];
  const ATLAS={sky:[0,0],cwl:[1,0],mer:[2,0],trw:[0,1],irb:[1,1],gul:[2,1],usl:[0,2],cnl:[1,2],shn:[2,2],nor:[0,3],sgp:[1,3]};
  const atPos=id=>{const a=ATLAS[id];if(!a)return null;return [a[0]*50,[0,33.3333,66.6667,100][a[1]]]};

  const REGN={EUR:'Europe',AFR:'Africa',NAM:'North America',ME:'Middle East',ASIA:'Asia',OCE:'Oceania'};
  const CATN={Regional:'Regional',Narrow:'Narrowbody',Mid:'Mid-size',Wide:'Widebody'};
  function stockWeek(){
    if(!phoneStock())return '';
    return '<div class="row" style="gap:8px;margin:4px 0 10px"><b role="status">'+
      (nextLeaseWeek?'Next week · Preview':'This week')+'</b><button type="button" style="min-height:44px" data-lease-week>'+
      (nextLeaseWeek?'Show this week':'Preview next week')+'</button></div>';
  }
  function infoSheet(id){
    const le=(LESM[id]||{});if(!le.n)return;
    let yr='-',stock=0,days='';try{yr=bankInfo().rating}catch(e){}
    const category=MKS.cat||'air',profile=phoneStock()?.profile(id,category);
    try{const stockSource=phoneStock()?leaseInventory(ORIG):ORIG();stock=stockSource.filter(l=>l.kind==='lease'&&l.les===id&&catOf(l.t)===(phoneStock()?category:'air')).length}catch(e){}
    try{const wk=7*86400000,nx=S.t0+(mIdx()+1)*wk-now(),d=Math.max(0,Math.ceil(nx/86400000));days=d<=1?'under a day':d+' days'}catch(e){}
    const crOk=(()=>{try{return CRN[yr]<=CRN[le.cr]}catch(e){return true}})();
    const lk=lesLocked(id),regs=(le.home?['Caribbean and Central America']:[]).concat((le.hr||[]).map(c=>REGN[c]||c)),
      disc=[];if(regs.length)disc.push('6% off for '+regs.join(', ')+' hubs');if(le.spec&&le.spec.length)disc.push('6% off '+le.spec.map(c=>CATN[c].toLowerCase()).join(', '));
    const age=le.minAge?le.minAge+'+ years old, up to '+le.maxAge:'Up to '+le.maxAge+' years old';
    const rate=le.m<1?Math.round((1-le.m)*100)+'% below market':le.m>1?Math.round((le.m-1)*100)+'% above market':'Market rate';
    const row=(a,b)=>'<div class="rw5"><b>'+a+'</b><span>'+b+'</span></div>';
    const h='<div class="sh5"><h3>'+le.n+'</h3><div class="sub5">'+(le.blurb||'')+'</div>'+
      row('Status',lk?'<span class="no5">&#128274; Unlocks at Level '+LLK[id]+'</span>':'<span class="ok5">Open</span>')+
      (profile?row('Core fleet',profile.name):'')+
      row('Aircraft sizes',(le.cats||[]).map(c=>CATN[c]).join(', '))+
      row('Aircraft age',age)+
      row('Lease rate',rate)+
      row('Discounts',disc.length?disc.join('<br>'):'None')+
      row('Deposit',le.dep+' months of rent')+
      row('Return fee',le.ret+' month'+(le.ret===1?'':'s')+' of rent')+
      row('Credit needed',(le.cr==='D'?'Any rating':le.cr+' or better')+' &middot; yours: <span class="'+(crOk?'ok5':'no5')+'">'+yr+(crOk?' &#10003;':' &#10007;')+'</span>')+
      row(nextLeaseWeek&&phoneStock()?'Next week':'In stock now',lk?'Locked':phoneStock()?stock+' aircraft':stock+' airliner'+(stock===1?'':'s'))+
      row('Stock refreshes','Every 7 days'+(days?' (next in '+days+')':''))+
      '<button type="button" class="x5">Close</button></div>';
    const o=document.createElement('div');o.className='ov5';o.innerHTML=h;
    const cl=()=>o.remove();o.addEventListener('click',e=>{if(e.target===o||e.target.closest('.x5'))cl()});
    document.body.appendChild(o);
  }
  function lessorsScreen(){
    css();
    const L=leases(),g={};
    L.forEach(l=>{const x=(g[l.les]=g[l.les]||{n:0,lo:0,rep:null});x.n++;if(l.lease>0&&(!x.lo||l.lease<x.lo))x.lo=l.lease;if(!x.rep||l.t[3]>x.rep.t[3])x.rep=l});
    const open=Object.keys(g).sort((a,b)=>g[b].n-g[a].n);
    const portfolios=phoneStock()?LES.filter(l=>phoneStock().profile(l.id,MKS.cat)).map(l=>l.id):null;
    const lockedIds=(portfolios||LES.map(l=>l.id)).filter(id=>lesLocked(id)&&(portfolios||ORIG&&ORIG().some(l=>l.kind==='lease'&&l.les===id&&catOf(l.t)===MKS.cat))).sort((a,b)=>LLK[a]-LLK[b]);
    if(portfolios)open.push(...portfolios.filter(id=>!lesLocked(id)&&!g[id]));
    const card=(id,i,x,lk)=>{const le=(LESM[id]||{}),h=HUES[i%HUES.length],dep=le.dep!=null?le.dep:null,ap=atPos(id),
      ph=ap?'<span class="ph5" data-atlas="'+id+'" style="background-image:url(img/hangar/lessors-atlas.jpg);background-size:300% 400%;background-position:'+ap[0]+'% '+ap[1]+'%"></span>':'';
      const body=lk?'<b>'+(le.n||id)+'</b><small>Unlocks at Level '+LLK[id]+(lvName(LLK[id])?' ('+lvName(LLK[id])+')':'')+'. '+(le.blurb||'')+'</small>':'<b>'+(le.n||id)+'</b><small>'+(le.blurb||'')+'</small><span class="chips5">'+
        (x?'<i>'+x.n+(portfolios?' available':' aircraft')+'</i><i>from '+money(x.lo)+unit()+'</i>':'<i>No aircraft available</i>')+
        (dep!=null?'<i>Deposit '+dep+' mo</i>':'')+'</span>';
      return '<button type="button" class="mk5 mk5l'+(lk?' lk':'')+'"'+(lk?' data-lk5="les:'+id+'"':' data-mk5les="'+id+'"')+' style="background-image:linear-gradient(135deg,hsl('+(h[0]*10)+',60%,'+(h[1]/3)+'%),hsl('+(h[0]*10+30)+',55%,'+(h[2]/3.5)+'%))">'+ph+'<span class="lg5">'+mkLogoTx(le.n||id)+'</span><span class="inf5" role="button" tabindex="0" aria-label="Lessor terms" data-mk5info="'+id+'">i</span>'+(lk?'<span class="tag">&#128274; Level '+LLK[id]+'</span>':'')+'<span class="tx5l">'+body+'</span><span class="go">'+(lk?'&#128274;':'&rsaquo;')+'</span></button>'};
    const cards=open.map((id,i)=>card(id,i,g[id],false)).concat(lockedIds.map((id,i)=>card(id,i+open.length,null,true)));
    const summary=stockWeek()+'<div class="mut" style="margin:6px 0 10px">'+open.length+' lessor'+(open.length===1?'':'s')+' open'+(lockedIds.length?' · '+lockedIds.length+' locked':'')+'</div>';
    return summary+cards.join('');
  }
  function typesScreen(){
    css();
    const L=leases(),g={};
    L.forEach(l=>{const x=(g[l.t[0]]=g[l.t[0]]||{t:l.t,n:0,lo:0});x.n++;if(l.lease>0&&(!x.lo||l.lease<x.lo))x.lo=l.lease});
    const rows=Object.values(g).sort((a,b)=>a.t[3]-b.t[3]||a.t[1].localeCompare(b.t[1]));
    const profile=phoneStock()?.profile(MKS.les,MKS.cat);
    const summary=profile?stockWeek()+'<div class="card" style="margin:0 0 10px"><b>Core fleet</b><div class="mut">'+profile.name+'</div></div>'+
      '<div class="mut" style="margin:6px 0 10px">'+(L.length?L.length+' available · '+rows.length+' '+(rows.length===1?'type':'types'):'No aircraft available this week.')+'</div>'
      :'<div class="mut" style="margin:6px 0 10px">'+rows.length+' aircraft types from '+lesName(MKS.les)+'</div>';
    const cards=rows.map(x=>{const t=x.t;
      const art=profile?'<img decoding="async" loading="lazy" src="'+offBlocksSrc(t[0])+'" alt="'+esc5(t[1])+' in Off Blocks livery">':wimg(t[0]);
      return '<button type="button" class="mk5t'+(profile?' lease-aircraft-card':'')+'" data-mk5ty="'+t[0]+'"><span class="im5">'+art+'</span><span class="tx5"><b>'+t[1]+'</b><small>'+(profile&&t[23]?t[23]+' t payload':(t[3]===t[4]?t[3]:t[3]+'–'+t[4])+' seats')+' · '+(t[9]||0).toLocaleString()+' km</small><em>'+x.n+' for lease · from '+money(x.lo)+unit()+'</em></span><span class="go">&rsaquo;</span></button>'});
    return summary+cards.join('');
  }

  const SA={'Halcyon Airways':[0,0],'Bluewater Air':[1,0],'Sunridge Airlines':[2,0],'Costa Azul Air':[0,1],'Northern Crest Airlines':[1,1],'Tern Island Air':[2,1],'Skyline Aircraft Sales':[0,2],'Aerotrade Brokers':[1,2],'Redline Aircraft Trading':[2,2],'Atlas Aviation Remarketing':[0,3],'Cirrus Point Aircraft Trading':[1,3],'First Harbour Asset Recovery':[2,3],'Oakmont Capital Asset Sales':[0,4],'Continental Aviation Bank':[1,4]};
  const saPos=n=>{const a=SA[n];if(!a)return null;return [a[0]*50,[0,25,50,75,100][a[1]]]};
  const GRP=[['dlr','Dealers','Dealer stock'],['bnk','Banks','Asset sale']];
  /* no direct airline sellers: former airline-sold stock is routed to a dealer, stable by listing id (hash % dealer count); the airline stays as provenance (seller.prev) */
  const DLRS=['Skyline Aircraft Sales','Aerotrade Brokers','Redline Aircraft Trading','Atlas Aviation Remarketing','Cirrus Point Aircraft Trading'];
  /* fictional airline fleets: a previous operator must actually fly the type; banks lend to fixed airlines (the seller bank follows the operator) */
  const FLEET={"Tern Island Air":["DHC6","E120","J41","SF34","DH8A","DH8C","SB20","F50","E135","E140","E145","CRJ2","CRJ5"],"Northern Crest Airlines":["DHC6","J41","SF34","DH8C","DH8D","AT42","AT76","F70","F100","RJ85","RJ1H"],"Bluewater Air":["AT42","AT76","DH8D","E170","E175","E75X","E190","E290","E195","E295","BCS1","BCS3","B712"],"Sunridge Airlines":["A318","A319","A320","A201","A321","A211","A21N","A21L","A21X","A19N","A20N","CRJ7","CRJ9","CRJX","A306","A30B","A310","A312","A332","A333","A338","A339","A342","A343","A345","A359","A35K","A388"],"Halcyon Airways":["B722","B732","B733","B734","B735","B736","B737","B738","B73J","B739","B752","B753","B762","B763","B764","B772","B773","B744","B748","B77L","B77W","B788","B789","B78X","M11P","MD83","MD90"],"Costa Azul Air":["B734","B737","B738","B73J","B38M","B39M","B752","B753","B788","B789","A320","A21N","A20N","C919","T154","MD83"]};
  const LENDER={'Tern Island Air':'First Harbour Asset Recovery','Northern Crest Airlines':'First Harbour Asset Recovery','Bluewater Air':'Oakmont Capital Asset Sales','Costa Azul Air':'Oakmont Capital Asset Sales','Halcyon Airways':'Continental Aviation Bank','Sunridge Airlines':'Continental Aviation Bank'};
  const opFor=(l,salt)=>{const code=l.t[0],el=RPOPS.map((n,i)=>FLEET[n]&&FLEET[n].indexOf(code)>=0?i:-1).filter(i=>i>=0);if(!el.length)return Math.abs(hstr(String(l.id)+'|prevop'))%RPOPS.length;return el[Math.abs(hstr(String(l.id)+salt))%el.length]};
  function reroute(l){if(!l||l.kind!=='sale'||!l.seller)return;const s=l.seller;
    if(s.k==='air'){const po=opFor(l,'|exfleet');l.seller={n:DLRS[Math.abs(hstr(String(l.id)+'|dealer'))%DLRS.length],r:'Dealer',why:'Dealer stock',k:'dlr',po,prev:RPOPS[po]}}
    else if(s.k==='bnk'){const po=opFor(l,'|prevop');l.seller=Object.assign({},s,{n:LENDER[RPOPS[po]]||s.n,po})}}

  const sales=()=>{try{return mkMk().filter(l=>l.kind==='sale'&&l.seller)}catch(e){return[]}};
  const isBuy=()=>MKS.mode==='used'&&MKS.flow==='buy';
  const sellerKey=n=>n.replace(/[^a-z0-9]+/gi,'-').toLowerCase();
  function sellersScreen(){
    css();
    const S0=sales(),g={};
    S0.forEach(l=>{const n=l.seller.n,x=(g[n]=g[n]||{n:0,lo:0,k:l.seller.k,why:l.seller.why,r:l.seller.r});x.n++;if(!x.lo||l.v<x.lo)x.lo=l.v});
    let tot=0,h='',i=0;
    GRP.forEach(([k,title,why])=>{
      const names=Object.keys(g).filter(n=>g[n].k===k).sort((a,b)=>Object.keys(SA).indexOf(a)-Object.keys(SA).indexOf(b));
      if(!names.length)return;
      h+='<h3 style="margin:14px 0 8px;font-size:16px">'+title+' <small style="color:#9fb8c8;font-weight:500;font-size:13px">&middot; '+why+'</small></h3>';
      names.forEach(n=>{tot++;const x=g[n],hh=HUES[i++%HUES.length],ap=saPos(n),
        ph=ap?'<span class="ph5" data-sa="'+sellerKey(n)+'" style="background-image:url(img/hangar/used-sellers-atlas.jpg);background-size:300% 500%;background-position:'+ap[0]+'% '+ap[1]+'%"></span>':'';
        h+='<button type="button" class="mk5 mk5l" data-mk5sel="'+n.replace(/"/g,'&quot;')+'" style="background-image:linear-gradient(135deg,hsl('+(hh[0]*10)+',60%,'+(hh[1]/3)+'%),hsl('+(hh[0]*10+30)+',55%,'+(hh[2]/3.5)+'%))">'+ph+'<span class="lg5">'+mkLogoTx(n)+'</span><span class="tx5l"><b>'+n+'</b><small>'+x.r+' &middot; '+x.why+'</small><span class="chips5"><i>'+x.n+' aircraft</i><i>from '+money(x.lo)+'</i></span></span><span class="go">&rsaquo;</span></button>'});
    });
    return '<div class="mut" style="margin:6px 0 0">'+tot+' seller'+(tot===1?'':'s')+' with aircraft for sale</div>'+(h||'<div class="card empty"><b>Nothing for sale right now</b>New listings arrive every week.</div>');
  }
  function buyTypesScreen(){
    css();
    const L=sales(),g={};
    L.forEach(l=>{const x=(g[l.t[0]]=g[l.t[0]]||{t:l.t,n:0,lo:0,rep:null});x.n++;if(!x.lo||l.v<x.lo)x.lo=l.v;if(!x.rep||l.v<x.rep.v||(l.v===x.rep.v&&String(l.id)<String(x.rep.id)))x.rep=l});
    const rows=Object.values(g).sort((a,b)=>a.t[3]-b.t[3]||a.t[1].localeCompare(b.t[1]));
    return '<div class="mut" style="margin:6px 0 10px">'+rows.length+' aircraft type'+(rows.length===1?'':'s')+' from '+MKS.sel+'</div>'+rows.map(x=>{const t=x.t;if(dealerScn()&&x.rep&&x.rep.seller&&x.rep.seller.k==='dlr'&&SCN[x.rep.seller.n]&&sceneHtml(x.rep))return dealerCard(x);
      return '<button type="button" class="mk5t" data-mk5ty="'+t[0]+'"><span class="im5">'+((isRepo(x.rep)||isEx(x.rep))?rpImg(x.rep,rpOp(x.rep)):wimg(t[0]))+'</span><span class="tx5"><b>'+t[1]+'</b><small>'+(t[3]===t[4]?t[3]:t[3]+'–'+t[4])+' seats · '+(t[9]||0).toLocaleString()+' km</small>'+((isRepo(x.rep)||isEx(x.rep))?'<small class="rp5t">'+(x.n>1?'Shown in '+RPOPS[rpOp(x.rep)]+' colours':(isEx(x.rep)?'Ex-fleet · ':'Previous operator · ')+RPOPS[rpOp(x.rep)])+'</small>':'')+'<em>'+x.n+' for sale · from '+money(x.lo)+'</em></span><span class="go">&rsaquo;</span></button>'}).join('');
  }
  function buyCatScreen(){
    css();
    const all=sales(),n={air:0,frt:0,biz:0},lo={};
    all.forEach(l=>{const c=catOf(l.t);n[c]++;if(!lo[c]||l.v<lo[c])lo[c]=l.v});
    const WHY={frt:'Expand into Cargo in the Shop to buy freighters',biz:'Expand into Business jets in the Shop to unlock them'};
    const card=(c,sub)=>{const ok=open(c)&&n[c]>0,lk=!open(c);return '<button type="button" class="mk5'+(ok?'':' lk')+'"'+(ok?' data-mk5cat="'+c+'"':' data-lk5="'+c+'"')+' style="background-image:url('+CIMG[c]+')"><span class="tag">'+(ok?n[c]+' for sale':lk?'&#128274; Shop':'None yet')+'</span><span><b>'+CNAME[c]+'</b><small>'+(ok?sub+' · from '+money(lo[c]):lk?WHY[c]:'None for sale right now')+'</small></span><span class="go">'+(ok?'&rsaquo;':lk?'&#128274;':'')+'</span></button>'};
    return '<div class="mut" style="margin:6px 0 10px">What kind of aircraft do you want to buy?</div>'+card('air','Passenger jets and turboprops')+card('frt','Cargo aircraft')+card('biz','Executive jets');
  }
  function leaseHead(){
    const bk=(a,l)=>'<button data-mk5nav="'+a+'" style="background:none;border:0;color:var(--teal);padding:6px 0;font-weight:600;font-size:15px">&lsaquo; '+l+'</button>';
    let back,title;
    if(isBuy()){
      if(!MKS.cat){back='<button data-mk="home" style="background:none;border:0;color:var(--teal);padding:6px 0;font-weight:600;font-size:15px">&lsaquo; Market</button>';title='Buy used aircraft'}
      else if(!MKS.sel&&!MKS.ty){back=bk('cat','Buy used aircraft');title=CNAME[MKS.cat]}
      else if(!MKS.ty){back=bk('sel',CNAME[MKS.cat]);title=MKS.sel}
      else{back=bk('types',MKS.sel||CNAME[MKS.cat]);title=(TY[MKS.ty]||[])[1]||'Aircraft'}
    } else if(!MKS.cat){back='<button data-mk="home" style="background:none;border:0;color:var(--teal);padding:6px 0;font-weight:600;font-size:15px">&lsaquo; Market</button>';title='Lease aircraft'}
    else if(!MKS.les&&!MKS.ty){back=bk('cat','Lease aircraft');title=CNAME[MKS.cat]}
    else if(!MKS.ty){back=bk('les',CNAME[MKS.cat]);title=lesName(MKS.les)}
    else{back=bk('types',MKS.les?lesName(MKS.les):CNAME[MKS.cat]);title=(TY[MKS.ty]||[])[1]||'Aircraft'}
    return '<div data-market-step-back style="display:flex;align-items:center;gap:10px;margin:0 0 8px">'+back+'<b style="font-size:17px">'+title+'</b></div>';
  }
  function install(){
    css();
    const om=market_;ORIG=om;
    market_=function(){let r=tab==='used'&&phoneStock()&&!isBuy()?leaseInventory(om):om.apply(this,arguments);
      r.forEach(reroute);if(buyLocked())r=r.filter(l=>l.kind==='lease');r=r.filter(l=>!(l.kind==='lease'&&lesLocked(l.les)));r=r.filter(l=>{const c=catOf(l.t);return c==='air'||open(c)});if(MKS&&MKS.cat&&MKS.mode==='used')r=r.filter(l=>catOf(l.t)===MKS.cat);if(MKS&&MKS.les&&MKS.mode==='used')r=r.filter(l=>l.kind==='lease'&&l.les===MKS.les);if(MKS&&MKS.flow==='buy'&&MKS.mode==='used'&&!buyLocked()){r=r.filter(l=>l.kind==='sale');if(MKS.sel)r=r.filter(l=>l.seller&&l.seller.n===MKS.sel)}return r};
    mkHome=mkHome5;
    let deskDone=false;const wrapDesk=wrapDeskRef=function(){if(deskDone)return;try{const D=window.desktopFleet439;if(D&&D.marketView){const ov=D.marketView;D.marketView=function(){const h=ov.apply(this,arguments);try{if(DM.method==='new'&&DM.maker&&!DM.family&&!DM.browsing&&DM.cat&&(h.indexOf('data-desktop-fleet="family"')>-1||((DM.maker==='BAe'||DM.maker==='Fokker'||DM.maker==='Saab'||DM.maker==='McDonnell Douglas')&&(DM.cat==='airliners'||(DM.cat==='freighters'&&DM.maker==='McDonnell Douglas')))))return srDesk();if(DM.method==='new'&&(DM.cat==='airliners'||DM.cat==='freighters')&&!DM.maker)return baeTile(h)}catch(e){console.warn("srDesk",e)}return h};deskDone=true}}catch(e){}};
    {const orr=render;render=function(){wrapDesk();if(tab!=='used'||!MKS.mode||isBuy())nextLeaseWeek=false;try{if(MKS.cmp&&typeof tab!=='undefined'&&tab!=='used')MKS.cmp=false}catch(e){}const rv=orr.apply(this,arguments);stSync();return rv}}
    {const ot=mkTypes;mkTypes=function(){if(MKS.mode==='new'&&MKS.mk){try{return srScreen('phone',MKS.mk,'')}catch(e){console.warn(e)}}return ot.apply(this,arguments)}}
    const omk=mkMakers;
    mkMakers=function(){if(MKS.flow==='buy'&&buyLocked()){MKS.flow=null;MKS.mode=null;MKS.cat=null;MKS.sel=null;return mkHome5()}if(isBuy()){if(!MKS.cat)return buyCatScreen();if(MKS.sel)return buyTypesScreen();return sellersScreen()}if(MKS.mode==='used'&&!MKS.cat)return catScreen();if(MKS.mode==='used'){if(MKS.les)return typesScreen();return lessorsScreen()}let hh=omk.apply(this,arguments);try{if(MKS.mode!=='used')SOMK.forEach(function(k){hh=hh.replace(new RegExp('(data-mk="mk:'+k.m+'"[\\s\\S]*?)<span class="mch ok">0 available</span>([\\s\\S]*?)lease only'),'$1<span class="mch">Showroom only</span>$2browse models')})}catch(e){}return hh};
    const onh=netHead;
    netHead=function(tb){if(tb==='used'&&MKS.mode==='used')return leaseHead();return onh.apply(this,arguments)};
    const ocr=mkCrumb;
    mkCrumb=function(){let h=ocr.apply(this,arguments);if(MKS.mode==='used'){const nm=isBuy()?'Buy used':'Lease';h=h.replace('data-mk="mode:used"','data-mk5c="1"').replace('>Used<','>'+nm+'<');if(MKS.cat)h=h.replace('>'+nm+'</button>','>'+nm+'</button><span class="sep">&rsaquo;</span><button data-mk5c="'+MKS.cat+'"'+(MKS.mk?'':' class="on"')+'>'+CNAME[MKS.cat]+'</button>')}return h};
    const ok=mkKind;
    mkKind=function(){if(isBuy()&&!buyLocked()){MKS.kind='sale';return mkList()}if(buyLocked()){MKS.kind='lease';return mkList()}return ok.apply(this,arguments)};
    const omu=mkU;
    mkU=function(l){let h=omu.apply(this,arguments);try{if(!buyLocked()&&l&&l.kind==='sale'&&l.seller&&l.seller.k==='dlr'&&SCN[l.seller.n]&&isBuy()){const sh=sceneHtml(l);if(sh){h=h.replace(/<img [^>]*data-off-blocks[^>]*>/,sh+ilBtn(l));if(isEx(l)){const lb='<div class="rp5l">Ex-fleet &middot; <b>'+RPOPS[rpOp(l)]+'</b></div>';h=h.indexOf('<div class="mbk">')>=0?h.replace('<div class="mbk">',lb+'<div class="mbk">'):h.replace('<div class="msl">',lb+'<div class="msl">')}return h}}const ex=isEx(l);if((isRepo(l)||ex)&&!buyLocked()){const op=rpOp(l);h=h.replace(/<img [^>]*data-off-blocks[^>]*>/,rpImg(l,op));const lb='<div class="rp5l">'+(ex?'Ex-fleet':'Previous operator')+' &middot; <b>'+RPOPS[op]+'</b></div>';h=h.indexOf('<div class="mbk">')>=0?h.replace('<div class="mbk">',lb+'<div class="mbk">'):h.replace('<div class="msl">',lb+'<div class="msl">')}}catch(e){}return h};
    const od=openDeal;
    openDeal=function(k,id,mode){
      if(k==='used'&&mode==='lease'&&phoneStock()&&nextLeaseWeek){lkToast('Preview offer. Switch to this week to lease aircraft.');return}
      if(k==='used'&&mode!=='lease'&&buyLocked()){try{lkToast('Buying used aircraft unlocks at Level '+BUYLV+'. Lease for now.')}catch(e){}return}return od.apply(this,arguments)};
    try{LVU.push([BUYLV,'Buy used aircraft'])}catch(e){}
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-lease-week]')&&phoneStock()){
        nextLeaseWeek=!nextLeaseWeek;
        render();
        document.querySelector('[data-lease-week]')?.focus({preventScroll:true});
        return;
      }
      if(e.target.closest('[data-fleet-back],[data-hg-back],[data-desktop-fleet],#tabs [data-t]'))MKS.cmp=false;{const mb=e.target.closest('[data-mk^="mk:"]');if(mb&&!mb.querySelector('.sr5')&&!mb.closest('.sr5')){const had=SR.model||SR.fam;SR.model=null;SR.sel=null;SR.fam=null;SR.tab='view';if(had)setTimeout(render,0)}}{const df=e.target.closest('[data-desktop-fleet]');if(df)dmTrack(df.dataset.desktopFleet,df.dataset.fleetValue||'')}
      {const sr=e.target.closest('[data-sr5]');if(sr){e.stopPropagation();e.preventDefault();srAct(sr.dataset.sr5);return}}
      const cm=e.target.closest('[data-cmp5]');if(cm){e.stopPropagation();e.preventDefault();const v=cm.dataset.cmp5;if(v==='open'){MKS.cmp=true;render();window.scrollTo(0,0)}else if(v==='back'){MKS.cmp=false;render();window.scrollTo(0,0)}else if(v.indexOf('img:')===0)showCmp(+v.slice(4),cm);else if(v.indexOf('mdl:')===0)showMdl(v.slice(4),cm);else if(v.indexOf('mk:')===0){const k=v.slice(3),mk=[];catalog5().forEach(m=>{if(mk.indexOf(m.maker)<0)mk.push(m.maker)});const y=window.scrollY;MKS.cmpMk=k===''?'':mk[+k];render();window.scrollTo(0,y);const el=[...document.querySelectorAll('[data-cmp5]')].find(b=>b.dataset.cmp5===v);if(el){try{el.focus({preventScroll:true})}catch(x){}}}return}
      const ilb=e.target.closest('[data-il5]');if(ilb){e.stopPropagation();e.preventDefault();showIl(ilb.dataset.il5,ilb);return}
      const inf=e.target.closest('[data-mk5info]');if(inf){e.stopPropagation();e.preventDefault();infoSheet(inf.dataset.mk5info);return}
      const l=e.target.closest('[data-lk5]');
      if(l){e.stopPropagation();e.preventDefault();try{lkToast(l.dataset.lk5.indexOf('les:')===0?((LESM[l.dataset.lk5.slice(4)]||{}).n||'This lessor')+' unlocks at Level '+LLK[l.dataset.lk5.slice(4)]+'.':l.dataset.lk5==='buy'?'Buying used aircraft unlocks at Level '+BUYLV+'. Lease for now.':l.dataset.lk5==='frt'?'Freighters unlock when you expand into Cargo in the Shop (coming later).':l.dataset.lk5==='biz'?'Business jets unlock when you expand into them in the Shop (coming later).':'New orders unlock at a higher level. Lease for now.')}catch(x){}return}
      const by=e.target.closest('[data-mk5buy]');
      if(by){e.stopPropagation();e.preventDefault();if(buyLocked()){try{lkToast('Buying used aircraft unlocks at Level '+BUYLV+'. Lease for now.')}catch(x){}return}MKS.mode='used';MKS.flow='buy';MKS.cat=null;MKS.sel=null;MKS.les=null;MKS.mk=null;MKS.ty=null;MKS.kind=null;MKS._anim=1;render();window.scrollTo(0,0);return}
      const sl=e.target.closest('[data-mk5sel]');
      if(sl){e.stopPropagation();e.preventDefault();if(buyLocked())return;MKS.sel=sl.dataset.mk5sel;MKS.mk=null;MKS.ty=null;MKS.kind=null;MKS._anim=1;render();window.scrollTo(0,0);return}
      const nv=e.target.closest('[data-mk5nav]');
      if(nv){e.stopPropagation();e.preventDefault();const a=nv.dataset.mk5nav;
        if(a==='cat'){MKS.cat=null;MKS.les=null;MKS.sel=null}else if(a==='sel'){MKS.sel=null}else if(a==='les'){MKS.les=null}else if(a==='types'&&!MKS.les){MKS.les=null}
        MKS.mk=null;MKS.ty=null;MKS.kind=null;MKS._anim=1;render();window.scrollTo(0,0);return}
      const ls=e.target.closest('[data-mk5les]');
      if(ls){e.stopPropagation();e.preventDefault();MKS.les=ls.dataset.mk5les;MKS.mk=null;MKS.ty=null;MKS.kind=null;MKS._anim=1;render();window.scrollTo(0,0);return}
      const ty=e.target.closest('[data-mk5ty]');
      if(ty){e.stopPropagation();e.preventDefault();const c=ty.dataset.mk5ty;MKS.mk=mkOf(TY[c]);MKS.ty=c;MKS.kind=isBuy()?'sale':'lease';MKS._anim=1;render();window.scrollTo(0,0);return}
      const cc=e.target.closest('[data-mk5cat],[data-mk5c]');
      if(cc){e.stopPropagation();e.preventDefault();const v=cc.dataset.mk5cat||cc.dataset.mk5c;MKS.mode='used';MKS.mk=null;MKS.ty=null;MKS.kind=null;MKS.les=null;MKS.sel=null;MKS.cat=(v==='1')?null:v;MKS._anim=1;render();window.scrollTo(0,0);return}
      const c=e.target.closest('[data-mk5st]');
      if(c){e.stopPropagation();e.preventDefault();const k=c.dataset.mk5st;MKS.flow=null;MKS.sel=null;MKS.mode='used';MKS.cat=catOf(TY[k]);MKS.mk=mkOf(TY[k]);MKS.ty=k;MKS.kind='lease';render()}
    },true);
    window.market445={buyLocked,BUYLV,isBuy,catOf,
      unlock:c=>{S.unl=S.unl||{};S.unl[c]=1;save();render()}};
    try{render()}catch(e){}
  }
  window.addEventListener('load',()=>setTimeout(install,0));
})();
