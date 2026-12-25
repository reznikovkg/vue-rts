import { EXCHANGE_RATE, RESOURCE_TYPES, STARTING_RESOURCES } from './economy-constants.js';

export {
  BUILDING_COSTS,
  MARKET_COMMISSION,
  RESOURCE_TYPES,
  STARTING_RESOURCES,
  UNIT_COSTS
} from './economy-constants.js';

export const createResources = () => ({ ...STARTING_RESOURCES });

export const changeResources = (resources, delta) => {
  if (!resources || !delta || typeof delta !== 'object' || Array.isArray(delta)) {
    return null;
  }
  const next = { ...resources };
  for (const [type, amount] of Object.entries(delta)) {
    if (!Object.hasOwn(RESOURCE_TYPES, type) || !Number.isSafeInteger(amount)) {
      return null;
    }
    const total = next[type] + amount;
    if (!Number.isSafeInteger(total) || total < 0) {
      return null;
    }
    next[type] = total;
  }
  return next;
};

export const costDelta = (cost, count = 1) =>
  Object.fromEntries(Object.entries(cost).map(([type, price]) => [type, -price * count]));

export const canAfford = (resources, cost, count = 1) => {
  if (!cost || !Number.isSafeInteger(count) || count <= 0) {
    return false;
  }
  return changeResources(resources, costDelta(cost, count)) !== null;
};

export const formatCost = cost =>
  Object.entries(cost ?? {})
    .map(([type, price]) => `${RESOURCE_TYPES[type]} ${price}`)
    .join(', ');

export const exchangeReceived = amount =>
  Number.isSafeInteger(amount) && amount > 0 ? Math.floor(amount * EXCHANGE_RATE) : 0;

export const exchangeResources = (resources, from, to, amount) => {
  if (!Object.hasOwn(RESOURCE_TYPES, from) || !Object.hasOwn(RESOURCE_TYPES, to) || from === to) {
    return null;
  }
  const received = exchangeReceived(amount);
  if (received <= 0) {
    return null;
  }
  return changeResources(resources, {
    [from]: -amount,
    [to]: received
  });
};
