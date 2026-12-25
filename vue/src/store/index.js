import { createStore } from 'vuex';
import editor from './editor';
import game from './game';

export default createStore({
  state: () => ({ hasGame: false }),

  getters: {
    hasGame: state => state.hasGame
  },

  mutations: {
    ENTER_GAME(state) {
      state.hasGame = true;
    }
  },

  actions: {
    enterGame: ({ commit }) => commit('ENTER_GAME')
  },

  modules: { editor, game }
});
