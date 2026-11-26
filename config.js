// config.js — ПОЛНАЯ ЗАМЕНА
export const TILE = 34;
export let WW = 300;
export let WH = 1600;
export const WH_EARTH = 1600;
export const WH_MOON = 2100;
export const WH_SKY = 800;
export const SURFACE = 60;
export function setWorldSize(w, h = WH) { WW = w; WH = h; }

export const EMPTY      = 0;
export const DIRT       = 1;
export const STONE      = 2;
export const COAL       = 3;
export const IRON       = 4;
export const GOLD       = 5;
export const DIAMOND    = 6;
export const BEDROCK    = 7;
export const GRASS      = 8;
export const NEORITE    = 9;
export const RUBY       = 10;
export const UVAROVITE  = 11;
export const DEEP_SLATE = 12;
export const GRAVEL     = 13;
export const KYANITE    = 14;
export const FLUORITE   = 15;
export const OPAL       = 16;
export const RARE_OPAL  = 17;
export const TITANIUM   = 18;
export const LITHIUM    = 19;
export const ANDESITE   = 20;

export const DUNGEON_WALL = 21; 
export const DUNGEON_FLOOR = 22; 
export const POT          = 23; 
export const CHEST        = 24; 
export const MAGMA_ROCK   = 25;
export const ADAMANTITE   = 26;
export const SULFUR       = 27;
export const OBSIDIAN     = 28;
export const MAGMA_CRYSTAL = 29;
export const MAGMA_LIQUID = 30;
export const ALTAR        = 31;

export const PLATINUM   = 32;
export const MITHRIL    = 33;
export const AETHERIUM  = 34;
export const STAR_SHARD = 35;

export const MOON_REGOLITH      = 36;
export const MOON_ROCK          = 37;
export const MOON_BASALT        = 38;
export const MOON_CRYSTAL_ROCK  = 39;

export const SELENIUM       = 40;
export const LUNAR_TITANIUM = 41;
export const REGOLITH_CRYSTAL = 42;
export const HELIUM3        = 43;

export const LUNAR_ICE      = 44;
export const ANORTHOSITE    = 45;
export const STARDUST       = 46;
export const COSMORIN       = 47;
export const QUANTUM_SHARD  = 48;
export const DARK_MATTER    = 49;

export const SINGULARITY        = 50;
export const PRIMORDIAL_CRYSTAL = 51;
export const UNIVERSE_CORE      = 52;
export const ANTIMATTER         = 53;
export const MONAD              = 54;

export const STAIRCASE  = 55;
export const CLOUD_BLOCK = 56;
export const SKY_STONE  = 57;
export const TORCH      = 58; // Блок факела

export const EARTH_RARE = [PLATINUM, MITHRIL, AETHERIUM, STAR_SHARD];
export const MOON_RARE  = [SELENIUM, LUNAR_TITANIUM, REGOLITH_CRYSTAL, HELIUM3,
                            LUNAR_ICE, ANORTHOSITE, STARDUST, COSMORIN, QUANTUM_SHARD, DARK_MATTER,
                            SINGULARITY, PRIMORDIAL_CRYSTAL, UNIVERSE_CORE, ANTIMATTER, MONAD];

export const IRON_SHAVINGS = 100;
export const LYTOVARIUM    = 101;
export const COMPASS       = 102;
export const MAGMA_FUEL    = 103;
export const ROCKET        = 104;

export const ARMOR_IRON_H = 200, ARMOR_IRON_C = 201, ARMOR_IRON_L = 202, ARMOR_IRON_B = 203;
export const ARMOR_GOLD_H = 204, ARMOR_GOLD_C = 205, ARMOR_GOLD_L = 206, ARMOR_GOLD_B = 207;
export const ARMOR_NEO_H  = 216, ARMOR_NEO_C  = 217, ARMOR_NEO_L  = 218, ARMOR_NEO_B  = 219;
export const ARMOR_DIA_H  = 208, ARMOR_DIA_C  = 209, ARMOR_DIA_L  = 210, ARMOR_DIA_B  = 211;
export const ARMOR_TIT_H  = 220, ARMOR_TIT_C  = 221, ARMOR_TIT_L  = 222, ARMOR_TIT_B  = 223;
export const ARMOR_ADA_H  = 212, ARMOR_ADA_C  = 213, ARMOR_ADA_L  = 214, ARMOR_ADA_B  = 215;

export const AIR_BASE      = 20;
export const AIR_PER_LEVEL = 10;
export const AIR_MAX_LEVEL = 15;

