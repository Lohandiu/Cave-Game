// ui.js — ПОЛНАЯ ЗАМЕНА
import { ORES, INFO, ITEMS, SHOP, SURFACE, RECIPES, DRILLS, ACHIEVEMENTS, COMPASS, ARMOR_DEFS, MONSTER_INFO, MAGMA_LIQUID, ROCKET, AIR_BASE, AIR_PER_LEVEL } from './config.js';
import { world } from './world.js';
import {
  state, player, bagUsed, bagCap, costOf, atSurface, sellAll, sellOre, dropOre, buy, newMine,
  craft, refuelDrill, toggleDrillRun, toggleDrillPlace, cheatMoney, cheatSpeed, cheatResetSpeed, cheatUnlock, cheatClear,
  cheatGodMode, cheatTeleport, cheatRocket, equipItem, unequipArmor, unequipArtifact, hasArtifact,
  launchRocket, airMax, otherPlayers
} from './game.js';
import { getBgmVolume, getSfxVolume, setBgmVolume, setSfxVolume, playCustomBgm, resetBgm, playSound } from './audio.js';
import * as network from './network.js';

const $ = id => document.getElementById(id);
const shopRefs = {};
let lastInvSig = '', lastAchSig = '', lastArtSig = '', lastModalInvSig = '';
let isInventoryOpen = false;
let isIndexOpen = false;
let currentCraftTab = 'resources';

export function toggleInventory() {
  if (isIndexOpen) toggleIndex();
  isInventoryOpen = !isInventoryOpen;
  const modal = $('inventoryModal');
  if (modal) modal.classList.toggle('open', isInventoryOpen);
  if (isInventoryOpen) { lastModalInvSig = ''; renderInventory(); }
}

export function getInventoryOpen() { return isInventoryOpen; }

export function toggleIndex() {
  if (isInventoryOpen) toggleInventory();
  isIndexOpen = !isIndexOpen;
  const modal = $('indexModal');
  if (modal) modal.classList.toggle('open', isIndexOpen);
  if (isIndexOpen) renderIndex();
}

function closeCraftModal() {
  const m = $('craftModal');
  if (m) m.classList.remove('open');
}

function showMsgUI(txt) {
  const m = $('msg');
  if (m) {
    m.textContent = txt;
    m.style.opacity = 1;
    setTimeout(() => { m.style.opacity = 0; }, 2200);
  }
}

function renderPlayerList() {
  const el = $('playerList');
  const content = $('playerListContent');
  if (!el || !content) return;

  if (!network.isConnected()) {
    el.style.display = 'none';
    return;
  }

  el.style.display = 'block';
  let html = '';
  const myName = network.getMyName();
  html += `<div style="color:#4ade80; font-weight:bold;">👑 ${myName} (Вы)</div>`;

  for (const id in otherPlayers) {
    const p = otherPlayers[id];
    html += `<div style="margin-top:4px; color:#8b8ba5;">👤 ${p.name}</div>`;
  }
  content.innerHTML = html;
}

