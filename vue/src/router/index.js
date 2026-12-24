import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router';

export const ROUTES = {
  EXAMPLE: 'EXAMPLE',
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
  },
  {
    name: ROUTES.EXAMPLE,
    path: '/example',
    component: () => import('@/components/pages/ExamplePage.vue')
  }
];

const offline = location.protocol === 'file:';

export const router = createRouter({
  history: offline ? createWebHashHistory() : createWebHistory('/'),
  routes
});

router.beforeEach((to, from) => {
  if (!from.name && to.name === ROUTES.GAME) {
    return { name: ROUTES.INDEX };
  }
});
