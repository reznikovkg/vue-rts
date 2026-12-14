<template>
  <EditorViewport v-if="mode === 'editor'" />
  <GameViewport v-else />

  <!-- StatsScreen на уровне приложения -->
  <StatsScreen
    :visible="showStatsPanel"
    @close="closeStatsPanel"
    @back-to-menu="backToMenu"
  />
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import GameViewport from '@/components/game/GameViewport.vue';
import EditorViewport from '@/components/editor/EditorViewport.vue';
import StatsScreen from '@/components/game/StatsScreen.vue';

const store = useStore();

const mode = computed(() => store.state.game.mode);
const showStatsPanel = computed(() => store.state.game.showStats);

const closeStatsPanel = () => {
  store.commit('game/SET_SHOW_STATS', false);
};

const backToMenu = () => {
  store.commit('game/SET_SHOW_STATS', false);
  store.dispatch("events/clearEvents");
  store.dispatch("game/resetForScenario");
  store.dispatch("game/setPaused", true);
  store.dispatch("game/setMode", "menu");
};
</script>

<style lang="scss">
html,
body {
  height: 100%;
  overflow: hidden;
  background: #000;
}
</style>