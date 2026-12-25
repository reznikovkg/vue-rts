<template>
  <main class="game-page">
    <GameHeader @toggle-pause="togglePause" @change-clan="changeClan" />

    <section class="battlefield" aria-label="Карта">
      <GameField :actions="actions" />
      <nav class="dock" aria-label="Действия">
        <button
          v-for="(label, key) in tools"
          :key="key"
          :aria-pressed="panel === key"
          :aria-label="label"
          :title="key === 'build' ? 'Постройки (B)' : label"
          @click="togglePanel(key)"
        >
          <HudIcon :name="key" /><span>{{ label }}</span>
        </button>
      </nav>
      <CameraPanel class="camera" :home="home" />
      <div v-if="placement" class="placement">
        <strong>{{ BUILDING_TYPES[placement.type].name }}</strong>
        <span>ЛКМ поставить · Shift повторить</span>
        <button @click="cancelPlacement">Отмена</button>
      </div>
      <SelectionPanel v-else class="selection" :actions="actions" />
      <div v-if="!hasSelection && !placement && !panel" class="hints">
        <span><kbd>ЛКМ</kbd> Выбрать</span>
        <span><kbd>ПКМ</kbd> Приказ</span>
        <span><kbd>WASD</kbd> Камера</span>
        <span><kbd>F</kbd> К базе</span>
      </div>

      <aside v-if="panel" class="drawer" :aria-label="tools[panel]">
        <header>
          <h2>{{ tools[panel] }}</h2>
          <button title="Закрыть (Esc)" aria-label="Закрыть" @click="panel = ''">
            <HudIcon name="close" />
          </button>
        </header>
        <BuildPanel v-if="panel === 'build'" :actions="actions" />
        <ClanPanel v-else-if="panel === 'clans'" />
        <SaveLoadPanel v-else-if="panel === 'save'" @loaded="panel = ''" />
        <div v-else class="settings">
          <VictorySettings
            :value="victory"
            :disabled="!ready"
            @change="setVictory"
          />
          <span>Размер карты {{ size }} × {{ size }}</span>
          <button @click="restart">Начать заново</button>
          <RouterLink :to="{ name: $routes.EDITOR }">Редактор карты</RouterLink>
          <RouterLink :to="{ name: $routes.INDEX }">Главное меню</RouterLink>
        </div>
      </aside>

      <div v-if="finished" class="result" role="dialog" aria-label="Итоги партии">
        <section>
          <h2>{{ winners ? 'Победа' : 'Ничья' }}</h2>
          <p v-if="winners">{{ winners }}</p>
          <StatisticsPanel :groups="groups" :statistics="statistics" />
          <button class="primary" @click="restart">Играть заново</button>
          <RouterLink :to="{ name: $routes.INDEX }">Главное меню</RouterLink>
        </section>
      </div>
    </section>
  </main>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useStore } from 'vuex';
import BuildPanel from '@/components/game/BuildPanel.vue';
import CameraPanel from '@/components/game/CameraPanel.vue';
import ClanPanel from '@/components/game/ClanPanel.vue';
import GameHeader from '@/components/game/GameHeader.vue';
import GameField from '@/components/game/GameField.vue';
import HudIcon from '@/components/game/HudIcon.vue';
import SaveLoadPanel from '@/components/game/SaveLoadPanel.vue';
import SelectionPanel from '@/components/game/SelectionPanel.vue';
import StatisticsPanel from '@/components/game/StatisticsPanel.vue';
import VictorySettings from '@/components/game/VictorySettings.vue';
import { BUILDING_TYPES } from '@/game/entities';
import { useGameEvents } from '@/composables/useGameEvents';
import { PHASES } from '@/store/game';

const tools = { build: 'Постройки', clans: 'Кланы', save: 'Сохранения', rules: 'Партия' };
const store = useStore();
const actions = useGameEvents(store);
const panel = ref('');
const size = computed(() => store.getters['game/getMapSize']);
const placement = computed(() => store.getters['game/getPlacement']);
const hasSelection = computed(() => store.getters['game/hasSelection']);
const ready = computed(() => store.getters['game/getPhase'] === PHASES.READY);
const finished = computed(() => store.getters['game/isFinished']);
const victory = computed(() => store.getters['game/getVictory']);
const groups = computed(() => store.getters['game/getGroups']);
const statistics = computed(() => store.getters['game/getStatistics']);
const winners = computed(() => store.getters['game/getWinners'].map(group => group.name).join(', '));

const home = async () => {
  await store.dispatch('game/focusBase');
};

const setVictory = async settings => {
  await store.dispatch('game/setVictory', settings);
};

const cancelPlacement = async () => {
  await actions.cancelPlacement();
};

const changeClan = async groupId => {
  await cancelPlacement();
  await store.dispatch('game/setBuildGroup', groupId);
};

const restart = async () => {
  if (finished.value || window.confirm('Начать эту партию заново?')) {
    panel.value = '';
    await store.dispatch('game/newGame');
  }
};

const togglePause = async () => {
  await store.dispatch('game/togglePause');
};

