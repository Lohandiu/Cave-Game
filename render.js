// render.js — ПОЛНАЯ ЗАМЕНА
import { 
  TILE, WW, WH, EMPTY, INFO, SURFACE, GRAVEL, SLATE_BASE, DEEP_SLATE, DIRT, GRASS, STONE, ANDESITE, 
  DUNGEON_WALL, DUNGEON_FLOOR, POT, CHEST, IRON, GOLD, DIAMOND, COAL, COMPASS, ALTAR,
  MAGMA_ROCK, MAGMA_BASE, ADAMANTITE, SULFUR, OBSIDIAN, MAGMA_CRYSTAL, MAGMA_LIQUID,
  MOON_REGOLITH, MOON_ROCK, MOON_BASALT, MOON_CRYSTAL_ROCK, BEDROCK, DRILLS, STAIRCASE, CLOUD_BLOCK,
  TORCH
} from './config.js';
import { world } from './world.js';
import { player, state, pickSpeed, lightR, getBaseMiningSpeed, otherPlayers } from './game.js';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const darkCanvas = document.createElement('canvas');
const dctx = darkCanvas.getContext('2d');

const TEX_SIZE = TILE;
const TEX_VARIANTS = 4;
const rockTexCache = new Map();
const oreOverlayCache = new Map();
let texturesReady = false;

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function edgeShade(c, S) {
  const g1 = c.createLinearGradient(0, 0, 0, 4);
  g1.addColorStop(0, 'rgba(255,255,255,0.10)');
  g1.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g1; c.fillRect(0, 0, S, 4);
  const g2 = c.createLinearGradient(0, S - 4, 0, S);
  g2.addColorStop(0, 'rgba(0,0,0,0)');
  g2.addColorStop(1, 'rgba(0,0,0,0.28)');
  c.fillStyle = g2; c.fillRect(0, S - 4, S, 4);
}

function genCrack(c, S, color, width) {
  c.strokeStyle = color; c.lineWidth = width;
  let x = Math.random() < 0.5 ? Math.random() * S : 0;
  let y = x === 0 ? Math.random() * S : 0;
  c.beginPath(); c.moveTo(x, y);
  for (let i = 0; i < 4; i++) {
    x += (Math.random() - 0.5) * S * 0.45;
    y += (Math.random() - 0.5) * S * 0.45;
    c.lineTo(x, y);
  }
  c.stroke();
}

function drawCrystal(c, x, y, size, color1, color2) {
  c.save();
  c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,0.45)';
  c.beginPath();
  c.moveTo(0, -size); c.lineTo(size * 0.7, 0);
  c.lineTo(0, size); c.lineTo(-size * 0.7, 0);
  c.closePath(); c.fill();
  c.fillStyle = color1;
  c.beginPath();
  c.moveTo(0, -size + 1); c.lineTo(size * 0.6, 0);
  c.lineTo(0, size - 1); c.lineTo(-size * 0.6, 0);
  c.closePath(); c.fill();
  c.fillStyle = color2 || '#fff';
  c.beginPath();
  c.moveTo(-size * 0.25, -size + 2);
  c.lineTo(size * 0.15, -size * 0.4);
  c.lineTo(0, size * 0.2);
  c.lineTo(-size * 0.3, -size * 0.2);
  c.closePath(); c.fill();
  c.restore();
}

function genStone(c, S) {
  c.fillStyle = '#5b5e66'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 6; i++) {
    c.fillStyle = ['#4a4d55', '#6a6d75', '#55585f', '#62656d'][i % 4];
    const r = 3 + Math.random() * 5;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  for (let i = 0; i < 40; i++) {
    c.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.08)';
    const sz = 1 + Math.floor(Math.random() * 2);
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), sz, sz);
  }
  genCrack(c, S, 'rgba(0,0,0,0.35)', 1.5);
  edgeShade(c, S);
}

function genDirt(c, S) {
  c.fillStyle = '#7a4f2a'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 30; i++) {
    c.fillStyle = ['#5a351a', '#8a5f3a', '#6a4524', '#966a42'][i % 4];
    const r = 1.5 + Math.random() * 3;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  for (let i = 0; i < 25; i++) {
    c.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,200,150,0.08)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
  edgeShade(c, S);
}

function genGrass(c, S) {
  genDirt(c, S);
  const gh = Math.floor(S * 0.35);
  c.fillStyle = '#3f8c2c';
  c.fillRect(0, 0, S, gh);
  for (let i = 0; i < 14; i++) {
    c.fillStyle = ['#2f6b1c', '#4f9c3c', '#5aad46', '#387f24'][i % 4];
    c.fillRect(Math.random() * S, Math.random() * gh, 1, 2 + Math.random() * 4);
  }
  for (let i = 0; i < 10; i++) {
    c.fillStyle = Math.random() < 0.5 ? '#2f6b1c' : '#5aad46';
    c.fillRect(Math.random() * S, gh - 2 + Math.random() * 3, 1, 1);
  }
  edgeShade(c, S);
}

function genAndesite(c, S) {
  c.fillStyle = '#4a4e54'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 10; i++) {
    c.fillStyle = ['#3c4046', '#5a5e64', '#43474d', '#52565c'][i % 4];
    const r = 2 + Math.random() * 4;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  for (let i = 0; i < 16; i++) {
    c.fillStyle = 'rgba(210,210,220,0.22)';
    const sz = 1 + Math.floor(Math.random() * 2);
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), sz, sz);
  }
  for (let i = 0; i < 20; i++) {
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
  genCrack(c, S, 'rgba(0,0,0,0.3)', 1);
  edgeShade(c, S);
}

function genSlate(c, S) {
  c.fillStyle = '#3b3d42'; c.fillRect(0, 0, S, S);
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const y = Math.floor((i / bands) * S);
    const h = 2 + Math.floor(Math.random() * 3);
    c.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(120,125,135,0.16)';
    c.fillRect(0, y, S, h);
  }
  for (let i = 0; i < 18; i++) {
    c.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.28)' : 'rgba(150,155,165,0.14)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1 + Math.floor(Math.random() * 2), 1);
  }
  edgeShade(c, S);
}

