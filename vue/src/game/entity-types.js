import { RESOURCE_TYPES } from './economy-constants.js';
import { TERRAIN_TYPES } from './map.js';

export const KINDS = { UNIT: 'unit', BUILDING: 'building', RESOURCE: 'resource' };

export const UNIT_TYPES = {
  worker: {
    name: 'Рабочий',
    maxHp: 60,
    attack: 0,
    attackSpeed: 0,
    speed: 3,
    size: 0.8,
    color: '#caa06a',
    terrain: TERRAIN_TYPES.LAND,
    capacity: 10,
    gatherRate: 1
  },
  archer: {
    name: 'Лучник',
    maxHp: 70,
    attack: 12,
    attackSpeed: 1,
    speed: 2.5,
    size: 0.8,
    color: '#87a45b',
    terrain: TERRAIN_TYPES.LAND,
    attackRange: 4
  },
  slow: {
    name: 'Оборотень',
    maxHp: 120,
    attack: 18,
    attackSpeed: 1,
    speed: 1.5,
    size: 0.8,
    color: '#3d6fb8',
    terrain: TERRAIN_TYPES.LAND
  },
  fast: {
    name: 'Вампир',
    maxHp: 75,
    attack: 11,
    attackSpeed: 2,
    speed: 7,
    size: 0.8,
    color: '#b8432f',
    terrain: TERRAIN_TYPES.LAND
  },
  swimmer: {
    name: 'Ловец',
    maxHp: 120,
    attack: 18,
    attackSpeed: 1,
    speed: 2,
    size: 0.8,
    color: '#e0c55a',
    terrain: TERRAIN_TYPES.WATER
  },
  boat: {
    name: 'Каноэ',
    maxHp: 120,
    attack: 18,
    attackSpeed: 1,
    speed: 3,
    size: 0.8,
    color: '#d6ac6a',
    terrain: TERRAIN_TYPES.WATER,
    ship: true
  },
  ship: {
    name: 'Лодка',
    maxHp: 120,
    attack: 18,
    attackSpeed: 1,
    speed: 2,
    size: 1.6,
    color: '#bd8050',
    terrain: TERRAIN_TYPES.WATER,
    ship: true
  },
  largeShip: {
    name: 'Баржа',
    maxHp: 120,
    attack: 18,
    attackSpeed: 1,
    speed: 1.5,
    size: 2.4,
    color: '#926347',
    terrain: TERRAIN_TYPES.WATER,
    ship: true
  }
};

export const BUILDING_TYPES = {
  market: {
    name: 'Рынок',
    maxHp: 180,
    size: 2,
    height: 1.1,
    buildTime: 3,
    color: '#b58c52',
    market: true
  },
  warehouse: {
    name: 'Склад',
    maxHp: 200,
    size: 2,
    height: 0.9,
    buildTime: 2,
    color: '#92734a',
    storage: true
  },
  tower: {
    name: 'Вышка',
    maxHp: 160,
    size: 1,
    height: 2.2,
    buildTime: 2,
    color: '#6f7d5c'
  },
  house: {
    name: 'Хижина',
    maxHp: 160,
    size: 2,
    height: 1,
    buildTime: 2,
    color: '#8a6d4b',
    spawns: 'worker'
  },
  barracks: {
    name: 'Логово',
    maxHp: 160,
    size: 3,
    height: 1.3,
    buildTime: 3,
    color: '#6b5b7b',
    spawns: ['slow', 'archer']
  },
  castle: {
    name: 'Особняк',
    maxHp: 400,
    size: 4,
    height: 2.4,
    buildTime: 5,
    color: '#7d7f86',
    spawns: 'fast'
  },
  shipyard: {
    name: 'Лодочный сарай',
    maxHp: 160,
    size: 6,
    height: 0.8,
    buildTime: 4,
    color: '#96724e',
    spawns: ['boat', 'ship', 'largeShip']
  },
  waterBase: {
    name: 'Пристань',
    maxHp: 160,
    size: 3,
    height: 0.6,
    buildTime: 3,
    color: '#438a98',
    terrain: TERRAIN_TYPES.WATER,
    spawns: 'swimmer'
  }
};

export const RESOURCE_NODES = Object.fromEntries(Object.entries({
  wood: '#438a43',
  stone: '#9da5ac',
  ore: '#a46c49',
  gold: '#e7bc42'
}).map(([type, color]) => [type, {
  name: RESOURCE_TYPES[type],
  color,
  size: 1,
  terrain: TERRAIN_TYPES.LAND,
  maxHp: 1
}]));
