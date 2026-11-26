module.exports = {
  SURFACE: 6,

  EMPTY: 0, DIRT: 1, STONE: 2, COAL: 3, IRON: 4, GOLD: 5, DIAMOND: 6, BEDROCK: 7,
  GRASS: 8, NEORITE: 9, RUBY: 10, UVAROVITE: 11, DEEP_SLATE: 12, GRAVEL: 13,
  KYANITE: 14, FLUORITE: 15, OPAL: 16, RARE_OPAL: 17, TITANIUM: 18, LITHIUM: 19,
  ANDESITE: 20, DUNGEON_WALL: 21, DUNGEON_FLOOR: 22, POT: 23, CHEST: 24,
  MAGMA_ROCK: 25, ADAMANTITE: 26, SULFUR: 27, OBSIDIAN: 28, MAGMA_CRYSTAL: 29,
  MAGMA_LIQUID: 30, ALTAR: 31,

  PLATINUM: 32, MITHRIL: 33, AETHERIUM: 34, STAR_SHARD: 35,
  MOON_REGOLITH: 36, MOON_ROCK: 37, MOON_BASALT: 38, MOON_CRYSTAL_ROCK: 39,
  SELENIUM: 40, LUNAR_TITANIUM: 41, REGOLITH_CRYSTAL: 42, HELIUM3: 43,
  LUNAR_ICE: 44, ANORTHOSITE: 45, STARDUST: 46, COSMORIN: 47, QUANTUM_SHARD: 48, DARK_MATTER: 49,
  SINGULARITY: 50, PRIMORDIAL_CRYSTAL: 51, UNIVERSE_CORE: 52, ANTIMATTER: 53, MONAD: 54,

  IRON_SHAVINGS: 100, LYTOVARIUM: 101, COMPASS: 102, MAGMA_FUEL: 103, ROCKET: 104,

  HARD: {
    1: 1.0, 2: 2.2, 3: 2.6, 4: 3.4, 5: 4.6, 6: 7.0, 7: Infinity,
    8: 1.0, 9: 9.5, 10: 5.2, 11: 6.0, 12: 5.0, 13: 2.2, 14: 6.0, 15: 6.5,
    16: 7.5, 17: 9.0, 18: 8.5, 19: 8.0, 20: 2.31,
    21: Infinity, 22: Infinity, 23: 1.0, 24: 1.0, 25: 6.25,
    26: 12.0, 27: 10.0, 28: 11.5, 29: 14.0, 30: Infinity, 31: Infinity,
    32: 5.5, 33: 8.0, 34: 12.0, 35: 18.0,
    36: 1.8, 37: 3.2, 38: 5.6, 39: 9.5,
    40: 4.5, 41: 3.5, 42: 7.5, 43: 12.0,
    44: 2.2, 45: 6.0, 46: 9.0, 47: 16.0, 48: 14.0, 49: 22.0,
    50: 20.0, 51: 22.0, 52: 25.0, 53: 30.0, 54: 40.0,
  },
  MIN_PICK: {
    3: 1, 4: 1, 5: 3, 6: 5, 9: 4, 10: 4, 11: 2, 12: 3, 13: 1,
    14: 3, 15: 6, 16: 7, 17: 9, 18: 8, 19: 7, 20: 2, 25: 5,
    26: 12, 27: 11, 28: 11, 29: 13,
    32: 2, 33: 4, 34: 7, 35: 12,
    36: 1, 37: 2, 38: 3, 39: 5,
    40: 4, 41: 3, 42: 6, 43: 10,
    44: 2, 45: 5, 46: 8, 47: 12, 48: 11, 49: 14,
    50: 15, 51: 16, 52: 17, 53: 18, 54: 19,
  },
  ORE_VALUE: {
    3: 15, 4: 38, 5: 95, 6: 260, 9: 400, 10: 150, 11: 210, 14: 500, 15: 750,
    16: 867, 17: 1120, 18: 900, 19: 950, 26: 2000, 27: 1200, 28: 1500, 29: 3000,
    32: 1500, 33: 3500, 34: 8000, 35: 20000,
    40: 5000, 41: 2500, 42: 12000, 43: 30000,
    44: 12000, 45: 20000, 46: 25000, 47: 80000, 48: 60000, 49: 100000,
    50: 150000, 51: 200000, 52: 350000, 53: 500000, 54: 1000000,
  },
  ORE_IDS: [
    3,4,5,6,9,10,11,14,15,16,17,18,19,26,27,28,29,
    32,33,34,35,
    40,41,42,43,44,45,46,47,48,49,
    50,51,52,53,54,
  ],

  MONSTER_INFO: {
    3: { hp: 20, dmg: 5 }, 4: { hp: 25, dmg: 6 }, 5: { hp: 30, dmg: 8 },
    6: { hp: 40, dmg: 10 }, 18: { hp: 60, dmg: 15 }, 17: { hp: 70, dmg: 18 },
    26: { hp: 100, dmg: 25 }, 27: { hp: 90, dmg: 20 }, 28: { hp: 120, dmg: 28 },
    29: { hp: 150, dmg: 35 },
  },

  ARMOR_DEF: {
    200: 2, 201: 5, 202: 3, 203: 2,
    204: 3, 205: 6, 206: 4, 207: 3,
    216: 4, 217: 8, 218: 6, 219: 4,
    208: 5, 209: 10, 210: 8, 211: 5,
    220: 6, 221: 12, 222: 10, 223: 6,
    212: 8, 213: 15, 214: 12, 215: 8,
  },

  DRILLS: {
    iron:     { speedBlocks: 4, maxDepth: 100,  fuelResource: 100, fuelCost: 4, fuelDuration: 60 },
    neorite:  { speedBlocks: 10, maxDepth: 300, fuelResource: 11, fuelCost: 2, fuelDuration: 60 },
    titanium: { speedBlocks: 15, maxDepth: 1000, fuelResource: 101, fuelCost: 1, fuelDuration: 60 },
    magma:    { speedBlocks: 20, maxDepth: 1500, fuelResource: 103, fuelCost: 1, fuelDuration: 60 },
  },

  ARMOR_SLOT: {
    200: 'head', 201: 'chest', 202: 'legs', 203: 'feet',
    204: 'head', 205: 'chest', 206: 'legs', 207: 'feet',
    216: 'head', 217: 'chest', 218: 'legs', 219: 'feet',
    208: 'head', 209: 'chest', 210: 'legs', 211: 'feet',
    220: 'head', 221: 'chest', 222: 'legs', 223: 'feet',
    212: 'head', 213: 'chest', 214: 'legs', 215: 'feet',
  },

  ARTIFACT_IDS: ['pick', 'sword', 'sandals', 'clover', 'crystal', 'magma_boots'],

    AIR_BASE: 20,
  AIR_PER_LEVEL: 10,
  AIR_MAX_LEVEL: 15,
  AIR_RECIPES: {
    oxygen_refill: { cost: { 44: 3, 40: 1 }, amount: 30 }, // 44 = LUNAR_ICE, 40 = SELENIUM
  },
};