function genGravel(c, S) {
  c.fillStyle = '#6b6b6b'; c.fillRect(0, 0, S, S);
  const colors = ['#808080', '#5a5a5a', '#4a4a4a', '#7a7a7a', '#999999', '#606060', '#888'];
  for (let i = 0; i < 25; i++) {
    c.fillStyle = colors[i % colors.length];
    const r = 2 + Math.random() * 4;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  for (let i = 0; i < 12; i++) {
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
  edgeShade(c, S);
}

function genMagmaRock(c, S) {
  c.fillStyle = '#2a0a08'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = ['#3d1111', '#1a0606', '#4a1818', '#2e0c0c'][i % 4];
    const r = 3 + Math.random() * 5;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  const veins = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < veins; i++) {
    c.strokeStyle = 'rgba(255,100,0,0.32)';
    c.lineWidth = 3;
    let x = Math.random() * S, y = Math.random() * S;
    c.beginPath(); c.moveTo(x, y);
    for (let j = 0; j < 3; j++) {
      x += (Math.random() - 0.5) * S * 0.6;
      y += (Math.random() - 0.5) * S * 0.6;
      c.lineTo(x, y);
    }
    c.stroke();
    c.strokeStyle = ['#ff5500', '#ff7700', '#ffaa00'][i % 3];
    c.lineWidth = 1 + Math.random();
    c.stroke();
  }
  edgeShade(c, S);
}

function genMagmaLiquid(c, S) {
  c.fillStyle = '#ff5500'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 15; i++) {
    c.fillStyle = ['#ff7700', '#ffaa00', '#ff3300', '#ffcc00'][i % 4];
    const r = 2 + Math.random() * 5;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  for (let i = 0; i < 6; i++) {
    c.fillStyle = 'rgba(255,255,200,0.75)';
    const r = 1 + Math.random() * 2;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  edgeShade(c, S);
}

function genMoonRegolith(c, S) {
  c.fillStyle = '#3a3a42'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 55; i++) {
    c.fillStyle = ['#2a2a30', '#4a4a52', '#3e3e46', '#36363e'][i % 4];
    const sz = 1 + Math.floor(Math.random() * 2);
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), sz, sz);
  }
  if (Math.random() < 0.6) {
    const cx = 4 + Math.random() * (S - 8);
    const cy = 4 + Math.random() * (S - 8);
    const r = 3 + Math.random() * 4;
    c.fillStyle = '#1a1a20';
    c.beginPath(); c.arc(cx, cy, r, 0, 6.28); c.fill();
    c.strokeStyle = 'rgba(190,190,210,0.32)';
    c.lineWidth = 1;
    c.beginPath(); c.arc(cx, cy, r, 0, 6.28); c.stroke();
  }
  edgeShade(c, S);
}

function genMoonRock(c, S) {
  c.fillStyle = '#2e2e36'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 6; i++) {
    c.fillStyle = ['#3a3a42', '#22222a', '#33333b', '#28282f'][i % 4];
    const r = 3 + Math.random() * 5;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  for (let i = 0; i < 22; i++) {
    c.fillStyle = 'rgba(0,0,0,0.42)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
  genCrack(c, S, 'rgba(0,0,0,0.35)', 1);
  edgeShade(c, S);
}

function genMoonBasalt(c, S) {
  c.fillStyle = '#22222a'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) {
    const x = Math.floor((i / 4) * S + Math.random() * 3);
    c.fillStyle = 'rgba(0,0,0,0.45)';
    c.fillRect(x, 0, 1, S);
  }
  for (let i = 0; i < 16; i++) {
    c.fillStyle = 'rgba(120,120,140,0.2)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
  edgeShade(c, S);
}

function genMoonCrystalRock(c, S) {
  c.fillStyle = '#1a1a24'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 5; i++) {
    c.fillStyle = ['#232332', '#14141c', '#2a2a3a'][i % 3];
    const r = 4 + Math.random() * 5;
    c.beginPath(); c.arc(Math.random() * S, Math.random() * S, r, 0, 6.28); c.fill();
  }
  for (let i = 0; i < 4; i++) {
    drawCrystal(c, 4 + Math.random() * (S - 8), 4 + Math.random() * (S - 8),
                3 + Math.random() * 4, '#7c3aed', '#c084fc');
  }
  edgeShade(c, S);
}

function genDungeonWall(c, S) {
  c.fillStyle = '#2a2a2a'; c.fillRect(0, 0, S, S);
  const bh = Math.floor(S / 3);
  c.strokeStyle = '#111'; c.lineWidth = 1;
  for (let row = 0; row < 3; row++) {
    const y = row * bh + 0.5;
    c.beginPath(); c.moveTo(0, y); c.lineTo(S, y); c.stroke();
    const offset = row % 2 === 0 ? 0 : Math.floor(S / 2);
    for (let x = offset; x < S; x += Math.floor(S / 2)) {
      c.beginPath(); c.moveTo(x + 0.5, y); c.lineTo(x + 0.5, y + bh); c.stroke();
    }
  }
  for (let i = 0; i < 20; i++) {
    c.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.05)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
}

function genDungeonFloor(c, S) {
  c.fillStyle = '#222'; c.fillRect(0, 0, S, S);
  c.strokeStyle = '#333'; c.lineWidth = 1;
  c.strokeRect(0.5, 0.5, S - 1, S - 1);
  for (let i = 0; i < 15; i++) {
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
  for (let i = 0; i < 5; i++) {
    c.fillStyle = 'rgba(255,255,255,0.05)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
}

function genBedrock(c, S) {
  c.fillStyle = '#15151a'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 12; i++) {
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 2, 2);
  }
  for (let i = 0; i < 6; i++) {
    c.fillStyle = 'rgba(45,45,55,0.5)';
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
}

function genOreOverlay(c, S, type) {
  const info = INFO[type];
  const isRare = info.rare;
  const c1 = info.ore, c2 = info.ore2 || info.ore;
  const count = isRare ? 5 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 3);

  if (isRare) {
    const grd = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    grd.addColorStop(0, `${c1}30`);
    grd.addColorStop(0.7, `${c1}10`);
    grd.addColorStop(1, `${c1}00`);
    c.fillStyle = grd;
    c.fillRect(0, 0, S, S);
  }

  for (let i = 0; i < count; i++) {
    const x = 5 + Math.random() * (S - 10);
    const y = 5 + Math.random() * (S - 10);
    const sz = isRare ? 3 + Math.random() * 3 : 2 + Math.random() * 2.5;
    drawCrystal(c, x, y, sz, c1, c2);
  }

  for (let i = 0; i < (isRare ? 12 : 8); i++) {
    c.fillStyle = Math.random() < 0.6 ? c1 : c2;
    c.globalAlpha = 0.5 + Math.random() * 0.5;
    c.fillRect(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 1, 1);
  }
  c.globalAlpha = 1;
}

function genPotOverlay(c, S) {
  const cx = S / 2, cy = S / 2;
  c.fillStyle = 'rgba(0,0,0,0.4)';
  c.beginPath(); c.ellipse(cx, cy + S * 0.28, S * 0.28, S * 0.08, 0, 0, 6.28); c.fill();
  c.fillStyle = '#8b4513';
  c.beginPath();
  c.moveTo(cx - S * 0.28, cy - S * 0.1);
  c.quadraticCurveTo(cx - S * 0.35, cy + S * 0.25, cx, cy + S * 0.28);
  c.quadraticCurveTo(cx + S * 0.35, cy + S * 0.25, cx + S * 0.28, cy - S * 0.1);
  c.closePath(); c.fill();
  c.fillStyle = '#a0522d';
  c.fillRect(cx - S * 0.3, cy - S * 0.15, S * 0.6, S * 0.08);
  c.fillStyle = '#5a2d0a';
  c.fillRect(cx - S * 0.18, cy - S * 0.22, S * 0.36, S * 0.08);
  c.fillStyle = 'rgba(255,200,150,0.35)';
  c.beginPath(); c.ellipse(cx - S * 0.1, cy + S * 0.05, S * 0.05, S * 0.12, -0.3, 0, 6.28); c.fill();
}

