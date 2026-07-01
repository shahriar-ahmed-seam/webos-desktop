/* ===================================================================
   WebOS — Taskbar (Start button, window list, system tray clock)
   =================================================================== */

WebOS.Taskbar = (function () {
  'use strict';

  const S = WebOS.State;
  const WM = WebOS.WindowManager;

  const startBtn = document.getElementById('start-button');
  const startMenu = document.getElementById('start-menu');
  const startMenuItems = document.getElementById('start-menu-items');
  const taskbarItems = document.getElementById('taskbar-items');
  const trayClock = document.getElementById('tray-clock');

  /* ---- Clock ---- */
  function updateClock() {
    const d = new Date();
    trayClock.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  setInterval(updateClock, 10000);
  updateClock();

  /* ---- Start menu toggle ---- */
  startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    S.toggleStartMenu();
  });

  S.on('startmenu-toggled', (open) => {
    if (open) {
      startMenu.classList.remove('hidden');
      startBtn.classList.add('active');
    } else {
      startMenu.classList.add('hidden');
      startBtn.classList.remove('active');
    }
  });

  // Close start menu when clicking elsewhere
  document.addEventListener('mousedown', (e) => {
    if (S.isStartMenuOpen() && !startMenu.contains(e.target) && !startBtn.contains(e.target)) {
      S.closeStartMenu();
    }
  });

  /* ---- Populate start menu ---- */
  function buildStartMenu() {
    startMenuItems.innerHTML = '';

    // Adapt start button text per OS
    const os = S.getOS();
    if (os === 'macos') {
      startBtn.innerHTML = '<span class="start-icon">🍎</span>';
    } else if (os === 'linux') {
      startBtn.innerHTML = '<span class="start-icon">🐧</span> Activities';
    } else if (os === 'hacker') {
      startBtn.innerHTML = '<span class="start-icon">&gt;_</span> EXEC';
    } else {
      startBtn.innerHTML = '<span class="start-icon">&#9776;</span> Start';
    }

    const apps = [
      { label: 'File Explorer', icon: '📁', appId: 'fileExplorer' },
      { label: 'Text Editor', icon: '📝', appId: 'textEditor' },
      { label: 'Terminal', icon: '🖥️', appId: 'terminal' },
      { label: 'Calculator', icon: '🔢', appId: 'calculator' },
      { label: 'Image Viewer', icon: '🖼️', appId: 'imageViewer' },
      { label: 'Settings', icon: '⚙️', appId: 'settings' },
    ];

    apps.forEach(app => {
      const entry = document.createElement('div');
      entry.className = 'start-menu-entry';
      entry.innerHTML = `<span class="start-menu-entry-icon">${app.icon}</span><span>${app.label}</span>`;
      entry.addEventListener('click', () => {
        S.closeStartMenu();
        WebOS.Apps.launch(app.appId);
      });
      startMenuItems.appendChild(entry);
    });

    // Separator
    const sep = document.createElement('div');
    sep.className = 'start-menu-separator';
    startMenuItems.appendChild(sep);

    // About
    const about = document.createElement('div');
    about.className = 'start-menu-entry';
    about.innerHTML = `<span class="start-menu-entry-icon">ℹ️</span><span>About WebOS</span>`;
    about.addEventListener('click', () => {
      S.closeStartMenu();
      WebOS.Apps.launch('aboutSystem');
    });
    startMenuItems.appendChild(about);
  }

  /* ---- Taskbar window items ---- */
  function renderTaskbarItems() {
    taskbarItems.innerHTML = '';
    const windows = S.getAllWindows();
    windows.forEach(win => {
      const btn = document.createElement('button');
      btn.className = 'taskbar-item' + (win.id === S.getActiveWindowId() && !win.minimized ? ' active' : '');
      btn.innerHTML = `<span class="taskbar-item-icon">${win.icon}</span><span>${win.title}</span>`;
      btn.addEventListener('click', () => {
        if (win.minimized) {
          WM.restoreAnim(win.id);
        } else if (win.id === S.getActiveWindowId()) {
          WM.minimizeAnim(win.id);
        } else {
          S.focusWindow(win.id);
          WM.syncAllActive();
        }
      });
      taskbarItems.appendChild(btn);
    });
  }

  S.on('windows-changed', renderTaskbarItems);

  /* ---- Init ---- */
  function init() {
    buildStartMenu();
    renderTaskbarItems();
  }

  return { init, renderTaskbarItems };
})();
