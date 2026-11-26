import {
  WW, WH, SURFACE, EMPTY, DIRT, STONE, COAL, IRON, GOLD, DIAMOND, BEDROCK, GRASS,
  NEORITE, RUBY, UVAROVITE, DEEP_SLATE, GRAVEL, KYANITE, FLUORITE, OPAL, RARE_OPAL,
  TITANIUM, LITHIUM, ANDESITE, DUNGEON_WALL, DUNGEON_FLOOR, POT, CHEST, MAGMA_ROCK, ADAMANTITE, SULFUR,
  OBSIDIAN, MAGMA_CRYSTAL, MAGMA_LIQUID, ALTAR,
  PLATINUM, MITHRIL, AETHERIUM, STAR_SHARD,
  MOON_REGOLITH, MOON_ROCK, MOON_BASALT, MOON_CRYSTAL_ROCK,
  SELENIUM, LUNAR_TITANIUM, REGOLITH_CRYSTAL, HELIUM3,
  LUNAR_ICE, ANORTHOSITE, STARDUST, COSMORIN, QUANTUM_SHARD, DARK_MATTER,
  SINGULARITY, PRIMORDIAL_CRYSTAL, UNIVERSE_CORE, ANTIMATTER, MONAD,
  WH_EARTH, WH_MOON, WH_SKY, INFO, setWorldSize, STAIRCASE, CLOUD_BLOCK, SKY_STONE
} from './config.js';

const inBounds = (x, y) => x >= 0 && y >= 0 && x < WW && y < WH;

let _seed = 12345;
let _lastUsedSeed = 12345;

export function setWorldSeed(s) { _seed = s; _lastUsedSeed = s; }
export function getWorldSeed() { return _seed; }
export function getLastUsedSeed() { return _lastUsedSeed; }