const STONE_BASE = '#5b5e66';
export const SLATE_BASE = '#3b3d42';
export const ANDESITE_BASE = '#4a4e54';
export const MAGMA_BASE = '#3d1111';
const MOON_REG_BASE = '#3a3a42';
const MOON_ROCK_BASE = '#2e2e36';
const MOON_BASALT_BASE = '#22222a';
const MOON_CRYST_BASE = '#1a1a24';

export const INFO = {
  [GRASS]:      { name: 'Трава',     hard: 1.0, base: '#3f8c2c', minPick: 1 },
  [DIRT]:       { name: 'Земля',     hard: 1.0, base: '#7a4f2a', minPick: 1 },
  [STONE]:      { name: 'Камень',    hard: 2.2, base: STONE_BASE, minPick: 1 },
  [ANDESITE]:   { name: 'Андезит',   hard: 2.31, base: ANDESITE_BASE, minPick: 2 },
  [DEEP_SLATE]: { name: 'Глуб. сланец', hard: 5.0, base: SLATE_BASE, minPick: 3 },
  [GRAVEL]:     { name: 'Гравий',    hard: 2.2, base: '#6b6b6b', minPick: 1 },
  [MAGMA_ROCK]: { name: 'Магма',     hard: 6.25, base: MAGMA_BASE, minPick: 5 },
  [MAGMA_LIQUID]:{ name: 'Жидкая магма', hard: Infinity, base: '#ff5500' },
  [DUNGEON_WALL]: { name: 'Стена данжа', hard: Infinity, base: '#2a2a2a' },
  [DUNGEON_FLOOR]:{ name: 'Пол данжа', hard: Infinity, base: '#111' },
  [POT]:          { name: 'Горшок', hard: 1.0, base: '#8b4513' },
  [CHEST]:        { name: 'Сундук', hard: 1.0, base: '#8b5a2b' },
  [ALTAR]:        { name: 'Золотой алтарь', hard: Infinity, base: '#ffd23f' },
  [STAIRCASE]:    { name: 'Лестница храма', hard: Infinity, base: '#c084fc' },
  [CLOUD_BLOCK]:  { name: 'Облако', hard: Infinity, base: '#ffffff' },
  [SKY_STONE]:    { name: 'Небесный камень', hard: Infinity, base: '#e8e8f0' },
  [TORCH]:        { name: 'Факел', hard: 0.1, base: '#ffb84d' },

  [MOON_REGOLITH]:     { name: 'Реголит',        hard: 1.8, base: MOON_REG_BASE, minPick: 1 },
  [MOON_ROCK]:         { name: 'Лунный камень',  hard: 3.2, base: MOON_ROCK_BASE, minPick: 2 },
  [MOON_BASALT]:       { name: 'Лунный базальт', hard: 5.6, base: MOON_BASALT_BASE, minPick: 3 },
  [MOON_CRYSTAL_ROCK]: { name: 'Кристаллическая порода', hard: 9.5, base: MOON_CRYST_BASE, minPick: 5 },

  [COAL]:       { name: 'Уголь',     hard: 2.6, base: STONE_BASE, ore: '#22222a', value: 15,  minPick: 1 },
  [IRON]:       { name: 'Железо',    hard: 3.4, base: STONE_BASE, ore: '#c08c62', value: 38,  minPick: 1 },
  [UVAROVITE]:  { name: 'Уваровит',  hard: 6.0, base: STONE_BASE, ore: '#4ade80', value: 210, minPick: 2 },
  [GOLD]:       { name: 'Золото',    hard: 4.6, base: STONE_BASE, ore: '#e8b023', value: 95,  minPick: 3 },
  [KYANITE]:    { name: 'Кьяутуит',  hard: 6.0, base: STONE_BASE, ore: '#cc5500', value: 500, space: 1, minPick: 3 },
  [RUBY]:       { name: 'Рубин',     hard: 5.2, base: STONE_BASE, ore: '#8b0000', value: 150, minPick: 4 },
  [NEORITE]:    { name: 'Неорит',    hard: 9.5, base: STONE_BASE, ore: '#9333ea', value: 400, minPick: 4 },
  [DIAMOND]:    { name: 'Алмаз',     hard: 7.0, base: STONE_BASE, ore: '#38d6d6', value: 260, minPick: 5 },
  [FLUORITE]:   { name: 'Флюорит',   hard: 6.5, base: STONE_BASE, ore: '#a855f7', ore2: '#f3e8ff', value: 750, minPick: 6 },
  [OPAL]:       { name: 'Опал',      hard: 7.5, base: STONE_BASE, ore: '#f59e0b', value: 867, minPick: 7 },
  [LITHIUM]:    { name: 'Литий',     hard: 8.0, base: STONE_BASE, ore: '#fde047', value: 950, minPick: 7 },
  [TITANIUM]:   { name: 'Титан',     hard: 8.5, base: STONE_BASE, ore: '#e2e8f0', value: 900, minPick: 8 },
  [RARE_OPAL]:  { name: 'Редкий опал', hard: 9.0, base: STONE_BASE, ore: '#00ffff', ore2: '#00ff00', value: 1120, minPick: 9 },
  [SULFUR]:       { name: 'Сера',           hard: 10.0, base: MAGMA_BASE, ore: '#eab308', value: 1200, minPick: 11 },
  [OBSIDIAN]:     { name: 'Обсидиан',       hard: 11.5, base: MAGMA_BASE, ore: '#4c1d95', value: 1500, minPick: 11 },
  [ADAMANTITE]:   { name: 'Адамантит',      hard: 12.0, base: MAGMA_BASE, ore: '#ff00ff', value: 2000, minPick: 12 },
  [MAGMA_CRYSTAL]:{ name: 'Магма-кристалл', hard: 14.0, base: MAGMA_BASE, ore: '#ff5500', ore2: '#ffff00', value: 3000, minPick: 13 },

  [PLATINUM]:     { name: 'Платина',         hard: 5.5,  base: STONE_BASE,    ore: '#e5e4e2', ore2: '#ffffff', value: 1500,  minPick: 2,  rare: true },
  [MITHRIL]:      { name: 'Мифрил',          hard: 8.0,  base: ANDESITE_BASE, ore: '#7dd3fc', ore2: '#bae6fd', value: 3500,  minPick: 4,  rare: true },
  [AETHERIUM]:    { name: 'Этерий',          hard: 12.0, base: SLATE_BASE,    ore: '#c084fc', ore2: '#f5d0fe', value: 8000,  minPick: 7,  rare: true },
  [STAR_SHARD]:   { name: 'Звездный осколок', hard: 18.0, base: MAGMA_BASE,   ore: '#fef08a', ore2: '#ffd700', value: 20000, minPick: 12, rare: true },

  [SELENIUM]:       { name: 'Селен',           hard: 4.5, base: MOON_ROCK_BASE, ore: '#f97316', ore2: '#fed7aa', value: 5000,  minPick: 4, rare: true },
  [LUNAR_TITANIUM]: { name: 'Лунный титан',    hard: 3.5, base: MOON_REG_BASE, ore: '#c0c0c8', ore2: '#e8e8f0', value: 2500,  minPick: 3, rare: true },
  [REGOLITH_CRYSTAL]:{ name: 'Реголит-кристалл', hard: 7.5, base: MOON_BASALT_BASE, ore: '#a78bfa', ore2: '#e9d5ff', value: 12000, minPick: 6, rare: true },
  [HELIUM3]:        { name: 'Гелий-3',         hard: 12.0, base: MOON_CRYST_BASE, ore: '#fef9c3', ore2: '#fde047', value: 30000, minPick: 10, rare: true },

  [LUNAR_ICE]:      { name: 'Лунный лёд',      hard: 2.2, base: MOON_REG_BASE, ore: '#67e8f9', ore2: '#cffafe', value: 12000, minPick: 2, rare: true },
  [ANORTHOSITE]:    { name: 'Анортозит',       hard: 6.0, base: MOON_ROCK_BASE, ore: '#fef3c7', ore2: '#fde68a', value: 20000, minPick: 5, rare: true },
  [STARDUST]:       { name: 'Звёздная пыль',   hard: 9.0, base: MOON_BASALT_BASE, ore: '#fde68a', ore2: '#fef9c3', value: 25000, minPick: 8, rare: true },
  [COSMORIN]:       { name: 'Косморин',        hard: 16.0, base: MOON_CRYST_BASE, ore: '#f0abfc', ore2: '#f5d0fe', value: 80000, minPick: 12, rare: true },
  [QUANTUM_SHARD]:  { name: 'Квантовый осколок', hard: 14.0, base: MOON_CRYST_BASE, ore: '#22d3ee', ore2: '#a5f3fc', value: 60000, minPick: 11, rare: true },
  [DARK_MATTER]:    { name: 'Тёмная материя',  hard: 22.0, base: MOON_CRYST_BASE, ore: '#4c1d95', ore2: '#a78bfa', value: 100000, minPick: 14, rare: true },

  [SINGULARITY]:        { name: 'Сингулярность',        hard: 20.0, base: MOON_CRYST_BASE, ore: '#f0abfc', ore2: '#7c3aed', value: 150000,  minPick: 15, rare: true },
  [PRIMORDIAL_CRYSTAL]: { name: 'Первородный кристалл', hard: 22.0, base: MOON_CRYST_BASE, ore: '#fde047', ore2: '#ffffff', value: 200000,  minPick: 16, rare: true },
  [UNIVERSE_CORE]:      { name: 'Ядро Вселенной',       hard: 25.0, base: MOON_CRYST_BASE, ore: '#f97316', ore2: '#fef3c7', value: 350000,  minPick: 17, rare: true },
  [ANTIMATTER]:         { name: 'Антивещество',         hard: 30.0, base: MOON_CRYST_BASE, ore: '#7dd3fc', ore2: '#ffffff', value: 500000,  minPick: 18, rare: true },
  [MONAD]:              { name: 'Монада',               hard: 40.0, base: MOON_CRYST_BASE, ore: '#ffffff', ore2: '#fef9c3', value: 1000000, minPick: 19, rare: true },

  [BEDROCK]:    { name: 'Бедрок',    hard: Infinity, base: '#15151a' },
};

