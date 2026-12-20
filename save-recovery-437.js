const saveRecovery437 = (() => {
  'use strict';
  const interval = 5 * 60 * 1000;
  const prefix = 'ob-save-recovery:';
  const records = new Map();
  const retryAfter = new Map();
  const failures = new Set();
  const keyOf = slot => prefix + slot;

  function valid(state) {
    const rows = value => Array.isArray(value) && value.every(row => row && typeof row === 'object' && !Array.isArray(row));
    return !!state && typeof state === 'object' && rows(state.fleet) && rows(state.routes) &&
      (typeof state.cash === 'number' || typeof state.cash === 'string' && state.cash.trim() !== '') &&
      Number.isFinite(Number(state.cash));
  }

  function parse(raw) {
    try {
      const state = JSON.parse(raw);
      return valid(state) ? state : null;
    } catch {
      return null;
    }
  }

  function checkpoint(slot, fresh = false) {
    if (!slot) return null;
    if (!fresh && records.has(slot)) return records.get(slot);
    let copy = null;
    try {
      const candidate = JSON.parse(localStorage.getItem(keyOf(slot)));
      if (candidate?.version === 1 && candidate.slot === slot && typeof candidate.savedAt === 'number' &&
          Number.isFinite(new Date(candidate.savedAt).getTime()) &&
          Number.isFinite(candidate.capturedAt) && valid(candidate.state)) copy = candidate;
    } catch {
      // An invalid recovery copy must never be offered for restore.
    }
    records.set(slot,copy);
    return copy;
  }

  function load(slot) {
    if (!slot) return {state:null,problem:''};
    try {
      const raw = localStorage.getItem(slot);
      if (raw === null) return {state:null,problem:checkpoint(slot) ? 'The active save is missing.' : ''};
      const state = parse(raw);
      return {state,problem:state ? '' : 'The active save could not be read.'};
    } catch {
      return {state:null,problem:'This browser could not access the active save.'};
    }
  }

  function prepare(slot, next, revision, mode) {
    if (mode === 'restore' || mode === 'normal' && !next.hubs?.length) return null;
    const at = Date.now();
    if (mode === 'normal' && at < (retryAfter.get(slot) || 0)) return null;
    const existing = checkpoint(slot);
    if (mode === 'normal' && existing && at - existing.capturedAt < interval) return null;
    try {
      const previous = parse(localStorage.getItem(slot));
      const saved = previous?.hubs?.length ? previous : null;
      // Ignore blank setup drafts. The first successful launch can seed its own recovery copy.
      const usable = saved || (mode === 'normal' && !existing && next.hubs?.length && valid(next) ? next : null);
      if (!usable) return null;
      return {version:1,slot,savedAt:saved && revision ? revision : at,capturedAt:at,state:usable};
    } catch {
      failures.add(slot);
      retryAfter.set(slot,at + interval);
      return null;
    }
  }

  function commit(slot, candidate, stamp) {
    if (!candidate) return;
    try {
      if (localStorage.getItem(slot+'_t') !== stamp) return;
      localStorage.setItem(keyOf(slot),JSON.stringify(candidate));
      // Keep a detached copy. The first successful save may pass live airline state.
      records.delete(slot);
      failures.delete(slot);
      retryAfter.delete(slot);
    } catch {
      failures.add(slot);
      retryAfter.set(slot,Date.now()+interval);
    }
  }

  function remove(slot) {
    localStorage.removeItem(keyOf(slot));
    records.delete(slot);
    retryAfter.delete(slot);
    failures.delete(slot);
  }

  addEventListener('storage',event=>{
    if (event.key === null) records.clear();
    else if (event.key.startsWith(prefix)) records.delete(event.key.slice(prefix.length));
  });
  return {valid,load,checkpoint,prepare,commit,remove,failed:slot=>failures.has(slot)};
})();
