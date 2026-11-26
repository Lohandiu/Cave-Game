// game.js — ПОЛНАЯ ЗАМЕНА
import {
  INFO, ITEMS, ORES, TILE, SURFACE, WW, WH, EMPTY, BEDROCK, DUNGEON_WALL, DUNGEON_FLOOR, POT, CHEST, ALTAR,
  ZOOM_MIN, ZOOM_MAX, ZOOM_STEP, DRILLS, GRAVEL, RARE_OPAL, ACHIEVEMENTS, IRON_SHAVINGS, GOLD, IRON, COAL, DIAMOND, COMPASS,
  ADAMANTITE, SULFUR, TITANIUM, OBSIDIAN, MAGMA_CRYSTAL, ARMOR_DEFS, MAGMA_LIQUID, MONSTER_INFO,
  ARTIFACT_IDS, ROCKET, MOON_REGOLITH, WH_EARTH, WH_MOON, WH_SKY, setWorldSize,
  AIR_BASE, AIR_PER_LEVEL, STAIRCASE, TORCH
} from './config.js';
import { world, setWorldSeed, setSavedMonsters, getSavedMonsters, encodeWorldRLE, decodeWorldRLE, makeShade } from './world.js';
import * as network from './network.js';
import { addChatMessage } from './chat.js';
import { playSound } from './audio.js';

export const player = {
  tx: 0, ty: SURFACE - 1, px: 0, py: 0, actCd: 0, fall: 0, fallTimer: 0, fallVel: 0, digKey: null, digProg: 0,
  attackCd: 0, facingX: 0, facingY: 1, msgCd: 0,
  trapped: false, suffocationTime: 0, damageTimer: 0, escClicks: 0, magmaTimer: 0,
  airDamageTimer: 0,
};

export const otherPlayers = {};

const initDrill = () => ({ has: false, fuel: 0, running: false, progress: 0, pos: null, fallCd: 0 });

export const state = {
  money: 0, hp: 100, maxHp: 100, hurtFlash: 0, inv: {},
  upg: { pick: 1, sword: 1, bag: 1, boots: 1, lamp: 1, air: 1 },
  air: AIR_BASE,
  airUnlocked: false,
  unlockedArtifacts: [],
  equipment: { head: null, chest: null, legs: null, feet: null, artifacts: [] },
  discoveredOres: {},
  discoveredMobs: {},
  monsters: [], particles: [], floatingTexts: [],
  zoom: 1, msg: '', msgTime: 0, autoTarget: { active: false, x: 0, y: 0, isMonster: false },
  cheatSpeed: 1, achievements: {},
  drills: { iron: initDrill(), neorite: initDrill(), titanium: initDrill(), magma: initDrill() },
  crafting: { hasConnector: false },
  isGodMode: false,
  rocketBuilt: false,
  rocketParts: { hull: false, engine: false, guidance: false },
  cutscene: { active: false, startTime: 0, duration: 8000, destination: 'moon', from: 'earth' },
  _cutsceneWatchdog: null,
  ping: 0,
  timeOfDay: 0.25, // 0 - рассвет, 0.25 - день, 0.625 - закат, 1.0 - ночь
  monsterSpawnTimer: 0,
};

const LAN = () => network.isConnected();

export const hasArtifact = (key) => state.equipment.artifacts.includes(key);
export const airMax = () => AIR_BASE + (state.upg.air - 1) * AIR_PER_LEVEL;

export const getDefense = () => {
  let def = 0;
  for (const slot of ['head', 'chest', 'legs', 'feet']) {
    const item = state.equipment[slot];
    if (item && ARMOR_DEFS[item]) def += ARMOR_DEFS[item].def;
  }
  return def;
};

export const getBaseMiningSpeed = () => 0.25;
export const pickSpeed = () => (1 + (state.upg.pick - 1) * 0.35 + (hasArtifact('pick') ? 0.5 : 0)) * state.cheatSpeed;
export const bagCap = () => 20 + (state.upg.bag - 1) * 20;
export const moveTime = () => 0.24 / ((1 + (state.upg.boots - 1) * 0.18) * state.cheatSpeed);
export const lightR = (t) => (4 + (state.upg.lamp - 1) * 0.5) * t;

export const bagUsed = () => {
  let n = 0;
  for (const k in state.inv) n += state.inv[k] * (INFO[k]?.space ?? ITEMS[k]?.space ?? 1);
  return n;
};

export const atSurface = () => player.ty <= world.getSurfaceY(player.tx);

export const costOf = def => Math.floor(def.base * Math.pow(def.mult, state.upg[def.id] - 1));

export function showMsg(text) { state.msg = text; state.msgTime = 2.2; }

export function addFloatingText(x, y, text, color = '#fff') {
  state.floatingTexts.push({ x, y, text, color, life: 1.0 });
}

export function spawnParticles(x, y, color, count = 5) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + 0.5, y: y + 0.5,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4 - 2,
      life: 0.5 + Math.random() * 0.5,
      color,
    });
  }
}

export function hasLineOfSight(x1, y1, x2, y2) {
  let dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
  let sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1;
  let err = dx - dy;
  let x = x1, y = y1;
  let steps = 0;
  while (steps < 100) {
    if (x === x2 && y === y2) return true;
    if (!(x === x1 && y === y1)) {
      const t = world.get(x, y);
      if (t === DUNGEON_WALL || t === BEDROCK) return false;
    }
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    steps++;
  }
  return false;
}

export function isDark(x, y) {
  const depth = y - world.getSurfaceY(x);
  const isNight = state.timeOfDay > 0.625;
  if (depth < 0) return isNight;
  if (depth < 30) return isNight || depth > 10; 
  return true;
}

function unlockAchievement(id) {
  if (!state.achievements[id]) {
    state.achievements[id] = true;
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (ach) {
      showMsg(`🏆 Достижение: ${ach.title}`);
      addChatMessage('Система', `🏆 Достижение: ${ach.title}`, 'system');
    }
  }
}

function checkAchievements() {
  if (state.unlockedArtifacts.length > 0) unlockAchievement('artifact');
  for (const d of world.dungeons) {
    if (player.tx >= d.x && player.tx < d.x + d.w && player.ty >= d.y && player.ty < d.y + d.h) {
      unlockAchievement('crabLair'); break;
    }
  }
  if (state.money >= 1000) unlockAchievement('money1000');
  if (player.ty - world.getSurfaceY(player.tx) >= 300) unlockAchievement('depth300');
  if (player.ty - world.getSurfaceY(player.tx) >= 1000) unlockAchievement('depth1000');
  if (state.inv[RARE_OPAL] > 0) unlockAchievement('rareOpal');
  if (state.drills.iron.has) unlockAchievement('ironDrill');
  if (state.drills.titanium.has) unlockAchievement('titaniumDrill');
  if (state.money >= 100000) unlockAchievement('money100k');
  if (state.upg.pick === 20 && state.upg.sword === 15 && state.upg.bag === 15 && state.upg.boots === 8 && state.upg.lamp === 15) unlockAchievement('allUpgrades');

  if (Object.keys(state.discoveredOres).length === ORES.length &&
      Object.keys(state.discoveredMobs).length === Object.keys(MONSTER_INFO).length) {
    unlockAchievement('explorer');
  }
}

function takeDamageSP(amount, reason) {
  if (amount <= 0 || state.isGodMode) return;
  playSound('hit');
  const def = getDefense();
  const actual = Math.max(1, amount - def);
  state.hp = Math.max(0, state.hp - actual);
  state.hurtFlash = 0.35;
  addFloatingText(player.tx, player.ty, `-${actual}`, '#ff4444');
  spawnParticles(player.tx, player.ty, '#ff0000', 6);
  if (state.hp <= 0) dieSP(reason);
  else showMsg(reason + (def > 0 ? ` (Броня: -${def})` : ''));
}