export const ITEMS = {
  [IRON_SHAVINGS]: { name: 'Железная стружка', color: '#9ca3af', desc: 'Топливо для бура', space: 1 },
  [LYTOVARIUM]:    { name: 'Литоваритовый сплав', color: '#fef08a', desc: 'Топливо для бура', space: 0 },
  [COMPASS]:       { name: 'Компас данжей', color: '#ff4444', desc: 'Указывает на ближайший данж', space: 0 },
  [MAGMA_FUEL]:    { name: 'Магменный брикет', color: '#ff5500', desc: 'Мощное топливо для бура', space: 0 },
  [TORCH]:         { name: 'Факел', color: '#ffb84d', desc: 'Освещает тьму', space: 1 },
  'pick': { name: 'Кирка', color: '#3b82f6', desc: 'Скорость копания +50%', space: 0, isArtifact: true },
  'sword': { name: 'Меч', color: '#ef4444', desc: 'Урон +10', space: 0, isArtifact: true },
  'sandals': { name: 'Сандалии', color: '#10b981', desc: 'Нет урона от падения', space: 0, isArtifact: true },
  'clover': { name: 'Клевер', color: '#22c55e', desc: 'x2 дроп с крабов', space: 0, isArtifact: true },
  'crystal': { name: 'Кристалл', color: '#8b5cf6', desc: 'Регенерация 1 HP/сек', space: 0, isArtifact: true },
  'magma_boots': { name: 'Магма-сапоги', color: '#ff5500', desc: 'Иммунитет к магме', space: 0, isArtifact: true },
};

