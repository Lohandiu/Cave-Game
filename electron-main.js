// electron-main.js — ПОЛНАЯ ЗАМЕНА
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
const WebSocket = require('ws');
const C = require('./server-config.cjs');

const AIR_BASE = 20;
const AIR_PER_LEVEL = 10;
const AIR_MAX_LEVEL = 15;
const AIR_RECIPES = {
  oxygen_refill: { cost: { 44: 3, 40: 1 }, amount: 30 },
};

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 900, minHeight: 600,
    backgroundColor: '#0b0b10', title: 'Глубина',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false,
    },
  });
  win.loadFile('index.html');
  win.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12' && input.type === 'keyDown') win.webContents.toggleDevTools();
    if (input.key === 'F11' && input.type === 'keyDown') win.setFullScreen(!win.isFullScreen());
  });
  win.on('closed', () => { win = null; });
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Игра', submenu: [
      { label: 'Перезагрузить', accelerator: 'Ctrl+R', click: () => win && win.reload() },
      { label: 'Полный экран', accelerator: 'F11', click: () => win && win.setFullScreen(!win.isFullScreen()) },
      { type: 'separator' },
      { role: 'quit', label: 'Выход' },
    ]},
    { label: 'Вид', submenu: [
      { role: 'toggleDevTools', label: 'Инструменты разработчика' },
      { type: 'separator' },
      { role: 'resetZoom', label: 'Сброс масштаба' },
      { role: 'zoomIn', label: 'Увеличить' },
      { role: 'zoomOut', label: 'Уменьшить' },
    ]},
  ]));
}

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

const S = {
  worlds: {
    earth: { tiles: [], ww: 0, wh: 0, dungeons: [], monsters: [], heights: [], emptyTime: 0 },
    moon:  { tiles: [], ww: 0, wh: 0, dungeons: [], monsters: [], heights: [], emptyTime: 0 },
    sky:   { tiles: [], ww: 0, wh: 0, dungeons: [], monsters: [], heights: [], emptyTime: 0 },
  },
  nextMonsterId: 1,
  players: new Map(),
  tickTimer: null,
  lastTickAt: 0,
  timeOfDay: 0.25,
  monsterSpawnTimer: 0,
};

function worldReady(dim) {
  const w = S.worlds[dim];
  return w && w.tiles && w.tiles.length > 0;
}

function getTile(x, y, dim) {
  const w = S.worlds[dim];
  if (!w || !w.tiles || !w.tiles.length) return C.BEDROCK;
  if (x < 0 || y < 0 || x >= w.ww || y >= w.wh) return C.BEDROCK;
  return w.tiles[y] ? w.tiles[y][x] : C.BEDROCK;
}
function setTile(x, y, t, dim) {
  const w = S.worlds[dim];
  if (!w || !w.tiles) return;
  if (x >= 0 && y >= 0 && x < w.ww && y < w.wh && w.tiles[y]) w.tiles[y][x] = t;
}

function getSurfaceY(x, dim) {
  const w = S.worlds[dim];
  if (!w || !w.tiles) return C.SURFACE;
  if (w.heights && w.heights[x] !== undefined) return w.heights[x];
  for (let y = 0; y < w.wh; y++) {
    const t = getTile(x, y, dim);
    if (t !== C.EMPTY && t !== C.POT && t !== C.CHEST && t !== C.MAGMA_LIQUID && t !== C.TORCH) return y;
  }
  return C.SURFACE;
}

function isWalkable(t) { return t === C.EMPTY || t === C.DUNGEON_FLOOR || t === C.MAGMA_LIQUID || t === C.TORCH; }
function isSolidForFall(t) { return t !== C.EMPTY && t !== C.POT && t !== C.CHEST && t !== C.MAGMA_LIQUID && t !== C.TORCH; }
function getDefense(p) {
  let d = 0;
  for (const slot of ['head', 'chest', 'legs', 'feet']) {
    const it = p.equipment[slot];
    if (it && C.ARMOR_DEF[it]) d += C.ARMOR_DEF[it];
  }
  return d;
}
function bagUsed(p) {
  let n = 0;
  for (const k in p.inv) {
    const space = (C.ORE_VALUE[k] !== undefined ? 1 : (k === 101 || k === 102 || k === 103 ? 0 : 1));
    n += p.inv[k] * space;
  }
  return n;
}
function bagCap(p) { return 20 + (p.upg.bag - 1) * 20; }
function pickSpeed(p) {
  const hasPick = p.equipment.artifacts.includes('pick');
  return 1 + (p.upg.pick - 1) * 0.35 + (hasPick ? 0.5 : 0);
}
function hasArtifact(p, key) { return p.equipment.artifacts.includes(key); }

function hasLineOfSight(x1, y1, x2, y2, dim) {
  let dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
  let sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1;
  let err = dx - dy;
  let x = x1, y = y1;
  let steps = 0;
  while (steps < 100) {
    if (x === x2 && y === y2) return true;
    if (!(x === x1 && y === y1)) {
      const t = getTile(x, y, dim);
      if (t === C.DUNGEON_WALL || t === C.BEDROCK) return false;
    }
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    steps++;
  }
  return false;
}

function broadcast(msg, exceptWs) {
  const data = JSON.stringify(msg);
  for (const p of S.players.values()) {
    if (p.ws === exceptWs) continue;
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      try { p.ws.send(data); } catch (e) {}
    }
  }
}
function sendTo(id, msg) {
  const p = S.players.get(id);
  if (p && p.ws && p.ws.readyState === WebSocket.OPEN) {
    try { p.ws.send(JSON.stringify(msg)); } catch (e) {}
  }
}
function sendState(p, fields) {
  const msg = { type: 'state_update', fields: {} };
  for (const k of fields) msg.fields[k] = p[k];
  sendTo(p.id, msg);
}
function broadcastPlayerList() {
  const list = [];
  for (const p of S.players.values()) {
    if (p.tx != null) list.push({ id: p.id, tx: p.tx, ty: p.ty, name: p.name, dim: p.dim });
  }
  broadcast({ type: 'players_pos', players: list });
}