export function encodeWorldRLE(tiles) {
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

export function decodeWorldRLE(str, w, h) {
  const values = [];
  for (const part of str.split(',')) {
    const [v, c] = part.split(':').map(Number);
    for (let i = 0; i < c; i++) values.push(v);
  }
  const tiles = [];
  for (let y = 0; y < h; y++) tiles[y] = values.slice(y * w, (y + 1) * w);
  return tiles;
}

export function makeShade(w, h) {
  const shade = [];
  for (let y = 0; y < h; y++) {
    shade[y] = [];
    for (let x = 0; x < w; x++) shade[y][x] = Math.random();
  }
  return shade;
}

function rand() {
  let t = _seed += 0x6D2B79F5;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

function noise1D(scale) {
  const gw = Math.ceil(WW / scale) + 2;
  const grid = [];
  for (let x = 0; x < gw; x++) grid[x] = rand();
  return (x) => {
    const fx = x / scale;
    const x0 = Math.floor(fx);
    let tx = fx - x0;
    tx = tx * tx * (3 - 2 * tx);
    return grid[x0] * (1 - tx) + grid[x0 + 1] * tx;
  };
}

function noise2D(scale) {
  const gw = Math.ceil(WW / scale) + 2;
  const gh = Math.ceil(WH / scale) + 2;
  const grid = [];
  for (let y = 0; y < gh; y++) { grid[y] = []; for (let x = 0; x < gw; x++) grid[y][x] = rand(); }
  return (x, y) => {
    const fx = x / scale, fy = y / scale;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    let tx = fx - x0, ty = fy - y0;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = grid[y0][x0], b = grid[y0][x0 + 1], c = grid[y0 + 1][x0], d = grid[y0 + 1][x0 + 1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
}

function generateDungeonComplex(tiles, ww, wh) {
  const dw = Math.min(ww - 20, 50 + Math.floor(rand() * 30));
  const dh = 30 + Math.floor(rand() * 20);
  if (dw < 20 || dh < 15) return null;

  const dx = 10 + Math.floor(rand() * Math.max(1, ww - dw - 20));
  const dy = SURFACE + 40 + Math.floor(rand() * Math.max(1, wh - SURFACE - dh - 80));

  for (let cy = dy; cy < dy + dh; cy++) {
    for (let cx = dx; cx < dx + dw; cx++) tiles[cy][cx] = DUNGEON_WALL;
  }

  const targetRooms = 3 + Math.floor(rand() * 3);
  const rooms = [];
  const maxAttempts = 80;

  for (let attempt = 0; attempt < maxAttempts && rooms.length < targetRooms; attempt++) {
    const rw = 8 + Math.floor(rand() * 8);
    const rh = 5 + Math.floor(rand() * 6);
    const rx = dx + 2 + Math.floor(rand() * Math.max(1, dw - rw - 4));
    const ry = dy + 2 + Math.floor(rand() * Math.max(1, dh - rh - 4));

    let ok = true;
    for (const r of rooms) {
      if (!(rx + rw + 2 <= r.x || rx >= r.x + r.w + 2 || ry + rh + 2 <= r.y || ry >= r.y + r.h + 2)) {
        ok = false; break;
      }
    }
    if (ok) rooms.push({ x: rx, y: ry, w: rw, h: rh });
  }

  if (rooms.length === 0) {
    rooms.push({ x: dx + Math.floor((dw - 15) / 2), y: dy + Math.floor((dh - 10) / 2), w: Math.min(15, dw - 6), h: Math.min(10, dh - 6) });
  }

  for (const r of rooms) {
    for (let cy = r.y; cy < r.y + r.h; cy++)
      for (let cx = r.x; cx < r.x + r.w; cx++) tiles[cy][cx] = DUNGEON_FLOOR;
  }

  const sorted = [...rooms].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1];
    const b = sorted[i];
    const ax = a.x + Math.floor(a.w / 2), ay = a.y + Math.floor(a.h / 2);
    const bx = b.x + Math.floor(b.w / 2), by = b.y + Math.floor(b.h / 2);

    if (rand() < 0.5) {
      for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) {
        if (tiles[ay] && tiles[ay][x] === DUNGEON_WALL) tiles[ay][x] = DUNGEON_FLOOR;
        if (tiles[ay + 1] && tiles[ay + 1][x] === DUNGEON_WALL) tiles[ay + 1][x] = DUNGEON_FLOOR;
      }
      for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) {
        if (tiles[y] && tiles[y][bx] === DUNGEON_WALL) tiles[y][bx] = DUNGEON_FLOOR;
        if (tiles[y] && tiles[y][bx + 1] === DUNGEON_WALL) tiles[y][bx + 1] = DUNGEON_FLOOR;
      }
    } else {
      for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) {
        if (tiles[y] && tiles[y][ax] === DUNGEON_WALL) tiles[y][ax] = DUNGEON_FLOOR;
        if (tiles[y] && tiles[y][ax + 1] === DUNGEON_WALL) tiles[y][ax + 1] = DUNGEON_FLOOR;
      }
      for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) {
        if (tiles[by] && tiles[by][x] === DUNGEON_WALL) tiles[by][x] = DUNGEON_FLOOR;
        if (tiles[by + 1] && tiles[by + 1][x] === DUNGEON_WALL) tiles[by + 1][x] = DUNGEON_FLOOR;
      }
    }
  }

  const firstRoom = sorted[0] || rooms[0];
  const entX = firstRoom.x + Math.floor(firstRoom.w / 2);
  const entY = dy;
  for (let y = dy - 1; y < firstRoom.y; y++) {
    if (y >= 0 && y < wh && tiles[y]) {
      tiles[y][entX] = EMPTY;
      if (entX + 1 < ww) tiles[y][entX + 1] = EMPTY;
    }
  }

  for (const r of rooms) {
    const pots = 2 + Math.floor(rand() * 3);
    for (let p = 0; p < pots; p++) {
      const px = r.x + 1 + Math.floor(rand() * Math.max(1, r.w - 2));
      const py = r.y + r.h - 1;
      if (tiles[py] && tiles[py][px] === DUNGEON_FLOOR) tiles[py][px] = POT;
    }
  }
  const chestRoomCount = 1 + Math.floor(rand() * 2);
  const shuffled = [...rooms].sort(() => rand() - 0.5);
  for (let i = 0; i < Math.min(chestRoomCount, shuffled.length); i++) {
    const r = shuffled[i];
    const cx = r.x + 1 + Math.floor(rand() * Math.max(1, r.w - 2));
    const cy = r.y + r.h - 1;
    if (tiles[cy] && tiles[cy][cx] === DUNGEON_FLOOR) tiles[cy][cx] = CHEST;
  }

  let hasAltar = false;
  if (rand() < 0.02) {
    const shuffledRooms = [...rooms].sort(() => rand() - 0.5);
    let placed = false;
    for (const r of shuffledRooms) {
      for (let attempt = 0; attempt < 25 && !placed; attempt++) {
        const ax = r.x + 1 + Math.floor(rand() * Math.max(1, r.w - 2));
        const ay = r.y + 1 + Math.floor(rand() * Math.max(1, r.h - 2));
        if (tiles[ay] && tiles[ay][ax] === DUNGEON_FLOOR) {
          tiles[ay][ax] = ALTAR;
          placed = true; hasAltar = true;
        }
      }
      if (placed) break;
    }
  }
  return { x: dx, y: dy, w: dw, h: dh, rooms, entrance: { x: entX, y: entY }, hasAltar };
}