const togglePanel = async key => {
  await cancelPlacement();
  panel.value = panel.value === key ? '' : key;
  if (panel.value === 'save') {
    await store.dispatch('game/pause');
  }
};
watch(() => placement.value?.type, type => {
  if (type) {
    panel.value = '';
  }
});

const cancelCurrentAction = async () => {
  if (placement.value) {
    await cancelPlacement();
  } else if (panel.value) {
    panel.value = '';
  } else {
    await actions.select(null);
  }
};

const onKeydown = async event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || finished.value) {
    return;
  }
  if (event.code === 'Escape') {
    await cancelCurrentAction();
    return;
  }
  if (event.target.closest?.('select, input, textarea, [contenteditable]')) {
    return;
  }
  if (event.code === 'KeyF') {
    await home();
  } else if (event.code === 'KeyB') {
    await togglePanel('build');
  } else if (event.code === 'Space' && !event.target.closest?.('button, a')) {
    event.preventDefault();
    await togglePause();
  }
};
onMounted(async () => {
  window.addEventListener('keydown', onKeydown);
  await store.dispatch('enterGame');
});

onBeforeUnmount(async () => {
  window.removeEventListener('keydown', onKeydown);
  await store.dispatch('game/pause');
  await cancelPlacement();
});
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
.game-page {
  position: fixed;
  inset: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  background: #0c151e;
  color: ui.$text;
  font-size: 15px;
  line-height: 1.4;
  --gap: clamp(8px, 1.1vw, 18px);
  --dock: 96px;
}
button, a { @include ui.control; }
.primary { @include ui.primary; }
.drawer header button:hover { color: ui.$silver; }
.battlefield { position: relative; overflow: hidden; min-height: 0; }
.dock, .drawer, .camera, .hints, .selection, .placement {
  position: absolute;
  bottom: var(--gap);
}
.dock, .drawer { top: var(--gap); bottom: auto; max-height: calc(100% - var(--gap) * 2); overflow: auto; }
.dock {
  @include ui.panel;
  display: grid;
  left: var(--gap);
  width: var(--dock);
  padding: 5px;
  gap: 4px;
}
.dock button {
  flex-direction: column;
  gap: 5px;
  padding: 11px 1px;
  border-radius: 5px;
  font-size: 12px;
}
.dock svg { color: ui.$silver; width: 24px; height: 24px; }
.dock button:hover { background: #253d50; }
.dock button[aria-pressed="true"] { background: #2c465c; box-shadow: inset 3px 0 ui.$silver; }
.drawer {
  @include ui.panel;
  left: calc(var(--dock) + var(--gap) * 2);
  width: min(327px, calc(100% - var(--dock) - var(--gap) * 3));
  padding: 0 14px 14px;
  overscroll-behavior: contain;
}
.drawer header {
  display: flex;
  position: sticky;
  top: 0;
  align-items: center;
  justify-content: space-between;
  padding: 12px 0;
  margin-bottom: 4px;
  background: #152938;
  z-index: 1;
}
.drawer header button { padding: 5px; }
h2 { @include ui.title; font-size: 21px; }
.settings { display: grid; gap: 14px; }
.settings button, .placement button { @include ui.button; }
.settings a, .result a { color: ui.$accent; }
.camera { right: var(--gap); }
.hints, .placement, .selection {
  @include ui.panel;
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100% - clamp(160px, 17vw, 270px) * 2);
}
.hints, .placement { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 10px 14px; }
.hints { pointer-events: none; color: ui.$muted; font-size: 13px; }
.hints span { white-space: nowrap; }
kbd { font: inherit; margin-right: 4px; background: #294254; color: #e6eff6; border-radius: 4px; padding: 3px 5px; }
.selection { width: 760px; max-height: 39%; overflow: auto; }
.placement { width: max-content; }
.placement strong { color: ui.$silver; }
.result {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: #040e19bb;
  overflow: auto;
  padding: 18px;
}
.result section {
  @include ui.panel;
  width: min(100%, 690px);
  min-width: 0;
  padding: 24px;
  text-align: center;
  overflow: auto;
}
.result h2 { font-size: 32px; }
.result button, .result a { margin: 14px 10px 0; }
@media (max-width: 930px) {
  .hints span:nth-child(n+3) { display: none; }
  .game-page { --dock: 50px; }
  .dock button span { display: none; }
  .dock button { padding: 9px 0; }
  .selection, .placement { left: var(--gap); transform: none; max-width: calc(100% - 180px); }
  .placement { flex-wrap: wrap; gap: 7px; }
}
@media (max-width: 790px) {
  .primary { min-width: 0; min-height: 35px; padding: 6px 8px; }
  .hints { display: none; }
}
@media (max-width: 630px), (max-height: 535px) {
  .selection, .placement { bottom: 50px; max-width: calc(100% - 2 * var(--gap)); max-height: 39%; overflow: auto; }
  .dock { max-height: calc(100% - 65px); }
  .dock:has(~ .selection), .dock:has(~ .placement) { max-height: 46%; }
  .hints { display: none; }
}
@media (max-width: 405px) {
  .dock { padding: 3px; }
  .drawer { padding-inline: 8px; }
}
</style>