function createPlayerState(id, ws, name) {
  const earth = S.worlds.earth;
  const spawnX = earth.ww ? Math.floor(earth.ww / 2) : 0;
  const spawnY = earth.ww ? getSurfaceY(spawnX, 'earth') - 1 : C.SURFACE - 1;
  
  return {
    id, ws, name: (name || 'Игрок').slice(0, 32),
    dim: 'earth',
    tx: spawnX, ty: spawnY,
    hp: 100, maxHp: 100, money: 0,
    upg: { pick: 1, sword: 1, bag: 1, boots: 1, lamp: 1, air: 1 },
    air: AIR_BASE,
    airUnlocked: false,
    airDamageCd: 0,
    inv: {},
    equipment: { head: null, chest: null, legs: null, feet: null, artifacts: [] },
    unlockedArtifacts: [],
    crafting: { hasConnector: false },
    drills: {
      iron:     { has: false, fuel: 0, running: false, progress: 0, pos: null, fallCd: 0 },
      neorite:  { has: false, fuel: 0, running: false, progress: 0, pos: null, fallCd: 0 },
      titanium: { has: false, fuel: 0, running: false, progress: 0, pos: null, fallCd: 0 },
      magma:    { has: false, fuel: 0, running: false, progress: 0, pos: null, fallCd: 0 },
    },
    achievements: {},
    discoveredOres: {},
    discoveredMobs: {},
    isGodMode: false,
    digTarget: null,
    attackCd: 0, moveCd: 0,
    fallFrom: null, fallAccum: 0,
    fallVel: 0, fallTimer: 0,
    trapped: false, escClicks: 0,
    suffocationTime: 0, suffocationCd: 0,
    magmaCd: 0,
    disconnectedAt: null,
    lastMoveTime: Date.now(),
    rocketParts: { hull: false, engine: false, guidance: false },
    rocketBuilt: false,
  };
}

function spawnMonstersForDim(dim) {
  const w = S.worlds[dim];
  if (!w) return;
  w.monsters = [];
  if (dim !== 'earth') return;
  for (const d of w.dungeons) {
    const rooms = (d.rooms && d.rooms.length > 0) ? d.rooms : [{ x: d.x, y: d.y, w: d.w, h: d.h }];
    let crabTypes = [C.IRON, C.GOLD, C.DIAMOND, C.COAL];
    if (d.y - C.SURFACE >= 1000) crabTypes = [C.ADAMANTITE, C.SULFUR, C.OBSIDIAN, C.MAGMA_CRYSTAL];
    else if (d.y - C.SURFACE >= 500) crabTypes = [C.TITANIUM, C.RARE_OPAL, C.DIAMOND, C.GOLD];

    for (const r of rooms) {
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const cx = r.x + 1 + Math.floor(Math.random() * Math.max(1, r.w - 2));
        const cy = r.y + r.h - 1;
        const type = crabTypes[Math.floor(Math.random() * crabTypes.length)];
        const hp = C.MONSTER_INFO[type]?.hp || 20;
        w.monsters.push({ id: S.nextMonsterId++, x: cx, y: cy, type, hp, maxHp: hp, cd: 0, moveCd: 0, dir: 1 });
      }
    }
  }
}

function initEarth(seed, ww, wh, tilesStr, dungeons, heights) {
  const tiles = decodeWorld(tilesStr, ww, wh);
  S.worlds.earth = { tiles, ww, wh, dungeons: dungeons || [], monsters: [], heights: heights || [], emptyTime: 0 };
  spawnMonstersForDim('earth');

  for (const p of S.players.values()) {
    p.dim = 'earth';
    p.tx = Math.floor(ww / 2); 
    p.ty = getSurfaceY(p.tx, 'earth') - 1;
    p.digTarget = null; p.trapped = false; p.escClicks = 0;
    p.fallAccum = 0;
  }

  broadcast({
    type: 'world_data', dim: 'earth',
    seed, ww, wh, tiles: tilesStr,
    dungeons: S.worlds.earth.dungeons,
    monsters: S.worlds.earth.monsters,
    heights: S.worlds.earth.heights
  });

  for (const p of S.players.values()) sendFullPlayerState(p);
}

function sendFullPlayerState(p) {
  const w = S.worlds[p.dim];
  sendTo(p.id, {
    type: 'full_state',
    you: {
      id: p.id, tx: p.tx, ty: p.ty, dim: p.dim,
      hp: p.hp, maxHp: p.maxHp, money: p.money,
      upg: p.upg, inv: p.inv, equipment: p.equipment,
      unlockedArtifacts: p.unlockedArtifacts,
      crafting: p.crafting, drills: p.drills,
      achievements: p.achievements,
      discoveredOres: p.discoveredOres, discoveredMobs: p.discoveredMobs,
      isGodMode: p.isGodMode,
      air: p.air,
      airUnlocked: p.airUnlocked,
      rocketParts: p.rocketParts,
      rocketBuilt: p.rocketBuilt,
      timeOfDay: S.timeOfDay,
    },
    monsters: w ? w.monsters : [],
    players: Array.from(S.players.values())
      .filter(x => x.tx != null)
      .map(x => ({ id: x.id, tx: x.tx, ty: x.ty, name: x.name, dim: x.dim })),
  });
}

function sendWorldDataTo(p) {
  if (!worldReady(p.dim)) return false;
  const w = S.worlds[p.dim];
  sendTo(p.id, {
    type: 'world_data', dim: p.dim,
    seed: null,
    ww: w.ww, wh: w.wh,
    tiles: encodeWorld(w.tiles),
    dungeons: w.dungeons || [],
    monsters: w.monsters || [],
    heights: w.heights || []
  });
  return true;
}

function tickDigging(p, dt) {
  if (!p.digTarget) return;
  const w = S.worlds[p.dim];
  if (!w || !w.tiles.length) { p.digTarget = null; return; }
  const { x, y } = p.digTarget;
  const t = getTile(x, y, p.dim);
  if (!C.HARD[t] || C.HARD[t] === Infinity) { p.digTarget = null; return; }
  if (t === C.POT || t === C.CHEST) { p.digTarget = null; return; }
  const reqPick = C.MIN_PICK[t] || 1;
  if (p.upg.pick < reqPick) {
    p.digTarget = null;
    sendTo(p.id, { type: 'msg', text: `Нужна кирка ${reqPick} ур.` });
    return;
  }
  const dist = Math.abs(p.tx - x) + Math.abs(p.ty - y);
  if (dist > 1) { p.digTarget = null; return; }

  const needTime = (C.HARD[t] * 0.25) / pickSpeed(p);
  p.digTarget.progress += dt;
  sendTo(p.id, { type: 'dig_progress', x, y, progress: Math.min(1, p.digTarget.progress / needTime) });

  if (p.digTarget.progress >= needTime) {
    setTile(x, y, C.EMPTY, p.dim);
    broadcast({ type: 'block_destroyed', x, y, dim: p.dim }, null);
    if (C.ORE_IDS.includes(t)) {
      if (bagUsed(p) + 1 <= bagCap(p)) {
        p.inv[t] = (p.inv[t] || 0) + 1;
        p.discoveredOres[t] = true;
        sendState(p, ['inv', 'discoveredOres']);
      } else {
        sendTo(p.id, { type: 'msg', text: 'Рюкзак полный, руда пропадает!' });
      }
    }
    p.digTarget = null;
    sendTo(p.id, { type: 'dig_progress', x, y, progress: 0, done: true });
  }
}

