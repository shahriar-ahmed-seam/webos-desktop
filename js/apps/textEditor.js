/* ===================================================================
   WebOS — App: Text Editor (Notepad clone)
   =================================================================== */

WebOS.Apps = WebOS.Apps || {};

WebOS.Apps.textEditor = (function () {
  'use strict';

  const FS = WebOS.FileSystem;
  const WM = WebOS.WindowManager;

  function launch(opts = {}) {
    let filePath = opts.filePath || null;
    let modified = false;

    // ---- Body ----
    const textarea = document.createElement('textarea');
    textarea.className = 'text-editor-content';
    textarea.spellcheck = false;

    if (filePath) {
      const content = FS.read(filePath);
      if (content !== null) textarea.value = content;
    }

    textarea.addEventListener('input', () => { modified = true; updateTitle(); });

    // ---- Window ----
    const title = filePath ? filePath.split('/').pop() : 'Untitled';
    const win = WM.openWindow({
      title: title + ' — Text Editor',
      icon: '📝',
      appId: 'textEditor',
      body: textarea,
      menuBar: [
        { label: 'File', action: () => showFileMenu() },
        { label: 'Edit', action: () => showEditMenu() },
        { label: 'Help', action: () => showHelpMenu() },
      ],
      statusText: filePath || 'New File',
      w: 560, h: 400,
    });

    function updateTitle() {
      const name = filePath ? filePath.split('/').pop() : 'Untitled';
      const prefix = modified ? '● ' : '';
      win.el._titleText.textContent = prefix + name + ' — Text Editor';
    }

    function saveFile() {
      if (!filePath) {
        filePath = prompt('Save as (full path):', '/Desktop/My Documents/Untitled.txt');
        if (!filePath) return;
      }
      FS.write(filePath, textarea.value);
      modified = false;
      updateTitle();
      if (win.statusbar) win.statusbar.textContent = 'Saved: ' + filePath;
    }

    function openFile() {
      const path = prompt('Open file (full path):', '/Desktop/My Documents/readme.txt');
      if (!path) return;
      const content = FS.read(path);
      if (content === null) {
        alert('File not found: ' + path);
        return;
      }
      filePath = path;
      textarea.value = content;
      modified = false;
      updateTitle();
      if (win.statusbar) win.statusbar.textContent = filePath;
    }

    function newFile() {
      if (modified && !confirm('Discard unsaved changes?')) return;
      filePath = null;
      textarea.value = '';
      modified = false;
      updateTitle();
      if (win.statusbar) win.statusbar.textContent = 'New File';
    }

    function showFileMenu() {
      const rect = win.el.querySelector('.window-menubar').getBoundingClientRect();
      WebOS.ContextMenu.show(rect.left, rect.bottom, [
        { label: 'New', icon: '📄', shortcut: 'Ctrl+N', action: newFile },
        { label: 'Open…', icon: '📂', shortcut: 'Ctrl+O', action: openFile },
        { label: 'Save', icon: '💾', shortcut: 'Ctrl+S', action: saveFile },
        { separator: true },
        { label: 'Exit', action: () => WM.closeAnim(win.id) },
      ]);
    }

    function showEditMenu() {
      const rect = win.el.querySelector('.window-menubar').getBoundingClientRect();
      WebOS.ContextMenu.show(rect.left + 40, rect.bottom, [
        { label: 'Select All', shortcut: 'Ctrl+A', action: () => textarea.select() },
        { separator: true },
        { label: 'Word Wrap', disabled: true },
        { label: 'Font…', disabled: true },
      ]);
    }

    function showHelpMenu() {
      const rect = win.el.querySelector('.window-menubar').getBoundingClientRect();
      WebOS.ContextMenu.show(rect.left + 80, rect.bottom, [
        { label: 'About Text Editor', action: () => alert('WebOS Text Editor v1.0') },
      ]);
    }

    // Keyboard shortcuts within the textarea
    textarea.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 's') { e.preventDefault(); saveFile(); }
      if (e.ctrlKey && e.key === 'o') { e.preventDefault(); openFile(); }
      if (e.ctrlKey && e.key === 'n') { e.preventDefault(); newFile(); }
    });

    // Focus textarea
    setTimeout(() => textarea.focus(), 100);

    return win;
  }

  return { launch };
})();
