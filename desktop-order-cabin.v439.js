(() => {
'use strict';
const media=matchMedia('(min-width: 961px) and (min-height: 551px) and (pointer: fine)');

function element(tag,className,text) {
  const node=document.createElement(tag);
  if (className) node.className=className;
  if (text) node.textContent=text;
  return node;
}

function dealButton(text,action) {
  const button=element('input','desktop-cabin-control');
  Object.assign(button,{type:'button',value:text});
  button.addEventListener('click',action);
  return button;
}

const previewSeatPitch = {Economy:30,'Premium Economy':36,Business:42,First:60};
const seatsAcross = columns => columns.reduce((total, count) => total+count,0);
const labels = {Y:'Economy',PY:'Premium Economy',J:'Business',F:'First'};

function orderCabinLayout(cabin) {
  const classes=cabin.classes.map(item=>({...item,width:seatsAcross(item.columns),pitch:previewSeatPitch[item.label]}));
  const fixedRows=cabin.fixedRows||[];
  const standard=Object.fromEntries(classes.map(item=>[item.label,Math.max(0,Math.floor(
    (item.count-fixedRows.filter(row=>row.label===item.label).reduce((total,row)=>total+seatsAcross(row.columns),0))/item.width
  ))]));
  const fixedLength=fixedRows.reduce((total,row)=>total+classes.find(item=>item.label===row.label).pitch,0);
  const standardLength=classes.reduce((total,item)=>total+standard[item.label]*item.pitch,fixedLength);
  const length=Math.max(standardLength,Math.floor(cabin.budget*classes[0].pitch/classes[0].width));
  return {classes,fixedRows,fixedLength,length,standard,budget:cabin.budget};
}

function orderSeatCounts(layout, rows) {
  return Object.fromEntries(layout.classes.map(({label,width})=>[
    label,rows[label]*width+layout.fixedRows.filter(row=>row.label===label).reduce((total,row)=>total+seatsAcross(row.columns),0)
  ]));
}

function orderCabinEditor(layout, rows, onChange) {
  const colors={'Economy':'#57d9c4','Premium Economy':'#7dbbff','Business':'#ffc574','First':'#e991c8'};
  const editor=element('section','cabin-editor');
  editor.setAttribute('aria-label','Cabin layout editor');
  const controls=element('div','cabin-editor-controls');
  const map=element('div','cabin-map-viewport');
  map.setAttribute('role','region');
  map.setAttribute('aria-label','Top-down cabin seat map');
  map.tabIndex=0;
  const status=element('p','order-capacity');
  status.setAttribute('aria-live','polite');
  const deck=element('div','cabin-deck');
  deck.setAttribute('aria-hidden','true');
  map.append(deck);
  editor.append(controls,map);

  const choose=element('select');
  choose.setAttribute('aria-label','Cabin class to adjust');
  for (const seatClass of layout.classes) {
    const option=element('option','',seatClass.label);
    choose.append(option);
  }
  choose.value=layout.classes.find(item=>item.label==='Business')?.label||'Economy';
  const slider=element('input','cabin-divider');
  Object.assign(slider,{type:'range',min:'0',step:'1'});
  const dividerLabel=element('label','order-field','Drag the cabin divider');
  dividerLabel.append(slider);
  const fields=element('div','order-cabin');
  const inputs=new Map();
  for (const {label,pitch} of layout.classes) {
    const input=element('input');
    Object.assign(input,{type:'number',min:'0',max:String(Math.floor(layout.length/pitch)),step:'1',required:true});
    inputs.set(label,input);
    const field=element('label','order-field',label+' rows');
    field.append(input);
    fields.append(field);
    input.addEventListener('input',()=>{
      if (Number.isInteger(input.valueAsNumber)&&input.valueAsNumber>=0&&input.valueAsNumber<=Number(input.max)) {
        removeExistingRows(label);
        rows[label]=input.valueAsNumber;
      }
      update(input);
    });
  }

  function renderMap() {
    const previousScroll=map.scrollTop;
    const sections=[element('div','cabin-nose','Flight deck')];
    let rowNumber=1;
    for (const {label,columns,pitch} of [...layout.classes].reverse()) {
      const fixed=layout.fixedRows.filter(row=>row.label===label);
      if (!rows[label]&&!fixed.length) continue;
      const section=element('div','cabin-zone');
      section.style.setProperty('--seat-color',colors[label]);
      section.style.setProperty('--row-height',Math.round(pitch*.47)+'px');
      section.append(element('strong','cabin-zone-name',label+' · '+pitch+'″ pitch'));
      const appendRow=(banks,reason)=>{
        const row=element('div','cabin-row');
        row.append(element('span','cabin-row-number',String(rowNumber++)));
        for (const [index,count] of banks.entries()) {
          const bank=element('span','cabin-bank');
          for (let position=0;position<columns[index];position++) {
            bank.append(element('span',position<count?'cabin-seat':'cabin-seat cabin-empty'));
          }
          row.append(bank);
        }
        section.append(row);
        if (reason) section.append(element('small','cabin-fixed-note',reason));
      };
      for (let row=0;row<rows[label];row++) appendRow(columns);
      for (const row of fixed) appendRow(row.columns,row.reason);
      sections.push(section);
    }
    sections.push(element('div','cabin-tail','Rear galley'));
    deck.replaceChildren(...sections);
    map.scrollTop=previousScroll;
  }

  function removeExistingRows(label) {
    layout.fixedRows=layout.fixedRows.filter(row=>!row.existing||label&&row.label!==label);
    layout.fixedLength=layout.fixedRows.reduce((sum,row)=>sum+previewSeatPitch[row.label],0);
  }

  const usedLength=except=>layout.classes.reduce((sum,item)=>sum+(except.includes(item.label)?0:rows[item.label]*item.pitch),layout.fixedLength);
  const floorUsed=except=>layout.classes.reduce((sum,item)=>{
    const fixedSeats=layout.fixedRows.filter(row=>row.label===item.label).reduce((n,row)=>n+seatsAcross(row.columns),0);
    return sum+(fixedSeats+(except.includes(item.label)?0:rows[item.label]*item.width))*item.units;
  },0);
  const capacity=classInfo=>{
    const except=['Economy',classInfo.label];
    const byLength=Math.floor((layout.length-usedLength(except))/classInfo.pitch);
    const byFloor=Math.floor((layout.budget-floorUsed(except)+1e-8)/(classInfo.units*classInfo.width));
    return Math.max(0,Math.min(byLength,byFloor));
  };
  function syncDivider() {
    const selected=layout.classes.find(item=>item.label===choose.value);
    slider.max=String(capacity(selected));
    slider.value=String(Math.min(rows[selected.label],Number(slider.max)));
    slider.setAttribute('aria-label','Resize '+selected.label+' cabin');
    slider.setAttribute('aria-valuetext',rows[selected.label]+' '+selected.label.toLowerCase()+' rows at '+selected.pitch+' inch pitch');
    slider.style.setProperty('--class-color',colors[selected.label]);
    slider.style.setProperty('--share',(100*Number(slider.value)/Math.max(1,Number(slider.max)))+'%');
  }

  function update(activeInput) {
    const occupied=usedLength([]);
    const count=Object.values(orderSeatCounts(layout,rows)).reduce((sum,value)=>sum+value,0);
    const problem=occupied>layout.length?'Over the available cabin length.':floorUsed([])>layout.budget+1e-8?'Over the aircraft floor-space limit.':count<1?'Add at least one row.':'';
    for (const [label,input] of inputs) {
      if (input!==activeInput) input.value=String(rows[label]);
      input.setCustomValidity(input===inputs.get('Economy')?problem:'');
    }
    status.textContent=count+' seats · '+occupied+' / '+layout.length+'″ usable cabin length'+(problem?' · '+problem:'');
    status.classList.toggle('deal-warning',Boolean(problem));
    syncDivider();
    renderMap();
    onChange(!problem&&[...inputs.values()].every(input=>input.validity.valid));
  }

  choose.addEventListener('change',syncDivider);
  slider.addEventListener('input',()=>{
    const label=choose.value;
    removeExistingRows(label);
    rows[label]=Number(slider.value);
    if (label!=='Economy') rows.Economy=Math.min(rows.Economy,capacity(layout.classes[0]));
    update();
  });

  const editing=element('div','cabin-editor-actions');
  editing.append(dealButton('Fill with Economy',()=>{
    removeExistingRows('Economy');
    rows.Economy=capacity(layout.classes[0]);
    update();
  }),dealButton('Reset to whole-row default',()=>{
    removeExistingRows();
    Object.assign(rows,layout.standard);
    update();
  }));
  controls.append(element('h3','','Cabin seat map'),choose,dividerLabel,status,fields,editing);
  update();
  return editor;
}

function usesWholeRowCabin() {
  return CAB?.mode==='order'&&!isCg(TY[CAB.id])&&(
    (!CAB.used&&DEAL?.k==='new')||(CAB.used&&DEAL?.k==='used'&&DEAL.mode==='buy')
  );
}

const originalDrawCab=drawCab;
drawCab=function(){
  if (!media.matches||!usesWholeRowCabin()) {
    return originalDrawCab.apply(this,arguments);
  }
  const draft=CAB,type=TY[draft.id],geometry=acGeo(type),standard=cDef(type);
  const layout=orderCabinLayout({
    budget:cBud(type),
    classes:CLS.filter(key=>cAllow(type,key)).map(key=>({
      key,label:labels[key],units:cArea(type,key),count:standard[key],columns:geometry[key]||geometry.Y
    }))
  });
  const rows=Object.fromEntries(layout.classes.map(({key,label,width})=>[label,Math.floor(draft.c[key]/width)]));
  if (draft.used) {
    // Keep seats from the existing configuration until the player adjusts that class.
    for (const {key,label,width,columns,pitch} of layout.classes) {
      let remainder=draft.c[key]%width;
      if (!remainder) continue;
      const banks=columns.map(bank=>{
        const count=Math.min(bank,remainder);
        remainder-=count;
        return count;
      });
      layout.fixedRows.push({label,columns:banks,reason:'Existing partial row',existing:true});
      layout.fixedLength+=pitch;
    }
    const existingLength=layout.classes.reduce((length,item)=>length+rows[item.label]*item.pitch,layout.fixedLength);
    layout.length=Math.max(layout.length,existingLength);
  }
  originalDrawCab.apply(this,arguments);
  const overlay=document.getElementById('cab'),panel=overlay?.firstElementChild;
  if (!panel) return;
  panel.classList.add('desktop-order-cabin');
  overlay.style.alignItems='center';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-label',type[1]+' cabin');
  const heading=element('header','desktop-cabin-heading');
  heading.append(element('h2','',type[1]+' cabin'));
  const close=element('button','','Close');
  close.type='button';close.id='cb_x';
  heading.append(close);
  const quote=element('div','desktop-cabin-price');
  const actions=element('div','desktop-cabin-actions');
  const cancel=element('button','','Cancel');
  cancel.type='button';cancel.id='cb_x2';
  const apply=element('button','pri','Use this cabin');
  apply.type='button';apply.id='cb_ok';
  actions.append(cancel,apply);
  const editor=orderCabinEditor(layout,rows,valid=>{
    const counts=orderSeatCounts(layout,rows);
    const chosen=Object.fromEntries(layout.classes.map(({key,label})=>[key,counts[label]]));
    draft.c=draft.used?{...draft.c,...chosen}:Object.fromEntries(CLS.map(key=>[key,chosen[key]||0]));
    const cost=cabCalc();
    quote.textContent=draft.used
      ?'Seats and labour · '+money(cost.k.cost)+' · Added to delivery time: '+(cost.k.days?'+'+fmtD(cost.k.days*6*MIN):'none')
      :'Cabin option per aircraft · '+money(cost.k.cost);
    apply.disabled=!valid||!cost.ok;
  });
  panel.replaceChildren(heading,editor,quote,actions);
};
media.addEventListener('change',()=>{
  const overlay=document.getElementById('cab');
  if (overlay&&usesWholeRowCabin()) {
    overlay.remove();
    drawCab();
  }
});
})();
