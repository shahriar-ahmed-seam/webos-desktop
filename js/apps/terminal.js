/* ===================================================================
   WebOS — App: Terminal (command-line emulator)
   =================================================================== */

WebOS.Apps = WebOS.Apps || {};

WebOS.Apps.terminal = (function () {
  'use strict';

  const FS = WebOS.FileSystem;
  const WM = WebOS.WindowManager;

  function launch() {
    let cwd = '/Desktop';

    // ---- Build DOM ----
    const container = document.createElement('div');
    container.className = 'terminal-container';

    const output = document.createElement('div');
    output.className = 'terminal-output';

    const inputLine = document.createElement('div');
    inputLine.className = 'terminal-input-line';

    const prompt = document.createElement('span');
    prompt.className = 'terminal-prompt';
    prompt.textContent = cwd + '>';

    const input = document.createElement('input');
    input.className = 'terminal-input';
    input.autofocus = true;

    inputLine.append(prompt, input);
    container.append(output, inputLine);

    // ---- Window ----
    const win = WM.openWindow({
      title: 'Terminal',
      icon: '🖥️',
      appId: 'terminal',
      body: container,
      statusBar: false,
      w: 640, h: 400,
    });

    // Initial message
    const os = WebOS.State.getOS();
    if (os === 'hacker') {
      appendOutput('╔══════════════════════════════════════╗\n');
      appendOutput('║  H A C K E R   T E R M I N A L      ║\n');
      appendOutput('║  Access Level: ROOT                  ║\n');
      appendOutput('╚══════════════════════════════════════╝\n');
      appendOutput('Type "help" for a list of commands.\n\n');
    } else if (os === 'macos') {
      appendOutput('Last login: ' + new Date().toString() + ' on ttys000\n');
      appendOutput('Type "help" for a list of commands.\n\n');
    } else if (os === 'linux') {
      appendOutput('user@webos:~$ Welcome to WebOS Terminal\nType "help" for a list of commands.\n\n');
    } else {
      appendOutput('WebOS Terminal v1.0\nType "help" for a list of commands.\n\n');
    }

    // Set initial prompt based on OS
    updatePrompt();

    // ---- Command history ----
    const cmdHistory = [];
    let histPos = -1;

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = input.value;
        input.value = '';
        histPos = -1;
        if (cmd.trim()) {
          cmdHistory.unshift(cmd);
          appendOutput(cwd + '> ' + cmd + '\n');
          execCommand(cmd.trim());
        } else {
          appendOutput(cwd + '>\n');
        }
        updatePrompt();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (histPos < cmdHistory.length - 1) {
          histPos++;
          input.value = cmdHistory[histPos];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (histPos > 0) {
          histPos--;
          input.value = cmdHistory[histPos];
        } else {
          histPos = -1;
          input.value = '';
        }
      }
    });

    // Focus input on click anywhere in terminal
    container.addEventListener('click', () => input.focus());
    setTimeout(() => input.focus(), 100);

    function updatePrompt() {
      const os = WebOS.State.getOS();
      if (os === 'hacker') {
        prompt.textContent = 'root@mainframe:' + cwd + '# ';
      } else if (os === 'linux') {
        prompt.textContent = 'user@webos:' + cwd + '$ ';
      } else if (os === 'macos') {
        prompt.textContent = cwd.split('/').pop() || '~' + ' % ';
      } else {
        prompt.textContent = cwd + '> ';
      }
    }

    function appendOutput(text) {
      output.textContent += text;
      container.scrollTop = container.scrollHeight;
    }

    function resolvePath(p) {
      if (p.startsWith('/')) return p;
      if (cwd === '/') return '/' + p;
      return cwd + '/' + p;
    }

    /* ---- Command execution ---- */
    function execCommand(raw) {
      const parts = raw.split(/\s+/);
      const cmd = parts[0].toLowerCase();
      const args = parts.slice(1);

      switch (cmd) {
        case 'help':
          appendOutput(
            'Available commands:\n' +
            '  help          — Show this help\n' +
            '  ls / dir      — List directory contents\n' +
            '  cd <path>     — Change directory\n' +
            '  pwd           — Print working directory\n' +
            '  cat <file>    — Print file contents\n' +
            '  touch <file>  — Create empty file\n' +
            '  mkdir <name>  — Create folder\n' +
            '  rm <name>     — Remove file or folder\n' +
            '  echo <text>   — Print text\n' +
            '  clear         — Clear screen\n' +
            '  whoami        — Current user\n' +
            '  date          — Show current date/time\n' +
            '  uname         — System info\n' +
            '  tree          — Show directory tree\n' +
            '  open <app>    — Launch an app\n' +
            '  exit          — Close terminal\n'
          );
          break;

        case 'ls':
        case 'dir': {
          const target = args[0] ? resolvePath(args[0]) : cwd;
          const items = FS.list(target);
          if (!items.length) { appendOutput('(empty)\n'); break; }
          items.forEach(i => {
            const suffix = i.type === 'folder' ? '/' : '';
            appendOutput('  ' + i.icon + ' ' + i.name + suffix + '\n');
          });
          break;
        }

        case 'cd': {
          if (!args[0]) { cwd = '/'; break; }
          if (args[0] === '..') {
            const p = cwd.replace(/\/$/, '').split('/').filter(Boolean);
            p.pop();
            cwd = '/' + p.join('/') || '/';
            break;
          }
          const target = resolvePath(args[0]);
          const node = FS.resolve(target);
          if (node && node.type === 'folder') {
            cwd = target;
          } else {
            appendOutput('cd: no such directory: ' + args[0] + '\n');
          }
          break;
        }

        case 'pwd':
          appendOutput(cwd + '\n');
          break;

        case 'cat': {
          if (!args[0]) { appendOutput('Usage: cat <file>\n'); break; }
          const path = resolvePath(args[0]);
          const content = FS.read(path);
          if (content === null) {
            appendOutput('cat: ' + args[0] + ': No such file\n');
          } else {
            appendOutput(content + '\n');
          }
          break;
        }

        case 'touch': {
          if (!args[0]) { appendOutput('Usage: touch <file>\n'); break; }
          const path = resolvePath(args[0]);
          FS.write(path, '');
          appendOutput('Created: ' + args[0] + '\n');
          break;
        }

        case 'mkdir': {
          if (!args[0]) { appendOutput('Usage: mkdir <name>\n'); break; }
          const path = resolvePath(args[0]);
          if (FS.mkdir(path)) {
            appendOutput('Created directory: ' + args[0] + '\n');
          } else {
            appendOutput('mkdir: cannot create directory\n');
          }
          break;
        }

        case 'rm': {
          if (!args[0]) { appendOutput('Usage: rm <name>\n'); break; }
          const path = resolvePath(args[0]);
          if (FS.remove(path)) {
            appendOutput('Removed: ' + args[0] + '\n');
          } else {
            appendOutput('rm: cannot remove: ' + args[0] + '\n');
          }
          break;
        }

        case 'echo':
          appendOutput(args.join(' ') + '\n');
          break;

        case 'clear':
          output.textContent = '';
          break;

        case 'whoami':
          appendOutput('user@webos\n');
          break;

        case 'date':
          appendOutput(new Date().toString() + '\n');
          break;

        case 'uname': {
          const osLabels = { windows: 'Windows 95', macos: 'macOS', linux: 'Linux (Ubuntu)', hacker: 'HackerOS' };
          const osName = osLabels[WebOS.State.getOS()] || 'WebOS';
          appendOutput(osName + ' — Fake Desktop Interface (Browser Edition)\n');
          break;
        }

        case 'tree': {
          const target = args[0] ? resolvePath(args[0]) : cwd;
          const node = FS.resolve(target);
          if (!node || node.type !== 'folder') { appendOutput('Not a directory\n'); break; }
          printTree(node, '');
          break;
        }

        case 'open': {
          if (!args[0]) { appendOutput('Usage: open <appId>\n  Apps: fileExplorer, textEditor, terminal, calculator, imageViewer, settings, aboutSystem\n'); break; }
          if (WebOS.Apps[args[0]]) {
            WebOS.Apps.launch(args[0]);
            appendOutput('Launched: ' + args[0] + '\n');
          } else {
            appendOutput('Unknown app: ' + args[0] + '\n');
          }
          break;
        }

        case 'exit':
          WM.closeAnim(win.id);
          break;

        default:
          appendOutput("'" + cmd + "' is not recognized as a command.\nType 'help' for available commands.\n");
      }
    }

    function printTree(node, prefix) {
      const children = node.children || [];
      children.forEach((child, i) => {
        const isLast = i === children.length - 1;
        const connector = isLast ? '└── ' : '├── ';
        appendOutput(prefix + connector + child.icon + ' ' + child.name + '\n');
        if (child.type === 'folder') {
          printTree(child, prefix + (isLast ? '    ' : '│   '));
        }
      });
    }

    return win;
  }

  return { launch };
})();