function tickMonsters(dim, dt) {
  const w = S.worlds[dim];
  if (!w || !w.monsters.length) return;

  for (const m of w.monsters) {
    if (m.cd > 0) m.cd -= dt;
    if (m.digCd > 0) m.digCd -= dt;
    m.moveCd = (m.moveCd || 0) - dt;

    const isWorm = m.type === 1000 || m.type === 1001 || m.type === 1002;
    const isBat = m.type === 1004;

    if (!isWorm && !isBat && getTile(m.x, m.y + 1, dim) === C.EMPTY) { m.y++; continue; }

    let nearest = null, minD = Infinity;
    for (const p of S.players.values()) {
      if (p.dim !== dim) continue;
      const d = Math.abs(p.tx - m.x) + Math.abs(p.ty - m.y);
      if (d < minD) { minD = d; nearest = p; }
    }

    if (m.moveCd <= 0 && nearest) {
      let targetX = m.x, targetY = m.y;
      
      if (isBat) {
        if (Math.random() < 0.8) targetX = m.x + Math.sign(nearest.tx - m.x);
        if (Math.random() < 0.8) targetY = m.y + Math.sign(nearest.ty - m.y);
        m.x = targetX; m.y = targetY;
      } else if (isWorm) {
        const dx = Math.sign(nearest.tx - m.x);
        const dy = Math.sign(nearest.ty - m.y);
        const nx = m.x + dx, ny = m.y + dy;
        const tile = getTile(nx, ny, dim);
        if (tile === C.EMPTY || tile === C.DUNGEON_FLOOR || tile === C.MAGMA_LIQUID || tile === C.TORCH) {
          m.x = nx; m.y = ny;
        } else if (C.HARD[tile] !== Infinity) {
          if (m.digCd <= 0) {
            setTile(nx, ny, C.EMPTY, dim);
            m.digCd = 1.5;
          }
        }
      } else {
        const dx = Math.sign(nearest.tx - m.x);
        if (dx !== 0) {
          const nextTile = getTile(m.x + dx, m.y, dim);
          if (isWalkable(nextTile)) {
            targetX = m.x + dx;
          } else if (C.HARD[nextTile] !== Infinity) {
            if (isWalkable(getTile(m.x + dx, m.y - 1, dim)) && isWalkable(getTile(m.x, m.y - 1, dim))) {
              targetX = m.x + dx;
              targetY = m.y - 1;
            }
          }
        }
        const occupied = w.monsters.some(o => o !== m && o.x === targetX && o.y === targetY);
        if (!occupied && (targetX !== m.x || targetY !== m.y)) { m.x = targetX; m.y = targetY; }
      }
      m.moveCd = minD < 25 ? 0.15 : (0.6 + Math.random() * 0.6);
    }

    if (nearest && minD <= 1 && m.cd <= 0) {
      const dmg = C.MONSTER_INFO[m.type]?.dmg || 5;
      applyDamage(nearest, dmg, `👹 ${C.MONSTER_INFO[m.type].name} атакует!`);
      m.cd = 1.5;
      const kx = Math.sign(nearest.tx - m.x);
      const ky = Math.sign(nearest.ty - m.y);
      if (isWalkable(getTile(nearest.tx + kx, nearest.ty + ky, dim))) {
        nearest.tx += kx; nearest.ty += ky;
      }
    }
  }
}

function spawnMonstersTick() {
  for (const p of S.players.values()) {
    if (p.dim !== 'earth') continue;
    const depth = p.ty - getSurfaceY(p.tx, p.dim);
    const isNight = S.timeOfDay > 0.625;
    
    let types = [];
    if (depth < 10) {
      if (isNight) types = [1004, 1004, 1003];
      else types = [1003];
    } else if (depth < 200) {
      types = [1000];
    } else if (depth < 500) {
      types = [1001];
    } else {
      types = [1002];
    }
    if (types.length === 0) continue;

    for (let i = 0; i < 3; i++) {
      const dx = (Math.random() - 0.5) * 40;
      const dy = (Math.random() - 0.5) * 30;
      const tx = Math.floor(p.tx + dx);
      const ty = Math.floor(p.ty + dy);
      const w = S.worlds['earth'];

      if (getTile(tx, ty, 'earth') === C.EMPTY && getTile(tx, ty + 1, 'earth') !== C.EMPTY) {
        const isDark = depth > 20 || isNight;
        if (isDark && !w.monsters.some(m => Math.abs(m.x - tx) < 5 && Math.abs(m.y - ty) < 5)) {
          const type = types[Math.floor(Math.random() * types.length)];
          const hp = C.MONSTER_INFO[type]?.hp || 20;
          w.monsters.push({ id: S.nextMonsterId++, x: tx, y: ty, type, hp, maxHp: hp, cd: 0, moveCd: 0, dir: 1 });
          break;
        }
      }
    }
  }
}