export const ARTIFACT_IDS = ['pick', 'sword', 'sandals', 'clover', 'crystal', 'magma_boots'];

export const ARMOR_DEFS = {
  [ARMOR_IRON_H]: { name: 'Жел. шлем', def: 2, slot: 'head', color: '#c08c62' },
  [ARMOR_IRON_C]: { name: 'Жел. нагрудник', def: 5, slot: 'chest', color: '#c08c62' },
  [ARMOR_IRON_L]: { name: 'Жел. штаны', def: 3, slot: 'legs', color: '#c08c62' },
  [ARMOR_IRON_B]: { name: 'Жел. ботинки', def: 2, slot: 'feet', color: '#c08c62' },
  [ARMOR_GOLD_H]: { name: 'Зол. шлем', def: 3, slot: 'head', color: '#e8b023' },
  [ARMOR_GOLD_C]: { name: 'Зол. нагрудник', def: 6, slot: 'chest', color: '#e8b023' },
  [ARMOR_GOLD_L]: { name: 'Зол. штаны', def: 4, slot: 'legs', color: '#e8b023' },
  [ARMOR_GOLD_B]: { name: 'Зол. ботинки', def: 3, slot: 'feet', color: '#e8b023' },
  [ARMOR_NEO_H]: { name: 'Неорит. шлем', def: 4, slot: 'head', color: '#9333ea' },
  [ARMOR_NEO_C]: { name: 'Неорит. нагрудник', def: 8, slot: 'chest', color: '#9333ea' },
  [ARMOR_NEO_L]: { name: 'Неорит. штаны', def: 6, slot: 'legs', color: '#9333ea' },
  [ARMOR_NEO_B]: { name: 'Неорит. ботинки', def: 4, slot: 'feet', color: '#9333ea' },
  [ARMOR_DIA_H]: { name: 'Алм. шлем', def: 5, slot: 'head', color: '#38d6d6' },
  [ARMOR_DIA_C]: { name: 'Алм. нагрудник', def: 10, slot: 'chest', color: '#38d6d6' },
  [ARMOR_DIA_L]: { name: 'Алм. штаны', def: 8, slot: 'legs', color: '#38d6d6' },
  [ARMOR_DIA_B]: { name: 'Алм. ботинки', def: 5, slot: 'feet', color: '#38d6d6' },
  [ARMOR_TIT_H]: { name: 'Тит. шлем', def: 6, slot: 'head', color: '#e2e8f0' },
  [ARMOR_TIT_C]: { name: 'Тит. нагрудник', def: 12, slot: 'chest', color: '#e2e8f0' },
  [ARMOR_TIT_L]: { name: 'Тит. штаны', def: 10, slot: 'legs', color: '#e2e8f0' },
  [ARMOR_TIT_B]: { name: 'Тит. ботинки', def: 6, slot: 'feet', color: '#e2e8f0' },
  [ARMOR_ADA_H]: { name: 'Адам. шлем', def: 8, slot: 'head', color: '#ff00ff' },
  [ARMOR_ADA_C]: { name: 'Адам. нагрудник', def: 15, slot: 'chest', color: '#ff00ff' },
  [ARMOR_ADA_L]: { name: 'Адам. штаны', def: 12, slot: 'legs', color: '#ff00ff' },
  [ARMOR_ADA_B]: { name: 'Адам. ботинки', def: 8, slot: 'feet', color: '#ff00ff' },
};

