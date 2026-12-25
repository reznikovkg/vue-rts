export const RESOURCE_TYPES = Object.freeze({
  wood: 'Дерево',
  stone: 'Камень',
  ore: 'Руда',
  gold: 'Золото'
});

export const STARTING_RESOURCES = Object.freeze({
  wood: 100,
  stone: 100,
  ore: 100,
  gold: 100
});

export const BUILDING_COSTS = {
  market: { wood: 20, stone: 10, gold: 5 },
  tower: { wood: 10, stone: 5 },
  house: { wood: 15, stone: 5 },
  barracks: { wood: 20, stone: 10 },
  castle: { wood: 35, stone: 30, gold: 10 },
  shipyard: { wood: 20, stone: 10 },
  waterBase: { wood: 15, stone: 5 },
  warehouse: { wood: 15, stone: 5 }
};

export const UNIT_COSTS = {
  archer: { wood: 10, gold: 5 },
  worker: { gold: 5 },
  slow: { wood: 5, gold: 5 },
  fast: { ore: 5, gold: 10 },
  swimmer: { wood: 5, gold: 5 },
  boat: { wood: 5 },
  ship: { wood: 10, ore: 5 },
  largeShip: { wood: 15, ore: 10 }
};

export const MARKET_COMMISSION = 20;
export const EXCHANGE_RATE = 1 - MARKET_COMMISSION / 100;
