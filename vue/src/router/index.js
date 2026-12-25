import { createWebHistory, createRouter } from 'vue-router'

import IndexPage from './../components/pages/IndexPage.vue'
import ExamplePage from './../components/pages/ExamplePage.vue'
import GamePage from './../components/pages/GamePage.vue'
import EditorPage from './../components/pages/EditorPage.vue'

export const ROUTES = {
  EXAMPLE: 'EXAMPLE',
  INDEX: 'INDEX',
  GAME: 'GAME',
  EDITOR: 'EDITOR'
}

const routes = [
  {
    name: ROUTES.EXAMPLE,
    path: '/example',
    component: ExamplePage
  },

  {
    name: ROUTES.INDEX,
    path: '/',
    component: IndexPage
  },

  {
    name: ROUTES.GAME,
    path: '/game',
    component: GamePage
  },

  {
    name: ROUTES.EDITOR,
    path: '/editor',
    component: EditorPage
  }
]

export const router = createRouter({
  history: createWebHistory('/'),
  routes,
})