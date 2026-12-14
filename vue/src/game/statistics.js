import { RESOURCE_TYPES } from './economy.js';

const emptyRow = () => ({
  resources: Object.fromEntries(Object.keys(RESOURCE_TYPES).map(key => [key, 0])),
  unitsDestroyed: 0,
  buildingsDestroyed: 0
});
export const createStatistics = groups => Object.fromEntries(groups.map(group => [group.id,
  emptyRow()]));

export const addStatisticsGroup = (statistics, groupId) => {
  if (!statistics[groupId]) {
    statistics[groupId] = emptyRow();
  }
};

// Учитываются доставка на склад и боевые уничтожения, но не торговля и самоуничтожение.
export const recordFrameStatistics = (statistics, kills = [], deliveries = []) => {
  for (const kill of kills) {
    const row = statistics[kill.groupId];
    if (!row) {
      continue;
    }
    if (kill.kind === 'unit') {
      row.unitsDestroyed++;
    } else if (kill.kind === 'building') {
      row.buildingsDestroyed++;
    }
  }
  for (const delivery of deliveries) {
    const row = statistics[delivery.groupId];
    if (!row) {
      continue;
    }
    for (const [key, amount] of Object.entries(delivery.delta ?? {})) {
      if (Object.hasOwn(RESOURCE_TYPES, key) && Number.isSafeInteger(amount) && amount > 0) {
        row.resources[key] += amount;
      }
    }
  }
};