function genChestOverlay(c, S) {
  const cx = S / 2, cy = S / 2;
  c.fillStyle = 'rgba(0,0,0,0.4)';
  c.beginPath(); c.ellipse(cx, cy + S * 0.32, S * 0.34, S * 0.08, 0, 0, 6.28); c.fill();
  c.fillStyle = '#8b5a2b';
  c.fillRect(cx - S * 0.3, cy - S * 0.1, S * 0.6, S * 0.4);
  c.fillStyle = '#a0522d';
  c.fillRect(cx - S * 0.32, cy - S * 0.28, S * 0.64, S * 0.2);
  c.strokeStyle = '#4a2a0a'; c.lineWidth = 1;
  c.strokeRect(cx - S * 0.32, cy - S * 0.28, S * 0.64, S * 0.58);
  c.fillStyle = '#ffd700';
  c.fillRect(cx - S * 0.06, cy - S * 0.04, S * 0.12, S * 0.12);
  c.fillStyle = '#b8860b';
  c.fillRect(cx - S * 0.02, cy, S * 0.04, S * 0.06);
  c.fillStyle = 'rgba(255,220,180,0.25)';
  c.fillRect(cx - S * 0.28, cy - S * 0.26, S * 0.56, 2);
}

function genAltarOverlay(c, S) {
  const cx = S / 2;
  c.fillStyle = '#5a3a0a';
  c.fillRect(cx - S * 0.35, S * 0.7, S * 0.7, S * 0.25);
  c.fillStyle = '#8b6914';
  c.fillRect(cx - S * 0.3, S * 0.55, S * 0.6, S * 0.15);
  c.fillStyle = '#ffd23f';
  c.beginPath();
  c.moveTo(cx - S * 0.3, S * 0.55);
  c.lineTo(cx + S * 0.3, S * 0.55);
  c.lineTo(cx + S * 0.2, S * 0.35);
  c.lineTo(cx - S * 0.2, S * 0.35);
  c.closePath(); c.fill();
  c.fillStyle = '#fff8b0';
  c.beginPath(); c.arc(cx, S * 0.45, S * 0.12, 0, 6.28); c.fill();
  c.fillStyle = '#ffd700';
  c.beginPath(); c.arc(cx - S * 0.03, S * 0.43, S * 0.05, 0, 6.28); c.fill();
}

function genStaircase(c, S) {
  c.fillStyle = 'rgba(0,0,0,0.4)';
  c.fillRect(2, S - 4, S - 4, 4);
  c.fillStyle = '#c084fc';
  c.beginPath();
  c.moveTo(4, S - 4);
  c.lineTo(S - 4, S - 4);
  c.lineTo(S - 4, S - 12);
  c.lineTo(4, S - 12);
  c.fill();
  c.fillStyle = '#a855f7';
  c.fillRect(4, S - 20, S - 8, 8);
  c.fillStyle = '#9333ea';
  c.fillRect(4, S - 28, S - 8, 8);
  c.strokeStyle = '#fff';
  c.lineWidth = 1;
  c.strokeRect(4.5, S - 28.5, S - 9, 24);
}

function genCloudBlock(c, S) {
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.beginPath();
  c.arc(S/2, S/2, S/2.5, 0, 6.28);
  c.arc(S/4, S/2, S/3, 0, 6.28);
  c.arc(S*3/4, S/2, S/3, 0, 6.28);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.4)';
  c.beginPath(); c.arc(S/2, S/2 + 4, S/2.8, 0, 6.28); c.fill();
}

function genTorch(c, S) {
  const cx = S / 2;
  c.fillStyle = '#5a3a1a';
  c.fillRect(cx - 2, S * 0.4, 4, S * 0.5);
  c.fillStyle = '#222';
  c.fillRect(cx - 4, S * 0.3, 8, 8);
  c.fillStyle = '#ff8800';
  c.beginPath();
  c.moveTo(cx - 6, S * 0.3);
  c.quadraticCurveTo(cx, S * 0.05 + Math.random() * 5, cx + 6, S * 0.3);
  c.closePath(); c.fill();
  c.fillStyle = '#ffcc00';
  c.beginPath();
  c.moveTo(cx - 3, S * 0.3);
  c.quadraticCurveTo(cx, S * 0.15, cx + 3, S * 0.3);
  c.closePath(); c.fill();
}

function pickRockForOre(type, depth) {
  const info = INFO[type];
  if (!info) return STONE;
  const base = info.base;
  if (base === INFO[MAGMA_ROCK].base) return MAGMA_ROCK;
  if (base === INFO[ANDESITE].base) return ANDESITE;
  if (base === INFO[DEEP_SLATE].base) return DEEP_SLATE;
  if (base === INFO[MOON_REGOLITH].base) return MOON_REGOLITH;
  if (base === INFO[MOON_ROCK].base) return MOON_ROCK;
  if (base === INFO[MOON_BASALT].base) return MOON_BASALT;
  if (base === INFO[MOON_CRYSTAL_ROCK].base) return MOON_CRYSTAL_ROCK;
  if (depth >= 1000) return MAGMA_ROCK;
  if (depth >= 300) return DEEP_SLATE;
  if (depth >= 100) return ANDESITE;
  return STONE;
}