function dieSP(msg) {
  state.inv = {}; state.hp = state.maxHp; state.hurtFlash = 0.6;
  state.air = airMax();
  player.tx = Math.floor(WW / 2);
  player.ty = world.getSurfaceY(player.tx) - 1;
  player.px = player.tx; player.py = player.ty;
  player.actCd = 0.6; player.fall = 0; player.fallTimer = 0; player.fallVel = 0; player.digKey = null;
  player.trapped = false; player.suffocationTime = 0; player.damageTimer = 0; player.escClicks = 0;
  player.airDamageTimer = 0;
  state.monsters = []; state.floatingTexts = []; state.particles = []; state.autoTarget.active = false;
  showMsg(msg + ' Рюкзак потерян');
  addChatMessage('Система', msg + ' Рюкзак потерян', 'danger');
}

function updateAirSP(dt) {
  if (!state.airUnlocked) return;
  const maxAir = airMax();
  if (world.current === 'moon') {
    state.air = Math.max(0, state.air - dt);
    if (state.air <= 0) {
      player.airDamageTimer += dt;
      if (player.airDamageTimer >= 1) {
        takeDamageSP(5, '🫧 Нехватка воздуха!');
        player.airDamageTimer -= 1;
      }
    } else player.airDamageTimer = 0;
  } else {
    state.air = Math.min(maxAir, state.air + 10 * dt);
    player.airDamageTimer = 0;
  }
  if (state.air > maxAir) state.air = maxAir;
}

function findAdjacentAltar() {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const x = player.tx + dx, y = player.ty + dy;
      if (world.get(x, y) === ALTAR) return { x, y };
    }
  }
  return null;
}

function findAdjacentStaircase() {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const x = player.tx + dx, y = player.ty + dy;
      if (world.get(x, y) === STAIRCASE) return { x, y };
    }
  }
  return null;
}

function findDungeonForTile(x, y) {
  for (const d of world.dungeons) {
    if (x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h) return d;
  }
  return null;
}

function isDungeonCleared(d) {
  return !state.monsters.some(m => m.x >= d.x && m.x < d.x + d.w && m.y >= d.y && m.y < d.y + d.h);
}

export function tryUseAltar() {
  if (world.current !== 'earth') return false;
  const altar = findAdjacentAltar();
  if (!altar) return false;
  const dungeon = findDungeonForTile(altar.x, altar.y);
  if (!dungeon) return false;

  if (!isDungeonCleared(dungeon)) { showMsg('⚠️ Сначала убейте всех крабов в данже!'); return true; }

  const remaining = ARTIFACT_IDS.filter(a => !state.unlockedArtifacts.includes(a));
  if (remaining.length === 0) { showMsg('✨ Все артефакты уже собраны'); return true; }

  if (LAN()) { network.send({ type: 'altar_use', x: altar.x, y: altar.y }); return true; }

  const chosen = remaining[Math.floor(Math.random() * remaining.length)];
  state.unlockedArtifacts.push(chosen);
  world.set(altar.x, altar.y, DUNGEON_FLOOR);
  spawnParticles(altar.x, altar.y, '#ffd700', 20);
  addFloatingText(altar.x, altar.y, 'АРТЕФАКТ!', '#ffd23f');
  showMsg(`🏆 Получен артефакт: ${ITEMS[chosen].name}!`);
  addChatMessage('Система', `🏆 Получен артефакт: ${ITEMS[chosen].name}!`, 'system');
  return true;
}

export function tryUseTemple() {
  if (world.current !== 'moon') return false;
  const stairs = findAdjacentStaircase();
  if (!stairs) return false;

  if (!world.worlds.sky || !world.worlds.sky.generated) {
    world.generateSky();
  }

  world.switchTo('sky');
  player.tx = Math.floor(WW / 2);
  player.ty = world.getSurfaceY(player.tx) - 1;
  player.px = player.tx; player.py = player.ty;
  player.fall = 0; player.fallTimer = 0; player.fallVel = 0; player.digKey = null;
  state.autoTarget.active = false;

  showMsg('☁️ Вы попали в Небесное измерение!');
  addChatMessage('Система', '☁️ Вы попали в Небесное измерение!', 'rare');
  unlockAchievement('skywalker');
  return true;
}

export function launchRocket() {
  if (!state.rocketBuilt) { showMsg('🚀 Ракета ещё не собрана'); return false; }
  if (state.cutscene.active) return false;

  playSound('rocket');
  const targetDim = world.current === 'earth' ? 'moon' : 'earth';

  if (!world.worlds[targetDim] || !world.worlds[targetDim].generated || !world.worlds[targetDim].tiles.length) {
    if (targetDim === 'moon') world.generateMoon();
    else if (targetDim === 'earth' && !world.worlds.earth.tiles.length) world.generateEarth();
  }
  const target = world.worlds[targetDim];

  state.cutscene = {
    active: true,
    startTime: performance.now(),
    duration: 8000,
    destination: targetDim,
    from: world.current,
  };
  unlockAchievement('poyehali');
  showMsg('🚀 Запуск!');

  if (LAN()) {
    const payload = {
      type: 'launch_rocket',
      dim: targetDim,
      tiles: encodeWorldRLE(target.tiles),
      ww: target.ww,
      wh: target.wh,
      dungeons: target.dungeons || [],
      heights: target.heights || [],
    };
    network.send(payload);

    if (state._cutsceneWatchdog) clearTimeout(state._cutsceneWatchdog);
    state._cutsceneWatchdog = setTimeout(() => {
      if (state.cutscene.active && state.cutscene.destination === targetDim) {
        state.cutscene.active = false;
        showMsg('❌ Сервер не ответил на запрос полёта (см. логи сервера)');
      }
      state._cutsceneWatchdog = null;
    }, 10000);
    return true;
  }

  addChatMessage('Система', `🚀 Запуск! Курс: ${targetDim === 'moon' ? 'Луна' : 'Земля'}`, 'system');
  return true;
}

export function finalizeCutscene() {
  const cs = state.cutscene;
  if (!cs.active) return;
  setSavedMonsters(state.monsters);
  world.switchTo(cs.destination);
  state.monsters = getSavedMonsters();
  player.tx = Math.floor(WW / 2);
  player.ty = world.getSurfaceY(player.tx) - 1;
  player.px = player.tx; player.py = player.ty;
  player.fall = 0; player.fallTimer = 0; player.fallVel = 0; player.digKey = null;
  player.trapped = false; player.suffocationTime = 0; player.airDamageTimer = 0;
  state.autoTarget.active = false;
  for (const k in state.drills) { state.drills[k].pos = null; state.drills[k].running = false; }
  cs.active = false;

  if (cs.destination === 'moon') {
    const firstFlight = !state.airUnlocked;
    state.airUnlocked = true;
    state.air = airMax();
    showMsg('🌑 Вы на Луне! Новые руды внизу.');
    addChatMessage('Система', '🌑 Прибытие на Луну. Новые руды глубже.', 'rare');
    unlockAchievement('moonwalker');
    if (firstFlight) {
      setTimeout(() => {
        showMsg('🫧 Разблокирован кислород и его прокачка!');
        addChatMessage('Система', '🫧 Появился запас воздуха. Пополняйте его на Земле или крафтите баллоны из лунных ресурсов.', 'system');
      }, 2000);
    }
  } else {
    showMsg('🌍 Вы вернулись на Землю');
    addChatMessage('Система', '🌍 Прибытие на Землю.', 'system');
  }
}

