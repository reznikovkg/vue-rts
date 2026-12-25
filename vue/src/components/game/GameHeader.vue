<template>
  <header class="hud">
    <label class="clan-select">
      <i :style="{ background: clan.color }"></i>
      <select
        :value="activeGroupId"
        aria-label="Активный клан"
        @change="changeClan"
      >
        <option v-for="group in groups" :key="group.id" :value="group.id">
          {{ group.name }}
        </option>
      </select>
    </label>
    <div class="stocks" aria-label="Запасы клана">
      <div
        v-for="(label, resource) in RESOURCE_TYPES"
        :key="resource"
        :class="resource"
        :title="label"
        :aria-label="label + ' ' + clan.resources[resource]"
      >
        <HudIcon :name="resource" />
        <span>{{ label }}</span>
        <strong>{{ clan.resources[resource] }}</strong>
      </div>
    </div>
    <div class="timer">
      <small>{{ phase.label }}</small>
      <time>{{ timeLabel }}</time>
    </div>
    <button class="primary" :disabled="finished" title="Пробел" @click="emit('toggle-pause')">
      <HudIcon :name="phase.icon" />{{ phase.button }}
    </button>
    <RouterLink class="exit" :to="{ name: $routes.INDEX }" title="Меню" aria-label="Меню">
      <HudIcon name="menu" /><span>Меню</span>
    </RouterLink>
  </header>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import { RESOURCE_TYPES } from '@/game/economy';
import { PHASES } from '@/store/game';
import HudIcon from './HudIcon.vue';

const PHASE_CONTROLS = {
  [PHASES.READY]: { label: 'Подготовка', button: 'Начать бой', icon: 'play' },
  [PHASES.RUNNING]: { label: 'В бою', button: 'Пауза', icon: 'pause' },
  [PHASES.PAUSED]: { label: 'Пауза', button: 'Продолжить', icon: 'play' },
  [PHASES.FINISHED]: { label: 'Итоги', button: 'Завершено', icon: 'play' }
};

const emit = defineEmits(['toggle-pause', 'change-clan']);
const store = useStore();
const groups = computed(() => store.getters['game/getGroups']);
const activeGroupId = computed(() => store.getters['game/getActiveGroupId']);
const clan = computed(() => store.getters['game/getActiveGroup']);
const phase = computed(() => PHASE_CONTROLS[store.getters['game/getPhase']]);
const finished = computed(() => store.getters['game/isFinished']);
const timeLabel = computed(() => {
  const time = Math.floor(store.getters['game/getElapsedSeconds']);
  const minutes = Math.floor(time / 60);
  const seconds = String(time % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
});

const changeClan = event => {
  emit('change-clan', event.target.value);
  event.target.blur?.();
};
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
button, a, .clan-select { @include ui.control; }
.primary { @include ui.primary; }
.hud {
  z-index: 1;
  display: flex;
  align-items: center;
  gap: var(--gap);
  padding: 11px var(--gap);
  border-bottom: 1px solid ui.$border;
  background: linear-gradient(#182e3f, #102130);
  box-shadow: 0 4px 16px #02050838;
}
.clan-select, .exit, .primary { min-height: 42px; }
.clan-select {
  position: relative;
  min-width: 0;
  flex-shrink: 0;
}
.clan-select i {
  position: absolute;
  left: 13px;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  box-shadow: 0 0 0 3px #ffffff15;
  pointer-events: none;
}
select {
  @include ui.button;
  min-height: 42px;
  max-width: 190px;
  padding-left: 34px;
}
.stocks {
  display: flex;
  gap: clamp(12px, 2.4vw, 46px);
  flex: 1;
  align-items: center;
  justify-content: center;
}
.stocks div { display: flex; align-items: center; gap: 6px; }
.stocks span { color: ui.$muted; font-size: 13px; }
.stocks strong { font-size: 16px; font-weight: 600; color: ui.$text; }
.wood { color: #86c79d; }
.stone { color: #b6cadd; }
.ore { color: #9caff7; }
.gold { color: #f3c878; }
.timer { text-align: right; line-height: 1.25; }
.timer small { display: block; color: ui.$muted; }
.exit { padding: 0 6px; }
.exit:hover { color: ui.$silver; }
.primary svg { width: 18px; height: 18px; fill: currentColor; }
@media (max-width: 1160px) {
  .stocks span { display: none; }
  .stocks { gap: 16px; }
}
@media (max-width: 930px) {
  .timer small, .exit span { display: none; }
  .stocks { gap: 9px; }
  select { max-width: 154px; }
  .stocks strong { font-size: 14px; }
  .hud { gap: 9px; }
}
@media (max-width: 790px) {
  .hud { flex-wrap: wrap; padding: 6px 8px; gap: 5px; font-size: 14px; }
  .stocks { order: 1; flex-basis: 100%; justify-content: space-evenly; }
  .stocks div { gap: 4px; }
  .stocks svg { width: 18px; }
  .clan-select, select, .primary, .exit { min-height: 35px; }
  .clan-select { flex: 1; }
  select { width: 100%; max-width: none; }
  .primary { min-width: 0; padding: 6px 8px; gap: 3px; }
}
@media (max-width: 405px) {
  .timer, .primary svg { display: none; }
}
</style>
