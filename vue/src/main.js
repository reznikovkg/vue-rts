import './assets/main.css';
import { createApp } from 'vue';
import App from './App.vue';
import store from './store';
import { router, ROUTES } from '@/router/index.js';

const app = createApp(App);
app.config.globalProperties.$routes = ROUTES;
app.use(router).use(store).mount('#project');