function renderCrafting() {
  const list = $('craftList'); if (!list) return; list.innerHTML = '';

  let hasRocketContent = false;
  if (currentCraftTab === 'rocket' && state.rocketBuilt) {
    hasRocketContent = true;
    const dest = world.current === 'earth' ? 'Луну' : 'Землю';
    const card = document.createElement('div'); card.className = 'craft-card rocket-ready';
    card.innerHTML = `<div class="craft-name">🚀 РАКЕТА ГОТОВА</div>
      <div class="craft-desc" style="color: #4ade80; font-weight: 600;">Курс: ${dest}</div>
      <button class="craft-btn" style="background:#dc2626; font-size: 14px; padding: 12px; font-weight: 800;">🚀 Запустить полёт</button>`;
    card.querySelector('button').onclick = () => {
      closeCraftModal();
      launchRocket();
    };
    list.appendChild(card);
  }

  if (currentCraftTab === 'rocket' && !state.rocketBuilt &&
      state.rocketParts.hull && state.rocketParts.engine && state.rocketParts.guidance) {
    hasRocketContent = true;
    const card = document.createElement('div'); card.className = 'craft-card rocket-ready';
    card.innerHTML = `<div class="craft-name">🚀 СОБРАТЬ РАКЕТУ</div>
      <div class="craft-desc" style="color: #ffd23f;">Все 3 части готовы! Соберите корабль.</div>
      <button class="craft-btn" style="background: #dc2626;">🚀 Собрать</button>`;
    card.querySelector('button').onclick = () => {
      state.rocketBuilt = true;
      showMsgUI('🚀 Ракета готова!');
      renderCrafting();
      updateUI();
    };
    list.appendChild(card);
  }

  const filtered = RECIPES.filter(recipe => {
    const cat = recipe.category || 'resources';
    if (cat !== currentCraftTab) return false;
    const res = recipe.result;
    if (res.type === 'flag' && state.crafting[res.key]) return false;
    if (res.type === 'drill' && state.drills[res.key].has) return false;
    if (res.type === 'item' && res.key === COMPASS && (state.inv[COMPASS] || 0) > 0) return false;
    if (res.type === 'rocket_part' && state.rocketParts[res.key]) return false;
    if (res.type === 'air' && !state.airUnlocked) return false;
    return true;
  });

  filtered.forEach(recipe => {
    const card = document.createElement('div'); card.className = 'craft-card';
    const reqOk = !recipe.requires || state.crafting[recipe.requires];
    let canCraft = reqOk;
    if (reqOk) for (const [type, need] of Object.entries(recipe.cost)) if ((state.inv[type] || 0) < need) canCraft = false;

    const costLines = Object.entries(recipe.cost).map(([type, need]) => {
      const have = state.inv[type] || 0;
      return `<div class="craft-cost ${have >= need ? '' : 'missing'}">
        <span class="dot" style="background:${INFO[type]?.ore || ITEMS[type]?.color || ARMOR_DEFS[type]?.color || '#888'}"></span>
        ${INFO[type]?.name || ITEMS[type]?.name || ARMOR_DEFS[type]?.name} ×${need} <span class="have">(${have})</span></div>`;
    }).join('');

    card.innerHTML = `<div class="craft-name">${recipe.name}</div><div class="craft-desc">${recipe.desc}</div>
      <div class="craft-costs">${costLines}</div><button class="craft-btn" ${canCraft ? '' : 'disabled'}>${canCraft ? 'Создать' : 'Недоступно'}</button>`;

    card.querySelector('button').onclick = () => { craft(recipe); renderCrafting(); updateUI(); };
    list.appendChild(card);
  });

  if (filtered.length === 0 && !hasRocketContent) {
    list.innerHTML = '<div style="text-align:center; color:#666; margin-top:30px; font-size:14px;">Нет доступных рецептов в этой категории.</div>';
  }
}

function renderDrillStatus() {
  const el = $('drillStatus'); if (!el) return;
  let html = '';
  ['iron', 'neorite', 'titanium', 'magma'].forEach((key, idx) => {
    const d = state.drills[key], def = DRILLS[key];
    if (!d.has) return;
    const maxD = def.maxDepth;
    const localSurface = d.pos ? world.getSurfaceY(d.pos.x) : SURFACE;
    const drilled = d.pos ? Math.max(0, d.pos.y - localSurface) : 0;
    const pct = Math.min(100, Math.round((drilled / maxD) * 100));
    const depthColor = pct >= 100 ? '#ef4444' : pct > 70 ? '#eab308' : '#22c55e';
    const atLimit = drilled >= maxD;

    html += `<div style="margin-bottom:10px; font-size:11px;">
      🔧 <b>${def.name}</b> [${idx + 1}]
      <div style="color:#8b8ba5; margin-top:2px;">
        Топливо: ${Math.floor(d.fuel)}
        ${d.pos ? `&nbsp;·&nbsp; Глубина: <span style="color:${depthColor}; font-weight:700;">${drilled} / ${maxD} м</span>` : ''}
      </div>
      ${d.pos ? `<div style="height:3px; background:#1a1a24; border-radius:2px; margin:4px 0; overflow:hidden;">
        <div style="height:100%; width:${pct}%; background:${depthColor}; transition:width .3s;"></div>
      </div>` : ''}
      <button class="small-btn" data-a="place" data-k="${key}">${d.pos ? 'Забрать' : 'Поставить'}</button>
      <button class="small-btn" data-a="toggle" data-k="${key}" ${(!d.pos || atLimit) ? 'disabled' : ''}>${d.running ? 'Стоп' : 'Старт'}</button>
      <button class="small-btn" data-a="refuel" data-k="${key}">Заправить</button>
      ${atLimit ? '<div style="color:#ef4444; font-size:10px; margin-top:2px;">Достигнут лимит глубины — постройте лучший бур</div>' : ''}
    </div>`;
  });
  el.innerHTML = html;
}