function performDimSwitch(msg) {
  const dim = msg.dim;
  if (!dim || !msg.tiles || !msg.ww || !msg.wh) return;

  try {
    const newTiles = decodeWorldRLE(msg.tiles, msg.ww, msg.wh);
    const newShade = makeShade(msg.ww, msg.wh);

    world.worlds[dim] = {
      tiles: newTiles,
      shade: newShade,
      dungeons: msg.dungeons || [],
      rareOres: [],
      heights: msg.heights || [],
      temple: null,
      seed: msg.seed || 0,
      generated: true,
      monsters: msg.monsters || [],
      ww: msg.ww,
      wh: msg.wh,
    };

    world.current = dim;
    setWorldSize(msg.ww, msg.wh);
    world.tiles = newTiles;
    world.shade = newShade;
    world.dungeons = world.worlds[dim].dungeons;
    world.rareOres = world.worlds[dim].rareOres;
    world.heights = world.worlds[dim].heights;
    world.temple = world.worlds[dim].temple;
    state.monsters = world.worlds[dim].monsters.slice();
    setSavedMonsters(state.monsters);
    world.rebuildRareOres();

    player.tx = Math.floor(msg.ww / 2);
    player.ty = world.getSurfaceY(player.tx) - 1;
    player.px = player.tx; player.py = player.ty;
    player.fall = 0; player.fallVel = 0; player.fallTimer = 0; player.digKey = null;
    player.trapped = false; player.suffocationTime = 0; player.airDamageTimer = 0;
    state.autoTarget.active = false;
    for (const k in state.drills) { state.drills[k].pos = null; state.drills[k].running = false; }

    for (const k in otherPlayers) delete otherPlayers[k];

    if (msg.airUnlocked) state.airUnlocked = true;
    if (typeof msg.air === 'number') state.air = msg.air;

    state.cutscene.active = false;
    if (state._cutsceneWatchdog) { clearTimeout(state._cutsceneWatchdog); state._cutsceneWatchdog = null; }

    if (dim === 'moon') {
      addChatMessage('Система', '🌑 Прибытие на Луну.', 'rare');
      unlockAchievement('moonwalker');
    } else {
      addChatMessage('Система', '🌍 Прибытие на Землю.', 'system');
    }
  } catch (e) {
    showMsg('❌ Ошибка загрузки мира');
  }
}

export function applyServerDimSwitch(msg) { performDimSwitch(msg); }

export function applyServerCutsceneCancel(msg) {
  state.cutscene.active = false;
  if (state._cutsceneWatchdog) { clearTimeout(state._cutsceneWatchdog); state._cutsceneWatchdog = null; }
  if (msg.text) {
    showMsg(msg.text);
    addChatMessage('Система', msg.text, 'danger');
  }
}

export function applyServerFullState(msg) {
  const y = msg.you;
  player.tx = player.px = y.tx; player.ty = player.py = y.ty;
  state.hp = y.hp; state.maxHp = y.maxHp; state.money = y.money;
  state.upg = y.upg; state.inv = y.inv; state.equipment = y.equipment;
  state.unlockedArtifacts = y.unlockedArtifacts;
  state.crafting = y.crafting;
  state.drills = y.drills;
  state.achievements = y.achievements;
  state.discoveredOres = y.discoveredOres;
  state.discoveredMobs = y.discoveredMobs;
  state.isGodMode = y.isGodMode;
  if (typeof y.air === 'number') state.air = y.air;
  if (typeof y.airUnlocked === 'boolean') state.airUnlocked = y.airUnlocked;
  if (!state.upg.air) state.upg.air = 1;
  if (y.rocketParts) state.rocketParts = { ...y.rocketParts };
  if (typeof y.rocketBuilt === 'boolean') state.rocketBuilt = y.rocketBuilt;
  if (typeof y.timeOfDay === 'number') state.timeOfDay = y.timeOfDay;

  for (const k of ['iron', 'neorite', 'titanium', 'magma']) {
    if (!state.drills[k]) state.drills[k] = initDrill();
    else {
      const d = state.drills[k];
      delete d.depthDrilled;
      delete d.exhausted;
      delete d.startY;
    }
  }

  if (msg.monsters) state.monsters = msg.monsters;
  if (msg.players) {
    for (const k in otherPlayers) delete otherPlayers[k];
    for (const p of msg.players) {
      if (p.id === network.getMyId()) continue;
      if (p.dim !== world.current) continue;
      otherPlayers[p.id] = { x: p.tx, y: p.ty, renderX: p.tx, renderY: p.ty, name: p.name };
    }
  }
}

export function applyServerStateUpdate(fields) {
  for (const k in fields) {
    if (k === 'rocketParts' && fields[k]) state.rocketParts = { ...fields[k] };
    else state[k] = fields[k];
  }
}
export function applyServerPlayerPos(tx, ty) { player.tx = tx; player.ty = ty; }
export function applyServerCorrection(tx, ty) { player.tx = player.px = tx; player.ty = player.py = ty; }

export function applyServerPlayersPos(list) {
  const myDim = world.current;
  const visible = new Set();
  for (const p of list) {
    if (p.id === network.getMyId()) continue;
    if (p.dim === myDim) {
      if (!otherPlayers[p.id]) {
        otherPlayers[p.id] = { x: p.tx, y: p.ty, renderX: p.tx, renderY: p.ty, name: p.name };
      } else {
        otherPlayers[p.id].x = p.tx;
        otherPlayers[p.id].y = p.ty;
        otherPlayers[p.id].name = p.name;
      }
      visible.add(p.id);
    }
  }
  for (const id in otherPlayers) {
    if (!visible.has(id)) delete otherPlayers[id];
  }
}

export function applyServerPlayerLeave(id) { delete otherPlayers[id]; }

export function applyServerMonstersUpdate(monsters, dim) {
  const d = dim || world.current;
  const w = world.worlds[d];
  if (w) w.monsters = monsters;
  
  if (d === world.current) {
    const oldMonsters = state.monsters;
    const newMonsters = [];
    
    for (const m of monsters) {
      const old = oldMonsters.find(o => o.id === m.id);
      if (old) {
        newMonsters.push({ ...m, renderX: old.renderX, renderY: old.renderY });
      } else {
        newMonsters.push({ ...m, renderX: m.x, renderY: m.y });
      }
    }
    
    state.monsters = newMonsters;
  }
}

export function applyServerHpHit(hp, maxHp, amount, reason) {
  state.hp = hp; state.maxHp = maxHp;
  state.hurtFlash = 0.35;
  spawnParticles(player.tx, player.ty, '#ff0000', 6);
  if (amount) addFloatingText(player.tx, player.ty, `-${amount}`, '#ff4444');
  if (reason) showMsg(reason);
}
export function applyServerDigProgress(x, y, progress, done) {
  if (done) { player.digKey = null; player.digProg = 0; }
  else {
    if (player.digKey !== `${x},${y}`) player.digKey = `${x},${y}`;
    player.digProg = progress;
  }
}

export function applyServerBlockDestroyed(x, y, dim) {
  const d = dim || world.current;
  const w = world.worlds[d];
  if (!w || !w.tiles) return;
  if (x >= 0 && y >= 0 && x < w.ww && y < w.wh && w.tiles[y]) {
    w.tiles[y][x] = EMPTY;
  }
  playSound('ore');
}

export function applyServerWorldData(msg) {
  if (!msg.ww || !msg.wh || !msg.tiles) return;
  const dim = msg.dim || 'earth';
  const newTiles = decodeWorldRLE(msg.tiles, msg.ww, msg.wh);
  const newShade = makeShade(msg.ww, msg.wh);
  world.worlds[dim] = {
    tiles: newTiles,
    shade: newShade,
    dungeons: msg.dungeons || [],
    rareOres: [],
    heights: msg.heights || [],
    temple: null,
    seed: msg.seed || 0,
    generated: true,
    monsters: msg.monsters || [],
    ww: msg.ww,
    wh: msg.wh,
  };
  world.current = dim;
  setWorldSize(msg.ww, msg.wh);
  world.tiles = newTiles;
  world.shade = newShade;
  world.dungeons = world.worlds[dim].dungeons;
  world.rareOres = world.worlds[dim].rareOres;
  world.heights = world.worlds[dim].heights;
  world.temple = world.worlds[dim].temple;
  state.monsters = (world.worlds[dim].monsters || []).map(m => ({ ...m, renderX: m.x, renderY: m.y }));
  setSavedMonsters(state.monsters);
  world.rebuildRareOres();
  if (msg.seed != null) setWorldSeed(msg.seed);
  setTimeout(() => {
    const altars = world.dungeons.filter(d => d.hasAltar);
    altars.forEach(d => {
      showMsg(`🏛️ Алтарь в данже! Вход: X: ${d.entrance.x}, Y: ${d.entrance.y}`);
      addChatMessage('Система', `🏛️ Алтарь в данже! Вход: X: ${d.entrance.x}, Y: ${d.entrance.y}`, 'system');
    });
  }, 1500);
  showMsg('🌐 Мир синхронизирован');
}

export function applyServerAltarUsed(x, y, artifact) {
  world.set(x, y, DUNGEON_FLOOR);
  spawnParticles(x, y, '#ffd700', 20);
  if (!state.unlockedArtifacts.includes(artifact)) state.unlockedArtifacts.push(artifact);
  showMsg(`🏆 Получен артефакт: ${ITEMS[artifact].name}!`);
  addChatMessage('Система', `🏆 Получен артефакт: ${ITEMS[artifact].name}!`, 'system');
}

