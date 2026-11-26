// main.js — ПОЛНАЯ ЗАМЕНА
import { TILE, WW, WH, BEDROCK, DUNGEON_WALL, SHOP, setWorldSize, EMPTY } from './config.js'; 
import { world, setWorldSeed, getLastUsedSeed, encodeWorldRLE } from './world.js';
import {
  state, update, newMine, sellAll, buy, zoomBy,
  toggleDrillPlace, toggleDrillRun, refuelDrill, player, showMsg, escapeGravel,
  otherPlayers, attackMonster, tryUseAltar, hasLineOfSight, launchRocket,
  applyServerFullState, applyServerStateUpdate, applyServerPlayerPos,
  applyServerCorrection, applyServerPlayersPos, applyServerPlayerLeave,
  applyServerMonstersUpdate, applyServerHpHit, applyServerDigProgress,
  applyServerBlockDestroyed, applyServerWorldData, applyServerAltarUsed,
  applyServerDimSwitch, applyServerCutsceneCancel, tryUseTemple,
  placeTorch
} from './game.js';
import { render, resize, cam } from './render.js';
import { initInput, input, activeDir, isUpHeld, pressDir, releaseDir } from './input.js';
import { initUI, updateUI, toggleInventory, getInventoryOpen, toggleIndex } from './ui.js';
import { getWorldsList, createWorldMeta, deleteWorld, saveGame, loadGame, hasSave, startAutoSave, stopAutoSave } from './save.js';
import { initChat, openChat, isChatOpen, handleChatFromServer, addChatMessage } from './chat.js';
import * as network from './network.js';
import { initAudio } from './audio.js';
import * as cloud from './cloud.js';

const canvas = document.getElementById('c');
const DRILL_KEYS = ['iron', 'neorite', 'titanium', 'magma'];

let currentWorldId = null;
let gameStarted = false;
let menuAnimationActive = false;

