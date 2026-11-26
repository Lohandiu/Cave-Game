// save.js — ПОЛНАЯ ЗАМЕНА
import { WW, WH, setWorldSize, WH_EARTH, WH_MOON, WH_SKY, AIR_BASE } from './config.js';
import { world, setWorldSeed, setSavedMonsters, getSavedMonsters } from './world.js';
import { state, player, showMsg } from './game.js';

const SAVE_VERSION = 6;
const WORLDS_LIST_KEY = 'caveGame.worlds';

function encodeWorld(tiles) {
  const parts = []; let prev = tiles[0][0], count = 1;
  for (let y = 0; y < tiles.length; y++) {
    const row = tiles[y];
    for (let x = 0; x < row.length; x++) {
      if (y === 0 && x === 0) continue;
      const v = row[x];
      if (v === prev) count++;
      else { parts.push(prev + ':' + count); prev = v; count = 1; }
    }
  }
  parts.push(prev + ':' + count);
  return parts.join(',');
}

function decodeWorld(str, w, h) {
  const values = [];
  for (const part of str.split(',')) {
    const [v, c] = part.split(':').map(Number);
    for (let i = 0; i < c; i++) values.push(v);
  }
  const tiles = [];
  for (let y = 0; y < h; y++) tiles[y] = values.slice(y * w, (y + 1) * w);
  return tiles;
}

function makeShade(w, h) {
  const shade = [];
  for (let y = 0; y < h; y++) {
    shade[y] = [];
    for (let x = 0; x < w; x++) shade[y][x] = Math.random();
  }
  return shade;
}

function packDim(dim) {
  if (!dim || !dim.generated) return null;
  return {
    tiles: encodeWorld(dim.tiles),
    ww: dim.ww || WW,
    wh: dim.wh || (dim === world.worlds.moon ? WH_MOON : dim === world.worlds.sky ? WH_SKY : WH_EARTH),
    dungeons: JSON.parse(JSON.stringify(dim.dungeons || [])),
    rareOres: JSON.parse(JSON.stringify(dim.rareOres || [])),
    heights: dim.heights || [],
    temple: dim.temple || null,
    seed: dim.seed || 0,
    generated: true,
    monsters: JSON.parse(JSON.stringify(dim.monsters || [])),
  };
}

function packSave() {
  const cur = world.worlds[world.current];
  if (cur) {
    cur.tiles = world.tiles;
    cur.shade = world.shade;
    cur.dungeons = world.dungeons;
    cur.rareOres = world.rareOres;
    cur.heights = world.heights;
    cur.temple = world.temple;
    cur.monsters = state.monsters.slice();
    cur.ww = WW;
    cur.wh = WH;
  }

  return {
    version: SAVE_VERSION, timestamp: Date.now(), ww: WW, wh: WH,
    money: state.money, hp: state.hp, maxHp: state.maxHp,
    upg: { ...state.upg }, inv: { ...state.inv }, zoom: state.zoom,
    air: state.air, airUnlocked: state.airUnlocked,
    cheatSpeed: state.cheatSpeed, achievements: { ...state.achievements },
    drills: JSON.parse(JSON.stringify(state.drills)),
    unlockedArtifacts: [...state.unlockedArtifacts],
    equipment: JSON.parse(JSON.stringify(state.equipment)),
    discoveredOres: { ...state.discoveredOres },
    discoveredMobs: { ...state.discoveredMobs },
    player: { tx: player.tx, ty: player.ty },
    crafting: { ...state.crafting },
    isGodMode: state.isGodMode,
    rocketBuilt: state.rocketBuilt,
    rocketParts: { ...state.rocketParts },
    currentDim: world.current,
    dimensions: {
      earth: packDim(world.worlds.earth),
      moon: packDim(world.worlds.moon),
      sky: packDim(world.worlds.sky),
    },
  };
}

