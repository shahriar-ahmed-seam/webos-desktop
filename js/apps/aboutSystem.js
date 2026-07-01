/* ===================================================================
   WebOS — App: About System
   =================================================================== */

WebOS.Apps = WebOS.Apps || {};

WebOS.Apps.aboutSystem = (function () {
  'use strict';

  const WM = WebOS.WindowManager;

  function launch() {
    const os = WebOS.State.getOS();
    const osLabels = { windows: 'Windows 95', macos: 'macOS', linux: 'Linux (Ubuntu)', hacker: 'HackerOS' };
    const osLabel = osLabels[os] || 'WebOS';

    const container = document.createElement('div');
    container.className = 'about-container';
    container.innerHTML = `
      <div class="about-logo">${osLabel}</div>
      <div class="about-version">Version 1.0 Build 2026 — Running on WebOS</div>
      <div class="about-text">
        A fully client-side fake desktop operating system built entirely
        with HTML, CSS &amp; vanilla JavaScript.<br><br>
        Current Theme: <strong>${osLabel}</strong><br><br>
        Features:<br>
        • 4 selectable OS themes (Win95, macOS, Linux, Hacker)<br>
        • Draggable &amp; resizable windows<br>
        • Window manager with z-index stacking<br>
        • Virtual file system (folders inside folders)<br>
        • Taskbar with Start menu &amp; system tray<br>
        • Custom right-click context menus<br>
        • Built-in apps: Explorer, Editor, Terminal, Calculator<br>
        • Off-screen boundary clamping<br>
        • Minimize / maximize animations<br><br>
        <small style="color:#808080">© 2026 WebOS Project</small>
      </div>
    `;

    const win = WM.openWindow({
      title: 'About WebOS',
      icon: 'ℹ️',
      appId: 'aboutSystem',
      body: container,
      surfaceBody: true,
      statusBar: false,
      resizable: true,
      w: 400, h: 420,
    });

    return win;
  }

  return { launch };
})();
