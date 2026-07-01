/* ===================================================================
   WebOS — App: Settings
   =================================================================== */

WebOS.Apps = WebOS.Apps || {};

WebOS.Apps.settings = (function () {
  'use strict';

  const WM = WebOS.WindowManager;
  const S = WebOS.State;

  function launch() {
    const container = document.createElement('div');
    container.className = 'settings-container';

    // ---- Wallpaper ----
    const wpGroup = document.createElement('div');
    wpGroup.className = 'settings-group';
    wpGroup.innerHTML = '<div class="settings-group-title">Desktop Background</div>';

    const wpRow = document.createElement('div');
    wpRow.className = 'settings-row';

    const wpLabel = document.createElement('label');
    wpLabel.textContent = 'Wallpaper color:';

    const wpInput = document.createElement('input');
    wpInput.type = 'color';
    wpInput.className = 'color-swatch';
    wpInput.value = S.getWallpaper().startsWith('#') ? S.getWallpaper() : '#008080';

    const wpApply = document.createElement('button');
    wpApply.className = 'settings-btn';
    wpApply.textContent = 'Apply';
    wpApply.addEventListener('click', () => {
      S.setWallpaper(wpInput.value);
      document.getElementById('desktop').style.background = wpInput.value;
    });

    wpRow.append(wpLabel, wpInput, wpApply);
    wpGroup.appendChild(wpRow);

    // Preset colours
    const presets = ['#008080', '#000080', '#2F4F4F', '#800000', '#404040', '#2E8B57', '#191970', '#4B0082'];
    const presetRow = document.createElement('div');
    presetRow.className = 'settings-row';
    presetRow.style.flexWrap = 'wrap';
    presetRow.style.gap = '4px';
    presets.forEach(c => {
      const swatch = document.createElement('button');
      swatch.className = 'settings-btn';
      swatch.style.width = '28px';
      swatch.style.height = '28px';
      swatch.style.background = c;
      swatch.style.padding = '0';
      swatch.addEventListener('click', () => {
        wpInput.value = c;
        S.setWallpaper(c);
        document.getElementById('desktop').style.background = c;
      });
      presetRow.appendChild(swatch);
    });
    wpGroup.appendChild(presetRow);

    container.appendChild(wpGroup);

    // ---- System Info ----
    const sysGroup = document.createElement('div');
    sysGroup.className = 'settings-group';
    sysGroup.innerHTML = `
      <div class="settings-group-title">System Information</div>
      <div class="settings-row"><label>OS:</label><span>WebOS 1.0</span></div>
      <div class="settings-row"><label>Renderer:</label><span>Browser DOM</span></div>
      <div class="settings-row"><label>Resolution:</label><span>${window.innerWidth}×${window.innerHeight}</span></div>
      <div class="settings-row"><label>User Agent:</label><span style="font-size:10px;word-break:break-all">${navigator.userAgent.slice(0, 80)}…</span></div>
    `;
    container.appendChild(sysGroup);

    const win = WM.openWindow({
      title: 'Settings',
      icon: '⚙️',
      appId: 'settings',
      body: container,
      surfaceBody: true,
      statusText: 'WebOS Settings',
      w: 460, h: 380,
    });

    return win;
  }

  return { launch };
})();
