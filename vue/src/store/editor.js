import { newDraft } from '../game/editor.js';

export default {
  namespaced: true,
  state: () => ({
    draft: newDraft()
  }),
  mutations: {
    SET_DRAFT: (state, draft) => {
      state.draft = draft;
    }
  }
};