function tickPlayer(p, dt) {
  if (p.tx == null) return;
  const dim = p.dim;

  const here = getTile(p.tx, p.ty, dim);
  if (here === C.GRAVEL && dim === 'earth') {
    if (!p.trapped) { p.trapped = true; p.escClicks = 0; p.suffocationTime = 0; }
    p.suffocationTime = (p.suffocationTime || 0) + dt;
    if (p.suffocationTime > 2) {
      p.suffocationCd = (p.suffocationCd || 0) + dt;
      if (p.suffocationCd >= 1) { applyDamage(p, 5, '💨 Удушье!'); p.suffocationCd -= 1; }
    }
  } else if (p.trapped) {
    p.trapped = false; p.escClicks = 0;
    p.suffocationTime = 0; p.suffocationCd = 0;
  }

  const magmaHere = getTile(p.tx, p.ty, dim) === C.MAGMA_LIQUID;
  const magmaBelow = getTile(p.tx, p.ty + 1, dim) === C.MAGMA_LIQUID;
  if (dim === 'earth' && (magmaHere || magmaBelow) && !hasArtifact(p, 'magma_boots')) {
    p.magmaCd = (p.magmaCd || 0) + dt;
    if (p.magmaCd >= 0.5) { applyDamage(p, 7, '🔥 Магма обжигает!'); p.magmaCd -= 0.5; }
  } else { p.magmaCd = 0; }

  const below = getTile(p.tx, p.ty + 1, dim);
  if (!isSolidForFall(below)) {
    p.fallVel = Math.min(25, (p.fallVel || 0) + 40 * dt);
    p.fallTimer = (p.fallTimer || 0) + dt;
    if (p.fallTimer >= 1.0 / p.fallVel) {
      p.ty += 1; p.fallTimer = 0; p.fallAccum = (p.fallAccum || 0) + 1;
    }
    sendTo(p.id, { type: 'player_pos', tx: p.tx, ty: p.ty });
  } else {
    if (p.fallAccum > 0) {
      if (dim === 'earth' && p.fallAccum > 4 && !hasArtifact(p, 'sandals')) {
        const dmg = (p.fallAccum - 4) * 5;
        applyDamage(p, dmg, '💥 Ушиб при падении!');
      }
      p.fallAccum = 0; p.fallVel = 0; p.fallTimer = 0;
    }
  }

  const localSurf = getSurfaceY(p.tx, p.dim);
  if (p.ty <= localSurf && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + 8 * dt);
    sendState(p, ['hp']);
  } else if (hasArtifact(p, 'crystal') && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + 1 * dt);
    sendState(p, ['hp']);
  }

  if (p.attackCd > 0) p.attackCd -= dt;
  if (p.moveCd > 0) p.moveCd -= dt;

  if (p.airUnlocked) {
    const maxAir = AIR_BASE + (p.upg.air - 1) * AIR_PER_LEVEL;
    if (p.dim === 'moon') {
      p.air = Math.max(0, p.air - dt);
      if (p.air <= 0) {
        p.airDamageCd = (p.airDamageCd || 0) + dt;
        if (p.airDamageCd >= 1) {
          applyDamage(p, 5, '🫧 Нехватка воздуха!');
          p.airDamageCd -= 1;
        }
      } else p.airDamageCd = 0;
    } else {
      p.air = Math.min(maxAir, p.air + 10 * dt);
      p.airDamageCd = 0;
    }
    if (p.air > maxAir) p.air = maxAir;
    if (p.air < 0) p.air = 0;
  }
}

function tickDrills(p, dt) {
  for (const key in p.drills) {
    const d = p.drills[key];
    if (!d.has || !d.pos || !d.running || d.fuel <= 0) continue;
    const def = C.DRILLS[key];

    const localSurf = getSurfaceY(d.pos.x, p.dim);
    if (d.pos.y - localSurf >= def.maxDepth) {
      d.running = false;
      sendTo(p.id, { type: 'msg', text: `⛔ Бур достиг макс. глубины (${def.maxDepth} м). Постройте лучший бур.` });
      continue;
    }

    if (getTile(d.pos.x, d.pos.y + 1, p.dim) === C.EMPTY) {
      d.fallCd = (d.fallCd || 0) + dt;
      if (d.fallCd >= 0.1) { d.pos.y++; d.fallCd = 0; }
      d.progress = 0;
      continue;
    } else { d.fallCd = 0; }

    d.progress += dt / (1 / def.speedBlocks);
    d.fuel = Math.max(0, d.fuel - dt);
    if (d.progress >= 1) {
      const ty = d.pos.y + 1;
      const t = getTile(d.pos.x, ty, p.dim);

      const reqPick = C.MIN_PICK[t] || 1;
      if (reqPick > def.maxPick) {
        d.running = false;
        sendTo(p.id, { type: 'msg', text: `⛔ Бур не может копать эту руду (нужен бур получше)` });
        continue;
      }

      if (C.HARD[t] && C.HARD[t] !== Infinity) {
        setTile(d.pos.x, ty, C.EMPTY, p.dim);
        broadcast({ type: 'block_destroyed', x: d.pos.x, y: ty, dim: p.dim }, null);
        if (C.ORE_IDS.includes(t)) {
          if (bagUsed(p) + 1 <= bagCap(p)) {
            p.inv[t] = (p.inv[t] || 0) + 1;
            sendState(p, ['inv']);
          }
        }
        d.pos.y = ty; d.progress = 0;
      } else { d.running = false; }
    }
  }
}

function serverTick(dt) {
  if (S.timeOfDay < 0.625) {
    S.timeOfDay += dt / 300;
  } else {
    S.timeOfDay += dt / 180;
  }
  if (S.timeOfDay >= 1) S.timeOfDay -= 1;

  S.monsterSpawnTimer += dt;
  if (S.monsterSpawnTimer > 3) {
    S.monsterSpawnTimer = 0;
    spawnMonstersTick();
  }

  for (const p of S.players.values()) {
    tickDigging(p, dt);
    tickPlayer(p, dt);
    tickDrills(p, dt);
  }

  tickMonsters('earth', dt);
  tickMonsters('moon', dt);

  const now = Date.now();
  if (!serverTick._lastBcast || now - serverTick._lastBcast > 100) {
    serverTick._lastBcast = now;
    for (const dim of ['earth', 'moon']) {
      if (worldReady(dim)) {
        broadcast({ type: 'monsters_update', monsters: S.worlds[dim].monsters, dim }, null);
      }
    }
    broadcastPlayerList();
  }

  if (!serverTick._lastAirBcast || now - serverTick._lastAirBcast > 500) {
    serverTick._lastAirBcast = now;
    for (const p of S.players.values()) {
      if (p.airUnlocked && p.ws && p.ws.readyState === WebSocket.OPEN) {
        sendState(p, ['air']);
      }
    }
  }
}