let _savedMonsters = [];
export function setSavedMonsters(m) { _savedMonsters = m || []; }
export function getSavedMonsters() { return _savedMonsters; }

export const world = {
  tiles: [],
  shade: [],
  dungeons: [],
  rareOres: [],
  heights: [], 
  temple: null,
  current: 'earth',
  worlds: {
    earth: { tiles: [], shade: [], dungeons: [], rareOres: [], heights: [], temple: null, seed: 0, generated: false, monsters: [], wh: WH_EARTH, ww: WW },
    moon:  { tiles: [], shade: [], dungeons: [], rareOres: [], heights: [], temple: null, seed: 0, generated: false, monsters: [], wh: WH_MOON, ww: WW },
    sky:   { tiles: [], shade: [], dungeons: [], rareOres: [], heights: [], temple: null, seed: 0, generated: false, monsters: [], wh: WH_SKY, ww: WW },
  },

  generateEarth() {
    setWorldSize(WW, WH_EARTH);
    _lastUsedSeed = _seed;
    const n1 = noise2D(8);   
    const n2 = noise2D(3.6); 
    const h1 = noise1D(100); 
    const h2 = noise1D(30);  

    const tiles = [], shade = [], dungeons = [], rareOres = [];
    
    const heights = [];
    let maxHeight = SURFACE;
    for (let x = 0; x < WW; x++) {
      let hVal = h1(x) * 0.6 + h2(x) * 0.4;
      hVal = Math.pow(hVal, 1.5); 
      const mHeight = SURFACE - Math.floor(hVal * 58); 
      heights[x] = mHeight;
      if (mHeight < maxHeight) maxHeight = mHeight;
    }

    const rareLimits = {
      [PLATINUM]:   Math.max(5, Math.floor(WW / 40)),
      [MITHRIL]:    Math.max(2, Math.floor(WW / 80)),
      [AETHERIUM]:  Math.max(1, Math.floor(WW / 150)),
      [STAR_SHARD]: Math.max(1, Math.floor(WW / 300)),
    };
    const rareCounts = { [PLATINUM]: 0, [MITHRIL]: 0, [AETHERIUM]: 0, [STAR_SHARD]: 0 };

    for (let y = 0; y < WH_EARTH; y++) {
      const rowT = [], rowS = [];
      for (let x = 0; x < WW; x++) {
        rowS[x] = rand();
        
        if (y < heights[x]) { rowT[x] = EMPTY; continue; }
        if (y >= WH_EARTH - 2) { rowT[x] = BEDROCK; continue; }

        const d = y - heights[x];

        if (d > 6 && n1(x, y) * 0.65 + n2(x, y) * 0.35 > 0.70) {
          rowT[x] = EMPTY;
          if (d >= 1000 && rand() < 0.15) rowT[x] = MAGMA_LIQUID;
          continue;
        }

        let t;
        if (d >= 1000) t = MAGMA_ROCK;
        else if (d >= 300) t = DEEP_SLATE;
        else if (d >= 100) t = ANDESITE;
        else if (d === 0) t = GRASS;
        else if (d < 10 && rand() < 0.85) t = DIRT;
        else t = STONE;

        if (d > 500 && d < 1000 && rand() < 0.07) t = GRAVEL;

        const r = rand();
        if (d >= 1000 && d <= 1500) {
          if (r < 0.002) t = ADAMANTITE;
          else if (r < 0.005) t = MAGMA_CRYSTAL;
          else if (r < 0.010) t = OBSIDIAN;
          else if (r < 0.022) t = SULFUR;
        } else {
          if (d > 800 && d <= 1300 && r < 0.001) t = RARE_OPAL;
          else if (d > 710 && d <= 1210 && r < 0.0025) t = LITHIUM;
          else if (d > 625 && d <= 1125 && r < 0.0045) t = TITANIUM;
          else if (d > 600 && d <= 1100 && r < 0.0075) t = OPAL;
          else if (d > 350 && d <= 850 && r < 0.0115) t = FLUORITE;
          else if (d > 250 && d <= 750 && r < 0.0165) t = KYANITE;
          else if (d > 100 && d <= 600 && r < 0.0225) t = NEORITE;
          else if (d > 70 && d <= 570 && r < 0.0295) t = DIAMOND;
          else if (d > 65 && d <= 565 && r < 0.0375) t = UVAROVITE;
          else if (d > 35 && d <= 535 && r < 0.0495) t = rand() < 0.5 ? RUBY : GOLD;
          else if (d > 12 && d <= 512 && r < 0.0695) t = IRON;
          else if (d > 2 && d <= 502 && r < 0.0995) t = COAL;
        }

        if (t !== EMPTY && t !== MAGMA_LIQUID) {
          let rareTile = null;
          if (d >= 20 && d < 100 && rareCounts[PLATINUM] < rareLimits[PLATINUM] && rand() < 0.0003) rareTile = PLATINUM;
          else if (d >= 100 && d < 300 && rareCounts[MITHRIL] < rareLimits[MITHRIL] && rand() < 0.0001) rareTile = MITHRIL;
          else if (d >= 300 && d < 1000 && rareCounts[AETHERIUM] < rareLimits[AETHERIUM] && rand() < 0.000015) rareTile = AETHERIUM;
          else if (d >= 1000 && d <= 1500 && rareCounts[STAR_SHARD] < rareLimits[STAR_SHARD] && rand() < 0.00001) rareTile = STAR_SHARD;
          if (rareTile) { t = rareTile; rareCounts[rareTile]++; rareOres.push({ type: rareTile, x, y }); }
        }
        rowT[x] = t;
      }
      tiles[y] = rowT;
      shade[y] = rowS;
    }

    const dungeonCount = Math.max(1, Math.floor(WW / 200));
    for (let i = 0; i < dungeonCount; i++) {
      const d = generateDungeonComplex(tiles, WW, WH_EARTH);
      if (d) dungeons.push(d);
    }

    for (let y = 0; y < WH_EARTH; y++) {
      tiles[y][0] = BEDROCK;
      tiles[y][WW - 1] = BEDROCK;
    }

    this.worlds.earth = { tiles, shade, dungeons, rareOres, heights, temple: null, seed: _lastUsedSeed, generated: true, monsters: [], wh: WH_EARTH, ww: WW };
  },

  generateMoon() {
    setWorldSize(WW, WH_MOON);
    const n1 = noise2D(10);
    const n2 = noise2D(4);
    const h1 = noise1D(60);
    const tiles = [], shade = [], rareOres = [];

    const heights = [];
    let highestX = 0;
    let highestY = WH_MOON;

    for (let x = 0; x < WW; x++) {
      let hVal = h1(x);
      const offset = Math.floor((hVal - 0.5) * 40); 
      const mHeight = SURFACE + offset;
      heights[x] = mHeight;
      if (mHeight < highestY) { highestY = mHeight; highestX = x; }
    }

    for (let y = 0; y < WH_MOON; y++) {
      const rowT = [], rowS = [];
      for (let x = 0; x < WW; x++) {
        rowS[x] = rand();
        if (y < heights[x]) { rowT[x] = EMPTY; continue; }
        if (y >= WH_MOON - 2) { rowT[x] = BEDROCK; continue; }

        const d = y - heights[x];
        if (d > 4 && n1(x, y) * 0.7 + n2(x, y) * 0.3 > 0.72) { rowT[x] = EMPTY; continue; }

        let t;
        if (d >= 1500) t = MOON_CRYSTAL_ROCK;
        else if (d >= 1000) t = MOON_BASALT;
        else if (d >= 500) t = MOON_ROCK;
        else t = MOON_REGOLITH;

        rowT[x] = t;
      }
      tiles[y] = rowT;
      shade[y] = rowS;
    }

    const targets = [
      { type: LUNAR_TITANIUM, count: 800, minD: 30, maxD: 490 },
      { type: SELENIUM,       count: 300, minD: 50, maxD: 490 },
      { type: LUNAR_ICE,      count: 80,  minD: 20, maxD: 490 },
      { type: REGOLITH_CRYSTAL, count: 50, minD: 510, maxD: 990 },
      { type: ANORTHOSITE,      count: 30, minD: 510, maxD: 990 },
      { type: SINGULARITY,      count: 1,  minD: 510, maxD: 990 },
      { type: HELIUM3,            count: 20, minD: 1010, maxD: 1490 },
      { type: STARDUST,           count: 18, minD: 1010, maxD: 1490 },
      { type: SINGULARITY,        count: 1,  minD: 1010, maxD: 1490 },
      { type: PRIMORDIAL_CRYSTAL, count: 1,  minD: 1010, maxD: 1490 },
      { type: COSMORIN,           count: 10, minD: 1510, maxD: 1990 },
      { type: QUANTUM_SHARD,      count: 6,  minD: 1510, maxD: 1990 },
      { type: DARK_MATTER,        count: 3,  minD: 1510, maxD: 1990 },
      { type: SINGULARITY,        count: 1,  minD: 1510, maxD: 1990 },
      { type: PRIMORDIAL_CRYSTAL, count: 1,  minD: 1510, maxD: 1990 },
      { type: UNIVERSE_CORE,      count: 1,  minD: 1510, maxD: 1990 },
      { type: ANTIMATTER,         count: 1,  minD: 1510, maxD: 1990 },
      { type: MONAD,              count: 1,  minD: 1510, maxD: 1990 },
    ];

    for (const tgt of targets) {
      let placed = 0;
      let attempts = 0;
      const maxAttempts = tgt.count * 300;
      while (placed < tgt.count && attempts < maxAttempts) {
        attempts++;
        const x = 1 + Math.floor(rand() * (WW - 2));
        const d = tgt.minD + Math.floor(rand() * (tgt.maxD - tgt.minD));
        const y = heights[x] + d;
        if (y < 0 || y >= WH_MOON - 2) continue;
        const t = tiles[y][x];
        if (t !== MOON_REGOLITH && t !== MOON_ROCK && t !== MOON_BASALT && t !== MOON_CRYSTAL_ROCK) continue;
        tiles[y][x] = tgt.type;
        rareOres.push({ type: tgt.type, x, y });
        placed++;
      }
    }

    // Генерируем лестницу храма на самой высокой точке
    let temple = null;
    if (rand() < 0.10) { // 10% шанс
      temple = { x: highestX, y: highestY };
      for (let i = 0; i < 25; i++) {
        if (highestY - i >= 0) {
          tiles[highestY - i][highestX] = STAIRCASE;
        }
      }
    }

    for (let y = 0; y < WH_MOON; y++) {
      tiles[y][0] = BEDROCK;
      tiles[y][WW - 1] = BEDROCK;
    }
    this.worlds.moon = { tiles, shade, dungeons: [], rareOres, heights, temple, seed: _seed, generated: true, monsters: [], wh: WH_MOON, ww: WW };
  },

  generateSky() {
    setWorldSize(WW, WH_SKY);
    const tiles = [], shade = [];
    const heights = new Array(WW).fill(WH_SKY - 20); // Пол на высоте WH_SKY-20
    
    for (let y = 0; y < WH_SKY; y++) {
      const rowT = [], rowS = [];
      for (let x = 0; x < WW; x++) {
        rowS[x] = rand();
        if (y >= WH_SKY - 20) {
          rowT[x] = CLOUD_BLOCK;
        } else {
          // Случайные облака
          if (rand() < 0.02) rowT[x] = CLOUD_BLOCK;
          else rowT[x] = EMPTY;
        }
      }
      tiles[y] = rowT;
      shade[y] = rowS;
    }
    
    this.worlds.sky = { tiles, shade, dungeons: [], rareOres: [], heights, temple: null, seed: _seed, generated: true, monsters: [], wh: WH_SKY, ww: WW };
  },

  switchTo(target) {
    if (!this.worlds[target]) return false;

    if (target === this.current) {
      const cur = this.worlds[target];
      this.tiles = cur.tiles;
      this.shade = cur.shade;
      this.dungeons = cur.dungeons;
      this.rareOres = cur.rareOres;
      this.heights = cur.heights || [];
      this.temple = cur.temple;
      _savedMonsters = cur.monsters || [];
      setWorldSize(cur.ww || WW, cur.wh || WH);
      return true;
    }

    const cur = this.worlds[this.current];
    cur.tiles = this.tiles;
    cur.shade = this.shade;
    cur.dungeons = this.dungeons;
    cur.rareOres = this.rareOres;
    cur.heights = this.heights;
    cur.temple = this.temple;
    cur.monsters = _savedMonsters || [];
    cur.ww = WW;
    cur.wh = WH;

    this.current = target;
    const next = this.worlds[target];
    this.tiles = next.tiles;
    this.shade = next.shade;
    this.dungeons = next.dungeons;
    this.rareOres = next.rareOres;
    this.heights = next.heights || [];
    this.temple = next.temple;
    _savedMonsters = next.monsters || [];
    setWorldSize(next.ww || WW, next.wh || WH);
    return true;
  },

  rebuildRareOres() {
    this.rareOres = [];
    for (let y = 0; y < WH; y++) {
      if (!this.tiles[y]) continue;
      for (let x = 0; x < WW; x++) {
        const t = this.tiles[y][x];
        if (INFO[t] && INFO[t].rare) this.rareOres.push({ type: t, x, y });
      }
    }
  },

  get(x, y) {
    if (!inBounds(x, y)) return BEDROCK;
    return this.tiles[y][x];
  },
  set(x, y, t) {
    if (inBounds(x, y)) this.tiles[y][x] = t;
  },
  isAir(x, y) {
    if (y < 0) return true;
    if (!inBounds(x, y)) return false;
    const t = this.tiles[y][x];
    return t === EMPTY || t === POT || t === CHEST;
  },
  hash(x, y, n) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(n | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  },
  isDungeonLooted(d) {
    for (let y = d.y; y < d.y + d.h; y++) {
      for (let x = d.x; x < d.x + d.w; x++) {
        const t = this.get(x, y);
        if (t === POT || t === CHEST || t === ALTAR) return false;
      }
    }
    return true;
  },
  
  getSurfaceY(x) {
    if (x < 0 || x >= WW) return SURFACE;
    if (this.heights && this.heights[x] !== undefined) return this.heights[x];
    for (let y = 0; y < WH; y++) {
      if (!this.tiles[y]) continue;
      const t = this.tiles[y][x];
      if (t !== EMPTY && t !== POT && t !== CHEST && t !== MAGMA_LIQUID) return y;
    }
    return SURFACE;
  }
};