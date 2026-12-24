export default {
  namespaced: true,
  state: () => ({ list: [1, 2, 3] }),

  getters: {
    getList: state => state.list
  },

  mutations: {
    SET_LIST(state, items) {
      state.list = items;
    }
  },

  actions: {
    setList: ({ commit }, items) => commit('SET_LIST', items)
  }
};
