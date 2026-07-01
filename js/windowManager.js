/* ===================================================================
   WebOS — Window Manager
   Handles creation, dragging, resizing, boundary clamping, z-index,
   minimize / maximize / close animations.
   =================================================================== */

WebOS.WindowManager = (function () {
  'use strict';

  const S = WebOS.State;
  const layer = document.getElementById('windows-layer');
  const domMap = {};  // windowId -> DOM element

  /* ---- Helpers ---- */
  const TASKBAR_H = 40;
  const MIN_W = 240;
  const MIN_H = 160;
  const TITLE_H = 26;

  function viewportW() { return window.innerWidth; }
  function viewportH() { return window.innerHeight - TASKBAR_H; }
  /** Top offset where windows can start (Linux has top panel) */
  function viewportTop() { return S.getOS() === 'linux' ? TASKBAR_H : 0; }

  /** Clamp bounds so the window can never be fully dragged off-screen */
  function clampBounds(x, y, w, h) {
    const vw = viewportW();
    const vh = viewportH();
    const vt = viewportTop();
    // Must keep at least 60px visible horizontally and title bar visible vertically
    const minVisible = 60;
    if (x + w < minVisible) x = minVisible - w;
    if (x > vw - minVisible) x = vw - minVisible;
    if (y < vt) y = vt;
    if (y > vh - TITLE_H) y = vh - TITLE_H;
    return { x, y, w, h };
  }

  /* ================================================================
     CREATE WINDOW DOM
     ================================================================ */

  function createWindowElement(win, bodyContent, opts = {}) {
    const el = document.createElement('div');
    el.className = 'window';
    el.dataset.winId = win.id;
    el.style.left = win.x + 'px';
    el.style.top = win.y + 'px';
    el.style.width = win.w + 'px';
    el.style.height = win.h + 'px';
    el.style.zIndex = win.zIndex;

    // ---- Title bar ----
    const titlebar = document.createElement('div');
    titlebar.className = 'window-titlebar';

    const titleIcon = document.createElement('span');
    titleIcon.className = 'window-titlebar-icon';
    titleIcon.textContent = win.icon;

    const titleText = document.createElement('span');
    titleText.className = 'window-titlebar-text';
    titleText.textContent = win.title;

    const btns = document.createElement('div');
    btns.className = 'window-titlebar-buttons';

    const btnMin = document.createElement('button');
    btnMin.className = 'window-btn';
    btnMin.title = 'Minimize';

    const btnMax = document.createElement('button');
    btnMax.className = 'window-btn';
    btnMax.title = 'Maximize';

    const btnClose = document.createElement('button');
    btnClose.className = 'window-btn';
    btnClose.title = 'Close';

    // OS-specific button styles
    const os = S.getOS();
    if (os === 'macos') {
      // macOS: traffic lights — close, min, max (left side via CSS)
      btnClose.classList.add('mac-close');
      btnMin.classList.add('mac-min');
      btnMax.classList.add('mac-max');
      btns.append(btnClose, btnMin, btnMax);
    } else {
      // Windows / Linux / Hacker: min, max, close (right side)
      btnMin.innerHTML = '&#8211;';       // –
      btnMax.innerHTML = '&#9744;';       // ☐
      btnClose.innerHTML = '&#10005;';    // ✕
      btns.append(btnMin, btnMax, btnClose);
    }
    titlebar.append(titleIcon, titleText, btns);

    // ---- Menu bar (optional) ----
    if (opts.menuBar) {
      el.appendChild(titlebar);
      const menubar = document.createElement('div');
      menubar.className = 'window-menubar';
      opts.menuBar.forEach(m => {
        const mItem = document.createElement('div');
        mItem.className = 'window-menu-item';
        mItem.textContent = m.label;
        if (m.action) mItem.addEventListener('click', m.action);
        menubar.appendChild(mItem);
      });
      el.appendChild(menubar);
    } else {
      el.appendChild(titlebar);
    }

    // ---- Toolbar (optional) ----
    if (opts.toolbar) {
      el.appendChild(opts.toolbar);
    }

    // ---- Body ----
    const body = document.createElement('div');
    body.className = 'window-body' + (opts.surfaceBody ? ' surface' : '');
    if (typeof bodyContent === 'string') {
      body.innerHTML = bodyContent;
    } else if (bodyContent instanceof HTMLElement) {
      body.appendChild(bodyContent);
    }
    el.appendChild(body);

    // ---- Status bar (optional) ----
    if (opts.statusBar !== false) {
      const status = document.createElement('div');
      status.className = 'window-statusbar';
      status.textContent = opts.statusText || 'Ready';
      el.appendChild(status);
      el._statusbar = status;
    }

    // ---- Resize handles ----
    if (opts.resizable !== false) {
      ['n','s','e','w','ne','nw','se','sw'].forEach(dir => {
        const h = document.createElement('div');
        h.className = 'resize-handle ' + dir;
        h.dataset.dir = dir;
        el.appendChild(h);
      });
    }

    // ---- Store refs ----
    el._titlebar = titlebar;
    el._titleText = titleText;
    el._body = body;
    el._btnMin = btnMin;
    el._btnMax = btnMax;
    el._btnClose = btnClose;

    return el;
  }

  /* ================================================================
     OPEN WINDOW API
     ================================================================ */

  function openWindow(opts) {
    const winState = S.registerWindow({
      title: opts.title,
      icon: opts.icon,
      appId: opts.appId,
      x: opts.x, y: opts.y,
      w: opts.w, h: opts.h,
    });

    const el = createWindowElement(winState, opts.body, {
      menuBar: opts.menuBar,
      toolbar: opts.toolbar,
      surfaceBody: opts.surfaceBody,
      statusBar: opts.statusBar,
      statusText: opts.statusText,
      resizable: opts.resizable,
    });

    domMap[winState.id] = el;
    layer.appendChild(el);

    // ---- Wire up buttons ----
    el._btnMin.addEventListener('click', (e) => { e.stopPropagation(); minimizeAnim(winState.id); });
    el._btnMax.addEventListener('click', (e) => { e.stopPropagation(); S.maximizeWindow(winState.id); syncDom(winState.id); });
    el._btnClose.addEventListener('click', (e) => { e.stopPropagation(); closeAnim(winState.id, opts.onClose); });

    // ---- Focus on mousedown ----
    el.addEventListener('mousedown', () => {
      S.focusWindow(winState.id);
      syncAllActive();
    });

    // ---- Double click title to maximize ----
    el._titlebar.addEventListener('dblclick', () => {
      S.maximizeWindow(winState.id);
      syncDom(winState.id);
    });

    // ---- Drag ----
    initDrag(el, winState);

    // ---- Resize ----
    initResize(el, winState);

    syncAllActive();

    return { id: winState.id, el, body: el._body, statusbar: el._statusbar, state: winState };
  }

  /* ================================================================
     DRAG LOGIC  (boundary clamped)
     ================================================================ */

  function initDrag(el, winState) {
    const titlebar = el._titlebar;
    let startX, startY, origX, origY, dragging = false;

    titlebar.addEventListener('mousedown', onDown);

    function onDown(e) {
      if (e.target.closest('.window-btn')) return;
      if (winState.maximized) return;          // can't drag maximized
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      origX = winState.x;
      origY = winState.y;
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      e.preventDefault();
    }

    function onMove(e) {
      if (!dragging) return;
      let nx = origX + (e.clientX - startX);
      let ny = origY + (e.clientY - startY);
      const clamped = clampBounds(nx, ny, winState.w, winState.h);
      nx = clamped.x;
      ny = clamped.y;
      winState.x = nx;
      winState.y = ny;
      el.style.left = nx + 'px';
      el.style.top = ny + 'px';
      S.updateWindowBounds(winState.id, nx, ny);
    }

    function onUp() {
      dragging = false;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
  }

  /* ================================================================
     RESIZE LOGIC  (boundary & min-size clamped)
     ================================================================ */

  function initResize(el, winState) {
    el.querySelectorAll('.resize-handle').forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        if (winState.maximized) return;
        e.stopPropagation();
        e.preventDefault();
        const dir = handle.dataset.dir;
        const startX = e.clientX;
        const startY = e.clientY;
        const origX = winState.x;
        const origY = winState.y;
        const origW = winState.w;
        const origH = winState.h;

        function onMove(ev) {
          let dx = ev.clientX - startX;
          let dy = ev.clientY - startY;
          let nx = origX, ny = origY, nw = origW, nh = origH;

          if (dir.includes('e')) nw = origW + dx;
          if (dir.includes('w')) { nw = origW - dx; nx = origX + dx; }
          if (dir.includes('s')) nh = origH + dy;
          if (dir.includes('n')) { nh = origH - dy; ny = origY + dy; }

          // Enforce min size
          if (nw < MIN_W) { if (dir.includes('w')) nx = origX + origW - MIN_W; nw = MIN_W; }
          if (nh < MIN_H) { if (dir.includes('n')) ny = origY + origH - MIN_H; nh = MIN_H; }

          // Boundary clamp
          const vw = viewportW();
          const vh = viewportH();
          if (nx < 0) { nw += nx; nx = 0; }
          if (ny < 0) { nh += ny; ny = 0; }
          if (nx + nw > vw) nw = vw - nx;
          if (ny + nh > vh) nh = vh - ny;
          if (nw < MIN_W) nw = MIN_W;
          if (nh < MIN_H) nh = MIN_H;

          winState.x = nx; winState.y = ny;
          winState.w = nw; winState.h = nh;
          S.updateWindowBounds(winState.id, nx, ny, nw, nh);

          el.style.left = nx + 'px';
          el.style.top = ny + 'px';
          el.style.width = nw + 'px';
          el.style.height = nh + 'px';
        }

        function onUp() {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
        }

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });
    });
  }

  /* ================================================================
     ANIMATIONS
     ================================================================ */

  function minimizeAnim(id) {
    const el = domMap[id];
    if (!el) return;
    el.classList.add('minimizing');
    setTimeout(() => {
      el.classList.remove('minimizing');
      S.minimizeWindow(id);
      syncDom(id);
      syncAllActive();
    }, 250);
  }

  function restoreAnim(id) {
    const win = S.getWindow(id);
    if (!win) return;
    S.restoreWindow(id);
    syncDom(id);
    const el = domMap[id];
    if (el) {
      el.classList.add('restoring');
      el.style.transform = 'scale(1) translateY(0)';
      el.style.opacity = '1';
      setTimeout(() => {
        el.classList.remove('restoring');
        el.style.transform = '';
        el.style.opacity = '';
      }, 260);
    }
    syncAllActive();
  }

  function closeAnim(id, onClose) {
    const el = domMap[id];
    if (el) {
      el.style.transition = 'transform .15s ease, opacity .15s ease';
      el.style.transform = 'scale(.92)';
      el.style.opacity = '0';
      setTimeout(() => {
        if (onClose) onClose();
        S.closeWindow(id);
        el.remove();
        delete domMap[id];
        syncAllActive();
      }, 150);
    } else {
      if (onClose) onClose();
      S.closeWindow(id);
    }
  }

  /* ================================================================
     SYNC DOM <-> STATE
     ================================================================ */

  function syncDom(id) {
    const win = S.getWindow(id);
    const el = domMap[id];
    if (!win || !el) return;

    if (win.minimized) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    el.style.zIndex = win.zIndex;

    if (win.maximized) {
      el.classList.add('maximized');
    } else {
      el.classList.remove('maximized');
      el.style.left = win.x + 'px';
      el.style.top = win.y + 'px';
      el.style.width = win.w + 'px';
      el.style.height = win.h + 'px';
    }
  }

  function syncAllActive() {
    const activeId = S.getActiveWindowId();
    Object.keys(domMap).forEach(id => {
      const el = domMap[id];
      const win = S.getWindow(+id);
      if (!el || !win) return;
      el.style.zIndex = win.zIndex;
      if (+id === activeId) {
        el.classList.remove('inactive');
      } else {
        el.classList.add('inactive');
      }
      if (win.minimized) {
        el.style.display = 'none';
      } else {
        el.style.display = '';
      }
    });
  }

  function getDom(id) { return domMap[id]; }

  /* ---- Public ---- */
  return {
    openWindow,
    minimizeAnim,
    restoreAnim,
    closeAnim,
    syncDom,
    syncAllActive,
    getDom,
    clampBounds,
  };
})();