export function newMine() {
  if (LAN()) { network.send({ type: 'request_new_mine' }); return; }
  if (state.cutscene.active) return;
  if (network.isHost()) {
    const newSeed = Math.floor(Math.random() * 1000000);
    setWorldSeed(newSeed);
  }
  regenerateWorldLocal();
  showMsg(world.current === 'moon' ? 'Новая лунная шахта!' : 'Новая шахта!');
}

function spawnCrabForRoom(room, baseY) {
  let crabTypes = [IRON, GOLD, DIAMOND, COAL];
  if (baseY - SURFACE >= 1000) crabTypes = [ADAMANTITE, SULFUR, OBSIDIAN, MAGMA_CRYSTAL];
  else if (baseY - SURFACE >= 500) crabTypes = [TITANIUM, RARE_OPAL, DIAMOND, GOLD];
  const count = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const cx = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
    const cy = room.y + room.h - 1;
    const type = crabTypes[Math.floor(Math.random() * crabTypes.length)];
    const hp = MONSTER_INFO[type]?.hp || 20;
    state.monsters.push({ x: cx, y: cy, type, hp, maxHp: hp, cd: 0, moveCd: 0, dir: 1 });
  }
}

function regenerateWorldLocal() {
  if (world.current === 'earth') world.generateEarth();
  else if (world.current === 'moon') world.generateMoon();
  else world.generateSky();
  
  world.switchTo(world.current);

  player.tx = Math.floor(WW / 2);
  player.ty = world.getSurfaceY(player.tx) - 1;
  player.px = player.tx; player.py = player.ty;
  player.actCd = 0; player.fall = 0; player.fallTimer = 0; player.fallVel = 0; player.digKey = null;
  player.trapped = false; player.suffocationTime = 0; player.damageTimer = 0; player.escClicks = 0;
  player.airDamageTimer = 0;
  state.particles.length = 0; state.floatingTexts.length = 0; state.autoTarget.active = false;
  state.monsters = [];

  if (world.current === 'earth') {
    for (const d of world.dungeons) {
      const rooms = (d.rooms && d.rooms.length > 0) ? d.rooms : [{ x: d.x, y: d.y, w: d.w, h: d.h }];
      for (const r of rooms) spawnCrabForRoom(r, d.y);
    }
  }
  for (const k in state.drills) { state.drills[k].pos = null; state.drills[k].running = false; }

  setTimeout(() => {
    const altars = world.dungeons.filter(d => d.hasAltar);
    altars.forEach(d => {
      showMsg(`🏛️ Алтарь в данже! Вход: X: ${d.entrance.x}, Y: ${d.entrance.y}`);
      addChatMessage('Система', `🏛️ Алтарь в данже! Вход: X: ${d.entrance.x}, Y: ${d.entrance.y}`, 'system');
    });
    if (world.current === 'moon' && world.temple) {
      showMsg(`🪜 Лестница храма! X: ${world.temple.x}, Y: ${world.temple.y}`);
      addChatMessage('Система', `🪜 На самой высокой горе появилась лестница храма! X: ${world.temple.x}, Y: ${world.temple.y}`, 'rare');
    }
  }, 1000);
}

export function fullReset() {
  if (LAN()) { showMsg('Полный сброс доступен только в одиночной игре'); return; }
  state.money = 0; state.inv = {}; state.unlockedArtifacts = [];
  state.discoveredOres = {}; state.discoveredMobs = {};
  state.equipment = { head: null, chest: null, legs: null, feet: null, artifacts: [] };
  state.upg = { pick: 1, sword: 1, bag: 1, boots: 1, lamp: 1, air: 1 };
  state.air = AIR_BASE;
  state.airUnlocked = false;
  state.cheatSpeed = 1; state.achievements = {};
  state.drills = { iron: initDrill(), neorite: initDrill(), titanium: initDrill(), magma: initDrill() };
  state.crafting = { hasConnector: false };
  state.isGodMode = false;
  state.rocketBuilt = false;
  state.rocketParts = { hull: false, engine: false, guidance: false };
  state.cutscene = { active: false, startTime: 0, duration: 8000, destination: 'moon', from: 'earth' };
  world.current = 'earth';
  regenerateWorldLocal(); showMsg('Игра сброшена');
}

export function zoomBy(dir) { state.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, state.zoom + dir * ZOOM_STEP)); }

export function sellAll() {
  if (LAN()) { network.send({ type: 'sell_all' }); return; }
  if (!atSurface()) { showMsg('Вернись на поверхность!'); return; }
  let total = 0, any = false;
  for (const t of ORES) {
    if (state.inv[t] > 0) { total += state.inv[t] * INFO[t].value; delete state.inv[t]; any = true; state.discoveredOres[t] = true; }
  }
  if (!any) { showMsg('Рюкзак пуст'); return; }
  state.money += total; showMsg(`Продано на ${total} Бун`);
  addChatMessage('Система', `💰 Продано на ${total} Бун`, 'system');
}

export function sellOre(type, amount) {
  if (LAN()) { network.send({ type: 'sell_ore', t: type, amount }); return; }
  if (!atSurface()) { showMsg('Вернись на поверхность!'); return; }
  const count = state.inv[type] || 0;
  if (count <= 0) return;
  const toSell = amount === 'all' ? count : Math.min(count, amount);
  if (toSell <= 0) return;
  const total = toSell * INFO[type].value;
  state.money += total; state.inv[type] -= toSell;
  if (state.inv[type] <= 0) delete state.inv[type];
  state.discoveredOres[type] = true;
  showMsg(`Продано ${INFO[type].name} (${toSell}) за ${total} Бун`);
  addChatMessage('Система', `💰 ${INFO[type].name} ×${toSell} → ${total} Бун`, 'system');
}

export function dropOre(type, amount) {
  if (LAN()) { network.send({ type: 'drop_ore', t: type, amount }); return; }
  const count = state.inv[type] || 0;
  if (count <= 0) return;
  const toDrop = amount === 'all' ? count : Math.min(count, amount);
  if (toDrop <= 0) return;
  state.inv[type] -= toDrop;
  if (state.inv[type] <= 0) delete state.inv[type];
  showMsg(`Выброшено ${INFO[type].name || ITEMS[type].name} (${toDrop})`);
}

export function buy(def) {
  if (def.unlockCondition === 'moon' && !state.airUnlocked) { showMsg('🫧 Сначала слетайте на Луну'); return; }
  if (LAN()) { network.send({ type: 'buy_upgrade', id: def.id }); return; }
  if (!atSurface()) { showMsg('Вернись на поверхность!'); return; }
  if (state.upg[def.id] >= def.max) { showMsg('Максимальный уровень'); return; }
  const level = state.upg[def.id];
  const cost = costOf(def);
  if (state.money < cost) { showMsg('Не хватает Бун'); return; }
  let oreType = null, oreAmount = 0;
  if (def.oreCost && level >= 3) {
    const req = def.oreCost[level];
    if (req) {
      oreType = Object.keys(req)[0]; oreAmount = req[oreType];
      if ((state.inv[oreType] || 0) < oreAmount) { showMsg(`Не хватает: ${INFO[oreType].name}`); return; }
    }
  }
  state.money -= cost;
  if (oreType) state.inv[oreType] -= oreAmount;
  state.upg[def.id]++;
  if (def.id === 'air') state.air = Math.min(airMax(), state.air);
  playSound('craft');
  showMsg(`${def.name} улучшен!`);
}

export function equipItem(itemId) {
  if (LAN()) {
    if (ARMOR_DEFS[itemId]) network.send({ type: 'equip_armor', item: itemId });
    else if (ITEMS[itemId]?.isArtifact) network.send({ type: 'equip_artifact', art: itemId });
    return;
  }
  if (ARMOR_DEFS[itemId]) {
    const slot = ARMOR_DEFS[itemId].slot;
    if (state.equipment[slot]) unequipArmor(slot);
    state.equipment[slot] = itemId;
    if (state.inv[itemId]) state.inv[itemId]--;
    if (state.inv[itemId] <= 0) delete state.inv[itemId];
    showMsg(`Надето: ${ARMOR_DEFS[itemId].name}`);
  } else if (ITEMS[itemId]?.isArtifact) {
    if (state.equipment.artifacts.length >= 3) { showMsg('Максимум 3 артефакта!'); return; }
    state.equipment.artifacts.push(itemId);
    showMsg(`Активирован артефакт: ${ITEMS[itemId].name}`);
  }
}