function buildTextureCache() {
  const rockGens = {
    [GRASS]: genGrass, [DIRT]: genDirt, [STONE]: genStone, [ANDESITE]: genAndesite,
    [DEEP_SLATE]: genSlate, [GRAVEL]: genGravel, [MAGMA_ROCK]: genMagmaRock,
    [MAGMA_LIQUID]: genMagmaLiquid, [MOON_REGOLITH]: genMoonRegolith,
    [MOON_ROCK]: genMoonRock, [MOON_BASALT]: genMoonBasalt,
    [MOON_CRYSTAL_ROCK]: genMoonCrystalRock, [DUNGEON_WALL]: genDungeonWall,
    [DUNGEON_FLOOR]: genDungeonFloor, [BEDROCK]: genBedrock,
    [STAIRCASE]: genStaircase, [CLOUD_BLOCK]: genCloudBlock, [TORCH]: genTorch
  };

  for (const typeStr in rockGens) {
    const type = Number(typeStr);
    const arr = [];
    for (let v = 0; v < TEX_VARIANTS; v++) {
      const cv = makeCanvas(TEX_SIZE);
      rockGens[type](cv.getContext('2d'), TEX_SIZE);
      arr.push(cv);
    }
    rockTexCache.set(type, arr);
  }

  for (const typeStr in INFO) {
    const type = Number(typeStr);
    if (!INFO[type].ore) continue;
    const arr = [];
    for (let v = 0; v < TEX_VARIANTS; v++) {
      const cv = makeCanvas(TEX_SIZE);
      genOreOverlay(cv.getContext('2d'), TEX_SIZE, type);
      arr.push(cv);
    }
    oreOverlayCache.set(type, arr);
  }

  for (const type of [POT, CHEST, ALTAR]) {
    const arr = [];
    for (let v = 0; v < TEX_VARIANTS; v++) {
      const cv = makeCanvas(TEX_SIZE);
      const cx = cv.getContext('2d');
      if (type === POT) genPotOverlay(cx, TEX_SIZE);
      else if (type === CHEST) genChestOverlay(cx, TEX_SIZE);
      else genAltarOverlay(cx, TEX_SIZE);
      arr.push(cv);
    }
    oreOverlayCache.set(type, arr);
  }
}

function ensureTextures() {
  if (texturesReady) return;
  buildTextureCache();
  texturesReady = true;
}

function drawOreFallback(c, type, sx, sy, TS, x, y, info) {
  const dot = Math.max(3, Math.round(TS / 6)), pad = Math.round(TS / 8);
  const range = Math.max(1, TS - pad * 2 - dot);
  for (let i = 0; i < 5; i++) {
    const a = world.hash(x, y, i * 3 + 1), b = world.hash(x, y, i * 3 + 2);
    const px = sx + pad + Math.floor(a * range), py = sy + pad + Math.floor(b * range);
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(px - 1, py - 1, dot + 2, dot + 2);
    c.fillStyle = info.ore; c.fillRect(px, py, dot, dot);
    if (info.ore2) { c.fillStyle = info.ore2; c.fillRect(px + dot / 3, py + dot / 3, dot / 1.5, dot / 1.5); }
  }
}

export const cam = { x: 0, y: 0 };
let cw = 0, ch = 0, dpr = 1;
let cutsceneStars = null;

export function resize() {
  const rect = document.getElementById('stage').getBoundingClientRect();
  dpr = window.devicePixelRatio || 1;
  cw = Math.max(200, Math.floor(rect.width));
  ch = Math.max(200, Math.floor(rect.height));
  canvas.width = Math.floor(cw * dpr); canvas.height = Math.floor(ch * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
  darkCanvas.width = canvas.width; darkCanvas.height = canvas.height;
  dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function bgAt(y) {
  if (world.current === 'moon') return '#050510';
  if (world.current === 'sky') return '#87CEEB';
  
  const t = state.timeOfDay;
  
  let topColor = '#4facfe', botColor = '#7ec0ee';
  
  if (t < 0.05) { // Рассвет (0 - 0.05)
    const p = t / 0.05;
    topColor = `rgb(${Math.floor(20 + p * 60)}, ${Math.floor(30 + p * 140)}, ${Math.floor(80 + p * 160)})`;
  } else if (t < 0.55) { // День (0.05 - 0.55)
    topColor = '#4facfe'; botColor = '#7ec0ee';
  } else if (t < 0.625) { // Закат (0.55 - 0.625)
    const p = (t - 0.55) / 0.075;
    topColor = `rgb(${Math.floor(79 - p * 50)}, ${Math.floor(172 - p * 120)}, ${Math.floor(254 - p * 150)})`;
  } else { // Ночь (0.625 - 1.0)
    topColor = '#0a0a1a'; botColor = '#101025';
  }
  
  if (y < SURFACE - 20) return topColor;
  if (y < SURFACE) return botColor;
  if (y < SURFACE + 30) return '#5b8db8';
  if (y < 300) return '#1f2937';
  return '#0b0b10';
}

function drawEnvironment() {
  if (world.current !== 'earth') return;

  const localSurface = world.getSurfaceY(player.tx);
  const depth = Math.max(0, player.py - localSurface);
  if (depth > 30) return;

  const envAlpha = Math.max(0, 1 - (depth - 10) / 20);
  ctx.globalAlpha = envAlpha;

  const t = state.timeOfDay;
  if (t < 0.625) { // День (Солнце)
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(cw - 100, 100 - t * 200, 40, 0, 6.28);
    ctx.fill();
  } else { // Ночь (Луна)
    ctx.fillStyle = '#e0e0e0';
    ctx.beginPath();
    ctx.arc(cw - 100, 100 - (t - 0.625) * 200, 30, 0, 6.28);
    ctx.fill();
    
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 50; i++) {
      const sx = (i * 137) % cw;
      const sy = (i * 73) % (ch * 0.5);
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  if (t > 0.05 && t < 0.55) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    const time = performance.now() / 1000;
    for (let i = 0; i < 5; i++) {
      const cx = ((time * 20 + i * 200) % (cw + 200)) - 100;
      const cy = 150 + i * 40;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, 6.28);
      ctx.arc(cx + 25, cy - 10, 25, 0, 6.28);
      ctx.arc(cx - 25, cy - 5, 20, 0, 6.28);
      ctx.fill();
    }
    
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const bx = ((time * 40 + i * 150) % (cw + 100)) - 50;
      const by = 250 + Math.sin(time + i) * 20;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by);
      ctx.quadraticCurveTo(bx - 5, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 5, by - 5, bx + 10, by);
      ctx.stroke();
    }
  }

  ctx.globalAlpha = 1.0;
}

