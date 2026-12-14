import { updateVisibility } from '../../game/visibility.js';
import { getGameResult } from '../../game/result.js';
import { PHASES } from './constants.js';

export const finishIfNeeded = state => {
  const result = getGameResult(state.entities, state.victory, state.groups, state.relations);
  if (!result.finished) {
    return;
  }
  state.phase = PHASES.FINISHED;
  state.winnerGroupId = result.winnerGroupId;
  state.winnerGroupIds = result.winnerGroupIds
    ?? (result.winnerGroupId ? [result.winnerGroupId] : []);
  state.events = [];
  state.placement = null;
};

// новый приказ без очереди: персонаж бросает текущую цель и путь
export const resetUnits = (state, unitIds) => {
  state.entities.filter(entity => unitIds.includes(entity.id)).forEach(unit => {
    unit.activeEventId = null;
    unit.target = null;
    unit.path = [];
    unit.attackTargetId = null;
    unit.attackCooldown = 0;
  });
};

export const refreshVisibility = state => {
  state.visibility = updateVisibility(state.map, state.entities, state.groups, state.visibility);
};

export const observed = state => state.visibility?.[state.buildGroupId];
