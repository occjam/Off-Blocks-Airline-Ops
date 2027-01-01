(() => {
  'use strict';

  const view = document.getElementById('view');
  const authority = view || window.parent === window ? window : window.parent;
  const desktop = authority.matchMedia('(min-width:961px) and (min-height:551px) and (pointer:fine)');
  const main = view || document.querySelector('body > main, body > #app');
  const workspace = document.getElementById('phone-workspace-back');
  const originals = new WeakMap();
  const styles = 'phone-page-back';
  const backText = /^(?:[‹←]\s*\S|Back(?:\s|$))/i;
  const childHeader = '.ops-workspace-header, .bar, main > .heading';

  function styleBack(button, header) {
    if (!originals.has(button)) {
      const text = button.textContent.trim();
      originals.set(button, {
        text, label: button.getAttribute('aria-label'),
        parent: button.parentElement, next: button.nextSibling
      });
      if (!button.hasAttribute('aria-label') && text !== 'Back' && text !== '‹ Back') {
        button.setAttribute('aria-label', text.replace(/^[‹←]\s*/, ''));
      }
    }
    if (button.textContent !== 'Back') button.textContent = 'Back';
    button.classList.add(styles);
    if (header && header.firstElementChild !== button) header.prepend(button);
  }

  function restore() {
    for (const button of document.querySelectorAll('.' + styles)) {
      const original = originals.get(button);
      if (!original) continue;
      button.classList.remove(styles);
      button.textContent = original.text;
      if (original.label === null) button.removeAttribute('aria-label');
      else button.setAttribute('aria-label', original.label);
      if (button.parentElement !== original.parent) {
        original.parent.insertBefore(button, original.next?.parentNode === original.parent ? original.next : null);
      }
      originals.delete(button);
    }
  }

  function refresh() {
    if (desktop.matches) { restore(); return; }
    if (workspace && !workspace.hidden) styleBack(workspace);
    for (const button of main.querySelectorAll('button')) {
      const text = button.textContent.trim();
      if (backText.test(text)) {
        const header = !view && button.matches('[data-act="close"], [data-do="hq"], [data-do^="go:"]')
          ? button.closest(childHeader) : null;
        styleBack(button, header);
      }
    }
  }

  let pending = false;
  const observe = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; refresh(); });
  };
  const observer = new MutationObserver(observe);
  observer.observe(main, { childList: true, subtree: true });
  if (view) {
    observer.observe(workspace, { attributes: true, attributeFilter: ['hidden'] });
  }
  desktop.addEventListener('change', refresh);
  refresh();
})();