function drawTile(type, x, y, TS) {
  const sx = Math.round(x * TS - cam.x), sy = Math.round(y * TS - cam.y);
  const info = INFO[type];
  if (!info) return;
  
  const localSurface = world.getSurfaceY(x);
  const depth = Math.max(0, y - localSurface);

  let rockType = type;
  let overlayType = null;

  if (info.ore) {
    rockType = pickRockForOre(type, depth);
    overlayType = type;
  } else if (type === POT || type === CHEST || type === ALTAR) {
    rockType = DUNGEON_FLOOR;
    overlayType = type;
  }

  const variant = Math.floor(world.hash(x, y, 7) * TEX_VARIANTS);

  const rockArr = rockTexCache.get(rockType);
  if (rockArr && rockArr[variant]) {
    ctx.drawImage(rockArr[variant], sx, sy, TS, TS);
  } else {
    ctx.fillStyle = info.base;
    ctx.fillRect(sx, sy, TS, TS);
  }

  if (overlayType) {
    const ovArr = oreOverlayCache.get(overlayType);
    const ovTex = ovArr && ovArr[variant];
    const ovInfo = INFO[overlayType];

    if (ovTex) {
      if (ovInfo.rare) {
        const pulse = 0.65 + Math.sin(performance.now() / 200 + x * 0.5 + y * 0.7) * 0.35;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.drawImage(ovTex, sx, sy, TS, TS);
        ctx.restore();
        if (ovInfo.ore) {
          ctx.fillStyle = `${ovInfo.ore}aa`;
          ctx.beginPath();
          ctx.arc(sx + TS / 2, sy + TS / 2, TS * 0.16 * pulse, 0, 6.28);
          ctx.fill();
        }
      } else {
        ctx.drawImage(ovTex, sx, sy, TS, TS);
      }
    } else {
      drawOreFallback(ctx, overlayType, sx, sy, TS, x, y, ovInfo);
    }
  }

  if (type === MAGMA_LIQUID) {
    const pulse = Math.sin(performance.now() / 200) * 0.25 + 0.75;
    ctx.fillStyle = `rgba(255, 200, 0, ${pulse * 0.35})`;
    ctx.fillRect(sx, sy, TS, TS);
  }

  if (type === ALTAR) {
    const pulse = Math.sin(performance.now() / 300) * 0.3 + 0.7;
    const grd = ctx.createRadialGradient(
      sx + TS * 0.5, sy + TS * 0.45, 0,
      sx + TS * 0.5, sy + TS * 0.45, TS * 0.6
    );
    grd.addColorStop(0, `rgba(255, 210, 63, ${pulse * 0.5})`);
    grd.addColorStop(1, 'rgba(255, 210, 63, 0)');
    ctx.fillStyle = grd;
    ctx.fillRect(sx - TS * 0.1, sy - TS * 0.1, TS * 1.2, TS * 1.2);
  }

  ctx.strokeStyle = 'rgba(0,0,0,.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 0.5, sy + 0.5, TS - 1, TS - 1);
}

const toolColors = {
  1: '#a0a0a0', 2: '#c08c62', 3: '#e8b023', 4: '#38d6d6', 5: '#8b0000',
  6: '#a855f7', 7: '#f59e0b', 8: '#e2e8f0', 9: '#00ffff', 10: '#ff00ff',
  11: '#ff00ff', 12: '#ff00ff', 13: '#ff00ff', 14: '#ff00ff', 15: '#ff00ff',
  16: '#ff00ff', 17: '#ff00ff', 18: '#ff00ff', 19: '#ff00ff', 20: '#ffffff'
};

function drawPlayer(TS) {
  const px = player.px * TS - cam.x, py = player.py * TS - cam.y;
  const cx = px + TS / 2, cy = py + TS / 2;
  const now = performance.now();
  
  const bodyW = TS * 0.5, bodyH = TS * 0.72;
  const moving = player.actCd > 0.01;
  const isDigging = !!player.digKey;

  let bobY = 0;
  let legAngle = 0;
  let armAngle = 0;

  if (moving && !isDigging) {
    bobY = Math.abs(Math.sin(now / 80)) * -TS * 0.08;
    legAngle = Math.sin(now / 80) * 0.6;
    armAngle = Math.sin(now / 80 + Math.PI) * 0.5;
  } else if (!isDigging) {
    bobY = Math.sin(now / 400) * TS * 0.02;
  }

  const flipX = player.facingX < 0 ? -1 : 1;

  ctx.save();
  ctx.translate(cx, cy + bobY);
  ctx.scale(flipX, 1);

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, bodyH * 0.48 - bobY, bodyW * 0.55, TS * 0.07, 0, 0, 6.28);
  ctx.fill();

  ctx.save();
  ctx.translate(-bodyW * 0.25, bodyH * 0.05);
  ctx.rotate(legAngle);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(-bodyW * 0.15, 0, bodyW * 0.3, bodyH * 0.36);
  ctx.fillStyle = '#0f1a2f';
  ctx.fillRect(-bodyW * 0.18, bodyH * 0.32, bodyW * 0.36, bodyH * 0.1);
  ctx.restore();

  ctx.save();
  ctx.translate(bodyW * 0.25, bodyH * 0.05);
  ctx.rotate(-legAngle);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(-bodyW * 0.15, 0, bodyW * 0.3, bodyH * 0.36);
  ctx.fillStyle = '#0f1a2f';
  ctx.fillRect(-bodyW * 0.18, bodyH * 0.32, bodyW * 0.36, bodyH * 0.1);
  ctx.restore();

  ctx.fillStyle = '#3fa9f5';
  ctx.fillRect(-bodyW * 0.5, -bodyH * 0.15, bodyW, bodyH * 0.55);
  
  ctx.fillStyle = '#2b8ad0';
  ctx.fillRect(-bodyW * 0.5, -bodyH * 0.15, bodyW, bodyH * 0.06);

  ctx.fillStyle = '#4a2a0a';
  ctx.fillRect(-bodyW * 0.5, bodyH * 0.33, bodyW, bodyH * 0.07);
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(-bodyW * 0.05, bodyH * 0.34, bodyW * 0.1, bodyH * 0.05);

  ctx.save();
  ctx.translate(-bodyW * 0.55, -bodyH * 0.05);
  ctx.rotate(armAngle);
  ctx.fillStyle = '#2b8ad0';
  ctx.fillRect(-bodyW * 0.1, 0, bodyW * 0.2, bodyH * 0.38);
  ctx.fillStyle = '#ffd9a8';
  ctx.fillRect(-bodyW * 0.1, bodyH * 0.32, bodyW * 0.2, bodyH * 0.1);
  ctx.restore();

  let targetAngle = 0;
  let swingOffset = 0;
  if (isDigging) {
    const [dx, dy] = player.digKey.split(',').map(Number);
    const relX = dx - player.tx, relY = dy - player.ty;
    targetAngle = Math.atan2(relY, Math.abs(relX));
    
    const swingCycle = (player.digProg * 4) % 1;
    if (swingCycle < 0.4) {
      swingOffset = Math.sin((swingCycle / 0.4) * Math.PI) * 0.8; 
    }
  }

  ctx.save();
  ctx.translate(bodyW * 0.55, -bodyH * 0.05);
  
  const armBaseRotation = isDigging ? (targetAngle - Math.PI / 2) : -armAngle;
  ctx.rotate(armBaseRotation);

  ctx.fillStyle = '#3fa9f5';
  ctx.fillRect(-bodyW * 0.1, 0, bodyW * 0.2, bodyH * 0.38);
  ctx.fillStyle = '#ffd9a8';
  ctx.fillRect(-bodyW * 0.1, bodyH * 0.32, bodyW * 0.2, bodyH * 0.1);

  if (isDigging) {
    const pickColor = toolColors[state.upg.pick] || '#c0c0c0';
    
    ctx.save();
    ctx.translate(0, bodyH * 0.35);
    ctx.rotate(-swingOffset);

    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = Math.max(2, TS * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, TS * 0.45);
    ctx.stroke();

    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = Math.max(1, TS * 0.03);
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-TS * 0.04, TS * (0.1 * i));
      ctx.lineTo(TS * 0.04, TS * (0.1 * i));
      ctx.stroke();
    }

    ctx.strokeStyle = pickColor;
    ctx.lineWidth = Math.max(3, TS * 0.12);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-TS * 0.18, TS * 0.4);
    ctx.quadraticCurveTo(-TS * 0.05, TS * 0.5, 0, TS * 0.5);
    ctx.quadraticCurveTo(TS * 0.05, TS * 0.5, TS * 0.18, TS * 0.4);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = Math.max(1, TS * 0.03);
    ctx.beginPath();
    ctx.moveTo(-TS * 0.1, TS * 0.45);
    ctx.quadraticCurveTo(-TS * 0.02, TS * 0.51, TS * 0.05, TS * 0.45);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();

  const headR = bodyW * 0.42;
  const headY = -bodyH * 0.32;
  ctx.fillStyle = '#ffd9a8';
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, 6.28);
  ctx.fill();

  ctx.fillStyle = '#ffcc00';
  ctx.beginPath();
  ctx.arc(0, headY - headR * 0.15, headR * 1.05, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-headR * 1.05, headY - headR * 0.15, headR * 2.1, headR * 0.35);
  
  ctx.fillStyle = '#fff8b0';
  ctx.beginPath();
  ctx.arc(0, headY - headR * 0.9, headR * 0.2, 0, 6.28);
  ctx.fill();

  ctx.fillStyle = '#000';
  ctx.fillRect(-headR * 0.3, headY, headR * 0.16, headR * 0.22);
  ctx.fillRect(headR * 0.15, headY, headR * 0.16, headR * 0.22);

  ctx.restore();
}

