(() => {
  'use strict';
  const channel='offblocks.dispatch-challenges';
  const origin=new URL(location.href).origin;

  function exit(){parent.postMessage({channel,action:'exit'},origin);}
  document.addEventListener('keydown',event=>{if(event.key==='Escape')exit();});
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button?.dataset.action==='exit')exit();
    else if(button?.dataset.scenario)parent.postMessage({channel,action:'select',data:button.dataset.scenario},origin);
  });
})();