function renderAchievements() {
  const el = $('achievementsList'); if (!el) return;
  const sig = Object.keys(state.achievements).join(',');
  if (sig === lastAchSig) return; lastAchSig = sig;
  el.innerHTML = ACHIEVEMENTS.map(a => `<div style="color:${state.achievements[a.id]?'#ffd23f':'#555'}">${state.achievements[a.id]?'🏆':'🔒'} (${a.title})</div>`).join('');
}

function renderArtifacts() {
  const el = $('artifactList'); if (!el) return;
  const sig = JSON.stringify(state.equipment.artifacts);
  if (sig === lastArtSig) return; lastArtSig = sig;
  let html = '';
  for (const art of state.equipment.artifacts) html += `✨ ${ITEMS[art].name}<br>`;
  el.innerHTML = html || '<span style="color: #555;">Нет активных артефактов</span>';
}

function renderInventory() {
  const el = $('invEquipSlots'); if (!el) return;
  const sig = JSON.stringify({ eq: state.equipment, inv: state.inv, arts: state.unlockedArtifacts });
  if (sig === lastModalInvSig) return;
  lastModalInvSig = sig;

  const makeSlot = (slotKey, label) => {
    const item = state.equipment[slotKey];
    if (item) {
      return `<div class="inv-slot"><div class="slot-label">${label}</div>
        <div class="slot-item" data-action="unequip_armor" data-id="${slotKey}" title="Снять" style="border-color:${ARMOR_DEFS[item].color}">
          ${ARMOR_DEFS[item].name} <span class="unequip-icon">✕</span>
        </div></div>`;
    }
    return `<div class="inv-slot"><div class="slot-label">${label}</div><div class="slot-empty">Пусто</div></div>`;
  };

  let html = `${makeSlot('head','Шлем')}${makeSlot('chest','Нагрудник')}${makeSlot('legs','Штаны')}${makeSlot('feet','Ботинки')}
    <div class="inv-slot" style="grid-column: span 2;">
      <div class="slot-label">Артефакты (Макс 3)</div>
      <div class="artifact-slots">
        ${[0,1,2].map(i => {
          const art = state.equipment.artifacts[i];
          return art
            ? `<div class="slot-item" data-action="unequip_art" data-id="${i}" style="border-color:${ITEMS[art].color}">
                 ${ITEMS[art].name} <span class="unequip-icon">✕</span></div>`
            : `<div class="slot-empty">Слот ${i+1} (пусто)</div>`;
        }).join('')}
      </div>
    </div>`;
  el.innerHTML = html;

  const armorList = $('invArmorList'); if (armorList) armorList.innerHTML = '';
  let hasArmor = false;
  for (const [id, count] of Object.entries(state.inv)) {
    if (ARMOR_DEFS[id] && count > 0) {
      const item = ARMOR_DEFS[id];
      const div = document.createElement('div');
      div.className = 'inv-list-item'; div.style.borderLeftColor = item.color;
      div.innerHTML = `<span>${item.name} (+${item.def})</span> <button data-action="equip" data-id="${id}">Надеть</button>`;
      armorList.appendChild(div); hasArmor = true;
    }
  }
  if (!hasArmor) armorList.innerHTML = '<div style="color:#666; font-size:12px;">Нет свободной брони</div>';

  const artList = $('invArtList'); if (artList) artList.innerHTML = '';
  let hasArtifacts = false;
  for (const art of state.unlockedArtifacts) {
    if (!state.equipment.artifacts.includes(art)) {
      const item = ITEMS[art];
      const div = document.createElement('div');
      div.className = 'inv-list-item'; div.style.borderLeftColor = item.color;
      div.innerHTML = `<span>${item.name} <small>(${item.desc})</small></span> <button data-action="equip" data-id="${art}">Активировать</button>`;
      artList.appendChild(div); hasArtifacts = true;
    }
  }
  if (!hasArtifacts) artList.innerHTML = '<div style="color:#666; font-size:12px;">Все артефакты надеты или не найдены.</div>';
}

