/* ===================================================================
   WebOS — Main Entry Point (OS picker, boot sequence, desktop icons,
   global context menu, keyboard navigation, app launcher)
   =================================================================== */

(function () {
  'use strict';

  const S  = WebOS.State;
  const FS = WebOS.FileSystem;
  const WM = WebOS.WindowManager;
  const CM = WebOS.ContextMenu;

  /* ==================================================================
     APP LAUNCHER  (central registry)
     ================================================================== */

  WebOS.Apps = WebOS.Apps || {};

  WebOS.Apps.launch = function (appId, opts) {
    const app = WebOS.Apps[appId];
    if (app && typeof app.launch === 'function') {
      return app.launch(opts);
    }
    console.warn('Unknown app:', appId);
  };

  /* ==================================================================
     OS PICKER
     ================================================================== */

  const osPicker   = document.getElementById('os-picker');
  const bootScreen = document.getElementById('boot-screen');
  const desktop    = document.getElementById('desktop');

  const osNames = {
    windows: 'Windows 95',
    macos: 'macOS',
    linux: 'Linux',
    hacker: 'HackerOS',
  };

  const bootTexts = {
    windows: ['Loading system files…', 'Initializing desktop…', 'Starting Explorer…'],
    macos:   ['Loading kernel…', 'Starting services…', 'Preparing desktop…'],
    linux:   ['Loading kernel modules…', 'Mounting filesystems…', 'Starting X server…'],
    hacker:  ['DECRYPTING KERNEL…', 'INJECTING PAYLOADS…', 'ACCESSING MAINFRAME…'],
  };

  // Wire up OS picker cards
  document.querySelectorAll('.picker-card').forEach(card => {
    card.addEventListener('click', () => {
      const os = card.dataset.os;
      document.querySelectorAll('.picker-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');

      // Small delay for visual feedback, then boot
      setTimeout(() => startBoot(os), 350);
    });
  });

  /* ==================================================================
     BOOT SEQUENCE
     ================================================================== */

  function startBoot(os) {
    S.setOS(os);

    // Fade out picker
    osPicker.classList.add('fade-out');
    setTimeout(() => {
      osPicker.classList.add('hidden');

      // Show boot screen & reset its progress bar animation
      bootScreen.classList.remove('hidden');
      const bar = bootScreen.querySelector('.boot-progress-bar');
      bar.style.animation = 'none';
      void bar.offsetWidth;  // reflow
      bar.style.animation = '';

      // Update boot logo
      const logo = bootScreen.querySelector('.boot-logo');
      logo.textContent = osNames[os] || 'WebOS';

      // Animate boot text
      const textEl = bootScreen.querySelector('.boot-text');
      const texts = bootTexts[os] || bootTexts.windows;
      let i = 0;
      textEl.textContent = texts[0];
      const textInterval = setInterval(() => {
        i++;
        if (i < texts.length) textEl.textContent = texts[i];
      }, 750);

      // After progress bar finishes, transition to desktop
      setTimeout(() => {
        clearInterval(textInterval);
        bootScreen.classList.add('fade-out');
        setTimeout(() => {
          bootScreen.classList.add('hidden');
          bootScreen.classList.remove('fade-out');
          desktop.classList.remove('hidden');
          initDesktop();
        }, 600);
      }, 2400);
    }, 500);
  }

  /* ==================================================================
     DESKTOP INITIALISATION
     ================================================================== */

  function initDesktop() {
    WebOS.Taskbar.init();
    renderDesktopIcons();
    bindDesktopContextMenu();
    bindGlobalKeys();
  }

  /* ---- Desktop Icons (OS-aware) ---- */

  function renderDesktopIcons() {
    const container = document.getElementById('desktop-icons');
    container.innerHTML = '';

    const os = S.getOS();

    // OS-specific icon sets
    const iconSets = {
      windows: [
        { name: 'My Computer',   icon: '💻', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/' }) },
        { name: 'My Documents',  icon: '📁', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/Desktop/My Documents' }) },
        { name: 'Text Editor',   icon: '📝', action: () => WebOS.Apps.launch('textEditor') },
        { name: 'Terminal',      icon: '🖥️', action: () => WebOS.Apps.launch('terminal') },
        { name: 'Calculator',    icon: '🔢', action: () => WebOS.Apps.launch('calculator') },
        { name: 'Recycle Bin',   icon: '🗑️', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/Desktop/Recycle Bin' }) },
      ],
      macos: [
        { name: 'Finder',        icon: '📁', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/' }) },
        { name: 'Documents',     icon: '📂', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/Desktop/My Documents' }) },
        { name: 'TextEdit',      icon: '📝', action: () => WebOS.Apps.launch('textEditor') },
        { name: 'Terminal',      icon: '⬛', action: () => WebOS.Apps.launch('terminal') },
        { name: 'Calculator',    icon: '🔢', action: () => WebOS.Apps.launch('calculator') },
        { name: 'Trash',         icon: '🗑️', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/Desktop/Recycle Bin' }) },
      ],
      linux: [
        { name: 'Files',         icon: '📁', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/' }) },
        { name: 'Home',          icon: '🏠', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/Desktop/My Documents' }) },
        { name: 'Text Editor',   icon: '📝', action: () => WebOS.Apps.launch('textEditor') },
        { name: 'Terminal',      icon: '🖥️', action: () => WebOS.Apps.launch('terminal') },
        { name: 'Calculator',    icon: '🔢', action: () => WebOS.Apps.launch('calculator') },
        { name: 'Trash',         icon: '🗑️', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/Desktop/Recycle Bin' }) },
      ],
      hacker: [
        { name: 'FILE_SYS',      icon: '📡', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/' }) },
        { name: 'DATA_VAULT',    icon: '🔒', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/Desktop/My Documents' }) },
        { name: 'CODE_EDIT',     icon: '⌨️', action: () => WebOS.Apps.launch('textEditor') },
        { name: 'SHELL',         icon: '💀', action: () => WebOS.Apps.launch('terminal') },
        { name: 'CALC_UNIT',     icon: '🧮', action: () => WebOS.Apps.launch('calculator') },
        { name: 'SHREDDER',      icon: '💣', action: () => WebOS.Apps.launch('fileExplorer', { startPath: '/Desktop/Recycle Bin' }) },
      ],
    };

    const icons = iconSets[os] || iconSets.windows;

    icons.forEach(ic => {
      const el = document.createElement('div');
      el.className = 'desktop-icon';
      el.innerHTML = `<div class="desktop-icon-img">${ic.icon}</div><div class="desktop-icon-label">${ic.name}</div>`;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        container.querySelectorAll('.desktop-icon').forEach(d => d.classList.remove('selected'));
        el.classList.add('selected');
      });

      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        ic.action();
      });

      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        container.querySelectorAll('.desktop-icon').forEach(d => d.classList.remove('selected'));
        el.classList.add('selected');
        CM.show(e.clientX, e.clientY, [
          { label: 'Open', icon: '📂', action: ic.action },
          { separator: true },
          { label: 'Rename', icon: '✏️', disabled: true },
          { label: 'Delete', icon: '🗑️', disabled: true },
          { separator: true },
          { label: 'Properties', icon: 'ℹ️', disabled: true },
        ]);
      });

      container.appendChild(el);
    });

    // Click on desktop background deselects icons
    document.getElementById('desktop').addEventListener('click', (e) => {
      if (e.target === e.currentTarget || e.target.id === 'desktop-icons' || e.target.id === 'windows-layer') {
        container.querySelectorAll('.desktop-icon').forEach(d => d.classList.remove('selected'));
        S.closeStartMenu();
      }
    });
  }

  /* ---- Desktop right-click ---- */

  function bindDesktopContextMenu() {
    const desktopEl = document.getElementById('desktop');
    desktopEl.addEventListener('contextmenu', (e) => {
      if (e.target !== desktopEl && e.target.id !== 'desktop-icons' && e.target.id !== 'windows-layer') return;
      e.preventDefault();
      S.closeStartMenu();

      CM.show(e.clientX, e.clientY, [
        { label: 'New Folder', icon: '📁', action: () => {
          const name = prompt('Folder name:', 'New Folder');
          if (name) FS.mkdir('/Desktop/' + name);
        }},
        { label: 'New Text File', icon: '📄', action: () => {
          const name = prompt('File name:', 'Untitled.txt');
          if (name) FS.write('/Desktop/' + name, '');
        }},
        { separator: true },
        { label: 'Open Terminal', icon: '🖥️', action: () => WebOS.Apps.launch('terminal') },
        { label: 'Open File Explorer', icon: '📁', action: () => WebOS.Apps.launch('fileExplorer') },
        { separator: true },
        { label: 'Refresh', icon: '🔄', action: () => renderDesktopIcons() },
        { label: 'Settings', icon: '⚙️', action: () => WebOS.Apps.launch('settings') },
        { separator: true },
        { label: 'About WebOS', icon: 'ℹ️', action: () => WebOS.Apps.launch('aboutSystem') },
      ]);
    });
  }

  /* ---- Global keyboard shortcuts ---- */

  function bindGlobalKeys() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        CM.hide();
        S.closeStartMenu();
      }
    });
  }

  /* ---- The OS picker is the entry point, no auto-boot ---- */
})();
