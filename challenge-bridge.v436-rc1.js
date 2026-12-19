(() => {
  'use strict';

  const menuChannel = 'offblocks.dispatch-challenges';
  const scenarios = {
    'morning-rush':{title:'The Morning Rush',game:morningRush},
    'last-connection':{title:'The Last Connection',game:lastConnection}
  };
  let dialog, frame, returnFocus, active, checkpoint, canWrite;
  const storageKey=id=>'offblocks.dispatch.'+id+'.v1';

  function load(id,game) {
    try {
      return game.restore(JSON.parse(localStorage.getItem(storageKey(id)))) || game.empty();
    } catch {
      return game.empty();
    }
  }

  function show(id) {
    active = id;
    const scenario = scenarios[id];
    checkpoint = scenario ? load(id,scenario.game) : null;
    canWrite = true;
    frame.title = scenario?.title || 'Dispatch Challenges';
    frame.src = scenario ? id+'.html' : 'dispatch-challenges.v436-rc1.html';
  }

  function open() {
    if (dialog || tab !== 'opm' || LOCKED || !NETOK || !S.hubs?.length) return;
    returnFocus = document.activeElement;
    dialog = document.createElement('dialog');
    dialog.id = 'morning-rush';
    dialog.setAttribute('aria-label','Dispatch Challenges');
    dialog.style.cssText = 'position:fixed;inset:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;padding:0;border:0;background:#081522;overflow:hidden';
    frame = document.createElement('iframe');
    // An opaque origin prevents the challenge from reading airline storage or the live game.
    frame.setAttribute('sandbox','allow-scripts');
    frame.style.cssText = 'display:block;width:100%;height:100%;border:0';
    show(null);
    dialog.append(frame);
    document.body.append(dialog);
    dialog.addEventListener('close',() => {
      dialog.remove();
      dialog = frame = null;
      if (returnFocus?.isConnected) returnFocus.focus();
      else (document.querySelector('#openOCC') || document.querySelector('#tabs [data-t="opm"]'))?.focus();
      returnFocus = null;
    },{once:true});
    dialog.showModal();
  }

  addEventListener('message',event => {
    const channel = active?'offblocks.'+active:menuChannel;
    if (!frame || event.source !== frame.contentWindow || event.origin !== 'null' || event.data?.channel !== channel) return;
    const {action,data} = event.data;
    if (action === 'exit') {
      dialog.close();
      return;
    }
    if (!active) {
      if (action==='select' && typeof data==='string' && Object.hasOwn(scenarios,data)) show(data);
      return;
    }
    if (action==='back') {
      show(null);
      return;
    }
    if (action === 'ready') {
      // The target's sandbox has an opaque origin. Send only its own checkpoint to that window.
      frame.contentWindow.postMessage({channel,action:'load',data:checkpoint},'*');
      return;
    }
    if (action !== 'save') return;
    const state = scenarios[active].game.restore(data);
    if (!state) return;
    checkpoint = state;
    try {
      localStorage.setItem(storageKey(active),JSON.stringify(checkpoint));
      if (!canWrite) frame.contentWindow.postMessage({channel,action:'storage',data:true},'*');
      canWrite = true;
    } catch {
      if (canWrite) frame.contentWindow.postMessage({channel,action:'storage',data:false},'*');
      canWrite = false;
    }
  });

  document.addEventListener('click',event => {
    if (event.target.closest('#openDispatchChallenge')) open();
  });
  window.openDispatchChallenge = open;
})();