function renderIndex() {
  const oreList = $('oreIndexList'); if (!oreList) return;
  const mobList = $('mobIndexList'); if (!mobList) return;

  oreList.innerHTML = ORES.map(id => {
    const info = INFO[id];
    const known = state.discoveredOres[id];
    if (known) {
      return `<tr>
        <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${info.ore || info.base};margin-right:6px;"></span>${info.name}</td>
        <td style="color:${info.rare ? '#ffd23f' : '#e8e8f0'};">${info.value} Бун${info.rare ? ' ✨' : ''}</td>
        <td>${info.minPick || 1} ур.</td>
      </tr>`;
    }
    return `<tr><td style="color:#555;">???</td><td style="color:#555;">???</td><td style="color:#555;">???</td></tr>`;
  }).join('');

  mobList.innerHTML = Object.entries(MONSTER_INFO).map(([id, info]) => {
    const known = state.discoveredMobs[id];
    if (known) {
      const dropName = INFO[id]?.name || '—';
      const dropColor = INFO[id]?.ore || '#888';
      return `<tr>
        <td>${info.name}</td>
        <td style="color:#ff5c5c;">${info.hp} HP</td>
        <td>${info.dmg} ед.</td>
        <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${dropColor};margin-right:6px;"></span>${dropName}</td>
      </tr>`;
    }
    return `<tr><td style="color:#555;">???</td><td style="color:#555;">???</td><td style="color:#555;">???</td><td style="color:#555;">???</td></tr>`;
  }).join('');
}