export function unequipArmor(slot) {
  if (LAN()) { network.send({ type: 'unequip_armor', slot }); return; }
  const itemId = state.equipment[slot];
  if (!itemId) return;
  state.inv[itemId] = (state.inv[itemId] || 0) + 1;
  state.equipment[slot] = null;
  showMsg(`Снято: ${ARMOR_DEFS[itemId].name}`);
}

export function unequipArtifact(index) {
  if (LAN()) { network.send({ type: 'unequip_artifact', index }); return; }
  if (index < 0 || index >= state.equipment.artifacts.length) return;
  state.equipment.artifacts.splice(index, 1);
  showMsg('Артефакт деактивирован');
}

export function cheatMoney() { if (LAN()) return; state.money += 999999; showMsg('💰 ЧИТ: +999999'); }
export function cheatSpeed() { if (LAN()) return; state.cheatSpeed += 1; showMsg(`⚡ ЧИТ: ×${state.cheatSpeed}`); }
export function cheatResetSpeed() { if (LAN()) return; state.cheatSpeed = 1; showMsg('⏹️ Сброс'); }
export function cheatUnlock() {
  if (LAN()) return;
  state.upg = { pick: 20, sword: 15, bag: 15, boots: 8, lamp: 15, air: 15 };
  state.airUnlocked = true;
  state.air = airMax();
  showMsg('🔓 ЧИТ');
}
export function cheatClear() { if (LAN()) return; state.inv = {}; showMsg('💀 Очищен'); }
export function cheatGodMode() { if (LAN()) return; state.isGodMode = !state.isGodMode; showMsg(state.isGodMode ? '🛡️ ВКЛ' : '🛡️ ВЫКЛ'); }
export function cheatTeleport() {
  if (LAN()) return;
  let nearest = null, minDist = Infinity;
  for (const d of world.dungeons) {
    if (world.isDungeonLooted(d)) continue;
    const cx = d.x + d.w / 2, cy = d.y + d.h / 2;
    const dist = Math.hypot(player.tx - cx, player.ty - cy);
    if (dist < minDist) { minDist = dist; nearest = d; }
  }
  if (nearest) {
    const room = (nearest.rooms && nearest.rooms.length > 0) ? nearest.rooms[0] : nearest;
    player.tx = player.px = room.x + Math.floor(room.w / 2);
    player.ty = player.py = room.y + Math.floor(room.h / 2);
    showMsg('⚡ Телепортация');
  } else { showMsg('Все данжи разграблены!'); }
}

export function cheatRocket() {
  if (LAN()) { showMsg('Чит на ракету доступен только в одиночной игре'); return; }
  state.rocketParts = { hull: true, engine: true, guidance: true };
  state.rocketBuilt = true;
  showMsg('🚀 ЧИТ: Ракета собрана и готова к запуску!');
  addChatMessage('Система', '🚀 ЧИТ: Ракета готова. Нажмите «Лететь» в панели.', 'rare');
}

export function attackMonster(mx, my) {
  if (LAN()) {
    const m = state.monsters.find(mm => mm.x === mx && mm.y === my);
    if (m && m.id != null) network.send({ type: 'attack', id: m.id });
    return;
  }
  if (player.attackCd > 0) return;
  const m = state.monsters.find(m => m.x === mx && m.y === my);
  if (!m) return;
  const dist = Math.abs(player.tx - m.x) + Math.abs(player.ty - m.y);
  if (dist > 2) { showMsg('Слишком далеко!'); return; }
  if (!hasLineOfSight(player.tx, player.ty, m.x, m.y)) { showMsg('Стена мешает удару!'); return; }
  const dmg = 5 + (state.upg.sword - 1) * 5 + (hasArtifact('sword') ? 10 : 0);
  m.hp -= dmg;
  player.attackCd = 0.4;
  playSound('hit');
  spawnParticles(m.x, m.y, '#ff5500', 4);
  addFloatingText(m.x, m.y, `-${dmg}`, '#fff');
  if (m.hp <= 0) {
    playSound('explosion');
    state.monsters = state.monsters.filter(mon => mon !== m);
    state.discoveredMobs[m.type] = true;
    const lootCount = hasArtifact('clover') ? 4 : 2;
    if (bagUsed() + lootCount <= bagCap()) {
      if (INFO[m.type]) {
        state.inv[m.type] = (state.inv[m.type] || 0) + lootCount;
        showMsg(`Монстр побежден! +${lootCount} ${INFO[m.type].name}`);
      } else {
        state.money += (m.maxHp || 10) * 2;
        showMsg(`Монстр побежден! +${(m.maxHp || 10) * 2} Бун`);
      }
    } else { showMsg('Монстр побежден! Рюкзак полон.'); }
  } else { showMsg(`Удар! Осталось ${m.hp} HP`); }
}

export function placeTorch() {
  if (state.inv[TORCH] > 0) {
    if (world.get(player.tx, player.ty) === EMPTY) {
      if (LAN()) {
        network.send({ type: 'place_block', x: player.tx, y: player.ty, t: TORCH });
      } else {
        world.set(player.tx, player.ty, TORCH);
      }
      state.inv[TORCH]--;
      if (state.inv[TORCH] <= 0) delete state.inv[TORCH];
      showMsg('🔥 Факел установлен');
    } else {
      showMsg('Здесь нельзя поставить факел');
    }
  } else {
    showMsg('У вас нет факелов! (Крафт: Уголь + Железо)');
  }
}

export function craft(recipe) {
  const res = recipe.result;

  if (LAN()) {
    if (res.type === 'rocket_part') {
      if (state.rocketParts[res.key]) return false;
      for (const [type, need] of Object.entries(recipe.cost)) {
        if ((state.inv[Number(type)] || 0) < need) return false;
      }
      network.send({ type: 'craft_rocket_part', recipeId: recipe.id });
      return true;
    }
    if (res.type === 'air') {
      if (!state.airUnlocked) { showMsg('🫧 Сначала слетайте на Луну'); return false; }
      network.send({ type: 'craft_air', recipeId: recipe.id });
      return true;
    }
    showMsg('Крафт в LAN — TODO');
    return false;
  }

  if (recipe.requires && !state.crafting[recipe.requires]) return false;

  if (res.type === 'flag' && state.crafting[res.key]) return false;
  if (res.type === 'drill' && state.drills[res.key].has) return false;
  if (res.type === 'rocket_part' && state.rocketParts[res.key]) return false;
  if (res.type === 'rocket') return false;
  if (res.type === 'air' && !state.airUnlocked) { showMsg('🫧 Сначала слетайте на Луну'); return false; }

  for (const [type, need] of Object.entries(recipe.cost)) {
    if ((state.inv[Number(type)] || 0) < need) return false;
  }
  for (const [type, need] of Object.entries(recipe.cost)) state.inv[Number(type)] -= need;

  if (res.type === 'item') state.inv[res.key] = (state.inv[res.key] || 0) + res.count;
  else if (res.type === 'flag') state.crafting[res.key] = true;
  else if (res.type === 'drill') {
    const dr = state.drills[res.key];
    dr.has = true;
    dr.fuel = DRILLS[res.key].fuelDuration;
    dr.pos = null;
    dr.running = false;
    dr.progress = 0;
    dr.fallCd = 0;
    showMsg(`🛠️ ${DRILLS[res.key].name} готов к работе!`);
  }
  else if (res.type === 'armor') { state.inv[res.key] = (state.inv[res.key] || 0) + 1; }
  else if (res.type === 'air') {
    const before = state.air;
    state.air = Math.min(airMax(), state.air + res.amount);
    const gained = Math.round(state.air - before);
    showMsg(`🫧 +${gained} сек воздуха`);
    addChatMessage('Система', `🫧 Кислород пополнен (+${gained} сек)`, 'system');
  }
  else if (res.type === 'rocket_part') {
    state.rocketParts[res.key] = true;
    const partNames = { hull: 'Корпус', engine: 'Двигатель', guidance: 'Навигация' };
    addChatMessage('Система', `🚀 Собрана часть: ${partNames[res.key]}`, 'rare');
    if (state.rocketParts.hull && state.rocketParts.engine && state.rocketParts.guidance && !state.rocketBuilt) {
      state.rocketBuilt = true;
      showMsg('🚀 Ракета готова к запуску!');
      addChatMessage('Система', '🚀 РАКЕТА СОБРАНА! Готов к запуску.', 'rare');
    }
  }
  playSound('craft');
  return true;
}

