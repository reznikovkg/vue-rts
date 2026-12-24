import { createStore } from 'vuex';
import editor from './editor';
import game from './game';
import list from './list';

export default createStore({
  state: () => ({ count: 0, hasGame: false }),

  getters: {
    getCount: state => state.count,
    getCount2: state => state.count * 2
  },

  mutations: {
    enterGame(state) {
      state.hasGame = true;
    },
    INCREMENT(state, value) {
      state.count += value;
    },
    SET_COUNT(state, value) {
      state.count = value;
    }
  },

  actions: {
    runIncrement: ({ commit }, value) => commit('INCREMENT', value),
    setCount: ({ commit }, { value, timeout = 0 }) => {
      setTimeout(() => commit('SET_COUNT', value), timeout);
    }
  },

  modules: { editor, game, list }
});