function unpackDim(data, defaultWh) {
  if (!data || !data.generated) return null;
  const ww = data.ww || WW;
  const wh = data.wh || defaultWh;
  const tiles = decodeWorld(data.tiles, ww, wh);
  if (tiles.length < wh) for (let y = tiles.length; y < wh; y++) tiles[y] = new Array(ww).fill(0);
  return {
    tiles,
    shade: makeShade(ww, wh),
    dungeons: data.dungeons || [],
    rareOres: data.rareOres || [],
    heights: data.heights || [],
    temple: data.temple || null,
    seed: data.seed || 0,
    generated: true,
    monsters: data.monsters || [],
    ww, wh,
  };
}

function migrateDrills(raw) {
  const out = {};
  for (const k of ['iron', 'neorite', 'titanium', 'magma']) {
    const src = (raw && raw[k]) || {};
    out[k] = {
      has: !!src.has,
      fuel: typeof src.fuel === 'number' ? src.fuel : 0,
      running: !!src.running,
      progress: typeof src.progress === 'number' ? src.progress : 0,
      pos: src.pos && typeof src.pos.x === 'number' ? { x: src.pos.x, y: src.pos.y } : null,
      fallCd: typeof src.fallCd === 'number' ? src.fallCd : 0,
    };
  }
  return out;
}

function unpackSave(data) {
  if (!data || data.version !== SAVE_VERSION) return false;

  setWorldSize(data.ww || 300, data.wh || WH_EARTH);

  state.money  = data.money;
  state.hp     = data.hp;
  state.maxHp  = data.maxHp;
  state.upg = { pick: 1, sword: 1, bag: 1, boots: 1, lamp: 1, air: 1, ...(data.upg || {}) };
  state.inv    = { ...data.inv };
  state.zoom   = data.zoom || 1;
  state.cheatSpeed = data.cheatSpeed || 1;
  state.achievements = data.achievements || {};
  state.unlockedArtifacts = data.unlockedArtifacts || [];
  state.equipment = data.equipment || { head: null, chest: null, legs: null, feet: null, artifacts: [] };
  state.discoveredOres = data.discoveredOres || {};
  state.discoveredMobs = data.discoveredMobs || {};
  state.crafting = data.crafting || { hasConnector: false };
  state.isGodMode = data.isGodMode || false;
  state.rocketBuilt = data.rocketBuilt || false;
  state.rocketParts = data.rocketParts || { hull: false, engine: false, guidance: false };
  state.airUnlocked = data.airUnlocked ?? false;
  state.air = typeof data.air === 'number' ? data.air : AIR_BASE;
  state.monsters = [];
  state.cutscene = { active: false, startTime: 0, duration: 8000, destination: 'moon', from: 'earth' };

  state.drills = migrateDrills(data.drills);

  if (data.dimensions) {
    const earth = unpackDim(data.dimensions.earth, WH_EARTH);
    const moon = unpackDim(data.dimensions.moon, WH_MOON);
    const sky = unpackDim(data.dimensions.sky, WH_SKY);
    world.worlds.earth = earth || { tiles: [], shade: [], dungeons: [], rareOres: [], heights: [], temple: null, seed: 0, generated: false, monsters: [], wh: WH_EARTH, ww: WW };
    world.worlds.moon = moon || { tiles: [], shade: [], dungeons: [], rareOres: [], heights: [], temple: null, seed: 0, generated: false, monsters: [], wh: WH_MOON, ww: WW };
    world.worlds.sky = sky || { tiles: [], shade: [], dungeons: [], rareOres: [], heights: [], temple: null, seed: 0, generated: false, monsters: [], wh: WH_SKY, ww: WW };
    world.current = data.currentDim || 'earth';
  } else {
    return false; 
  }

  const cur = world.worlds[world.current];
  setWorldSize(cur.ww || WW, cur.wh || WH_EARTH);
  world.tiles = cur.tiles;
  world.shade = cur.shade;
  world.dungeons = cur.dungeons;
  world.rareOres = cur.rareOres;
  world.heights = cur.heights;
  world.temple = cur.temple;
  state.monsters = (cur.monsters || []).slice();
  setSavedMonsters(state.monsters);
  world.rebuildRareOres();

  player.tx = player.px = data.player.tx;
  player.ty = player.py = data.player.ty;
  player.actCd = 0; player.fall = 0; player.fallTimer = 0; player.fallVel = 0;
  player.digKey = null; player.digProg = 0;
  player.facingX = 0; player.facingY = 1;
  player.trapped = false; player.suffocationTime = 0; player.damageTimer = 0; player.escClicks = 0;
  player.airDamageTimer = 0;

  state.particles.length = 0;
  state.floatingTexts.length = 0;
  state.autoTarget.active = false;
  state.hurtFlash = 0; state.msg = ''; state.msgTime = 0;

  return true;
}

