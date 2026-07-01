# WebOS — A Desktop Operating System in Your Browser

WebOS is a fully interactive desktop environment that runs entirely in the
browser — pick a theme, boot up, and use a real windowing system with draggable,
resizable windows, a taskbar, a Start menu, a right-click context menu, and a
suite of built-in apps. No framework, no build step — pure HTML, CSS, and
JavaScript.

## Four operating-system themes

| Theme | Vibe |
|---|---|
| 🪟 **Windows 95** | Retro beveled borders, Start menu, teal wallpaper |
| 🍎 **macOS** | Frosted glass, traffic-light buttons, centered dock |
| 🐧 **Linux** | Ubuntu-inspired dark theme with a top panel |
| 💀 **HackerOS** | Green-phosphor sci-fi terminal aesthetic |

## Built-in apps

File Explorer · Text Editor · Terminal · Image Viewer · Calculator · Settings ·
About System — each in its own managed window.

## Highlights

- **Real window manager** — drag, focus, minimize, maximize, close, z-ordering.
- **Virtual file system** with a working file explorer and text editor.
- **Interactive terminal** with commands.
- **Boot sequence** and per-theme wallpapers, dock/taskbar, and system tray clock.
- **Zero dependencies.**

## Architecture

```
js/
├── state.js          # global OS state
├── fileSystem.js     # virtual FS
├── windowManager.js  # draggable/resizable window engine
├── taskbar.js        # taskbar, Start menu, tray
├── contextMenu.js    # right-click menu
├── main.js           # boot + wiring
└── apps/             # fileExplorer, textEditor, terminal, imageViewer,
                      #   calculator, settings, aboutSystem
```

## Run locally

```bash
npx serve .
# or
python -m http.server 3000
```

## Deploy

Deployed on **Vercel** as a static site (no build command).

## Tech

HTML5 · CSS3 · Vanilla JavaScript
