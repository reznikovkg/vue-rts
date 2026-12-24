import { focusOnGroup } from '../../game/camera.js';
import { createSquareMap, DEFAULT_MAP_SIZE } from '../../game/map.js';
import { DEFAULT_VICTORY } from '../../game/result.js';
import { createBattle } from '../../game/scenarios.js';
import { createStatistics } from '../../game/statistics.js';
import { PHASES } from './constants.js';
import { refreshVisibility } from './helpers.js';

const defaultMap = createSquareMap(DEFAULT_MAP_SIZE);

export const prepareBattle = (state, battle) => {
  const { groups, entities } = battle;
  const buildGroupId = groups[0]?.id ?? 'group1';

  Object.assign(state, battle, {
    phase: PHASES.READY,
    elapsedSeconds: 0,
    winnerGroupId: null,
    winnerGroupIds: [],
    selectedIds: [],
    placement: null,
    buildGroupId,
    camera: focusOnGroup(entities, buildGroupId),
    relations: {},
    diplomacyMessage: '',
    statistics: createStatistics(groups),
    visibility: {}
  });
  refreshVisibility(state);
};

export const createGameState = () => {
  const state = {
    map: defaultMap,
    scenario: null,
    victory: { ...DEFAULT_VICTORY },
    viewport: { width: 0, height: 0 }
  };
  prepareBattle(state, createBattle(defaultMap));
  return state;
};
