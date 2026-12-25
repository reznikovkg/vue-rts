import { createRouter, createWebHistory } from 'vue-router';

export const ROUTES = {
  INDEX: 'INDEX',
  GAME: 'GAME',
  EDITOR: 'EDITOR'
};

const routes = [
  {
    name: ROUTES.INDEX,
    path: '/',
    component: () => import('@/components/pages/IndexPage.vue')
  },
  {
    name: ROUTES.GAME,
    path: '/game',
    component: () => import('@/components/pages/GamePage.vue')
  },
  {
    name: ROUTES.EDITOR,
    path: '/editor',
    component: () => import('@/components/pages/MapEditorPage.vue')
  }
];

export const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from) => {
  if (!from.name && to.name === ROUTES.GAME) {
    return { name: ROUTES.INDEX };
  }
});
