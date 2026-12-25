import { newDraft } from '../game/editor.js';

export default {
  namespaced: true,
  state: () => ({
    draft: newDraft()
  }),

  getters: {
    getDraft: state => state.draft
  },

  actions: {
    setDraft: ({ commit }, draft) => commit('SET_DRAFT', draft)
  },

  mutations: {
    SET_DRAFT: (state, draft) => {
      state.draft = draft;
    }
  }
};
