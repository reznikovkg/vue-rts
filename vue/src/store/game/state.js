import { createCamera } from '../../game/camera.js';
import { createSquareMap } from '../../game/map.js';
import { createBattle } from '../../game/scenarios.js';
import { DEFAULT_VICTORY } from '../../game/result.js';
import { createStatistics } from '../../game/statistics.js';
import { PHASES } from './constants.js';
import { refreshVisibility } from './helpers.js';

const MAP_SIZE = 120;

const map = createSquareMap(MAP_SIZE);

export const createGameState = () => {
  const battle = createBattle(map);
  const state = {
    map,
    ...battle,
    // кланы, все объекты карты и подготовленные очереди
    statistics: createStatistics(battle.groups),
    scenario: null,
    victory: { ...DEFAULT_VICTORY },
    winnerGroupIds: [],
    phase: PHASES.READY,
    winnerGroupId: null,
    elapsedSeconds: 0,
    selectedIds: [],
    camera: createCamera(),
    viewport: { width: 0, height: 0 },
    placement: null,
    buildGroupId: 'group1',
    relations: {},
    diplomacyMessage: '',
    visibility: {}
  };
  refreshVisibility(state);
  return state;
};
