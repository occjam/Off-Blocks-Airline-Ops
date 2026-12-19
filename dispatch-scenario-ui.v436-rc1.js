'use strict';

function mountDispatchScenario({game,channel,planning,results}) {
  const root = document.querySelector('#challenge');
  const clock = document.querySelector('#scenario-clock');
  const storage = document.querySelector('#storage');
  const parentOrigin = new URL(location.href).origin;
  let state;
  const send = (action,data) => parent.postMessage({channel,action,data},parentOrigin);
  const focusTitle = () => document.querySelector('#stage-title')?.focus();

  function render() {
    const report = game.summary(state);
    clock.textContent = dispatchView.time(state.finished?report.total.closedAt:game.start)+' UTC';
    root.innerHTML = state.finished ? results(report) : planning(state,report);
  }

  function update(next) {
    state = next;
    send('save',state);
    render();
  }

  document.addEventListener('change',event=>{
    const input=event.target.closest('input[data-flight]');
    if(!input||!state)return;
    update(game.choose(state,Number(input.dataset.flight),input.value));
    document.getElementById(input.id)?.focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    const action=event.target.closest('button[data-action]')?.dataset.action;
    if(action==='back'){send('back');return;}
    if(!state||!['replay','run'].includes(action)||(action==='run'&&!game.isComplete(state)))return;
    update(action==='replay'?game.empty():game.finish(state));
    focusTitle();
    scrollTo(0,0);
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape')send('back');});
  addEventListener('message',event=>{
    if(event.source!==parent||event.origin!==parentOrigin||event.data?.channel!==channel)return;
    if(event.data.action==='load'){
      state=game.restore(event.data.data)||game.empty();
      render();
      focusTitle();
    }else if(event.data.action==='storage'){
      storage.hidden=event.data.data===true;
    }
  });
  send('ready');
}

const dispatchView = Object.freeze({
  time: minute=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0'),
  money: amount=>'$'+amount.toLocaleString('en-US'),
  number: (label,value,extra='',className='')=>'<div class="metric '+className+'"><span>'+label+
    '</span><strong>'+value+'</strong>'+(extra?'<small>'+extra+'</small>':'')+'</div>',
  info: (label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>'
});