export const MONSTER_INFO = {
  [COAL]: { name: 'Угольный краб', hp: 20, dmg: 5 },
  [IRON]: { name: 'Железный краб', hp: 25, dmg: 6 },
  [GOLD]: { name: 'Золотой краб', hp: 30, dmg: 8 },
  [DIAMOND]: { name: 'Алмазный краб', hp: 40, dmg: 10 },
  [TITANIUM]: { name: 'Титановый краб', hp: 60, dmg: 15 },
  [RARE_OPAL]: { name: 'Опаловый краб', hp: 70, dmg: 18 },
  [ADAMANTITE]: { name: 'Адамантитовый краб', hp: 100, dmg: 25 },
  [SULFUR]: { name: 'Серный краб', hp: 90, dmg: 20 },
  [OBSIDIAN]: { name: 'Обсидиановый краб', hp: 120, dmg: 28 },
  [MAGMA_CRYSTAL]: { name: 'Магменный краб', hp: 150, dmg: 35 },
  1000: { name: 'Земляной червь', hp: 15, dmg: 3 },
  1001: { name: 'Каменный червь', hp: 30, dmg: 6 },
  1002: { name: 'Кристальный червь', hp: 60, dmg: 12 },
  1003: { name: 'Слизень', hp: 20, dmg: 4 },
  1004: { name: 'Летучая мышь', hp: 10, dmg: 2 },
};

export const ORES = [
  COAL, IRON, GOLD, RUBY, UVAROVITE, KYANITE, DIAMOND, FLUORITE, NEORITE, OPAL, RARE_OPAL, TITANIUM, LITHIUM, SULFUR, OBSIDIAN, ADAMANTITE, MAGMA_CRYSTAL,
  PLATINUM, MITHRIL, AETHERIUM, STAR_SHARD,
  SELENIUM, LUNAR_TITANIUM, REGOLITH_CRYSTAL, HELIUM3,
  LUNAR_ICE, ANORTHOSITE, STARDUST, COSMORIN, QUANTUM_SHARD, DARK_MATTER,
  SINGULARITY, PRIMORDIAL_CRYSTAL, UNIVERSE_CORE, ANTIMATTER, MONAD
];

