/* ===================================================================
   WebOS — App: Image Viewer
   =================================================================== */

WebOS.Apps = WebOS.Apps || {};

WebOS.Apps.imageViewer = (function () {
  'use strict';

  const WM = WebOS.WindowManager;

  function launch(opts = {}) {
    const container = document.createElement('div');
    container.className = 'image-viewer';

    // Generate a colourful procedural "image" using Canvas
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');

    // Draw a scenic gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, 300);
    grad.addColorStop(0, '#87CEEB');
    grad.addColorStop(0.6, '#E0F7FF');
    grad.addColorStop(0.6, '#228B22');
    grad.addColorStop(1, '#006400');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 400, 300);

    // Sun
    ctx.beginPath();
    ctx.arc(320, 60, 35, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD700';
    ctx.fill();

    // Mountains
    ctx.beginPath();
    ctx.moveTo(0, 180);
    ctx.lineTo(100, 100);
    ctx.lineTo(200, 180);
    ctx.lineTo(150, 130);
    ctx.lineTo(280, 80);
    ctx.lineTo(400, 180);
    ctx.lineTo(400, 300);
    ctx.lineTo(0, 300);
    ctx.closePath();
    ctx.fillStyle = '#2E8B57';
    ctx.fill();

    // Text
    ctx.fillStyle = '#fff';
    ctx.font = '16px sans-serif';
    ctx.fillText('🖼️ Sample Image — WebOS', 80, 260);

    container.appendChild(canvas);

    const win = WM.openWindow({
      title: opts.fileName || 'Image Viewer',
      icon: '🖼️',
      appId: 'imageViewer',
      body: container,
      statusText: '400 × 300 pixels',
      w: 480, h: 380,
    });

    return win;
  }

  return { launch };
})();