function drawOtherPlayers(TS) {
  const now = performance.now();
  for (const id in otherPlayers) {
    const p = otherPlayers[id]; if (!p) continue;
    const px = p.renderX * TS - cam.x, py = p.renderY * TS - cam.y;
    const cx = px + TS / 2, cy = py + TS / 2;
    const bodyW = TS * 0.5, bodyH = TS * 0.72;
    const bobY = Math.sin(now / 400 + p.renderX) * TS * 0.02;

    ctx.save();
    ctx.translate(cx, cy + bobY);

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, bodyH * 0.48 - bobY, bodyW * 0.55, TS * 0.07, 0, 0, 6.28);
    ctx.fill();

    ctx.fillStyle = '#1e2a3f';
    ctx.fillRect(-bodyW * 0.38, bodyH * 0.05, bodyW * 0.3, bodyH * 0.36);
    ctx.fillRect(bodyW * 0.08, bodyH * 0.05, bodyW * 0.3, bodyH * 0.36);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-bodyW * 0.5, -bodyH * 0.15, bodyW, bodyH * 0.55);

    ctx.fillStyle = '#cc3333';
    ctx.fillRect(-bodyW * 0.5, -bodyH * 0.15, bodyW, bodyH * 0.06);

    const headR = bodyW * 0.42;
    const headY = -bodyH * 0.32;
    ctx.fillStyle = '#ffd9a8';
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, 6.28);
    ctx.fill();

    ctx.fillStyle = '#991111';
    ctx.beginPath();
    ctx.arc(0, headY - headR * 0.15, headR * 1.05, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#000';
    ctx.fillRect(-headR * 0.35, headY, headR * 0.16, headR * 0.22);
    ctx.fillRect(headR * 0.19, headY, headR * 0.16, headR * 0.22);

    ctx.restore();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText(p.name, cx, py - 6);
    ctx.fillText(p.name, cx, py - 6);
  }
}