// ================= ФОН ГЛАВНОГО МЕНЮ =================
function initMenuBackground() {
  const cvs = document.getElementById('menuBgCanvas');
  if (!cvs) return;
  const ctx = cvs.getContext('2d');
  menuAnimationActive = true;
  
  function resizeMenu() {
    cvs.width = window.innerWidth;
    cvs.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeMenu);
  resizeMenu();

  const menuParticles = [];
  for (let i = 0; i < 150; i++) {
    menuParticles.push({
      x: Math.random() * cvs.width,
      y: Math.random() * cvs.height,
      size: Math.random() * 3 + 1,
      speedY: Math.random() * 0.5 + 0.2,
      speedX: (Math.random() - 0.5) * 0.3,
      color: Math.random() < 0.05 ? '#ffd23f' : (Math.random() < 0.1 ? '#10b981' : 'rgba(255,255,255,0.15)')
    });
  }

  function drawMenuBg() {
    if (!menuAnimationActive) return;

    const grad = ctx.createLinearGradient(0, 0, 0, cvs.height);
    grad.addColorStop(0, '#0b0b10');
    grad.addColorStop(0.5, '#14141c');
    grad.addColorStop(1, '#1a1a24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cvs.width, cvs.height);

    for (const p of menuParticles) {
      p.y -= p.speedY;
      p.x += p.speedX;
      if (p.y < -10) { p.y = cvs.height + 10; p.x = Math.random() * cvs.width; }
      
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(drawMenuBg);
  }
  drawMenuBg();
}

// ================= РЕНДЕР СПИСКА МИРОВ =================
function renderWorldList() {
  const grid = document.getElementById('worldListGrid');
  if (!grid) return;
  const worlds = getWorldsList();
  grid.innerHTML = '';

  if (worlds.length === 0) {
    grid.innerHTML = `<div class="empty-worlds">У вас пока нет миров.<br>Нажмите «Создать новый мир», чтобы начать копать!</div>`;
    return;
  }

  worlds.forEach(w => {
    const card = document.createElement('div');
    card.className = 'world-card';
    
    const d = new Date(w.timestamp);
    const dateStr = `${d.toLocaleDateString()} ${d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;

    card.innerHTML = `
      <div class="world-card-header">
        <h3>${w.name}</h3>
        <span class="world-date">${dateStr}</span>
      </div>
      <div class="world-stats">
        <div>💰 ${w.money} Бун</div>
        <div>⛏️ ${Math.max(0, w.depth)} м</div>
        <div>📏 ${w.width} бл.</div>
      </div>
      <div class="world-actions">
        <button class="btn-play">▶ Играть</button>
        <button class="btn-delete" title="Удалить">🗑️</button>
      </div>
    `;

    card.querySelector('.btn-play').onclick = () => {
      menuAnimationActive = false;
      startGame(w.id);
    };
    
    card.querySelector('.btn-delete').onclick = () => {
      if (confirm(`Вы уверены, что хотите навсегда удалить мир "${w.name}"?`)) {
        deleteWorld(w.id);
        renderWorldList();
      }
    };

    grid.appendChild(card);
  });
}

// ================= МЕНЮ =================
function initMainMenu() {
  initMenuBackground();
  renderWorldList();

  const modal = document.getElementById('createWorldModal');
  
  const btnCreate = document.getElementById('btnCreateWorld');
  if (btnCreate) {
    btnCreate.onclick = () => {
      const nameInput = document.getElementById('newWorldName');
      if (nameInput) nameInput.value = 'Шахта #' + (getWorldsList().length + 1);
      if (modal) modal.classList.add('open');
    };
  }

  const closeBtn = document.getElementById('createWorldClose');
  if (closeBtn) closeBtn.onclick = () => { if (modal) modal.classList.remove('open'); };
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });

  const confirmBtn = document.getElementById('btnConfirmCreateWorld');
  if (confirmBtn) {
    confirmBtn.onclick = () => {
      const nameInput = document.getElementById('newWorldName');
      const widthInput = document.getElementById('newWorldWidth');
      
      const name = (nameInput ? nameInput.value.trim() : 'Новый мир') || 'Новый мир';
      const width = parseInt(widthInput ? widthInput.value : 300, 10);
      
      if (modal) modal.classList.remove('open');
      menuAnimationActive = false;
      
      const id = createWorldMeta(name, width);
      setWorldSize(width, WH);
      
      setWorldSeed(Math.floor(Math.random() * 1000000));
      world.generateEarth();
      world.switchTo('earth');
      
      player.tx = Math.floor(WW / 2);
      player.ty = world.getSurfaceY(player.tx) - 1;
      player.px = player.tx; player.py = player.ty;
      
      startGame(id, true);
    };
  }

  const btnSet = document.getElementById('btnMenuSettings');
  if (btnSet) btnSet.onclick = () => { const m = document.getElementById('settingsModal'); if (m) m.classList.add('open'); };
  
  const btnAcc = document.getElementById('btnMenuAccount');
  if (btnAcc) btnAcc.onclick = () => { const m = document.getElementById('accountModal'); if (m) m.classList.add('open'); };
  
  const ipText = window.electronAPI ? window.electronAPI.getLocalIP() : '127.0.0.1';
  const ipElMenu = document.getElementById('uiMyIpMenu');
  if (ipElMenu) ipElMenu.textContent = ipText;
  const ipElGame = document.getElementById('uiMyIp');
  if (ipElGame) ipElGame.textContent = ipText;
}

// ================= СТАРТ ИГРЫ =================
function startGame(worldId, isNew = false) {
  if (gameStarted) return;
  
  const menu = document.getElementById('mainMenu');
  if (menu) {
    menu.style.opacity = '0';
    setTimeout(() => menu.style.display = 'none', 300);
  }

  currentWorldId = worldId;
  
  if (!isNew) {
    const loaded = loadGame(worldId);
    if (!loaded) {
      setWorldSize(300, WH);
      setWorldSeed(Math.floor(Math.random() * 1000000));
      world.generateEarth();
      world.switchTo('earth');
      player.tx = Math.floor(WW / 2);
      player.ty = world.getSurfaceY(player.tx) - 1;
      player.px = player.tx; player.py = player.ty;
    }
  } else {
    saveGame(currentWorldId, true);
  }

  resize();
  gameStarted = true;
  startAutoSave(currentWorldId, 30);
  requestAnimationFrame(loop);
}

// ================= ВЫХОД В МЕНЮ =================
const btnMainMenu = document.getElementById('btnMainMenu');
if (btnMainMenu) {
  btnMainMenu.onclick = () => {
    if (confirm('Выйти в главное меню? Прогресс сохранится.')) {
      saveGame(currentWorldId, true);
      stopAutoSave();
      location.reload();
    }
  };
}

// ================= ОБРАБОТЧИКИ ИГРЫ =================
function clickTile() {
  if (getInventoryOpen() || isChatOpen() || state.cutscene.active) return;
  if (player.trapped) { escapeGravel(); return; }
  if (!input.mouse.inside) return;
  const TS = TILE * state.zoom;
  const tx = Math.floor((input.mouse.x + cam.x) / TS);
  const ty = Math.floor((input.mouse.y + cam.y) / TS);
  if (tx < 0 || ty < 0 || tx >= WW || ty >= WH) return;
  if (world.get(tx, ty) === BEDROCK) return;

  const monster = state.monsters.find(m => m.x === tx && m.y === ty);
  if (monster) {
    state.autoTarget.active = true; state.autoTarget.x = tx; state.autoTarget.y = ty; state.autoTarget.isMonster = true;
    if (network.isConnected()) {
      const dist = Math.abs(player.tx - tx) + Math.abs(player.ty - ty);
      if (dist <= 2 && monster.id != null && hasLineOfSight(player.tx, player.ty, tx, ty)) {
        network.send({ type: 'attack', id: monster.id });
      }
    }
  } else {
    state.autoTarget.active = true; state.autoTarget.x = tx; state.autoTarget.y = ty; state.autoTarget.isMonster = false;
  }
}

function attackSpace() {
  if (getInventoryOpen() || isChatOpen() || state.cutscene.active) return;
  if (player.trapped) { escapeGravel(); return; }
  if (tryUseAltar()) return;
  if (tryUseTemple()) return;
  const m = state.monsters.find(mm => 
    Math.abs(player.tx - mm.x) + Math.abs(player.ty - mm.y) <= 2 &&
    hasLineOfSight(player.tx, player.ty, mm.x, mm.y)
  );
  if (m) {
    if (network.isConnected() && m.id != null) network.send({ type: 'attack', id: m.id });
    else attackMonster(m.x, m.y);
    return;
  }
  const targetX = player.tx + player.facingX;
  const targetY = player.ty + player.facingY;
  state.autoTarget = { active: true, x: targetX, y: targetY, isMonster: false };
}

function cancelTarget() { state.autoTarget.active = false; }

let isCheatUnlocked = false;
function toggleCheats() {
  if (!isCheatUnlocked) {
    const passModal = document.getElementById('passwordModal');
    if (passModal) passModal.classList.add('open');
    const inp = document.getElementById('cheatPasswordInput');
    if (inp) { inp.value = ''; inp.focus(); }
  } else {
    const modal = document.getElementById('cheatModal');
    if (modal) modal.classList.toggle('open');
  }
}

function initPasswordModal() {
  const passModal = document.getElementById('passwordModal');
  const btnSubmit = document.getElementById('btnSubmitPassword');
  const inp = document.getElementById('cheatPasswordInput');
  const btnClose = document.getElementById('passClose');
  const cheatModal = document.getElementById('cheatModal');
  if (!btnSubmit || !inp || !btnClose) return;
  const checkPass = () => {
    if (inp.value === "133557799") {
      isCheatUnlocked = true;
      showMsg("🔓 Читы разблокированы");
      if (passModal) passModal.classList.remove('open');
      if (cheatModal) cheatModal.classList.add('open');
    } else { showMsg("❌ Неверный пароль"); inp.value = ''; inp.focus(); }
  };
  btnSubmit.onclick = checkPass;
  inp.addEventListener('keypress', (e) => { if (e.key === 'Enter') checkPass(); });
  btnClose.onclick = () => { if (passModal) passModal.classList.remove('open'); };
  if (passModal) passModal.addEventListener('click', (e) => { if (e.target === e.currentTarget) passModal.classList.remove('open'); });
}

// Аккаунт UI
function initAccountUI() {
  const modal = document.getElementById('accountModal');
  const btnAccount = document.getElementById('btnAccount');
  const accClose = document.getElementById('accClose');
  const step1 = document.getElementById('accStep1');
  const step2 = document.getElementById('accStep2');
  const loggedIn = document.getElementById('accLoggedIn');
  const emailInput = document.getElementById('accEmail');
  const codeInput = document.getElementById('accCode');
  const btnSend = document.getElementById('btnSendCode');
  const btnVerify = document.getElementById('btnVerifyCode');
  const btnUpload = document.getElementById('btnCloudUpload');
  const btnDownload = document.getElementById('btnCloudDownload');
  const btnLogout = document.getElementById('btnLogout');
  const userEmailSpan = document.getElementById('accUserEmail');

  if (!modal) return;

  const updateUIState = async () => {
    const status = await cloud.getAuthStatus();
    if (status.loggedIn) {
      step1.style.display = 'none';
      step2.style.display = 'none';
      loggedIn.style.display = 'block';
      userEmailSpan.textContent = status.email;
    } else {
      step1.style.display = 'block';
      step2.style.display = 'none';
      loggedIn.style.display = 'none';
    }
  };

  if (btnAccount) btnAccount.onclick = () => {
    modal.classList.add('open');
    updateUIState();
  };
  if (accClose) accClose.onclick = () => modal.classList.remove('open');
  modal.addEventListener('click', (e) => { if (e.target === e.currentTarget) modal.classList.remove('open'); });

  if (btnSend) btnSend.onclick = async () => {
    const email = emailInput.value.trim();
    if (!email) { showMsg('Введите email'); return; }
    btnSend.disabled = true;
    btnSend.textContent = 'Отправка...';
    const res = await cloud.sendCode(email);
    btnSend.disabled = false;
    btnSend.textContent = 'Отправить код';
    if (res.ok) {
      step1.style.display = 'none';
      step2.style.display = 'block';
      codeInput.focus();
    } else {
      showMsg('Ошибка: ' + res.error);
    }
  };

  if (btnVerify) btnVerify.onclick = async () => {
    const email = emailInput.value.trim();
    const code = codeInput.value.trim();
    if (!code) { showMsg('Введите код'); return; }
    btnVerify.disabled = true;
    btnVerify.textContent = 'Проверка...';
    const res = await cloud.verifyCode(email, code);
    btnVerify.disabled = false;
    btnVerify.textContent = 'Войти';
    if (res.ok) {
      showMsg('✅ Вход выполнен');
      updateUIState();
    } else {
      showMsg('Ошибка: ' + res.error);
    }
  };

  if (btnUpload) btnUpload.onclick = async () => {
    btnUpload.disabled = true;
    btnUpload.textContent = 'Сохранение...';
    const raw = localStorage.getItem('caveGame.save.' + currentWorldId);
    if (!raw) { showMsg('Нет локального сейва для отправки'); btnUpload.disabled = false; btnUpload.textContent = '☁️ Сохранить в облако'; return; }
    
    const res = await cloud.uploadSave(JSON.parse(raw));
    btnUpload.disabled = false;
    btnUpload.textContent = '☁️ Сохранить в облако';
    showMsg(res.ok ? '✅ Сохранено в облако' : '❌ Ошибка: ' + res.error);
  };

  if (btnDownload) btnDownload.onclick = async () => {
    btnDownload.disabled = true;
    btnDownload.textContent = 'Загрузка...';
    const res = await cloud.downloadSave();
    btnDownload.disabled = false;
    btnDownload.textContent = '📥 Загрузить из облака';
    if (res.ok && res.save) {
      localStorage.setItem('caveGame.save.' + currentWorldId, JSON.stringify(res.save));
      showMsg('✅ Загружено из облака, перезагрузите страницу');
    } else {
      showMsg(res.ok ? 'В облаке нет сохранений' : '❌ Ошибка: ' + res.error);
    }
  };

  if (btnLogout) btnLogout.onclick = async () => {
    await cloud.logout();
    updateUIState();
    showMsg('Выход выполнен');
  };
}

// ================= ИНИЦИАЛИЗАЦИЯ =================
try { initUI(); } catch (e) { console.error('initUI error:', e); }
try { initChat(); } catch (e) { console.error('initChat error:', e); }
try { initPasswordModal(); } catch (e) { console.error('initPasswordModal error:', e); }
try { initAccountUI(); } catch (e) { console.error('initAccountUI error:', e); }
try { initMainMenu(); } catch (e) { console.error('initMainMenu error:', e); }

// Музыка
const bgMusic = document.getElementById('bgMusic');
const btnMusic = document.getElementById('btnMusic');
let isMusicPlaying = false;
function toggleMusic() {
  if (!bgMusic) return;
  if (isMusicPlaying) { bgMusic.pause(); if (btnMusic) btnMusic.textContent = '🎵 Музыка: Выкл'; }
  else { bgMusic.play().catch(() => {}); if (btnMusic) btnMusic.textContent = '🎵 Музыка: Вкл'; }
  isMusicPlaying = !isMusicPlaying;
}
if (btnMusic) btnMusic.onclick = toggleMusic;

const startMusicOnInteraction = () => {
  initAudio();
  if (bgMusic && !isMusicPlaying) {
    bgMusic.volume = 0.4;
    bgMusic.play().then(() => { isMusicPlaying = true; if (btnMusic) btnMusic.textContent = '🎵 Музыка: Вкл'; }).catch(() => {});
  }
  window.removeEventListener('pointerdown', startMusicOnInteraction);
  window.removeEventListener('keydown', startMusicOnInteraction);
};
window.addEventListener('pointerdown', startMusicOnInteraction);
window.addEventListener('keydown', startMusicOnInteraction);

function handleOpenChat() {
  if (getInventoryOpen() || state.cutscene.active) return;
  if (document.querySelector('.modal-overlay.open')) return;
  const menu = document.getElementById('mainMenu');
  if (menu && menu.style.display !== 'none' && menu.style.opacity !== '0') return;
  openChat();
}

// Обновленный обработчик инпута с установкой факела
function handlePlaceTorch() {
  if (getInventoryOpen() || isChatOpen() || state.cutscene.active) return;
  placeTorch();
}

try {
  initInput(canvas, {
    sell: sellAll, buy: index => buy(SHOP[index]), zoom: zoomBy, restart: newMine,
    clickTile, cancelTarget, toggleCheats, toggleInventory, toggleIndex, attackSpace,
    drillPlace: idx => toggleDrillPlace(DRILL_KEYS[idx]),
    drillToggle: idx => toggleDrillRun(DRILL_KEYS[idx]),
    drillRefuel: idx => refuelDrill(DRILL_KEYS[idx]),
    openChat: handleOpenChat,
    placeTorch: handlePlaceTorch // Передаем в input.js
  });
} catch (e) { console.error('initInput error:', e); }

window.addEventListener('resize', () => { if (gameStarted) resize(); });

if (document.getElementById('cheatClose')) document.getElementById('cheatClose').onclick = toggleCheats;
if (document.getElementById('cheatModal')) document.getElementById('cheatModal').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.classList.remove('open'); });
if (document.getElementById('craftModal')) document.getElementById('craftModal').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.classList.remove('open'); });

// ================= СЕТЬ =================
function handleNetworkMessage(msg) {
  switch (msg.type) {
    case 'need_init_world': {
      const w = WW || 300;
      setWorldSize(w, WH);
      world.generateEarth();
      world.switchTo('earth');
      const seed = getLastUsedSeed();
      network.send({
        type: 'init_world', seed, ww: WW, wh: WH,
        tiles: encodeWorldRLE(world.tiles),
        dungeons: world.dungeons,
        heights: world.heights
      });
    } break;
    case 'need_world_data': {
      setWorldSeed(msg.seed);
      world.generateEarth();
      world.switchTo('earth');
      network.send({
        type: 'world_data', seed: msg.seed, ww: WW, wh: WH,
        tiles: encodeWorldRLE(world.tiles),
        dungeons: world.dungeons,
        heights: world.heights
      });
    } break;
    case 'world_data': applyServerWorldData(msg); break;
    case 'full_state': applyServerFullState(msg); break;
    case 'state_update': applyServerStateUpdate(msg.fields || {}); break;
    case 'player_pos': applyServerPlayerPos(msg.tx, msg.ty); break;
    case 'correction': applyServerCorrection(msg.tx, msg.ty); break;
    case 'players_pos': applyServerPlayersPos(msg.players || []); break;
    case 'player_leave': applyServerPlayerLeave(msg.id); break;
    case 'player_join':
      if (msg.id !== network.getMyId()) {
        if (msg.dim === world.current) {
          addChatMessage('Система', `${msg.name || 'Игрок'} подключился`, 'system');
        }
      }
      break;
    case 'monsters_update': applyServerMonstersUpdate(msg.monsters || [], msg.dim); break;
    case 'hp_hit': applyServerHpHit(msg.hp, msg.maxHp, msg.amount, msg.reason); break;
    case 'dig_progress': applyServerDigProgress(msg.x, msg.y, msg.progress, msg.done); break;
    case 'block_destroyed': applyServerBlockDestroyed(msg.x, msg.y, msg.dim); break;
    case 'block_placed': world.set(msg.x, msg.y, msg.t); break; // НОВОЕ
    case 'altar_used': applyServerAltarUsed(msg.x, msg.y, msg.artifact, false); break;
    case 'dim_switch': applyServerDimSwitch(msg); break;
    case 'cutscene_cancel': applyServerCutsceneCancel(msg); break;
    case 'chat': handleChatFromServer(msg); break;
    case 'monster_died': showMsg(`Монстр побежден! +${msg.loot || 0}`); break;
    case 'msg': showMsg(msg.text); break;
    case 'pong': state.ping = Date.now() - msg.t; break;
    case 'died':
      addChatMessage('Система', msg.text || 'Вы погибли', 'danger');
      showMsg(msg.text || 'Вы погибли');
      break;
  }
}

// ================= LAN КНОПКИ =================
const btnLanHost = document.getElementById('btnLanHost');
const btnLanJoin = document.getElementById('btnLanJoin');
const lanSetupUI = document.getElementById('lanSetupUI');
const btnDoHost = document.getElementById('btnDoHost');
const btnDoConnect = document.getElementById('btnDoConnect');
const hostIpDisplay = document.getElementById('hostIpDisplay');
const showHostIp = document.getElementById('showHostIp');

if (btnLanHost) {
  btnLanHost.onclick = () => {
    lanSetupUI.style.display = 'block';
    btnLanHost.style.display = 'none'; btnLanJoin.style.display = 'none';
    if (hostIpDisplay) hostIpDisplay.style.display = 'block';
    if (showHostIp) showHostIp.textContent = window.electronAPI ? window.electronAPI.getLocalIP() : '127.0.0.1';
  };
}
if (btnLanJoin) {
  btnLanJoin.onclick = () => {
    lanSetupUI.style.display = 'block';
    btnLanHost.style.display = 'none'; btnLanJoin.style.display = 'none';
    if (btnDoHost) btnDoHost.style.display = 'none';
  };
}

if (btnDoHost) {
  btnDoHost.onclick = () => {
    if (gameStarted) return;
    const name = document.getElementById('lanNameInput').value || "Хост";
    network.setMyName(name); network.setAsHost();
    network.connectToHost('localhost', handleNetworkMessage);
    
    const id = createWorldMeta("LAN Игра", 300);
    menuAnimationActive = false;
    startGame(id, true);
  };
}
if (btnDoConnect) {
  btnDoConnect.onclick = () => {
    if (gameStarted) return;
    const name = document.getElementById('lanNameInput').value || "Клиент";
    network.setMyName(name);
    const ip = document.getElementById('lanIpInput').value.trim();
    if (!ip) { alert("Введите IP"); return; }
    network.connectToHost(ip, handleNetworkMessage);
    
    const id = createWorldMeta("LAN Клиент", 300);
    menuAnimationActive = false;
    startGame(id, true);
  };
}

// ================= ЦИКЛ =================
let last = performance.now();
function loop(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05;
  try {
    update(dt, activeDir(), isUpHeld(), getInventoryOpen() || isChatOpen());
    render(input.mouse);
    updateUI();
  } catch (e) { console.error("Критическая ошибка:", e); }
  requestAnimationFrame(loop);
}