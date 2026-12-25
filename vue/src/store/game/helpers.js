import { canObserve, updateVisibility } from '../../game/visibility.js';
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

export const resetUnits = (state, unitIds) => {
  const ids = new Set(unitIds);
  state.entities.filter(entity => ids.has(entity.id)).forEach(unit => {
    unit.activeEventId = null;
    unit.target = null;
    unit.path = [];
    unit.attackTargetId = null;
    unit.attackCooldown = 0;
  });
};

export const refreshVisibility = state => {
  const next = updateVisibility(state.map, state.entities, state.groups, state.visibility);
  state.visibility = Object.freeze(next);
  if (!state.selectedIds.length) {
    return;
  }

  const selected = new Set(state.selectedIds);
  const visible = new Set(state.entities
    .filter(entity => selected.has(entity.id) && canObserve(observed(state), entity, state.buildGroupId))
    .map(entity => entity.id));
  if (visible.size !== selected.size) {
    state.selectedIds = state.selectedIds.filter(id => visible.has(id));
  }
};

export const observed = state => state.visibility?.[state.buildGroupId];
