/* ===================================================================
   WebOS — Global State Management (Pub/Sub reactive store)
   =================================================================== */

const WebOS = window.WebOS || {};
window.WebOS = WebOS;

WebOS.State = (function () {
  'use strict';

  // ---- Internal state ----
  const _state = {
    os: 'windows',        // 'windows' | 'macos' | 'linux' | 'hacker'
    windows: [],          // { id, title, icon, appId, minimized, maximized, zIndex, x, y, w, h, prevBounds }
    activeWindowId: null,
    nextWindowId: 1,
    topZIndex: 100,
    fileSystem: null,     // set by fileSystem.js
    clipboard: null,      // { type:'cut'|'copy', path }
    desktopWallpaper: '#008080',
    startMenuOpen: false,
  };

  // ---- Pub / Sub ----
  const _listeners = {};

  function on(event, fn) {
    if (!_listeners[event]) _listeners[event] = [];
    _listeners[event].push(fn);
  }

  function off(event, fn) {
    if (!_listeners[event]) return;
    _listeners[event] = _listeners[event].filter(f => f !== fn);
  }

  function emit(event, data) {
    if (_listeners[event]) {
      _listeners[event].forEach(fn => fn(data));
    }
  }

  // ---- Window state helpers ----

  function registerWindow(opts) {
    const id = _state.nextWindowId++;
    const win = {
      id,
      title: opts.title || 'Untitled',
      icon: opts.icon || '📄',
      appId: opts.appId || 'unknown',
      minimized: false,
      maximized: false,
      zIndex: ++_state.topZIndex,
      x: opts.x ?? 80 + (id % 8) * 30,
      y: opts.y ?? 60 + (id % 8) * 30,
      w: opts.w ?? 620,
      h: opts.h ?? 440,
      prevBounds: null,
    };
    _state.windows.push(win);
    _state.activeWindowId = id;
    emit('window-opened', win);
    emit('windows-changed', _state.windows);
    return win;
  }

  function getWindow(id) {
    return _state.windows.find(w => w.id === id) || null;
  }

  function getAllWindows() {
    return _state.windows;
  }

  function focusWindow(id) {
    const win = getWindow(id);
    if (!win) return;
    win.zIndex = ++_state.topZIndex;
    _state.activeWindowId = id;
    emit('window-focused', win);
    emit('windows-changed', _state.windows);
  }

  function minimizeWindow(id) {
    const win = getWindow(id);
    if (!win) return;
    win.minimized = true;
    if (_state.activeWindowId === id) {
      _state.activeWindowId = null;
      // find topmost non-minimized
      const visible = _state.windows.filter(w => !w.minimized);
      if (visible.length) {
        visible.sort((a, b) => b.zIndex - a.zIndex);
        _state.activeWindowId = visible[0].id;
      }
    }
    emit('window-minimized', win);
    emit('windows-changed', _state.windows);
  }

  function restoreWindow(id) {
    const win = getWindow(id);
    if (!win) return;
    win.minimized = false;
    focusWindow(id);
    emit('window-restored', win);
    emit('windows-changed', _state.windows);
  }

  function maximizeWindow(id) {
    const win = getWindow(id);
    if (!win) return;
    if (!win.maximized) {
      win.prevBounds = { x: win.x, y: win.y, w: win.w, h: win.h };
      win.maximized = true;
    } else {
      if (win.prevBounds) {
        Object.assign(win, win.prevBounds);
        win.prevBounds = null;
      }
      win.maximized = false;
    }
    focusWindow(id);
    emit('window-maximized', win);
    emit('windows-changed', _state.windows);
  }

  function closeWindow(id) {
    _state.windows = _state.windows.filter(w => w.id !== id);
    if (_state.activeWindowId === id) {
      _state.activeWindowId = null;
      const visible = _state.windows.filter(w => !w.minimized);
      if (visible.length) {
        visible.sort((a, b) => b.zIndex - a.zIndex);
        _state.activeWindowId = visible[0].id;
      }
    }
    emit('window-closed', { id });
    emit('windows-changed', _state.windows);
  }

  function updateWindowBounds(id, x, y, w, h) {
    const win = getWindow(id);
    if (!win) return;
    if (x !== undefined) win.x = x;
    if (y !== undefined) win.y = y;
    if (w !== undefined) win.w = w;
    if (h !== undefined) win.h = h;
  }

  function getActiveWindowId() {
    return _state.activeWindowId;
  }

  // ---- Clipboard ----
  function setClipboard(data) { _state.clipboard = data; emit('clipboard-changed', data); }
  function getClipboard() { return _state.clipboard; }

  // ---- Desktop ----
  function setWallpaper(val) {
    _state.desktopWallpaper = val;
    emit('wallpaper-changed', val);
  }
  function getWallpaper() { return _state.desktopWallpaper; }

  // ---- Start menu ----
  function toggleStartMenu() {
    _state.startMenuOpen = !_state.startMenuOpen;
    emit('startmenu-toggled', _state.startMenuOpen);
  }
  function closeStartMenu() {
    if (_state.startMenuOpen) {
      _state.startMenuOpen = false;
      emit('startmenu-toggled', false);
    }
  }
  function isStartMenuOpen() { return _state.startMenuOpen; }

  // ---- OS selection ----
  function setOS(os) {
    _state.os = os;
    document.body.className = 'os-' + os;
    emit('os-changed', os);
  }
  function getOS() { return _state.os; }

  return {
    on, off, emit,
    registerWindow, getWindow, getAllWindows,
    focusWindow, minimizeWindow, restoreWindow, maximizeWindow,
    closeWindow, updateWindowBounds, getActiveWindowId,
    setClipboard, getClipboard,
    setWallpaper, getWallpaper,
    toggleStartMenu, closeStartMenu, isStartMenuOpen,
    setOS, getOS,
    _state,  // exposing for debugging
  };
})();