function drawMonsters(TS) {
  const now = performance.now();
  for (const m of state.monsters) {
    const rx = m.renderX !== undefined ? m.renderX : m.x;
    const ry = m.renderY !== undefined ? m.renderY : m.y;
    const px = rx * TS - cam.x, py = ry * TS - cam.y;
    const cx = px + TS / 2, cy = py + TS / 2;

    const isWorm = m.type === 1000 || m.type === 1001 || m.type === 1002;
    const isBat = m.type === 1004;
    const isSlime = m.type === 1003;

    if (isWorm) {
      // Червь - объёмные кольца
      const color = m.type === 1000 ? '#8b4513' : (m.type === 1001 ? '#5b5e66' : '#a855f7');
      const segments = 4;
      for (let i = 0; i < segments; i++) {
        const angle = now / 150 + i;
        const segX = cx + Math.cos(angle) * TS * 0.15;
        const segY = cy + Math.sin(angle) * TS * 0.15;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(segX, segY, TS * 0.22, 0, 6.28);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Глаза
      ctx.fillStyle = '#ff0000';
      ctx.beginPath(); ctx.arc(cx - TS * 0.1, cy - TS * 0.15, TS * 0.05, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + TS * 0.1, cy - TS * 0.15, TS * 0.05, 0, 6.28); ctx.fill();
    } else if (isBat) {
      // Мышь
      const flap = Math.sin(now / 50) * TS * 0.4;
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.ellipse(cx, cy, TS * 0.2, TS * 0.15, 0, 0, 6.28); ctx.fill();
      
      ctx.fillStyle = '#333';
      ctx.beginPath();
      ctx.moveTo(cx - TS * 0.1, cy);
      ctx.quadraticCurveTo(cx - TS * 0.5, cy - flap, cx - TS * 0.6, cy + TS * 0.2);
      ctx.lineTo(cx - TS * 0.1, cy + TS * 0.1);
      ctx.fill();
      
      ctx.beginPath();
      ctx.moveTo(cx + TS * 0.1, cy);
      ctx.quadraticCurveTo(cx + TS * 0.5, cy - flap, cx + TS * 0.6, cy + TS * 0.2);
      ctx.lineTo(cx + TS * 0.1, cy + TS * 0.1);
      ctx.fill();
      
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(cx - TS * 0.05, cy - TS * 0.05, TS * 0.03, TS * 0.03);
      ctx.fillRect(cx + TS * 0.02, cy - TS * 0.05, TS * 0.03, TS * 0.03);
    } else if (isSlime) {
      // Слизень
      const squish = Math.sin(now / 150) * 0.1 + 0.9;
      ctx.fillStyle = 'rgba(34, 197, 94, 0.8)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + TS * 0.1, TS * 0.35, TS * 0.25 * squish, 0, 0, 6.28); ctx.fill();
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(cx - TS * 0.12, cy + TS * 0.05, TS * 0.05, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + TS * 0.12, cy + TS * 0.05, TS * 0.05, 0, 6.28); ctx.fill();
      
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(cx - TS * 0.1, cy - TS * 0.05, TS * 0.1, 0, 6.28); ctx.fill();
    } else {
      // Рисуем краба
      const isMagma = (m.type === ADAMANTITE || m.type === SULFUR || m.type === OBSIDIAN || m.type === MAGMA_CRYSTAL);
      const bodyColor = isMagma ? '#8b0000' : '#d94b00';
      const darkColor = isMagma ? '#5a0000' : '#8b2a00';
      const accentColor = INFO[m.type]?.ore || '#fff';
      const bob = Math.sin(now / 150 + rx + ry) * 2;
      const clawSnap = Math.max(0, Math.sin(now / 300 + ry)) * 0.3;

      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + TS * 0.32, TS * 0.34, TS * 0.08, 0, 0, 6.28);
      ctx.fill();

      const legPhase = Math.sin(now / 150 + rx + ry) * 0.15;
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = Math.max(1.5, TS * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - TS * 0.28, cy + TS * 0.1 + bob); ctx.lineTo(cx - TS * 0.42, cy + TS * 0.28 + legPhase * 3 + bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - TS * 0.25, cy + TS * 0.2 + bob); ctx.lineTo(cx - TS * 0.35, cy + TS * 0.34 - legPhase * 3 + bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + TS * 0.28, cy + TS * 0.1 + bob); ctx.lineTo(cx + TS * 0.42, cy + TS * 0.28 - legPhase * 3 + bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + TS * 0.25, cy + TS * 0.2 + bob); ctx.lineTo(cx + TS * 0.35, cy + TS * 0.34 + legPhase * 3 + bob); ctx.stroke();

      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy + TS * 0.02 + bob, TS * 0.36, TS * 0.28, 0, 0, 6.28);
      ctx.fill();

      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy - TS * 0.04 + bob, TS * 0.32, TS * 0.2, 0, Math.PI, 0);
      ctx.fill();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(cx, cy + TS * 0.02 + bob, TS * 0.1, 0, 6.28);
      ctx.fill();

      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(cx - TS * 0.15, cy - TS * 0.16 + bob, TS * 0.045, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + TS * 0.15, cy - TS * 0.16 + bob, TS * 0.045, 0, 6.28); ctx.fill();
      
      ctx.strokeStyle = bodyColor;
      ctx.lineWidth = Math.max(2, TS * 0.08);
      ctx.beginPath(); ctx.moveTo(cx - TS * 0.35, cy - TS * 0.05 + bob); ctx.lineTo(cx - TS * 0.5, cy - TS * 0.18 + bob); ctx.stroke();
      ctx.fillStyle = bodyColor;
      ctx.beginPath(); ctx.arc(cx - TS * 0.52, cy - TS * 0.2 + bob, TS * 0.09, 0, 6.28); ctx.fill();
      
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = Math.max(1, TS * 0.04);
      ctx.beginPath(); ctx.moveTo(cx - TS * 0.55, cy - TS * 0.26 + bob); ctx.lineTo(cx - TS * (0.62 - clawSnap), cy - TS * (0.32 - clawSnap) + bob); ctx.stroke();

      ctx.strokeStyle = bodyColor;
      ctx.lineWidth = Math.max(2, TS * 0.08);
      ctx.beginPath(); ctx.moveTo(cx + TS * 0.35, cy - TS * 0.05 + bob); ctx.lineTo(cx + TS * 0.5, cy - TS * 0.18 + bob); ctx.stroke();
      ctx.fillStyle = bodyColor;
      ctx.beginPath(); ctx.arc(cx + TS * 0.52, cy - TS * 0.2 + bob, TS * 0.09, 0, 6.28); ctx.fill();
      
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = Math.max(1, TS * 0.04);
      ctx.beginPath(); ctx.moveTo(cx + TS * 0.55, cy - TS * 0.26 + bob); ctx.lineTo(cx + TS * (0.62 - clawSnap), cy - TS * (0.32 - clawSnap) + bob); ctx.stroke();
    }

    const hpPct = Math.max(0, m.hp / m.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(px, py - 10, TS, 5);
    ctx.fillStyle = '#111';
    ctx.fillRect(px + 1, py - 9, TS - 2, 3);
    ctx.fillStyle = hpPct > 0.5 ? '#22c55e' : hpPct > 0.25 ? '#eab308' : '#ef4444';
    ctx.fillRect(px + 1, py - 9, (TS - 2) * hpPct, 3);
  }
}

function drawDrills(TS) {
  const now = performance.now();
  for (const key in state.drills) {
    const d = state.drills[key];
    if (!d.has || !d.pos) continue;
    
    const shake = d.running ? (Math.random() - 0.5) * 2 : 0;
    const px = d.pos.x * TS - cam.x + shake, py = d.pos.y * TS - cam.y + shake;
    const cx = px + TS / 2, cy = py + TS / 2;

    const isMagma = key === 'magma';
    const isTitanium = key === 'titanium';
    const bodyColor = isMagma ? '#7f1d1d' : isTitanium ? '#475569' : '#6b4423';
    const accentColor = isMagma ? '#ff5500' : isTitanium ? '#94a3b8' : '#a0522d';

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + TS * 0.38, TS * 0.35, TS * 0.07, 0, 0, 6.28);
    ctx.fill();

    ctx.fillStyle = bodyColor;
    ctx.fillRect(px + TS * 0.18, py + TS * 0.18, TS * 0.64, TS * 0.55);

    ctx.fillStyle = accentColor;
    ctx.fillRect(px + TS * 0.15, py + TS * 0.15, TS * 0.7, TS * 0.08);

    ctx.fillStyle = '#111';
    ctx.fillRect(px + TS * 0.25, py + TS * 0.3, TS * 0.5, TS * 0.14);

    const isActive = d.running;
    const blink = isActive ? (Math.sin(now / 100) * 0.5 + 0.5) : 0;
    ctx.fillStyle = isActive ? `rgba(34, 197, 94, ${0.4 + blink * 0.6})` : '#333';
    ctx.beginPath(); ctx.arc(px + TS * 0.32, py + TS * 0.37, TS * 0.03, 0, 6.28); ctx.fill();
    ctx.fillStyle = isActive ? `rgba(234, 179, 8, ${0.4 + blink * 0.6})` : '#333';
    ctx.beginPath(); ctx.arc(px + TS * 0.44, py + TS * 0.37, TS * 0.03, 0, 6.28); ctx.fill();
    ctx.fillStyle = isActive ? `rgba(239, 68, 68, ${0.4 + blink * 0.6})` : '#333';
    ctx.beginPath(); ctx.arc(px + TS * 0.56, py + TS * 0.37, TS * 0.03, 0, 6.28); ctx.fill();

    const drillPhase = isActive ? Math.sin(now / 50) * 0.08 : 0;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(cx - TS * 0.2 + drillPhase * 2, py + TS * 0.73);
    ctx.lineTo(cx + TS * 0.2 + drillPhase * 2, py + TS * 0.73);
    ctx.lineTo(cx + drillPhase * 2, py + TS * 0.96);
    ctx.closePath();
    ctx.fill();
  }
}

