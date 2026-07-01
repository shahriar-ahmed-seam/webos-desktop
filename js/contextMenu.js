/* ===================================================================
   WebOS — Context Menu System
   =================================================================== */

WebOS.ContextMenu = (function () {
  'use strict';

  const el = document.getElementById('context-menu');
  let _visible = false;

  /** Hide the menu */
  function hide() {
    el.classList.add('hidden');
    el.innerHTML = '';
    _visible = false;
  }

  /**
   * Show a context menu at (x, y).
   * items = [ { label, icon?, shortcut?, disabled?, separator?, action? }, ... ]
   */
  function show(x, y, items) {
    hide();
    WebOS.State.closeStartMenu();

    items.forEach(item => {
      if (item.separator) {
        const sep = document.createElement('div');
        sep.className = 'context-menu-separator';
        el.appendChild(sep);
        return;
      }
      const row = document.createElement('div');
      row.className = 'context-menu-item' + (item.disabled ? ' disabled' : '');

      if (item.icon) {
        const ico = document.createElement('span');
        ico.className = 'context-menu-item-icon';
        ico.textContent = item.icon;
        row.appendChild(ico);
      }

      const lbl = document.createElement('span');
      lbl.textContent = item.label;
      row.appendChild(lbl);

      if (item.shortcut) {
        const sc = document.createElement('span');
        sc.className = 'context-menu-item-shortcut';
        sc.textContent = item.shortcut;
        row.appendChild(sc);
      }

      if (item.action) {
        row.addEventListener('click', (e) => {
          e.stopPropagation();
          hide();
          item.action();
        });
      }
      el.appendChild(row);
    });

    // Position the menu, keep within viewport
    el.classList.remove('hidden');
    _visible = true;

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (x + rect.width > vw) x = vw - rect.width - 4;
    if (y + rect.height > vh) y = vh - rect.height - 4;
    if (x < 0) x = 0;
    if (y < 0) y = 0;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  }

  function isVisible() { return _visible; }

  // Global click-away handler
  document.addEventListener('mousedown', (e) => {
    if (_visible && !el.contains(e.target)) {
      hide();
    }
  });

  return { show, hide, isVisible };
})();