function applyDamage(p, dmg, reason) {
  if (dmg <= 0 || p.isGodMode) return;
  const def = getDefense(p);
  const actual = Math.max(1, Math.round(dmg - def));
  p.hp = Math.max(0, p.hp - actual);
  sendTo(p.id, { type: 'hp_hit', hp: p.hp, maxHp: p.maxHp, amount: actual, reason });
  if (p.hp <= 0) die(p, reason);
}

function die(p, reason) {
  p.inv = {};
  p.hp = p.maxHp;
  if (p.airUnlocked) p.air = AIR_BASE + (p.upg.air - 1) * AIR_PER_LEVEL;
  p.airDamageCd = 0;
  const w = S.worlds[p.dim];
  if (w && w.ww) { 
    p.tx = Math.floor(w.ww / 2); 
    p.ty = getSurfaceY(p.tx, p.dim) - 1; 
  }
  p.digTarget = null;
  p.trapped = false;
  p.fallAccum = 0;
  sendFullPlayerState(p);
  sendTo(p.id, { type: 'died', text: reason });
  broadcast({ type: 'chat', id: 'system', name: 'Система', text: `💀 ${p.name} погиб: ${reason}` }, null);
}

const ROCKET_RECIPES = {
  rocket_hull:     { key: 'hull',     cost: { 18: 30, 26: 15, 33: 5, 28: 15 } },
  rocket_engine:   { key: 'engine',   cost: { 29: 10, 27: 25, 19: 10, 103: 3 } },
  rocket_guidance: { key: 'guidance', cost: { 35: 1, 32: 10, 34: 2, 102: 1 } },
};

const MAX_NAME_LEN = 32;
const MAX_ID_LEN = 64;
const MAX_CHAT_LEN = 120;
const DISCONNECT_KEEP_MS = 2 * 60 * 1000;