function drawParticles(TS) {
  const now = performance.now();
  for (const p of state.particles) {
    const px = p.x * TS - cam.x, py = p.y * TS - cam.y;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life * 2);
    
    const size = TS * 0.14 * p.life;
    const angle = now / 100 + p.x * 10;
    
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.5, 0, 6.28);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(TS) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  for (const ft of state.floatingTexts) {
    const px = ft.x * TS - cam.x + TS / 2;
    const py = ft.y * TS - cam.y;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeText(ft.text, px, py);
    ctx.fillStyle = ft.color; ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillText(ft.text, px, py);
  }
  ctx.globalAlpha = 1;
}

function drawLighting(TS) {
  const localSurface = world.getSurfaceY(player.tx);
  const depth = Math.max(0, player.py - localSurface);
  
  let baseDarkness = Math.max(0, Math.min(0.97, (depth - 10) / 20));
  const isNight = state.timeOfDay > 0.625;
  if (isNight) baseDarkness = Math.max(baseDarkness, 0.65);
  
  if (baseDarkness < 0.02) return;

  dctx.clearRect(0, 0, cw, ch);
  dctx.fillStyle = `rgba(0,0,0,${baseDarkness})`;
  dctx.fillRect(0, 0, cw, ch);
  
  dctx.globalCompositeOperation = 'destination-out';
  
  const now = performance.now();
  const flicker = Math.sin(now / 100) * 0.04 + Math.sin(now / 137) * 0.03;
  
  const px = player.px * TS + TS / 2 - cam.x;
  const py = player.py * TS + TS / 2 - cam.y;
  const pR = lightR(TS) * (1 + flicker);
  
  const pGrd = dctx.createRadialGradient(px, py, 0, px, py, pR);
  pGrd.addColorStop(0, 'rgba(0,0,0,1)');
  pGrd.addColorStop(0.7, 'rgba(0,0,0,1)');
  pGrd.addColorStop(0.88, 'rgba(0,0,0,0.3)');
  pGrd.addColorStop(1, 'rgba(0,0,0,0)');
  dctx.fillStyle = pGrd;
  dctx.beginPath(); dctx.arc(px, py, pR, 0, 6.28); dctx.fill();
  
  const x0 = Math.floor(cam.x / TS), x1 = Math.ceil((cam.x + cw) / TS);
  const y0 = Math.floor(cam.y / TS), y1 = Math.ceil((cam.y + ch) / TS);
  
  for (let y = y0; y <= y1; y++) {
    const row = world.tiles[y];
    if (!row) continue;
    for (let x = x0; x <= x1; x++) {
      if (row[x] === TORCH) {
        const tx = x * TS - cam.x + TS / 2;
        const ty = y * TS - cam.y + TS / 2;
        const tR = TS * 4 * (1 + flicker);
        
        const tGrd = dctx.createRadialGradient(tx, ty, 0, tx, ty, tR);
        tGrd.addColorStop(0, 'rgba(0,0,0,1)');
        tGrd.addColorStop(0.5, 'rgba(0,0,0,0.8)');
        tGrd.addColorStop(1, 'rgba(0,0,0,0)');
        
        dctx.fillStyle = tGrd;
        dctx.beginPath(); dctx.arc(tx, ty, tR, 0, 6.28); dctx.fill();
      }
    }
  }
  
  dctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(darkCanvas, 0, 0, cw, ch);
}

export function render(mouse) {
  ensureTextures();

  if (state.cutscene.active) { drawCutscene(); return; }

  const TS = TILE * state.zoom;
  cam.x = player.px * TS + TS / 2 - cw / 2;
  cam.y = player.py * TS + TS / 2 - ch / 2;
  cam.x = Math.max(0, Math.min(WW * TS - cw, cam.x));
  cam.y = Math.max(-400, Math.min(WH * TS - ch, cam.y)); 

  if (world.current === 'moon') {
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, cw, ch);
  } else if (world.current === 'sky') {
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, cw, ch);
    drawEnvironment();
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, bgAt(cam.y / TS)); 
    grad.addColorStop(1, bgAt((cam.y + ch) / TS));
    ctx.fillStyle = grad; ctx.fillRect(0, 0, cw, ch);
    drawEnvironment();
  }

  const x0 = Math.max(0, Math.floor(cam.x / TS)), x1 = Math.min(WW - 1, Math.ceil((cam.x + cw) / TS));
  const y0 = Math.max(0, Math.floor(cam.y / TS)), y1 = Math.min(WH - 1, Math.ceil((cam.y + ch) / TS));

  for (let y = y0; y <= y1; y++) {
    const row = world.tiles[y];
    if (!row) continue;
    for (let x = x0; x <= x1; x++) {
      const t = row[x];
      if (t !== EMPTY) drawTile(t, x, y, TS);
    }
  }

  drawDrills(TS);
  drawMonsters(TS);
  drawParticles(TS);

  if (mouse.inside) {
    const hx = Math.floor((mouse.x + cam.x) / TS), hy = Math.floor((mouse.y + cam.y) / TS);
    if (hx >= 0 && hy >= 0 && hx < WW && hy < WH) {
      const sx = hx * TS - cam.x, sy = hy * TS - cam.y;
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.strokeRect(sx + 1, sy + 1, TS - 2, TS - 2);
    }
  }

  if (player.digKey) {
    const [dx, dy] = player.digKey.split(',').map(Number), t = world.get(dx, dy);
    if (t !== EMPTY && INFO[t]) {
      const sx = dx * TS - cam.x, sy = dy * TS - cam.y;
      const p = Math.min(1, player.digProg / ((INFO[t].hard * getBaseMiningSpeed()) / pickSpeed()));
      ctx.fillStyle = `rgba(0,0,0,${p * 0.6})`; ctx.fillRect(sx, sy, TS, TS);
      ctx.fillStyle = '#ffe066'; ctx.fillRect(sx + 3, sy - 8, (TS - 6) * p, 6);
    }
  }

  drawPlayer(TS);
  drawOtherPlayers(TS);
  drawFloatingTexts(TS);

  if (player.trapped) {
    const alpha = Math.min(0.7, player.suffocationTime * 0.2);
    ctx.fillStyle = `rgba(255, 0, 0, ${alpha})`; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const req = Math.max(1, Math.floor((player.ty - 400) / 100));
    ctx.fillText(`Вы застряли в гравии!`, cw / 2, ch / 2 - 40);
    ctx.fillText(`Кликайте чтобы выбраться: ${player.escClicks} / ${req}`, cw / 2, ch / 2);
    if (player.suffocationTime > 2) { ctx.fillStyle = '#ff4444'; ctx.fillText(`💨 УДУШЬЕ!`, cw / 2, ch / 2 + 40); }
  }

  drawLighting(TS);
}