function createRocketButton() {
  if ($('btnRocket')) return;
  const ui = $('ui');
  if (!ui) return;

  if (!document.getElementById('rocketBtnAnimStyles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'rocketBtnAnimStyles';
    styleEl.textContent = `
      @keyframes rocketBtnPulse {
        0%, 100% { box-shadow: 0 0 15px rgba(220, 38, 38, 0.4); }
        50% { box-shadow: 0 0 28px rgba(220, 38, 38, 0.95); }
      }
      #btnRocket {
        background: linear-gradient(135deg, #dc2626, #991b1b) !important;
        margin-bottom: 8px !important;
        font-size: 14px !important;
        padding: 12px !important;
        font-weight: 800 !important;
        letter-spacing: 1px !important;
        animation: rocketBtnPulse 2s ease-in-out infinite;
      }
      #btnRocket:hover { background: linear-gradient(135deg, #ef4444, #b91c1c) !important; }
    `;
    document.head.appendChild(styleEl);
  }

  const btn = document.createElement('button');
  btn.id = 'btnRocket';
  btn.type = 'button';
  btn.style.display = 'none';
  btn.textContent = '🚀 Лететь на Луну';
  btn.onclick = () => {
    if (state.cutscene.active) return;
    const ok = launchRocket();
    if (ok) closeCraftModal();
  };

  const indexBtn = $('btnOpenIndex');
  if (indexBtn && indexBtn.parentNode) {
    indexBtn.parentNode.insertBefore(btn, indexBtn.nextSibling);
  } else {
    ui.appendChild(btn);
  }
}

export function initUI() {
  const shopEl = $('shop');
  if (shopEl) {
    SHOP.forEach(def => {
      const box = document.createElement('div'); box.className = 'shopItem';
      box.innerHTML = `<div class="si-head">
          <span class="si-name">${def.name}</span>
          <span class="si-level" data-level-for="${def.id}">ур. 1/${def.max}</span>
          <span class="key">${def.hotkey}</span>
        </div>
        <div class="si-info"></div><button type="button"></button>`;
      shopEl.appendChild(box);
      const btn = box.querySelector('button');
      btn.onclick = () => buy(def);
      shopRefs[def.id] = { def, box, info: box.querySelector('.si-info'), btn, levelEl: box.querySelector('.si-level') };
    });
  }

  const saveTitle = Array.from(document.querySelectorAll('.sub')).find(el => el.textContent.includes('Сохранения'));
  if (saveTitle) saveTitle.insertAdjacentHTML('beforebegin', `<div class="sub">Достижения</div><div id="achievementsList" style="margin-bottom:10px"></div>`);

  if ($('btnSell')) $('btnSell').onclick = sellAll;
  if ($('btnRestart')) $('btnRestart').onclick = newMine;
  if ($('btnCraft')) $('btnCraft').onclick = () => { renderCrafting(); $('craftModal').classList.add('open'); };
  if ($('btnOpenInv')) $('btnOpenInv').onclick = toggleInventory;
  if ($('invClose')) $('invClose').onclick = toggleInventory;
  if ($('btnOpenIndex')) $('btnOpenIndex').onclick = toggleIndex;
  if ($('indexClose')) $('indexClose').onclick = toggleIndex;

  if ($('btnSettings')) $('btnSettings').onclick = () => {
    $('settingsModal').classList.add('open');
    if ($('bgmVolume')) $('bgmVolume').value = getBgmVolume();
    if ($('sfxVolume')) $('sfxVolume').value = getSfxVolume();
  };
  if ($('settingsClose')) $('settingsClose').onclick = () => $('settingsModal').classList.remove('open');
  
  if ($('bgmVolume')) $('bgmVolume').oninput = (e) => setBgmVolume(parseFloat(e.target.value));
  if ($('sfxVolume')) $('sfxVolume').oninput = (e) => setSfxVolume(parseFloat(e.target.value));
  
  if ($('bgmUpload')) $('bgmUpload').onchange = (e) => {
    if (e.target.files && e.target.files[0]) {
       playCustomBgm(e.target.files[0]);
       showMsgUI('🎵 Своя музыка загружена');
    }
  };
  if ($('btnResetMusic')) $('btnResetMusic').onclick = () => {
    resetBgm();
    showMsgUI('🎵 Музыка сброшена');
  };

  document.body.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
      playSound('ui');
    }
  });

  createRocketButton();

  const craftModal = $('craftModal');
  if (craftModal) {
    craftModal.addEventListener('click', (e) => {
      if (e.target.closest('#craftClose')) { craftModal.classList.remove('open'); return; }
      const tab = e.target.closest('.craft-tab');
      if (tab) {
        e.preventDefault(); e.stopPropagation();
        craftModal.querySelectorAll('.craft-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentCraftTab = tab.dataset.cat;
        renderCrafting();
        return;
      }
      if (e.target === craftModal) craftModal.classList.remove('open');
    });
  }

  if ($('btnCheatMoney')) $('btnCheatMoney').onclick = cheatMoney;
  if ($('btnCheatSpeed')) $('btnCheatSpeed').onclick = cheatSpeed;
  if ($('btnCheatResetSpeed')) $('btnCheatResetSpeed').onclick = cheatResetSpeed;
  if ($('btnCheatUnlock')) $('btnCheatUnlock').onclick = cheatUnlock;
  if ($('btnCheatClear')) $('btnCheatClear').onclick = cheatClear;
  if ($('btnCheatGod')) $('btnCheatGod').onclick = cheatGodMode;
  if ($('btnCheatTeleport')) $('btnCheatTeleport').onclick = cheatTeleport;
  if ($('btnCheatRocket')) $('btnCheatRocket').onclick = cheatRocket;

  const invModal = $('inventoryModal');
  if (invModal) {
    invModal.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action, id = btn.dataset.id;
      if (action === 'equip') { const p = Number(id); equipItem(isNaN(p) ? id : p); }
      else if (action === 'unequip_armor') unequipArmor(id);
      else if (action === 'unequip_art') unequipArtifact(Number(id));
      updateUI();
    });
  }

  if ($('drillStatus')) {
    $('drillStatus').onclick = (e) => {
      const btn = e.target.closest('button[data-a]'); if (!btn) return;
      if (btn.dataset.a === 'place') toggleDrillPlace(btn.dataset.k);
      if (btn.dataset.a === 'toggle') toggleDrillRun(btn.dataset.k);
      if (btn.dataset.a === 'refuel') refuelDrill(btn.dataset.k);
      renderDrillStatus();
    };
  }

  const invEl = $('uiInv');
  if (invEl) {
    invEl.onclick = (e) => {
      const btn = e.target.closest('button'); if (!btn) return;
      const typeStr = btn.dataset.t;
      const type = Number(typeStr) || typeStr;
      const action = btn.dataset.a;
      const amtStr = btn.dataset.n;
      const amount = amtStr === 'all' ? 'all' : parseInt(amtStr, 10);
      if (action === 'sell') sellOre(type, amount);
      else if (action === 'drop') dropOre(type, amount);
    };
  }
}

