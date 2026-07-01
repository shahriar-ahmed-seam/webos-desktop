/* ===================================================================
   WebOS — App: Calculator
   =================================================================== */

WebOS.Apps = WebOS.Apps || {};

WebOS.Apps.calculator = (function () {
  'use strict';

  const WM = WebOS.WindowManager;

  function launch() {
    const container = document.createElement('div');
    container.className = 'calc-container';

    const display = document.createElement('div');
    display.className = 'calc-display';
    display.textContent = '0';

    const buttons = document.createElement('div');
    buttons.className = 'calc-buttons';

    const layout = [
      { label: 'C', type: 'clear' },
      { label: '±', type: 'negate' },
      { label: '%', type: 'percent' },
      { label: '÷', type: 'op', value: '/' },
      { label: '7', type: 'num' },
      { label: '8', type: 'num' },
      { label: '9', type: 'num' },
      { label: '×', type: 'op', value: '*' },
      { label: '4', type: 'num' },
      { label: '5', type: 'num' },
      { label: '6', type: 'num' },
      { label: '−', type: 'op', value: '-' },
      { label: '1', type: 'num' },
      { label: '2', type: 'num' },
      { label: '3', type: 'num' },
      { label: '+', type: 'op', value: '+' },
      { label: '0', type: 'num', wide: true },
      { label: '.', type: 'dot' },
      { label: '=', type: 'eq' },
    ];

    let current = '0';
    let previous = null;
    let operator = null;
    let resetNext = false;

    function updateDisplay() {
      display.textContent = current;
    }

    function handleNum(val) {
      if (resetNext) { current = ''; resetNext = false; }
      if (current === '0' && val !== '.') current = '';
      current += val;
      updateDisplay();
    }

    function handleOp(op) {
      if (previous !== null && operator && !resetNext) {
        calculate();
      }
      previous = parseFloat(current);
      operator = op;
      resetNext = true;
    }

    function calculate() {
      if (previous === null || !operator) return;
      const b = parseFloat(current);
      let result;
      switch (operator) {
        case '+': result = previous + b; break;
        case '-': result = previous - b; break;
        case '*': result = previous * b; break;
        case '/': result = b !== 0 ? previous / b : 'Error'; break;
      }
      current = String(result);
      previous = null;
      operator = null;
      resetNext = true;
      updateDisplay();
    }

    layout.forEach(btn => {
      const el = document.createElement('button');
      el.className = 'calc-btn';
      if (btn.type === 'op') el.classList.add('op');
      if (btn.type === 'eq') el.classList.add('eq');
      if (btn.wide) el.style.gridColumn = 'span 2';
      el.textContent = btn.label;

      el.addEventListener('click', () => {
        switch (btn.type) {
          case 'num': handleNum(btn.label); break;
          case 'dot': handleNum('.'); break;
          case 'op': handleOp(btn.value); break;
          case 'eq': calculate(); break;
          case 'clear':
            current = '0'; previous = null; operator = null;
            updateDisplay(); break;
          case 'negate':
            current = String(-parseFloat(current));
            updateDisplay(); break;
          case 'percent':
            current = String(parseFloat(current) / 100);
            updateDisplay(); break;
        }
      });
      buttons.appendChild(el);
    });

    container.append(display, buttons);

    const win = WM.openWindow({
      title: 'Calculator',
      icon: '🔢',
      appId: 'calculator',
      body: container,
      statusBar: false,
      resizable: true,
      w: 280, h: 360,
    });

    return win;
  }

  return { launch };
})();
