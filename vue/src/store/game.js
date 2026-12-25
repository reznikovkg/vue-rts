import { createGameState } from './game/state.js';
import { getters } from './game/getters.js';
import { mutations } from './game/mutations.js';
import { actions } from './game/actions.js';

export { PHASES, MUTATIONS } from './game/constants.js';

export default {
  namespaced: true,
  state: createGameState,
  getters,
  mutations,
  actions
};