export const RECIPES = [
  { id: 'connector', category: 'resources', name: '⚙️ Соединитель веществ', desc: 'Открывает доступ к смешиванию', cost: { [DIAMOND]: 30, [NEORITE]: 4, [UVAROVITE]: 1 }, result: { type: 'flag', key: 'hasConnector' } },
  { id: 'iron_shavings', category: 'resources', name: '⚙️ Железная стружка', desc: '1 Железо + 3 Угля → Топливо', requires: 'hasConnector', cost: { [IRON]: 1, [COAL]: 3 }, result: { type: 'item', key: IRON_SHAVINGS, count: 1 } },
  { id: 'lytovarium', category: 'resources', name: '🧪 Литоваритовый сплав', desc: 'Уваровит + Литий → Топливо', requires: 'hasConnector', cost: { [UVAROVITE]: 1, [LITHIUM]: 1 }, result: { type: 'item', key: LYTOVARIUM, count: 1 } },
  { id: 'magma_fuel', category: 'resources', name: '🌋 Магменный брикет', desc: '1 Сера + 3 Угля → Топливо', requires: 'hasConnector', cost: { [SULFUR]: 1, [COAL]: 3 }, result: { type: 'item', key: MAGMA_FUEL, count: 1 } },
  { id: 'torch', category: 'resources', name: '🔥 Факел', desc: '1 Уголь + 1 Железо → 4 Факела.', cost: { [COAL]: 1, [IRON]: 1 }, result: { type: 'item', key: TORCH, count: 4 } },
  { id: 'compass', category: 'resources', name: '🧭 Компас данжей', desc: 'Указывает на ближайший неразграбленный данж', cost: { [IRON]: 15, [NEORITE]: 7 }, result: { type: 'item', key: COMPASS, count: 1 } },
  { id: 'oxygen_refill', category: 'resources', name: '🫧 Кислородный баллон', desc: '+30 секунд воздуха. Требует лунные ресурсы.', cost: { [LUNAR_ICE]: 3, [SELENIUM]: 1 }, result: { type: 'air', amount: 30 } },
  
  { id: 'iron_drill', category: 'drills', name: '🛠️ Железный бур', desc: 'Копает до 100 м. Требует кирку 2 ур.', cost: { [IRON]: 20, [GOLD]: 3 }, result: { type: 'drill', key: 'iron' } },
  { id: 'neorite_drill', category: 'drills', name: '🔱 Неоритовый бур', desc: 'Копает до 300 м. Требует кирку 4 ур.', cost: { [NEORITE]: 30 }, result: { type: 'drill', key: 'neorite' } },
  { id: 'titanium_drill', category: 'drills', name: '💎 Титановый бур', desc: 'Копает до 1000 м. Требует кирку 8 ур.', cost: { [TITANIUM]: 30, [RARE_OPAL]: 5 }, result: { type: 'drill', key: 'titanium' } },
  { id: 'magma_drill', category: 'drills', name: '🌋 Магменный бур', desc: 'Копает до 1500 м. Требует кирку 12 ур.', cost: { [ADAMANTITE]: 20, [TITANIUM]: 10 }, result: { type: 'drill', key: 'magma' } },

  { id: 'rocket_hull', category: 'rocket', name: '🛡️ Корпус ракеты', desc: 'Титан, адамантит и мифрил. Основа корабля.', cost: { [TITANIUM]: 30, [ADAMANTITE]: 15, [MITHRIL]: 5, [OBSIDIAN]: 15 }, result: { type: 'rocket_part', key: 'hull' } },
  { id: 'rocket_engine', category: 'rocket', name: '🔥 Двигатель ракеты', desc: 'Сера, литий, магма-кристалл. Тяга.', cost: { [MAGMA_CRYSTAL]: 10, [SULFUR]: 25, [LITHIUM]: 10, [MAGMA_FUEL]: 3 }, result: { type: 'rocket_part', key: 'engine' } },
  { id: 'rocket_guidance', category: 'rocket', name: '🧭 Навигация ракеты', desc: 'Звездный осколок, платина, этерий. Курс.', cost: { [STAR_SHARD]: 1, [PLATINUM]: 10, [AETHERIUM]: 2, [COMPASS]: 1 }, result: { type: 'rocket_part', key: 'guidance' } },

  { id: 'arm_iron_h', category: 'armor', name: '🪖 Жел. Шлем', desc: 'Защита: +2', cost: { [IRON]: 10 }, result: { type: 'armor', key: ARMOR_IRON_H } },
  { id: 'arm_iron_c', category: 'armor', name: '🛡️ Жел. Нагрудник', desc: 'Защита: +5', cost: { [IRON]: 20 }, result: { type: 'armor', key: ARMOR_IRON_C } },
  { id: 'arm_iron_l', category: 'armor', name: '👖 Жел. Штаны', desc: 'Защита: +3', cost: { [IRON]: 15 }, result: { type: 'armor', key: ARMOR_IRON_L } },
  { id: 'arm_iron_b', category: 'armor', name: '🥾 Жел. Ботинки', desc: 'Защита: +2', cost: { [IRON]: 10 }, result: { type: 'armor', key: ARMOR_IRON_B } },
  { id: 'arm_gold_h', category: 'armor', name: '🪖 Зол. Шлем', desc: 'Защита: +3', cost: { [GOLD]: 15 }, result: { type: 'armor', key: ARMOR_GOLD_H } },
  { id: 'arm_gold_c', category: 'armor', name: '🛡️ Зол. Нагрудник', desc: 'Защита: +6', cost: { [GOLD]: 25 }, result: { type: 'armor', key: ARMOR_GOLD_C } },
  { id: 'arm_gold_l', category: 'armor', name: '👖 Зол. Штаны', desc: 'Защита: +4', cost: { [GOLD]: 20 }, result: { type: 'armor', key: ARMOR_GOLD_L } },
  { id: 'arm_gold_b', category: 'armor', name: '🥾 Зол. Ботинки', desc: 'Защита: +3', cost: { [GOLD]: 15 }, result: { type: 'armor', key: ARMOR_GOLD_B } },
  { id: 'arm_neo_h', category: 'armor', name: '🪖 Неорит. Шлем', desc: 'Защита: +4', cost: { [NEORITE]: 15 }, result: { type: 'armor', key: ARMOR_NEO_H } },
  { id: 'arm_neo_c', category: 'armor', name: '🛡️ Неорит. Нагрудник', desc: 'Защита: +8', cost: { [NEORITE]: 30 }, result: { type: 'armor', key: ARMOR_NEO_C } },
  { id: 'arm_neo_l', category: 'armor', name: '👖 Неорит. Штаны', desc: 'Защита: +6', cost: { [NEORITE]: 25 }, result: { type: 'armor', key: ARMOR_NEO_L } },
  { id: 'arm_neo_b', category: 'armor', name: '🥾 Неорит. Ботинки', desc: 'Защита: +4', cost: { [NEORITE]: 15 }, result: { type: 'armor', key: ARMOR_NEO_B } },
  { id: 'arm_dia_h', category: 'armor', name: '🪖 Алм. Шлем', desc: 'Защита: +5', cost: { [DIAMOND]: 15 }, result: { type: 'armor', key: ARMOR_DIA_H } },
  { id: 'arm_dia_c', category: 'armor', name: '🛡️ Алм. Нагрудник', desc: 'Защита: +10', cost: { [DIAMOND]: 30 }, result: { type: 'armor', key: ARMOR_DIA_C } },
  { id: 'arm_dia_l', category: 'armor', name: '👖 Алм. Штаны', desc: 'Защита: +8', cost: { [DIAMOND]: 25 }, result: { type: 'armor', key: ARMOR_DIA_L } },
  { id: 'arm_dia_b', category: 'armor', name: '🥾 Алм. Ботинки', desc: 'Защита: +5', cost: { [DIAMOND]: 15 }, result: { type: 'armor', key: ARMOR_DIA_B } },
  { id: 'arm_tit_h', category: 'armor', name: '🪖 Тит. Шлем', desc: 'Защита: +6', cost: { [TITANIUM]: 15 }, result: { type: 'armor', key: ARMOR_TIT_H } },
  { id: 'arm_tit_c', category: 'armor', name: '🛡️ Тит. Нагрудник', desc: 'Защита: +12', cost: { [TITANIUM]: 30 }, result: { type: 'armor', key: ARMOR_TIT_C } },
  { id: 'arm_tit_l', category: 'armor', name: '👖 Тит. Штаны', desc: 'Защита: +10', cost: { [TITANIUM]: 25 }, result: { type: 'armor', key: ARMOR_TIT_L } },
  { id: 'arm_tit_b', category: 'armor', name: '🥾 Тит. Ботинки', desc: 'Защита: +6', cost: { [TITANIUM]: 15 }, result: { type: 'armor', key: ARMOR_TIT_B } },
  { id: 'arm_ada_h', category: 'armor', name: '🪖 Адам. Шлем', desc: 'Защита: +8', cost: { [ADAMANTITE]: 10 }, result: { type: 'armor', key: ARMOR_ADA_H } },
  { id: 'arm_ada_c', category: 'armor', name: '🛡️ Адам. Нагрудник', desc: 'Защита: +15', cost: { [ADAMANTITE]: 25 }, result: { type: 'armor', key: ARMOR_ADA_C } },
  { id: 'arm_ada_l', category: 'armor', name: '👖 Адам. Штаны', desc: 'Защита: +12', cost: { [ADAMANTITE]: 20 }, result: { type: 'armor', key: ARMOR_ADA_L } },
  { id: 'arm_ada_b', category: 'armor', name: '🥾 Адам. Ботинки', desc: 'Защита: +8', cost: { [ADAMANTITE]: 10 }, result: { type: 'armor', key: ARMOR_ADA_B } },
];