export function updateUI() {
  if ($('uiHp')) {
    $('uiHp').textContent = `${Math.round(state.hp)} / ${state.maxHp}`;
    const hpPercent = Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100));
    const hpBar = $('uiHpBar');
    if (hpBar) { hpBar.style.width = `${hpPercent}%`; hpBar.classList.toggle('low', hpPercent < 30); }
  }
  if ($('uiDepth')) {
    const surf = world.getSurfaceY(player.tx);
    const depth = Math.max(0, Math.round(player.py - surf));
    $('uiDepth').textContent = depth;
    const depthBar = $('uiDepthBar');
    if (depthBar) depthBar.style.width = `${Math.min(100, (depth / 1500) * 100)}%`;
  }
  if ($('uiCoords')) $('uiCoords').textContent = `X: ${player.tx}, Y: ${player.ty}`;
  if ($('uiMoney')) $('uiMoney').textContent = state.money;
  if ($('uiBag')) {
    const used = bagUsed(), cap = bagCap();
    $('uiBag').textContent = `${used}/${cap}`;
    const bagBar = $('uiBagBar');
    if (bagBar) { bagBar.style.width = `${Math.max(0, Math.min(100, (used / cap) * 100))}%`; bagBar.classList.toggle('full', used >= cap); }
  }

  const airRow = $('airRow');
  if (airRow) {
    if (state.airUnlocked) {
      airRow.style.display = '';
      const m = airMax();
      const cur = state.air;
      if ($('uiAir')) $('uiAir').textContent = `${Math.max(0, Math.ceil(cur))} / ${m}`;
      const pct = Math.max(0, Math.min(100, (cur / m) * 100));
      const bar = $('uiAirBar');
      if (bar) { bar.style.width = `${pct}%`; bar.classList.toggle('low', pct < 25); }
    } else {
      airRow.style.display = 'none';
    }
  }

  // НОВОЕ: Время суток в HUD
  const worldIndicator = $('uiWorld');
  if (worldIndicator) {
    if (world.current === 'moon') {
      worldIndicator.textContent = '🌑 Луна';
      worldIndicator.style.color = '#c084fc';
    } else {
      const isDay = state.timeOfDay > 0.05 && state.timeOfDay < 0.45;
      worldIndicator.textContent = isDay ? '☀️ Земля (День)' : '🌙 Земля (Ночь)';
      worldIndicator.style.color = isDay ? '#4ade80' : '#818cf8';
    }
  }

  // Пинг
  const pingRow = $('pingRow');
  if (pingRow) {
    if (network.isConnected()) {
      pingRow.style.display = '';
      if ($('uiPing')) $('uiPing').textContent = state.ping;
    } else {
      pingRow.style.display = 'none';
    }
  }

  renderPlayerList();

  const rocketBtn = $('btnRocket');
  if (rocketBtn) {
    if (state.rocketBuilt && !state.cutscene.active) {
      rocketBtn.style.display = 'block';
      const dest = world.current === 'earth' ? 'Луну' : 'Землю';
      rocketBtn.textContent = `🚀 Лететь на ${dest}`;
    } else {
      rocketBtn.style.display = 'none';
    }
  }

  const sig = JSON.stringify(state.inv);
  if (sig !== lastInvSig) {
    lastInvSig = sig;
    const invEl = $('uiInv'); if (!invEl) return; invEl.innerHTML = '';
    ORES.forEach(t => {
      if (state.inv[t] > 0) {
        const row = document.createElement('div'); row.className = 'invItem';
        row.style.borderLeftColor = INFO[t].ore || INFO[t].base;
        if (INFO[t].rare) row.style.background = 'rgba(255, 210, 63, 0.05)';
        row.innerHTML = `<div class="inv-name">${INFO[t].rare ? '💎 ' : ''}${INFO[t].name} (${state.inv[t]})</div>
          <div class="inv-actions">
            <button data-t="${t}" data-a="sell" data-n="1">1</button>
            <button data-t="${t}" data-a="sell" data-n="10">10</button>
            <button data-t="${t}" data-a="sell" data-n="all">Всё</button>
            <button data-t="${t}" data-a="drop" data-n="1" style="background:#a02c2c;">🗑️</button>
          </div>`;
        invEl.appendChild(row);
      }
    });
    for (const [key, item] of Object.entries(ITEMS)) {
      if (state.inv[key] > 0) {
        const row = document.createElement('div'); row.className = 'invItem'; row.style.borderLeftColor = item.color;
        row.innerHTML = `<div class="inv-name">${item.name} (${state.inv[key]})</div>
          <div class="inv-actions"><button data-t="${key}" data-a="drop" data-n="1" style="background:#a02c2c;">🗑️</button></div>`;
        invEl.appendChild(row);
      }
    }
    if ($('craftModal')?.classList.contains('open')) renderCrafting();
  }

  const surf = atSurface();
  for (const id in shopRefs) {
    const { def, box, info, btn, levelEl } = shopRefs[id];
    if (def.unlockCondition === 'moon' && !state.airUnlocked) {
      box.style.display = 'none';
      continue;
    }
    box.style.display = '';
    const level = state.upg[id];
    info.textContent = def.info(level) + (level >= def.max ? '  • МАКС' : '');
    if (levelEl) levelEl.textContent = `ур. ${level}/${def.max}`;
    if (level >= def.max) { btn.textContent = 'Максимум'; btn.disabled = true; continue; }
    const cost = costOf(def);
    let can = surf && state.money >= cost;
    let txt = `Улучшить — ${cost} Бун`;
    if (def.oreCost && level >= 3) {
      const req = def.oreCost[level];
      if (req) {
        const oreType = Object.keys(req)[0], amount = req[oreType];
        const have = state.inv[oreType] || 0;
        txt = `Улучшить — ${cost} Бун + ${amount} ${INFO[oreType].name}`;
        if (have < amount) can = false;
      }
    }
    btn.textContent = txt; btn.disabled = !can;
  }

  renderAchievements();
  renderArtifacts();
  renderDrillStatus();
  if (isInventoryOpen) renderInventory();

  const msgEl = $('msg');
  if (msgEl) {
    msgEl.textContent = state.msg;
    msgEl.style.opacity = state.msgTime > 0 ? 1 : 0;
  }

  const isBurning = world.current === 'earth' && (world.get(player.tx, player.ty) === MAGMA_LIQUID || world.get(player.tx, player.ty + 1) === MAGMA_LIQUID) && !hasArtifact('magma_boots');
  if (isBurning && state.msgTime <= 0) {
    if (msgEl) { msgEl.textContent = '🔥 ГОРИМ! Нужны Магма-сапоги!'; msgEl.style.opacity = 1; }
  }
}