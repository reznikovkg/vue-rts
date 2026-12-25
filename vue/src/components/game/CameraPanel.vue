<template>
  <div class="camera">
    <MiniMap />
    <div class="camera__controls">
      <button title="Вернуться к базе (F)" aria-label="К базе" @click="home">
        <HudIcon name="home" />
      </button>
      <button title="Отдалить" aria-label="Отдалить" @click="zoom(.8)">
        <HudIcon name="minus" />
      </button>
      <button title="Масштаб 100%" @click="zoom(1 / scale)">
        {{ Math.round(scale * 100) }}%
      </button>
      <button title="Приблизить" aria-label="Приблизить" @click="zoom(1.25)">
        <HudIcon name="plus" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import HudIcon from './HudIcon.vue';
import MiniMap from './MiniMap.vue';

defineProps({ home: { type: Function, required: true } });
const store = useStore();
const scale = computed(() => store.getters['game/getCamera'].zoom);

const zoom = async factor => {
  const { width, height } = store.getters['game/getViewport'];
  await store.dispatch('game/zoomCamera', {
    point: { x: width / 2, y: height / 2 },
    factor
  });
};
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
.camera {
  display: grid;
  gap: 5px;
}
.camera__controls { display: flex; justify-content: space-between; gap: 3px; }
button {
  @include ui.button;
  font-size: 13px;
  display: grid;
  place-items: center;
  flex: 1;
  padding: 6px;
}
svg { width: 17px; height: 17px; }
@media (max-width: 630px), (max-height: 535px) {
  .camera :deep(.mini-map) { display: none; }
}
</style>