function startLanServer(port) {
  const wss = new WebSocket.Server({ port });
  console.log('===========================================');
  console.log('[SERVER] LAN Server started on port ' + port);
  console.log('===========================================');

  const wsToId = new Map();

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg; try { msg = JSON.parse(raw); } catch { return; }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'join') {
        const id = String(msg.id || '').slice(0, MAX_ID_LEN);
        if (!id) return;
        const name = String(msg.name || 'Игрок').slice(0, MAX_NAME_LEN);

        let p = S.players.get(id);
        if (p && p.ws !== ws && p.ws.readyState === WebSocket.OPEN) {
          try { p.ws.close(); } catch (e) {}
        }

        if (p) {
          p.ws = ws; p.name = name; p.disconnectedAt = null;
          wsToId.set(ws, id);
          if (!worldReady(p.dim)) {
            p.dim = 'earth';
            if (worldReady('earth')) { p.tx = Math.floor(S.worlds.earth.ww / 2); p.ty = getSurfaceY(p.tx, p.dim) - 1; }
          } else {
            p.tx = Math.floor(S.worlds[p.dim].ww / 2);
            p.ty = getSurfaceY(p.tx, p.dim) - 1;
            p.digTarget = null; p.trapped = false; p.escClicks = 0;
          }
          console.log(`[JOIN] ${name} (${id}) reconnected, dim=${p.dim}`);
          sendFullPlayerState(p);
          if (worldReady(p.dim)) sendWorldDataTo(p);
          else sendTo(id, { type: 'need_init_world' });
          broadcast({ type: 'player_join', id, name, dim: p.dim }, ws);
          sendTo(id, { type: 'msg', text: '📂 Прогресс восстановлен' });
          return;
        }

        p = createPlayerState(id, ws, name);
        S.players.set(id, p);
        wsToId.set(ws, id);
        console.log(`[JOIN] ${name} (${id}) — новый игрок`);

        if (worldReady('earth')) {
          sendFullPlayerState(p);
          sendWorldDataTo(p);
        } else {
          sendTo(id, { type: 'need_init_world' });
        }
        broadcast({ type: 'player_join', id, name, dim: p.dim }, ws);
        return;
      }

      const myId = wsToId.get(ws);
      if (!myId) return;
      const me = S.players.get(myId);
      if (!me) return;

      if (msg.type === 'ping') {
        sendTo(myId, { type: 'pong', t: msg.t });
        return;
      }

      if (msg.type === 'init_world') {
        if (!msg.ww || !msg.wh || !msg.tiles) return;
        if (worldReady('earth')) return;
        initEarth(msg.seed || 0, msg.ww, msg.wh, msg.tiles, msg.dungeons, msg.heights);
        return;
      }

      if (msg.type === 'chat') {
        const text = String(msg.text || '').trim().slice(0, MAX_CHAT_LEN);
        if (!text) return;
        broadcast({ type: 'chat', id: myId, name: me.name, text }, null);
        return;
      }

      if (msg.type === 'move') {
        const tx = Number(msg.tx), ty = Number(msg.ty);
        if (!Number.isInteger(tx) || !Number.isInteger(ty)) return;
        if (me.trapped) { sendTo(myId, { type: 'correction', tx: me.tx, ty: me.ty }); return; }

        const now = Date.now();
        const elapsed = (now - (me.lastMoveTime || now)) / 1000;
        const maxDist = (me.upg.boots * 0.3 + 2.5) * elapsed + 1.5; 
        const d = Math.abs(tx - me.tx) + Math.abs(ty - me.ty);
        
        if (d > maxDist && !me.isGodMode) { 
          sendTo(myId, { type: 'correction', tx: me.tx, ty: me.ty }); 
          return; 
        }
        
        me.lastMoveTime = now;

        const targetTile = getTile(tx, ty, me.dim);
        if (targetTile === C.POT || targetTile === C.CHEST) {
          setTile(tx, ty, C.DUNGEON_FLOOR, me.dim);
          broadcast({ type: 'block_destroyed', x: tx, y: ty, dim: me.dim }, null);
          sendTo(myId, { type: 'msg', text: '🏺 Ломание' });
          return;
        }
        if (!isWalkable(targetTile)) { sendTo(myId, { type: 'correction', tx: me.tx, ty: me.ty }); return; }
        
        me.tx = tx; me.ty = ty;
        sendTo(myId, { type: 'player_pos', tx, ty });
        return;
      }

      if (msg.type === 'place_block') {
        const x = Number(msg.x), y = Number(msg.y), t = Number(msg.t);
        if (!Number.isInteger(x) || !Number.isInteger(y)) return;
        if (t === C.TORCH) {
           if (me.inv[C.TORCH] > 0) {
             me.inv[C.TORCH]--;
             if (me.inv[C.TORCH] <= 0) delete me.inv[C.TORCH];
             setTile(x, y, C.TORCH, me.dim);
             broadcast({ type: 'block_placed', x, y, t: C.TORCH, dim: me.dim }, null);
             sendState(me, ['inv']);
           }
        }
        return;
      }

      if (msg.type === 'dig_start') {
        const x = Number(msg.x), y = Number(msg.y);
        if (!Number.isInteger(x) || !Number.isInteger(y)) return;
        const dist = Math.abs(me.tx - x) + Math.abs(me.ty - y);
        if (dist > 1) return;
        const t = getTile(x, y, me.dim);
        if (!C.HARD[t] || C.HARD[t] === Infinity) return;
        if (t === C.POT || t === C.CHEST) return;
        me.digTarget = { x, y, progress: 0 };
        return;
      }
      if (msg.type === 'dig_stop') { me.digTarget = null; return; }

      if (msg.type === 'attack') {
        if (me.attackCd > 0) return;
        const mid = Number(msg.id);
        const w = S.worlds[me.dim];
        if (!w) return;
        const m = w.monsters.find(mm => mm.id === mid);
        if (!m) return;
        const dist = Math.abs(me.tx - m.x) + Math.abs(me.ty - m.y);
        if (dist > 2) { sendTo(myId, { type: 'msg', text: 'Слишком далеко!' }); return; }
        if (!hasLineOfSight(me.tx, me.ty, m.x, m.y, me.dim)) { sendTo(myId, { type: 'msg', text: 'Стена мешает удару!' }); return; }
        const dmg = 5 + (me.upg.sword - 1) * 5 + (hasArtifact(me, 'sword') ? 10 : 0);
        m.hp -= dmg;
        me.attackCd = 0.4;
        sendTo(myId, { type: 'msg', text: m.hp > 0 ? `Удар! Осталось ${m.hp} HP` : '' });
        if (m.hp <= 0) {
          w.monsters = w.monsters.filter(mm => mm !== m);
          me.discoveredMobs[m.type] = true;
          const loot = hasArtifact(me, 'clover') ? 4 : 2;
          
          if (C.ORE_VALUE[m.type] !== undefined) {
            if (bagUsed(me) + loot <= bagCap(me)) {
              me.inv[m.type] = (me.inv[m.type] || 0) + loot;
              sendState(me, ['inv', 'discoveredMobs']);
              sendTo(myId, { type: 'monster_died', id: m.id, loot, type: m.type });
            } else {
              sendTo(myId, { type: 'monster_died', id: m.id, loot: 0, type: m.type });
            }
          } else {
            me.money += (m.maxHp || 10) * 2;
            sendState(me, ['money', 'discoveredMobs']);
            sendTo(myId, { type: 'monster_died', id: m.id, loot: (m.maxHp || 10) * 2, type: m.type });
          }
          
          broadcast({ type: 'monsters_update', monsters: w.monsters, dim: me.dim }, null);
        }
        return;
      }

      if (msg.type === 'altar_use') {
        if (me.dim !== 'earth') return;
        const x = Number(msg.x), y = Number(msg.y);
        if (!Number.isInteger(x) || !Number.isInteger(y)) return;
        if (getTile(x, y, me.dim) !== C.ALTAR) return;
        const dist = Math.abs(me.tx - x) + Math.abs(me.ty - y);
        if (dist > 1) { sendTo(myId, { type: 'msg', text: 'Слишком далеко от алтаря!' }); return; }

        const w = S.worlds[me.dim];
        let dungeon = null;
        for (const d of w.dungeons) {
          if (x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h) { dungeon = d; break; }
        }
        if (!dungeon) return;
        const monstersLeft = w.monsters.some(m =>
          m.x >= dungeon.x && m.x < dungeon.x + dungeon.w &&
          m.y >= dungeon.y && m.y < dungeon.y + dungeon.h
        );
        if (monstersLeft) { sendTo(myId, { type: 'msg', text: '⚠️ Сначала убейте всех крабов в данже!' }); return; }

        const remaining = C.ARTIFACT_IDS.filter(a => !me.unlockedArtifacts.includes(a));
        if (remaining.length === 0) { sendTo(myId, { type: 'msg', text: '✨ Все артефакты уже собраны' }); return; }
        const chosen = remaining[Math.floor(Math.random() * remaining.length)];
        me.unlockedArtifacts.push(chosen);
        setTile(x, y, C.DUNGEON_FLOOR, me.dim);
        broadcast({ type: 'block_destroyed', x, y, dim: me.dim }, null);
        sendTo(myId, { type: 'altar_used', x, y, artifact: chosen });
        sendState(me, ['unlockedArtifacts']);
        return;
      }

      if (msg.type === 'craft_rocket_part') {
        const recipe = ROCKET_RECIPES[msg.recipeId];
        if (!recipe) { sendTo(myId, { type: 'msg', text: 'Неизвестный рецепт' }); return; }
        if (me.rocketParts[recipe.key]) { sendTo(myId, { type: 'msg', text: 'Эта часть уже собрана' }); return; }
        for (const [type, need] of Object.entries(recipe.cost)) {
          if ((me.inv[Number(type)] || 0) < need) { sendTo(myId, { type: 'msg', text: 'Не хватает ресурсов' }); return; }
        }
        for (const [type, need] of Object.entries(recipe.cost)) me.inv[Number(type)] -= need;
        me.rocketParts[recipe.key] = true;
        if (me.rocketParts.hull && me.rocketParts.engine && me.rocketParts.guidance && !me.rocketBuilt) me.rocketBuilt = true;
        sendState(me, ['inv', 'rocketParts', 'rocketBuilt']);
        const partNames = { hull: 'Корпус', engine: 'Двигатель', guidance: 'Навигация' };
        sendTo(myId, { type: 'msg', text: `🚀 Собрано: ${partNames[recipe.key]}` });
        if (me.rocketBuilt) sendTo(myId, { type: 'msg', text: '🚀 РАКЕТА ГОТОВА!' });
        return;
      }

      if (msg.type === 'craft_air') {
        if (!me.airUnlocked) { sendTo(myId, { type: 'msg', text: '🫧 Воздух ещё не разблокирован' }); return; }
        const recipe = AIR_RECIPES[msg.recipeId];
        if (!recipe) { sendTo(myId, { type: 'msg', text: 'Неизвестный рецепт' }); return; }
        for (const [type, need] of Object.entries(recipe.cost)) {
          if ((me.inv[Number(type)] || 0) < need) { sendTo(myId, { type: 'msg', text: 'Не хватает ресурсов' }); return; }
        }
        for (const [type, need] of Object.entries(recipe.cost)) me.inv[Number(type)] -= need;
        const maxAir = AIR_BASE + (me.upg.air - 1) * AIR_PER_LEVEL;
        const before = me.air;
        me.air = Math.min(maxAir, me.air + recipe.amount);
        const gained = Math.round(me.air - before);
        sendState(me, ['inv', 'air']);
        sendTo(myId, { type: 'msg', text: `🫧 +${gained} сек воздуха` });
        return;
      }

      if (msg.type === 'launch_rocket') {
        const cancel = (reason, text) => sendTo(myId, { type: 'cutscene_cancel', reason, text });
        if (!me.rocketBuilt) { cancel('no-rocket', '🚀 Ракета не собрана'); return; }
        const targetDim = String(msg.dim);
        if (targetDim !== 'earth' && targetDim !== 'moon') { cancel('bad-dim', 'Неверный мир'); return; }
        if (targetDim === me.dim) { cancel('same-dim', 'Вы уже там'); return; }
        if (!msg.tiles || !msg.ww || !msg.wh) { cancel('no-tiles', 'Неверные данные мира'); return; }

        if (!worldReady(targetDim)) {
          try {
            const tiles = decodeWorld(msg.tiles, msg.ww, msg.wh);
            S.worlds[targetDim] = { tiles, ww: msg.ww, wh: msg.wh, dungeons: msg.dungeons || [], monsters: [], heights: msg.heights || [], emptyTime: 0 };
            spawnMonstersForDim(targetDim);
          } catch (e) { cancel('decode-error', 'Ошибка данных мира'); return; }
        }

        me.dim = targetDim;
        me.tx = Math.floor(S.worlds[targetDim].ww / 2);
        me.ty = getSurfaceY(me.tx, targetDim) - 1;
        me.digTarget = null; me.trapped = false;
        me.fallAccum = 0; me.fallVel = 0; me.fallTimer = 0;

        if (targetDim === 'moon') {
          const firstFlight = !me.airUnlocked;
          me.airUnlocked = true;
          me.air = AIR_BASE + (me.upg.air - 1) * AIR_PER_LEVEL;
          me.airDamageCd = 0;
          if (firstFlight) {
            sendTo(myId, { type: 'msg', text: '🫧 Разблокирован кислород и его прокачка!' });
            broadcast({ type: 'chat', id: 'system', name: 'Система',
              text: `🫧 ${me.name} впервые вдохнул лунный воздух. Появился запас кислорода.` }, null);
          }
        }

        const tilesOut = encodeWorld(S.worlds[targetDim].tiles);
        sendTo(myId, {
          type: 'dim_switch',
          dim: targetDim,
          ww: S.worlds[targetDim].ww,
          wh: S.worlds[targetDim].wh,
          tiles: tilesOut,
          dungeons: S.worlds[targetDim].dungeons || [],
          monsters: S.worlds[targetDim].monsters || [],
          heights: S.worlds[targetDim].heights || [],
          air: me.air,
          airUnlocked: me.airUnlocked,
        });

        broadcast({ type: 'chat', id: 'system', name: 'Система',
          text: `🚀 ${me.name} полетел на ${targetDim === 'moon' ? 'Луну' : 'Землю'}` }, null);
        broadcastPlayerList();
        return;
      }

      if (msg.type === 'sell_all') {
        const localSurf = getSurfaceY(me.tx, me.dim);
        if (me.ty > localSurf) return;
        let total = 0, any = false;
        for (const t of C.ORE_IDS) {
          if (me.inv[t] > 0) { total += me.inv[t] * (C.ORE_VALUE[t] || 0); delete me.inv[t]; me.discoveredOres[t] = true; any = true; }
        }
        if (any) {
          me.money += total;
          sendState(me, ['inv', 'money', 'discoveredOres']);
          sendTo(myId, { type: 'msg', text: `Продано на ${total} Бун` });
        }
        return;
      }
      if (msg.type === 'sell_ore') {
        const localSurf = getSurfaceY(me.tx, me.dim);
        if (me.ty > localSurf) return;
        const t = Number(msg.t);
        const amount = msg.amount === 'all' ? me.inv[t] : Math.min(Number(msg.amount), me.inv[t] || 0);
        if (!amount || amount <= 0) return;
        const total = amount * (C.ORE_VALUE[t] || 0);
        me.money += total; me.inv[t] -= amount;
        if (me.inv[t] <= 0) delete me.inv[t];
        me.discoveredOres[t] = true;
        sendState(me, ['inv', 'money', 'discoveredOres']);
        return;
      }
      if (msg.type === 'drop_ore') {
        const t = Number(msg.t);
        const amount = msg.amount === 'all' ? me.inv[t] : Math.min(Number(msg.amount), me.inv[t] || 0);
        if (!amount || amount <= 0) return;
        me.inv[t] -= amount;
        if (me.inv[t] <= 0) delete me.inv[t];
        sendState(me, ['inv']);
        return;
      }

      if (msg.type === 'buy_upgrade') {
        const localSurf = getSurfaceY(me.tx, me.dim);
        if (me.ty > localSurf) return;
        const id = msg.id;
        if (id === 'air' && !me.airUnlocked) {
          sendTo(myId, { type: 'msg', text: '🫧 Сначала слетайте на Луну' });
          return;
        }
        const SHOP_MIN = {
          pick: { max: 20, base: 60, mult: 1.85 },
          sword: { max: 15, base: 80, mult: 1.9 },
          bag: { max: 15, base: 55, mult: 1.75 },
          boots: { max: 8, base: 75, mult: 1.9 },
          lamp: { max: 15, base: 65, mult: 1.8 },
          air: { max: AIR_MAX_LEVEL, base: 100, mult: 1.9 },
        };
        const def = SHOP_MIN[id];
        if (!def) return;
        if (me.upg[id] >= def.max) return;
        const cost = Math.floor(def.base * Math.pow(def.mult, me.upg[id] - 1));
        if (me.money < cost) return;
        me.money -= cost;
        me.upg[id]++;
        if (id === 'air') {
          const maxAir = AIR_BASE + (me.upg.air - 1) * AIR_PER_LEVEL;
          if (me.air > maxAir) me.air = maxAir;
        }
        sendState(me, ['money', 'upg', 'air']);
        return;
      }

      if (msg.type === 'equip_armor') {
        const itemId = Number(msg.item);
        if (!C.ARMOR_SLOT[itemId]) return;
        if (!me.inv[itemId] || me.inv[itemId] <= 0) return;
        const slot = C.ARMOR_SLOT[itemId];
        const prev = me.equipment[slot];
        if (prev) me.inv[prev] = (me.inv[prev] || 0) + 1;
        me.equipment[slot] = itemId;
        me.inv[itemId] -= 1;
        if (me.inv[itemId] <= 0) delete me.inv[itemId];
        sendState(me, ['equipment', 'inv']);
        return;
      }
      if (msg.type === 'unequip_armor') {
        const slot = String(msg.slot);
        if (!['head', 'chest', 'legs', 'feet'].includes(slot)) return;
        const itemId = me.equipment[slot];
        if (!itemId) return;
        me.inv[itemId] = (me.inv[itemId] || 0) + 1;
        me.equipment[slot] = null;
        sendState(me, ['equipment', 'inv']);
        return;
      }
      if (msg.type === 'equip_artifact') {
        const art = String(msg.art);
        if (!me.unlockedArtifacts.includes(art)) return;
        if (me.equipment.artifacts.includes(art)) return;
        if (me.equipment.artifacts.length >= 3) return;
        me.equipment.artifacts.push(art);
        sendState(me, ['equipment']);
        return;
      }
      if (msg.type === 'unequip_artifact') {
        const idx = Number(msg.index);
        if (idx < 0 || idx >= me.equipment.artifacts.length) return;
        me.equipment.artifacts.splice(idx, 1);
        sendState(me, ['equipment']);
        return;
      }

      if (msg.type === 'drill_place') {
        const k = String(msg.key);
        const d = me.drills[k]; if (!d || !d.has) return;
        if (d.pos) {
          const dist = Math.max(Math.abs(me.tx - d.pos.x), Math.abs(me.ty - d.pos.y));
          if (dist > 5) return;
          d.pos = null; d.running = false;
        } else {
          d.pos = { x: me.tx, y: me.ty };
        }
        sendState(me, ['drills']);
        return;
      }
      if (msg.type === 'drill_toggle') {
        const k = String(msg.key);
        const d = me.drills[k]; if (!d || !d.has || !d.pos) return;
        const def = C.DRILLS[k];
        const localSurf = getSurfaceY(d.pos.x, me.dim);
        if (d.pos.y - localSurf >= def.maxDepth) {
          sendTo(myId, { type: 'msg', text: `⛔ Бур не работает на глубине больше ${def.maxDepth} м` });
          return;
        }
        if (d.running) d.running = false;
        else if (d.fuel > 0) d.running = true;
        sendState(me, ['drills']);
        return;
      }
      if (msg.type === 'drill_refuel') {
        const k = String(msg.key);
        const d = me.drills[k]; if (!d || !d.has) return;
        const def = C.DRILLS[k];
        if (!def) return;
        if ((me.inv[def.fuelResource] || 0) < def.fuelCost) return;
        me.inv[def.fuelResource] -= def.fuelCost;
        d.fuel += def.fuelDuration;
        sendState(me, ['drills', 'inv']);
        return;
      }

      if (msg.type === 'escape_gravel') {
        if (!me.trapped) return;
        me.escClicks = (me.escClicks || 0) + 1;
        const req = Math.max(1, Math.floor((me.ty - 400) / 100));
        if (me.escClicks >= req) {
          setTile(me.tx, me.ty, C.EMPTY, me.dim);
          broadcast({ type: 'block_destroyed', x: me.tx, y: me.ty, dim: me.dim }, null);
          me.trapped = false; me.escClicks = 0;
          sendTo(myId, { type: 'msg', text: '💨 Вы выбрались из гравия!' });
        } else {
          sendTo(myId, { type: 'msg', text: `Выбирайтесь! ${me.escClicks} / ${req}` });
        }
        return;
      }

      if (msg.type === 'request_new_mine') {
        if (me.dim !== 'earth') { sendTo(myId, { type: 'msg', text: 'Новую шахту можно только на Земле' }); return; }
        const newSeed = Math.floor(Math.random() * 1000000);
        sendTo(myId, { type: 'need_world_data', seed: newSeed });
        return;
      }

      if (msg.type === 'world_data') {
        if (!msg.ww || !msg.wh || !msg.tiles) return;
        initEarth(msg.seed || 0, msg.ww, msg.wh, msg.tiles, msg.dungeons, msg.heights);
        return;
      }
    });

    ws.on('close', () => {
      const id = wsToId.get(ws);
      if (!id) return;
      const p = S.players.get(id);
      if (p) { 
        p.disconnectedAt = Date.now(); 
        p.ws = null; 
        console.log(`[LEAVE] ${p.name} (${id})`); 
        broadcast({ type: 'chat', id: 'system', name: 'Система', text: `🔌 ${p.name} отключился` }, null);
      }
      wsToId.delete(ws);
      broadcast({ type: 'player_leave', id });
    });
    ws.on('error', () => { try { ws.close(); } catch (e) {} });
  });

  wss.on('error', (err) => {
    if (err.code === 'EADDRINUSE') console.log('[SERVER] Port ' + port + ' busy');
    else console.error('[SERVER] WS error:', err);
  });

  S.lastTickAt = Date.now();
  S.tickTimer = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.2, (now - S.lastTickAt) / 1000);
    S.lastTickAt = now;
    try { serverTick(dt); } catch (e) { console.error('tick:', e); }

    for (const [id, p] of S.players) {
      if (p.disconnectedAt && now - p.disconnectedAt > DISCONNECT_KEEP_MS) {
        console.log(`[CLEANUP] ${p.name} (${id}) удалён (таймаут)`);
        S.players.delete(id);
      }
    }
  }, 50);
}

app.whenReady().then(() => {
  createWindow();
  buildMenu();
  try { startLanServer(8080); } catch (e) { console.error(e); }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});