export const DRILLS = {
  iron:    { name: 'Железный бур', speedBlocks: 4, maxDepth: 100, maxPick: 2, fuelResource: IRON_SHAVINGS, fuelCost: 4, fuelDuration: 60 },
  neorite: { name: 'Неоритовый бур', speedBlocks: 10, maxDepth: 300, maxPick: 4, fuelResource: UVAROVITE, fuelCost: 2, fuelDuration: 60 },
  titanium:{ name: 'Титановый бур', speedBlocks: 15, maxDepth: 1000, maxPick: 8, fuelResource: LYTOVARIUM, fuelCost: 1, fuelDuration: 60 },
  magma:   { name: 'Магменный бур', speedBlocks: 20, maxDepth: 1500, maxPick: 12, fuelResource: MAGMA_FUEL, fuelCost: 1, fuelDuration: 60 },
};

export const ZOOM_MIN = 0.55;
export const ZOOM_MAX = 1.00;
export const ZOOM_STEP = 0.15;

export const SHOP = [
  { 
    id: 'pick', hotkey: '1', name: '⛏️ Кирка', max: 20, base: 60, mult: 1.85,
    info: l => `Скорость копания ×${(1 + (l - 1) * 0.35).toFixed(2)}${l >= 15 ? ' • Тир 5' : ''}`,
    oreCost: {
      3: { [IRON]: 10 }, 4: { [GOLD]: 10 }, 5: { [DIAMOND]: 10 }, 6: { [RUBY]: 10 }, 7: { [FLUORITE]: 10 },
      8: { [OPAL]: 10 }, 9: { [TITANIUM]: 10 },
      10: { [RARE_OPAL]: 10 },
      11: { [OBSIDIAN]: 20 }, 12: { [ADAMANTITE]: 30 }, 13: { [MAGMA_CRYSTAL]: 5 }, 14: { [AETHERIUM]: 3 },
      15: { [SINGULARITY]: 1 }, 16: { [PRIMORDIAL_CRYSTAL]: 1 }, 17: { [UNIVERSE_CORE]: 1 },
      18: { [ANTIMATTER]: 1 }, 19: { [MONAD]: 1 }
    }
  },
  { 
    id: 'sword', hotkey: '2', name: '🗡️ Меч', max: 15, base: 80, mult: 1.9,
    info: l => `Урон: ${5 + (l - 1) * 5}`,
    oreCost: {
      3: { [IRON]: 10 }, 4: { [GOLD]: 10 }, 5: { [DIAMOND]: 10 }, 6: { [RUBY]: 10 }, 7: { [FLUORITE]: 10 },
      8: { [OPAL]: 10 }, 9: { [TITANIUM]: 10 },
      10: { [RARE_OPAL]: 10 },
      11: { [OBSIDIAN]: 20 }, 12: { [ADAMANTITE]: 30 }, 13: { [MAGMA_CRYSTAL]: 5 }, 14: { [AETHERIUM]: 3 }
    }
  },
  { id: 'bag',   hotkey: '3', name: '🎒 Рюкзак', max: 15, base: 55, mult: 1.75, info: l => `Вместимость: ${20 + (l - 1) * 20}` },
  { id: 'boots', hotkey: '4', name: '👟 Ботинки',max: 8,  base: 75, mult: 1.9, info: l => `Скорость хода ×${(1 + (l - 1) * 0.18).toFixed(2)}` },
  { 
    id: 'lamp', hotkey: '5', name: '💡 Фонарь', max: 15, base: 65, mult: 1.8, 
    info: l => `Радиус света: ${(4 + (l - 1) * 0.5).toFixed(1)} бл.`,
    oreCost: { 3: { [IRON]: 10 }, 4: { [GOLD]: 10 }, 5: { [UVAROVITE]: 10 }, 6: { [FLUORITE]: 10 }, 7: { [OPAL]: 10 }, 8: { [DIAMOND]: 10 }, 9: { [NEORITE]: 10 }, 10: { [SULFUR]: 15 }, 11: { [OBSIDIAN]: 15 }, 12: { [TITANIUM]: 15 }, 13: { [ADAMANTITE]: 15 }, 14: { [AETHERIUM]: 3 } }
  },
  {
    id: 'air', hotkey: '6', name: '🫧 Кислород', max: AIR_MAX_LEVEL, base: 100, mult: 1.9,
    info: l => `Макс. воздух: ${AIR_BASE + (l - 1) * AIR_PER_LEVEL} сек.`,
    unlockCondition: 'moon'
  },
];

export const ACHIEVEMENTS = [
  { id: 'crabLair', title: 'Логово крабов' },
  { id: 'artifact', title: 'Маленькая побрякушка' },
  { id: 'money1000', title: 'Начало каждого' },
  { id: 'depth300', title: 'Уже твердовато' },
  { id: 'depth1000', title: 'Адский жар' },
  { id: 'rareOpal', title: 'Редкая штучка' },
  { id: 'ironDrill', title: 'Авто-кирка' },
  { id: 'titaniumDrill', title: 'Мощь работы механизмов' },
  { id: 'money100k', title: 'Могущество шахтёра' },
  { id: 'allUpgrades', title: 'Пошла возня' },
  { id: 'explorer', title: 'Исследователь' },
  { id: 'poyehali', title: 'Поехали!' },
  { id: 'moonwalker', title: 'Луноход' },
  { id: 'skywalker', title: 'Небесный гость' },
];