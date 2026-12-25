import { isResource, isUnit } from './entities.js';
import { relationKey, RELATIONS } from './relations.js';

export const VICTORY_MODES = {
  UNITS: 'units',
  DESTRUCTION: 'destruction',
  ECONOMY: 'economy'
};

export const DEFAULT_VICTORY = Object.freeze({
  mode: VICTORY_MODES.DESTRUCTION,
  goldTarget: 200
});

export const normalizeVictory = (value = DEFAULT_VICTORY) => {
  if (
    !value ||
    !Object.values(VICTORY_MODES).includes(value.mode) ||
    !Number.isSafeInteger(value.goldTarget) ||
    value.goldTarget <= 0
  ) {
    throw new Error('Некорректный режим победы или цель по золоту');
  }
  return { mode: value.mode, goldTarget: value.goldTarget };
};

export const remainingGroups = entities => {
  const survivors = entities.filter(entity => entity.hp > 0 && !isResource(entity));
  return [...new Set(survivors.map(entity => entity.groupId))];
};

const ongoingResult = () => ({ finished: false, winnerGroupId: null });
const finishedResult = winnerGroupId => ({ finished: true, winnerGroupId });

const economicResult = (survivors, groups, goldTarget) => {
  if (!survivors.length) {
    return finishedResult(null);
  }

  const eligible = groups.filter(group =>
    survivors.includes(group.id) && (group.resources?.gold ?? 0) >= goldTarget
  );
  if (!eligible.length) {
    return ongoingResult();
  }

  const highest = Math.max(...eligible.map(group => group.resources.gold));
  const winners = eligible.filter(group => group.resources.gold === highest);
  return finishedResult(winners.length === 1 ? winners[0].id : null);
};

const areAllied = (survivors, relations) => survivors.every((groupId, index) =>
  survivors.slice(index + 1).every(otherId =>
    relations[relationKey(groupId, otherId)] === RELATIONS.ALLY
  )
);

export const getGameResult = (
  entities,
  victory = DEFAULT_VICTORY,
  groups = [],
  relations = {}
) => {
  const participants = victory.mode === VICTORY_MODES.UNITS
    ? entities.filter(isUnit)
    : entities;
  const survivors = remainingGroups(participants);

  if (victory.mode === VICTORY_MODES.ECONOMY) {
    return economicResult(survivors, groups, victory.goldTarget);
  }

  if (survivors.length <= 1) {
    return finishedResult(survivors[0] ?? null);
  }
  if (!areAllied(survivors, relations)) {
    return ongoingResult();
  }

  return {
    ...finishedResult(survivors[0]),
    winnerGroupIds: survivors
  };
};