export function toggleDrillPlace(key) {
  if (LAN()) { network.send({ type: 'drill_place', key }); return; }
  const d = state.drills[key]; if (!d.has) return;
  if (d.pos) {
    const dist = Math.max(Math.abs(player.tx - d.pos.x), Math.abs(player.ty - d.pos.y));
    if (dist > 5) { showMsg('Бур слишком далеко'); return; }
    d.pos = null; d.running = false; showMsg('Бур подобран');
  } else {
    d.pos = { x: player.tx, y: player.ty };
    showMsg('Бур установлен');
  }
}

export function toggleDrillRun(key) {
  if (LAN()) { network.send({ type: 'drill_toggle', key }); return; }
  const d = state.drills[key]; if (!d.has || !d.pos) return;
  const def = DRILLS[key];
  if (d.pos.y - world.getSurfaceY(d.pos.x) >= def.maxDepth) {
    showMsg(`⛔ Бур не работает на глубине больше ${def.maxDepth} м`);
    return;
  }
  d.running = !d.running;
  if (d.running && d.fuel <= 0) { d.running = false; showMsg('Нет топлива'); }
}

export function refuelDrill(key) {
  if (LAN()) { network.send({ type: 'drill_refuel', key }); return; }
  const d = state.drills[key]; if (!d.has) return;
  const def = DRILLS[key];
  if ((state.inv[def.fuelResource] || 0) < def.fuelCost) { showMsg('Нет топлива'); return; }
  state.inv[def.fuelResource] -= def.fuelCost;
  d.fuel += def.fuelDuration; showMsg('Заправлено');
}

export function escapeGravel() {
  if (LAN()) { network.send({ type: 'escape_gravel' }); return; }
  if (!player.trapped) return;
  player.escClicks++;
  const req = Math.max(1, Math.floor((player.ty - 400) / 100));
  if (player.escClicks >= req) {
    world.set(player.tx, player.ty, EMPTY);
    player.trapped = false; player.escClicks = 0; player.suffocationTime = 0; player.damageTimer = 0;
    showMsg('💨 Вы выбрались из гравия!');
  } else { showMsg(`Выбирайтесь! ${player.escClicks} / ${req}`); }
}

export function update(dt, manualDir, upHeld = false, inventoryOpen = false) {
  if (state.hurtFlash > 0) state.hurtFlash = Math.max(0, state.hurtFlash - dt);
  if (state.msgTime > 0) state.msgTime -= dt;
  if (player.attackCd > 0) player.attackCd -= dt;
  if (player.msgCd > 0) player.msgCd -= dt;

  // 5 минут день, 3 минуты ночь (всего 8 мин = 480 сек)
  if (!LAN()) {
    if (state.timeOfDay < 0.625) {
      state.timeOfDay += dt / 300; // 5 минут
    } else {
      state.timeOfDay += dt / 180; // 3 минуты
    }
    if (state.timeOfDay >= 1) state.timeOfDay -= 1;
  }

  for (const id in otherPlayers) {
    const p = otherPlayers[id];
    const k = Math.min(1, dt * 15);
    p.renderX += (p.x - p.renderX) * k;
    p.renderY += (p.y - p.renderY) * k;
  }

  for (const m of state.monsters) {
    if (m.renderX === undefined) { m.renderX = m.x; m.renderY = m.y; }
    const k = Math.min(1, dt * 15);
    m.renderX += (m.x - m.renderX) * k;
    m.renderY += (m.y - m.renderY) * k;
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i]; ft.life -= dt; ft.y -= dt * 1.5;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9.8 * dt; p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  const k = Math.min(1, dt * 18);
  player.px += (player.tx - player.px) * k;
  player.py += (player.ty - player.py) * k;

  if (state.cutscene.active) {
    const elapsed = performance.now() - state.cutscene.startTime;
    if (elapsed >= state.cutscene.duration) {
      if (!LAN()) finalizeCutscene();
    }
    return;
  }

  if (LAN()) { updateLanClient(dt, manualDir); return; }

  updateAirSP(dt);

  if (manualDir) state.autoTarget.active = false;
  if (inventoryOpen) return;

  checkAchievements();

  if (atSurface() && state.hp < state.maxHp) state.hp = Math.min(state.maxHp, state.hp + 8 * dt);
  else if (hasArtifact('crystal') && state.hp < state.maxHp) state.hp = Math.min(state.maxHp, state.hp + 1 * dt);

  if (world.current === 'earth') updateGravelSP();
  updateDrillsSP(dt);
  if (world.current === 'earth') updateMonstersSP(dt);

  if (world.current === 'earth' && world.get(player.tx, player.ty) === GRAVEL) {
    player.trapped = true;
    player.suffocationTime += dt;
    if (player.suffocationTime > 2) {
      player.damageTimer += dt;
      if (player.damageTimer >= 1) { takeDamageSP(5, '💨 Удушье!'); player.damageTimer -= 1; }
    }
    if (player.actCd > 0) { player.actCd -= dt; if (player.actCd < 0) player.actCd = 0; }
    return;
  } else {
    if (player.trapped) { player.trapped = false; player.escClicks = 0; }
    player.suffocationTime = 0; player.damageTimer = 0;
  }

  const magmaTile = world.get(player.tx, player.ty);
  const magmaBelow = world.get(player.tx, player.ty + 1);
  if (world.current === 'earth' && (magmaTile === MAGMA_LIQUID || magmaBelow === MAGMA_LIQUID) && !hasArtifact('magma_boots')) {
    player.magmaTimer += dt;
    if (player.magmaTimer >= 0.5) { takeDamageSP(7, '🔥 Магма!'); player.magmaTimer -= 0.5; }
  } else player.magmaTimer = 0;

  if (state.inv[COMPASS] > 0 && world.current === 'earth') {
    for (const d of world.dungeons) {
      if (player.tx >= d.x && player.tx < d.x + d.w && player.ty >= d.y && player.ty < d.y + d.h) {
        delete state.inv[COMPASS];
        showMsg('🧭 Вы вошли в данж. Компас исчез.');
        break;
      }
    }
  }

  const isSolid = (x, y) => { const t = world.get(x, y); return t !== EMPTY && t !== POT && t !== CHEST && t !== MAGMA_LIQUID && t !== TORCH; };
  const hasWall = isSolid(player.tx - 1, player.ty) || isSolid(player.tx + 1, player.ty) || isSolid(player.tx, player.ty - 1);
  const canClimb = upHeld && hasWall;
  const isFalling = world.isAir(player.tx, player.ty + 1) || world.get(player.tx, player.ty + 1) === TORCH;

  if (isFalling && !canClimb) {
    player.fallVel = Math.min(25, player.fallVel + 40 * dt); player.fallTimer += dt;
    if (player.fallTimer >= 1.0 / player.fallVel) { player.ty += 1; player.fallTimer = 0; player.fall += 1; }
  } else {
    player.fallVel = 0; player.fallTimer = 0;
    if (player.fall > 0) {
      if (world.current === 'earth' && player.fall > 4 && !hasArtifact('sandals')) {
        const dmg = (player.fall - 4) * 5;
        takeDamageSP(dmg, '💥 Ушиб!');
      }
      player.fall = 0;
    }
  }

  if (player.actCd > 0) { player.actCd -= dt; if (player.actCd < 0) player.actCd = 0; return; }

  const at = state.autoTarget;
  if (at.active && at.isMonster) {
    const m = state.monsters.find(m => m.x === at.x && m.y === at.y);
    if (!m) at.active = false;
    else {
      const dist = Math.abs(player.tx - m.x) + Math.abs(player.ty - m.y);
      if (dist <= 1.5 && hasLineOfSight(player.tx, player.ty, m.x, m.y)) { attackMonster(m.x, m.y); return; }
    }
  }

  const dir = manualDir || autoDirSP();
  if (!dir) { player.digKey = null; return; }

  player.facingX = dir.x; player.facingY = dir.y;
  const isWalkable = (t) => t === EMPTY || t === DUNGEON_FLOOR || t === MAGMA_LIQUID || t === TORCH;

  if (dir.x !== 0) {
    const targetTile = world.get(player.tx + dir.x, player.ty);
    const aboveTarget = world.get(player.tx + dir.x, player.ty - 1);
    const abovePlayer = world.get(player.tx, player.ty - 1);

    if (!isWalkable(targetTile) && isWalkable(aboveTarget) && isWalkable(abovePlayer)) {
      player.tx += dir.x;
      player.ty -= 1;
      player.actCd = moveTime();
      player.fall = 0;
      return;
    }
  }

  let moved = false;

  if (dir.x !== 0 && dir.y !== 0) {
    const typeX = world.get(player.tx + dir.x, player.ty);
    const typeY = world.get(player.tx, player.ty + dir.y);
    const typeXY = world.get(player.tx + dir.x, player.ty + dir.y);

    if (isWalkable(typeX) && isWalkable(typeY) && isWalkable(typeXY)) {
      if (!(dir.y === 1 && typeY === EMPTY)) {
        player.tx += dir.x; player.ty += dir.y; player.actCd = moveTime(); player.fall = 0; return;
      }
    }
    
    if (isWalkable(typeX)) {
      player.tx += dir.x; player.actCd = moveTime(); player.fall = 0; return;
    }
    
    if (isWalkable(typeY)) {
      if (!(dir.y === 1 && typeY === EMPTY)) {
        if (dir.y === -1 && !hasWall) return;
        player.ty += dir.y; player.actCd = moveTime(); player.fall = 0; return;
      }
    }
  } else if (dir.x !== 0) {
    const typeX = world.get(player.tx + dir.x, player.ty);
    if (isWalkable(typeX)) { player.tx += dir.x; player.actCd = moveTime(); player.fall = 0; return; }
  } else if (dir.y !== 0) {
    const typeY = world.get(player.tx, player.ty + dir.y);
    if (isWalkable(typeY)) { 
      if (!(dir.y === 1 && typeY === EMPTY)) {
        if (dir.y === -1 && !hasWall) return;
        player.ty += dir.y; player.actCd = moveTime(); player.fall = 0; return; 
      }
    }
  }

  let digTarget = null;
  if (dir.x !== 0) {
    const tx = player.tx + dir.x, ty = player.ty, t = world.get(tx, ty);
    if (INFO[t] && INFO[t].hard !== Infinity && t !== POT && t !== CHEST && t !== STAIRCASE) digTarget = { x: tx, y: ty, type: t };
  }
  if (!digTarget && dir.y !== 0) {
    const tx = player.tx, ty = player.ty + dir.y, t = world.get(tx, ty);
    if (INFO[t] && INFO[t].hard !== Infinity && t !== POT && t !== CHEST && t !== STAIRCASE) digTarget = { x: tx, y: ty, type: t };
  }

  if (digTarget) {
    const dx = digTarget.x, dy = digTarget.y, dType = digTarget.type;
    const reqLevel = INFO[dType]?.minPick || 1;
    if (state.upg.pick < reqLevel) {
      player.digKey = null; player.digProg = 0;
      if (player.msgCd <= 0) {
        const oreInfo = INFO[dType];
        if (oreInfo?.rare && oreInfo.name) showMsg(`💎 ${oreInfo.name}: нужна кирка ${reqLevel} ур.!`);
        else showMsg(`Нужна кирка ${reqLevel} ур.!`);
        player.msgCd = 2.0;
      }
      state.autoTarget.active = false;
      return;
    }
    if (player.digKey !== `${dx},${dy}`) { player.digKey = `${dx},${dy}`; player.digProg = 0; }
    player.digProg += dt;
    playSound('dig');
    
    if (player.digProg >= (INFO[dType].hard * getBaseMiningSpeed()) / pickSpeed()) {
      if (world.get(dx, dy) === dType) {
        world.set(dx, dy, EMPTY);
        playSound('ore');
        if (ORES.includes(dType)) {
          if (bagUsed() < bagCap()) {
            state.inv[dType] = (state.inv[dType] || 0) + 1;
            if (INFO[dType].rare) {
              showMsg(`💎 ${INFO[dType].name}! +${INFO[dType].value} Бун`);
              addFloatingText(dx, dy, INFO[dType].name, INFO[dType].ore);
            }
          } else showMsg('Рюкзак полный');
        }
        spawnParticles(dx, dy, INFO[dType]?.ore || '#fff', 8);
        player.digKey = null; player.tx = dx; player.ty = dy; player.actCd = moveTime(); player.fall = 0;
      } else { player.digKey = null; player.digProg = 0; }
    }
  } else player.digKey = null;
}

