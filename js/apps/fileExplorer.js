/* ===================================================================
   WebOS — App: File Explorer
   =================================================================== */

WebOS.Apps = WebOS.Apps || {};

WebOS.Apps.fileExplorer = (function () {
  'use strict';

  const FS = WebOS.FileSystem;
  const WM = WebOS.WindowManager;
  const CM = WebOS.ContextMenu;
  const S = WebOS.State;

  function launch(startPath) {
    let currentPath = startPath || '/';

    // ---- Build toolbar ----
    const toolbar = document.createElement('div');
    toolbar.className = 'window-toolbar';

    const btnBack = document.createElement('button');
    btnBack.className = 'toolbar-btn';
    btnBack.textContent = '⬅ Back';

    const btnUp = document.createElement('button');
    btnUp.className = 'toolbar-btn';
    btnUp.textContent = '⬆ Up';

    const addressBar = document.createElement('input');
    addressBar.className = 'toolbar-address';
    addressBar.value = currentPath;
    addressBar.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const target = FS.resolve(addressBar.value);
        if (target && target.type === 'folder') {
          navigateTo(addressBar.value);
        }
      }
    });

    toolbar.append(btnBack, btnUp, addressBar);

    // ---- Build body ----
    const container = document.createElement('div');
    container.className = 'explorer-container';

    // Sidebar
    const sidebar = document.createElement('div');
    sidebar.className = 'explorer-sidebar';

    // Main pane
    const main = document.createElement('div');
    main.className = 'explorer-main';

    container.append(sidebar, main);

    // ---- Open window ----
    const win = WM.openWindow({
      title: 'File Explorer',
      icon: '📁',
      appId: 'fileExplorer',
      body: container,
      toolbar: toolbar,
      statusText: 'Ready',
      w: 680, h: 460,
    });

    // ---- History ----
    const history = [currentPath];
    let histIdx = 0;

    btnBack.addEventListener('click', () => {
      if (histIdx > 0) { histIdx--; navigateTo(history[histIdx], true); }
    });
    btnUp.addEventListener('click', () => {
      if (currentPath !== '/') {
        const parts = currentPath.replace(/\/$/, '').split('/').filter(Boolean);
        parts.pop();
        navigateTo('/' + parts.join('/') || '/');
      }
    });

    // ---- Render ----
    function navigateTo(path, fromHistory) {
      const node = FS.resolve(path);
      if (!node || node.type !== 'folder') return;
      currentPath = path === '' ? '/' : path;
      addressBar.value = currentPath;
      if (!fromHistory) {
        history.splice(histIdx + 1);
        history.push(currentPath);
        histIdx = history.length - 1;
      }
      renderSidebar();
      renderMain();
      if (win.statusbar) {
        const items = FS.list(currentPath);
        win.statusbar.textContent = items.length + ' item(s)';
      }
    }

    function renderSidebar() {
      sidebar.innerHTML = '';
      const roots = [
        { name: 'My Computer', path: '/', icon: '💻' },
        { name: 'Desktop', path: '/Desktop', icon: '🖥️' },
        { name: 'My Documents', path: '/Desktop/My Documents', icon: '📁' },
        { name: 'Programs', path: '/Programs', icon: '📂' },
        { name: 'System', path: '/System', icon: '⚙️' },
      ];
      roots.forEach(r => {
        const item = document.createElement('div');
        item.className = 'explorer-sidebar-item' + (currentPath === r.path ? ' active' : '');
        item.innerHTML = `<span class="explorer-sidebar-icon">${r.icon}</span><span>${r.name}</span>`;
        item.addEventListener('click', () => navigateTo(r.path));
        sidebar.appendChild(item);
      });
    }

    function renderMain() {
      main.innerHTML = '';
      const items = FS.list(currentPath);
      items.forEach(item => {
        const el = document.createElement('div');
        el.className = 'explorer-item';
        el.innerHTML = `<span class="explorer-item-icon">${item.icon || '📄'}</span><span class="explorer-item-name">${item.name}</span>`;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          main.querySelectorAll('.explorer-item').forEach(i => i.classList.remove('selected'));
          el.classList.add('selected');
        });
        el.addEventListener('dblclick', () => openItem(item));
        el.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
          showItemContextMenu(e.clientX, e.clientY, item);
        });
        main.appendChild(el);
      });

      // Right-click on empty area
      main.addEventListener('contextmenu', (e) => {
        if (e.target === main) {
          e.preventDefault();
          showFolderContextMenu(e.clientX, e.clientY);
        }
      });
    }

    function openItem(item) {
      const path = FS.join(currentPath, item.name);
      if (item.type === 'folder') {
        navigateTo(path);
      } else if (item.type === 'app') {
        WebOS.Apps.launch(item.appId);
      } else if (item.type === 'shortcut' && item.target) {
        navigateTo(item.target);
      } else if (item.type === 'file') {
        // open in text editor
        WebOS.Apps.launch('textEditor', { filePath: path });
      }
    }

    function showItemContextMenu(x, y, item) {
      const path = FS.join(currentPath, item.name);
      CM.show(x, y, [
        { label: 'Open', icon: '📂', action: () => openItem(item) },
        { separator: true },
        { label: 'Cut', icon: '✂️', shortcut: 'Ctrl+X', action: () => S.setClipboard({ type: 'cut', path }) },
        { label: 'Copy', icon: '📋', shortcut: 'Ctrl+C', action: () => S.setClipboard({ type: 'copy', path }) },
        { separator: true },
        { label: 'Rename', icon: '✏️', action: () => {
          const newName = prompt('Rename to:', item.name);
          if (newName && newName !== item.name) { FS.rename(path, newName); renderMain(); }
        }},
        { label: 'Delete', icon: '🗑️', action: () => {
          if (confirm('Delete "' + item.name + '"?')) { FS.remove(path); renderMain(); }
        }},
        { separator: true },
        { label: 'Properties', icon: 'ℹ️', disabled: true },
      ]);
    }

    function showFolderContextMenu(x, y) {
      CM.show(x, y, [
        { label: 'New Folder', icon: '📁', action: () => {
          const name = prompt('Folder name:', 'New Folder');
          if (name) { FS.mkdir(FS.join(currentPath, name)); renderMain(); }
        }},
        { label: 'New Text File', icon: '📄', action: () => {
          const name = prompt('File name:', 'Untitled.txt');
          if (name) { FS.write(FS.join(currentPath, name), ''); renderMain(); }
        }},
        { separator: true },
        { label: 'Paste', icon: '📋', disabled: !S.getClipboard(), action: () => {
          // simplified paste
          const cb = S.getClipboard();
          if (!cb) return;
          const node = FS.resolve(cb.path);
          if (!node) return;
          FS.write(FS.join(currentPath, node.name), node.content || '');
          if (cb.type === 'cut') FS.remove(cb.path);
          S.setClipboard(null);
          renderMain();
        }},
        { separator: true },
        { label: 'Refresh', icon: '🔄', action: () => renderMain() },
        { label: 'Properties', icon: 'ℹ️', disabled: true },
      ]);
    }

    // FS change listener
    const fsHandler = () => { renderMain(); };
    S.on('fs-changed', fsHandler);

    // initial render
    navigateTo(currentPath, true);

    return win;
  }

  return { launch };
})();