// === НОВОЕ: Управление списком миров ===

export function getWorldsList() {
  try {
    const raw = localStorage.getItem(WORLDS_LIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveWorldsList(list) {
  localStorage.setItem(WORLDS_LIST_KEY, JSON.stringify(list));
}

export function createWorldMeta(name, width) {
  const worlds = getWorldsList();
  const id = 'w_' + Date.now().toString(36);
  const newWorld = {
    id,
    name: name || 'Новый мир',
    width: width || 300,
    timestamp: Date.now(),
    money: 0,
    depth: 0,
  };
  worlds.unshift(newWorld); // Новые миры сверху
  saveWorldsList(worlds);
  return id;
}

export function updateWorldMeta(id, updates) {
  const worlds = getWorldsList();
  const idx = worlds.findIndex(w => w.id === id);
  if (idx !== -1) {
    worlds[idx] = { ...worlds[idx], ...updates, timestamp: Date.now() };
    saveWorldsList(worlds);
  }
}

export function deleteWorld(id) {
  const worlds = getWorldsList().filter(w => w.id !== id);
  saveWorldsList(worlds);
  localStorage.removeItem('caveGame.save.' + id);
}

// === Сохранение и загрузка по ID ===

export function saveGame(id, silent = false) {
  try {
    const packed = packSave();
    localStorage.setItem('caveGame.save.' + id, JSON.stringify(packed));
    
    // Обновляем метаданные в списке
    const depth = Math.max(0, Math.round(player.py - world.getSurfaceY(player.tx)));
    updateWorldMeta(id, { money: state.money, depth });

    if (!silent) showMsg('💾 Сохранено');
    return true;
  } catch (e) { if (!silent) showMsg('❌ Не удалось сохранить'); return false; }
}

export function loadGame(id) {
  try {
    const raw = localStorage.getItem('caveGame.save.' + id);
    if (!raw) return false;
    if (unpackSave(JSON.parse(raw))) {
      showMsg('📂 Мир загружен');
      return true;
    }
    return false;
  } catch (e) { showMsg('❌ Не удалось загрузить'); return false; }
}

export function hasSave(id) {
  return localStorage.getItem('caveGame.save.' + id) !== null;
}

let autoSaveTimer = null, beforeUnloadHandler = null, currentWorldId = null;

export function startAutoSave(worldId, intervalSec = 30) {
  stopAutoSave();
  currentWorldId = worldId;
  autoSaveTimer = setInterval(() => saveGame(currentWorldId, true), intervalSec * 1000);
  beforeUnloadHandler = () => saveGame(currentWorldId, true);
  window.addEventListener('beforeunload', beforeUnloadHandler);
}

export function stopAutoSave() {
  if (autoSaveTimer) { clearInterval(autoSaveTimer); autoSaveTimer = null; }
  if (beforeUnloadHandler) { window.removeEventListener('beforeunload', beforeUnloadHandler); beforeUnloadHandler = null; }
}