function updateLanClient(dt, manualDir) {
  if (state.autoTarget.active) state.autoTarget.active = false;

  const isSolid = (x, y) => { const t = world.get(x, y); return t !== EMPTY && t !== POT && t !== CHEST && t !== MAGMA_LIQUID && t !== TORCH; };
  const hasWall = isSolid(player.tx - 1, player.ty) || isSolid(player.tx + 1, player.ty) || isSolid(player.tx, player.ty - 1);

  if (manualDir) {
    const isWalkable = (t) => t === EMPTY || t === DUNGEON_FLOOR || t === MAGMA_LIQUID || t === TORCH;
    let moved = false;

    if (manualDir.x !== 0) {
      const targetTile = world.get(player.tx + manualDir.x, player.ty);
      const aboveTarget = world.get(player.tx + manualDir.x, player.ty - 1);
      const abovePlayer = world.get(player.tx, player.ty - 1);

      if (!isWalkable(targetTile) && isWalkable(aboveTarget) && isWalkable(abovePlayer)) {
        player.tx += manualDir.x;
        player.ty -= 1;
        player.facingX = manualDir.x; player.facingY = 0;
        network.sendPlayerPos(player.tx, player.ty);
        if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
        moved = true;
      }
    }

    if (!moved && manualDir.x !== 0 && manualDir.y !== 0) {
      const typeX = world.get(player.tx + manualDir.x, player.ty);
      const typeY = world.get(player.tx, player.ty + manualDir.y);
      const typeXY = world.get(player.tx + manualDir.x, player.ty + manualDir.y);

      if (isWalkable(typeX) && isWalkable(typeY) && isWalkable(typeXY)) {
        if (!(manualDir.y === 1 && typeY === EMPTY)) {
          player.tx += manualDir.x; player.ty += manualDir.y;
          player.facingX = manualDir.x; player.facingY = manualDir.y;
          network.sendPlayerPos(player.tx, player.ty);
          if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
          moved = true;
        }
      }
      
      if (!moved && isWalkable(typeX)) {
        player.tx += manualDir.x;
        player.facingX = manualDir.x; player.facingY = manualDir.y;
        network.sendPlayerPos(player.tx, player.ty);
        if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
        moved = true;
      }
      
      if (!moved && isWalkable(typeY)) {
        if (!(manualDir.y === 1 && typeY === EMPTY)) {
          if (manualDir.y === -1 && !hasWall) {
            if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
            moved = true;
          } else {
            player.ty += manualDir.y;
            player.facingX = manualDir.x; player.facingY = manualDir.y;
            network.sendPlayerPos(player.tx, player.ty);
            if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
            moved = true;
          }
        } else {
          if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
          moved = true;
        }
      }
    } else if (!moved && manualDir.x !== 0) {
      const typeX = world.get(player.tx + manualDir.x, player.ty);
      if (isWalkable(typeX)) {
        player.tx += manualDir.x;
        player.facingX = manualDir.x; player.facingY = manualDir.y;
        network.sendPlayerPos(player.tx, player.ty);
        if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
        moved = true;
      }
    } else if (!moved && manualDir.y !== 0) {
      const typeY = world.get(player.tx, player.ty + manualDir.y);
      if (isWalkable(typeY)) {
        if (!(manualDir.y === 1 && typeY === EMPTY)) {
          if (manualDir.y === -1 && !hasWall) {
            if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
            moved = true;
          } else {
            player.ty += manualDir.y;
            player.facingX = manualDir.x; player.facingY = manualDir.y;
            network.sendPlayerPos(player.tx, player.ty);
            if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
            moved = true;
          }
        } else {
          if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; }
          moved = true;
        }
      }
    }

    if (!moved) {
      const nx = player.tx + manualDir.x;
      const ny = player.ty + manualDir.y;
      const targetKey = `${nx},${ny}`;
      if (player.digKey !== targetKey) {
        player.digKey = targetKey;
        player.digProg = 0;
        network.send({ type: 'dig_start', x: nx, y: ny });
      }
      player.facingX = manualDir.x; player.facingY = manualDir.y;
      playSound('dig');
    }
  } else {
    if (player.digKey) { network.send({ type: 'dig_stop' }); player.digKey = null; player.digProg = 0; }
  }
}

