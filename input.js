// input.js — ПОЛНАЯ ЗАМЕНА
const DIR_KEYS = {
  ArrowLeft:  { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x:  1, y: 0 }, KeyD: { x:  1, y: 0 },
  ArrowUp:    { x:  0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown:  { x:  0, y:  1 }, KeyS: { x: 0, y:  1 },
};

export const input = {
  dirStack: [],
  mouse: { x: 0, y: 0, inside: false },
  mods: { y: false, u: false, h: false },
};

export function activeDir() {
  let dx = 0, dy = 0;
  for (let i = input.dirStack.length - 1; i >= 0; i--) {
    const d = DIR_KEYS[input.dirStack[i]];
    if (d) {
      if (d.x !== 0 && dx === 0) dx = d.x;
      if (d.y !== 0 && dy === 0) dy = d.y;
    }
  }
  if (dx === 0 && dy === 0) return null;
  return { x: dx, y: dy };
}

export function isUpHeld() {
  for (const code of input.dirStack) {
    const d = DIR_KEYS[code];
    if (d && d.y === -1) return true;
  }
  return false;
}

export function pressDir(code) {
  if (!DIR_KEYS[code]) return;
  const i = input.dirStack.indexOf(code);
  if (i >= 0) input.dirStack.splice(i, 1);
  input.dirStack.push(code);
}

export function releaseDir(code) {
  const i = input.dirStack.indexOf(code);
  if (i >= 0) input.dirStack.splice(i, 1);
}

export function initInput(canvas, actions) {
  window.addEventListener('keydown', e => {
    // 1. Защита от ввода текста в полях и модальных окнах
    const isTyping = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA';
    const isModalOpen = document.querySelector('.modal-overlay.open') !== null;

    if (isTyping || isModalOpen) {
      if (e.code === 'Escape') {
        if (isTyping) e.target.blur(); 
        return; 
      }
      return;
    }

    // 2. Логика управления игрой
    if (e.code === 'KeyY') input.mods.y = true;
    if (e.code === 'KeyU') input.mods.u = true;
    if (e.code === 'KeyH') input.mods.h = true;

    if (DIR_KEYS[e.code]) {
      e.preventDefault();
      pressDir(e.code);
    }

    if (e.repeat) return;

    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      const idx = parseInt(e.code.slice(-1), 10) - 1;
      if (input.mods.y) { actions.drillPlace(idx); return; }
      if (input.mods.u) { actions.drillToggle(idx); return; }
      if (input.mods.h) { actions.drillRefuel(idx); return; }
    }

    switch (e.code) {
      case 'Space':  e.preventDefault(); actions.attackSpace(); break;
      case 'KeyE':   actions.sell();          break;
      case 'KeyR':   actions.restart();       break;
      case 'KeyQ':   actions.toggleInventory(); break;
      case 'KeyI':   actions.toggleIndex();   break;
      case 'KeyF':   if (actions.placeTorch) actions.placeTorch(); break; // НОВОЕ
      case 'Digit1': actions.buy(0);          break;
      case 'Digit2': actions.buy(1);          break;
      case 'Digit3': actions.buy(2);          break;
      case 'Digit4': actions.buy(3);          break;
      case 'Digit5': actions.buy(4);          break;
      case 'Digit6': actions.buy(5);          break;
      case 'Equal':
      case 'NumpadAdd':      actions.zoom(1);  break;
      case 'Minus':
      case 'NumpadSubtract': actions.zoom(-1); break;
      case 'Escape':         actions.cancelTarget(); break;
      case 'KeyP':           actions.toggleCheats(); break;
    }
  });

  window.addEventListener('keyup', e => {
    if (e.code === 'KeyY') input.mods.y = false;
    if (e.code === 'KeyU') input.mods.u = false;
    if (e.code === 'KeyH') input.mods.h = false;
    releaseDir(e.code);
  });

  window.addEventListener('blur', () => {
    input.dirStack.length = 0;
    input.mods.y = input.mods.u = input.mods.h = false;
  });
  
  window.addEventListener('focusin', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
      input.dirStack.length = 0; 
    }
  });

  const setMouseFromEvent = e => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
    input.mouse.inside = true;
  };

  canvas.addEventListener('pointermove',  setMouseFromEvent);
  canvas.addEventListener('pointerdown',  e => {
    if (document.querySelector('.modal-overlay.open')) return;

    setMouseFromEvent(e);
    if (e.button === 0 || e.pointerType === 'touch') actions.clickTile();
    if (e.button === 2) actions.cancelTarget();
  });
  canvas.addEventListener('pointerleave', () => { input.mouse.inside = false; });
  canvas.addEventListener('contextmenu',  e => e.preventDefault());

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    actions.zoom(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
}