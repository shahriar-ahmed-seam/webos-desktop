/* ===================================================================
   WebOS — Virtual File System (folders inside folders, files)
   =================================================================== */

WebOS.FileSystem = (function () {
  'use strict';

  /*  Every node: { name, type:'folder'|'file', children?:[], content?, icon? }
      Paths look like  /Desktop/My Documents/readme.txt                        */

  const _root = {
    name: '/', type: 'folder', icon: '💻', children: [
      {
        name: 'Desktop', type: 'folder', icon: '🖥️', children: [
          { name: 'My Computer', type: 'shortcut', target: '/', icon: '💻' },
          { name: 'My Documents', type: 'folder', icon: '📁', children: [
            { name: 'readme.txt', type: 'file', icon: '📄', content: 'Welcome to WebOS!\n\nThis is a virtual file system.\nFeel free to create, edit and delete files.' },
            { name: 'notes.txt', type: 'file', icon: '📄', content: 'Shopping list:\n- Milk\n- Eggs\n- Bread\n- Coffee' },
            { name: 'Photos', type: 'folder', icon: '📁', children: [
              { name: 'vacation.jpg', type: 'file', icon: '🖼️', content: '[image-placeholder]' },
              { name: 'cat.png', type: 'file', icon: '🖼️', content: '[image-placeholder]' },
            ]},
          ]},
          { name: 'Recycle Bin', type: 'folder', icon: '🗑️', children: [] },
        ]
      },
      {
        name: 'Programs', type: 'folder', icon: '📂', children: [
          { name: 'File Explorer', type: 'app', icon: '📁', appId: 'fileExplorer' },
          { name: 'Text Editor', type: 'app', icon: '📝', appId: 'textEditor' },
          { name: 'Terminal', type: 'app', icon: '🖥️', appId: 'terminal' },
          { name: 'Calculator', type: 'app', icon: '🔢', appId: 'calculator' },
          { name: 'Image Viewer', type: 'app', icon: '🖼️', appId: 'imageViewer' },
          { name: 'Settings', type: 'app', icon: '⚙️', appId: 'settings' },
          { name: 'About WebOS', type: 'app', icon: 'ℹ️', appId: 'aboutSystem' },
        ]
      },
      {
        name: 'System', type: 'folder', icon: '⚙️', children: [
          { name: 'config.sys', type: 'file', icon: '📄', content: 'DEVICE=HIMEM.SYS\nDEVICE=EMM386.EXE\nFILES=40\nBUFFERS=20' },
          { name: 'autoexec.bat', type: 'file', icon: '📄', content: '@ECHO OFF\nPATH C:\\WEBOS;C:\\WEBOS\\SYSTEM\nSET TEMP=C:\\TEMP\nPROMPT $p$g' },
        ]
      },
    ]
  };

  /** Resolve a path string to a node. Returns null if not found. */
  function resolve(path) {
    if (!path || path === '/') return _root;
    const parts = path.replace(/^\//, '').replace(/\/$/, '').split('/');
    let node = _root;
    for (const part of parts) {
      if (!node.children) return null;
      const child = node.children.find(c => c.name === part);
      if (!child) return null;
      node = child;
    }
    return node;
  }

  /** Get parent folder node for a given path */
  function parentOf(path) {
    if (!path || path === '/') return null;
    const parts = path.replace(/^\//, '').replace(/\/$/, '').split('/');
    parts.pop();
    return resolve('/' + parts.join('/'));
  }

  /** List children at path */
  function list(path) {
    const node = resolve(path);
    if (!node || node.type !== 'folder') return [];
    return node.children || [];
  }

  /** Read file content */
  function read(path) {
    const node = resolve(path);
    if (!node || node.type === 'folder') return null;
    return node.content || '';
  }

  /** Write content to a file (creates if missing) */
  function write(path, content) {
    let node = resolve(path);
    if (node) {
      node.content = content;
      return true;
    }
    // create file
    const parent = parentOf(path);
    if (!parent || parent.type !== 'folder') return false;
    const name = path.split('/').pop();
    const newFile = { name, type: 'file', icon: '📄', content };
    parent.children.push(newFile);
    WebOS.State.emit('fs-changed', path);
    return true;
  }

  /** Create folder */
  function mkdir(path) {
    if (resolve(path)) return false; // exists
    const parent = parentOf(path);
    if (!parent || parent.type !== 'folder') return false;
    const name = path.split('/').pop();
    parent.children.push({ name, type: 'folder', icon: '📁', children: [] });
    WebOS.State.emit('fs-changed', path);
    return true;
  }

  /** Delete a node at path */
  function remove(path) {
    const parent = parentOf(path);
    if (!parent) return false;
    const name = path.split('/').pop();
    const idx = parent.children.findIndex(c => c.name === name);
    if (idx === -1) return false;
    parent.children.splice(idx, 1);
    WebOS.State.emit('fs-changed', path);
    return true;
  }

  /** Rename */
  function rename(path, newName) {
    const node = resolve(path);
    if (!node) return false;
    node.name = newName;
    WebOS.State.emit('fs-changed', path);
    return true;
  }

  /** Utility: build full path from parent path + name */
  function join(parentPath, name) {
    if (parentPath === '/') return '/' + name;
    return parentPath + '/' + name;
  }

  return { resolve, parentOf, list, read, write, mkdir, remove, rename, join, root: _root };
})();