function updateGravelSP() {
  const moved = new Set();
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
    const x = Math.floor(player.tx) + dx; const y = Math.floor(player.ty) + dy;
    if (x >= 0 && x < WW && y >= 0 && y < WH - 1) {
      if (moved.has(`${x},${y}`)) continue;
      if (world.get(x, y) === GRAVEL && world.isAir(x, y + 1)) {
        world.set(x, y + 1, GRAVEL); world.set(x, y, EMPTY); moved.add(`${x},${y+1}`);
      }
    }
  }
}

function updateDrillsSP(dt) {
  for (const key in state.drills) {
    const d = state.drills[key];
    if (!d.has || !d.pos || !d.running || d.fuel <= 0) continue;

    const localSurface = world.getSurfaceY(d.pos.x);
    if (d.pos.y - localSurface >= DRILLS[key].maxDepth) {
      d.running = false;
      showMsg(`⛔ Бур достиг макс. глубины (${DRILLS[key].maxDepth} м). Постройте лучший бур.`);
      continue;
    }

    if (world.isAir(d.pos.x, d.pos.y + 1) || world.get(d.pos.x, d.pos.y + 1) === TORCH) {
      d.fallCd = (d.fallCd || 0) + dt;
      if (d.fallCd >= 0.1) { d.pos.y++; d.fallCd = 0; }
      d.progress = 0;
      continue;
    } else d.fallCd = 0;

    d.progress += dt / (1 / DRILLS[key].speedBlocks);
    d.fuel = Math.max(0, d.fuel - dt);
    if (d.progress >= 1) {
      const ty = d.pos.y + 1, type = world.get(d.pos.x, ty);
      
      const reqPick = INFO[type]?.minPick || 1;
      if (reqPick > DRILLS[key].maxPick) {
        d.running = false;
        showMsg(`⛔ Бур не может копать ${INFO[type].name} (нужен бур получше)`);
        continue;
      }

      if (INFO[type] && INFO[type].hard !== Infinity) {
        world.set(d.pos.x, ty, EMPTY);
        if (ORES.includes(type) && bagUsed() < bagCap()) {
          state.inv[type] = (state.inv[type] || 0) + 1;
          if (INFO[type].rare) showMsg(`💎 Бур нашёл: ${INFO[type].name}!`);
        }
        spawnParticles(d.pos.x, ty, INFO[type]?.ore || '#fff', 4);
        d.pos.y = ty; d.progress = 0;
      } else d.running = false;
    }
  }
}

function updateMonstersSP(dt) {
  state.monsterSpawnTimer += dt;
  if (state.monsterSpawnTimer > 3) {
    state.monsterSpawnTimer = 0;
    trySpawnMonster();
  }

  for (const m of state.monsters) {
    if (m.cd > 0) m.cd -= dt;
    if (m.digCd > 0) m.digCd -= dt;

    const isWorm = m.type === 1000 || m.type === 1001 || m.type === 1002;
    const isBat = m.type === 1004;
    const isSlime = m.type === 1003;

    if (!isWorm && !isBat && world.isAir(m.x, m.y + 1)) { m.y++; continue; }

    const dist = Math.abs(player.tx - m.x) + Math.abs(player.ty - m.y);
    m.moveCd = (m.moveCd || 0) - dt;
    
    if (m.moveCd <= 0) {
      let targetX = m.x, targetY = m.y;
      
      if (isBat) {
        // Мышь летит прямо
        if (Math.random() < 0.8) targetX = m.x + Math.sign(player.tx - m.x);
        if (Math.random() < 0.8) targetY = m.y + Math.sign(player.ty - m.y);
        m.x = targetX; m.y = targetY;
      } else if (isWorm) {
        // Червь копает
        const dx = Math.sign(player.tx - m.x);
        const dy = Math.sign(player.ty - m.y);
        const nx = m.x + dx, ny = m.y + dy;
        const tile = world.get(nx, ny);
        if (tile === EMPTY || tile === DUNGEON_FLOOR || tile === MAGMA_LIQUID || tile === TORCH) {
          m.x = nx; m.y = ny;
        } else if (INFO[tile]?.hard !== Infinity) {
          if (m.digCd <= 0) {
            world.set(nx, ny, EMPTY);
            m.digCd = 1.5; // 1.5 сек на блок
          }
        }
      } else {
        // Слизень / Краб
        const dx = Math.sign(player.tx - m.x);
        if (dx !== 0) {
          const nextTile = world.get(m.x + dx, m.y);
          if (nextTile === EMPTY || nextTile === DUNGEON_FLOOR || nextTile === MAGMA_LIQUID || nextTile === TORCH) {
            targetX = m.x + dx;
          } else if (world.isAir(m.x + dx, m.y - 1) && world.isAir(m.x, m.y - 1)) {
            // Прыжок на 1 блок
            targetX = m.x + dx;
            targetY = m.y - 1;
          }
        }
        
        const occupied = state.monsters.some(o => o !== m && o.x === targetX && o.y === targetY);
        if (!occupied && (targetX !== m.x || targetY !== m.y)) { m.x = targetX; m.y = targetY; }
      }
      
      m.moveCd = dist < 25 ? 0.15 : (0.6 + Math.random() * 0.6);
    }

    if (dist <= 1 && m.cd <= 0) {
      const dmg = MONSTER_INFO[m.type]?.dmg || 5;
      takeDamageSP(dmg, `👹 ${MONSTER_INFO[m.type].name} атакует!`);
      m.cd = 1.5;
      const kx = Math.sign(player.tx - m.x), ky = Math.sign(player.ty - m.y);
      if (world.isAir(player.tx + kx, player.ty + ky)) { player.tx += kx; player.ty += ky; }
    }
  }
}

function autoDirSP() {
  const at = state.autoTarget;
  if (!at.active) return null;
  if (at.isMonster) {
    const dx = at.x - player.tx, dy = at.y - player.ty;
    const dist = Math.abs(dx) + Math.abs(dy);
    if (dist <= 1) return null;
    const sx = Math.sign(dx), sy = Math.sign(dy);
    const preferX = Math.abs(dx) >= Math.abs(dy);
    const order = preferX ? [[sx, 0], [0, sy]] : [[0, sy], [sx, 0]];
    for (const [mx, my] of order) {
      if (mx === 0 && my === 0) continue;
      if (player.tx + mx === at.x && player.ty + my === at.y) continue;
      const t = world.get(player.tx + mx, player.ty + my);
      if (t !== BEDROCK && t !== DUNGEON_WALL) return { x: mx, y: my };
    }
    return null;
  }
  if (player.tx === at.x && player.ty === at.y) { at.active = false; return null; }
  const dx = at.x - player.tx, dy = at.y - player.ty;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const preferX = Math.abs(dx) >= Math.abs(dy);
  const order = preferX ? [[sx, 0], [0, sy]] : [[0, sy], [sx, 0]];
  for (const [mx, my] of order) {
    if (mx === 0 && my === 0) continue;
    const t = world.get(player.tx + mx, player.ty + my);
    if (t !== BEDROCK && t !== DUNGEON_WALL) return { x: mx, y: my };
  }
  return null;
}