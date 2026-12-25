<template>
  <div class="game-hud" @mousedown.stop @contextmenu.stop.prevent>
    <aside class="game-controls">
      <ControlsHeader
        :active-group="activeGroup"
        :is-paused="isPaused"
        @toggle-pause="togglePause"
      />

      <ControlsGroups />

      <ResourcePanel />

      <div class="game-hud__actions">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="game-hud__tab"
          :class="{ 'game-hud__tab--active': activePanel === tab.id }"
          :aria-expanded="activePanel === tab.id"
          @click="togglePanel(tab.id)"
        >
          {{ tab.label }}
        </button>
      </div>

      <span v-if="message" class="game-hud__message" :title="message">{{ message }}</span>
    </aside>

    <div v-if="hasSelection" class="game-hud__card game-hud__card--selection">
      <ControlsSelectedBuilding />
      <UnitPanel v-if="canRecruit" />
      <ControlsSelectedUnits />
      <ControlsSelfDestruct />
    </div>

    <div
      v-if="activePanel === 'build'"
      class="game-hud__card game-hud__card--panel"
    >
      <button
        type="button"
        class="game-hud__panel-close"
        aria-label="Закрыть"
        @click="closePanel"
      >
        ×
      </button>
      <ControlsBuild />
    </div>

    <div
      v-if="activePanel === 'workers'"
      class="game-hud__card game-hud__card--panel"
    >
      <button
        type="button"
        class="game-hud__panel-close"
        aria-label="Закрыть"
        @click="closePanel"
      >
        ×
      </button>
      <WorkerPanel />
    </div>

    <div v-if="activePanel === 'diplomacy'" class="game-hud__slot-end">
      <DiplomacyPanel @close="closePanel" />
    </div>

    <div v-if="activePanel === 'saves'" class="game-hud__slot-end">
      <SaveLoadPanel @close="closePanel" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStore } from 'vuex'
import ControlsBuild from './ControlsBuild.vue'
import ControlsGroups from './ControlsGroups.vue'
import ControlsHeader from './ControlsHeader.vue'
import ControlsSelectedBuilding from './ControlsSelectedBuilding.vue'
import ControlsSelectedUnits from './ControlsSelectedUnits.vue'
import ControlsSelfDestruct from './ControlsSelfDestruct.vue'
import DiplomacyPanel from './DiplomacyPanel.vue'
import ResourcePanel from './ResourcePanel.vue'
import SaveLoadPanel from './SaveLoadPanel.vue'
import WorkerPanel from './WorkerPanel.vue'
import UnitPanel from './UnitPanel.vue'
import { canSpawnUnits } from '@/store/game/buildings'
import { useEconomy } from '@/composables/useEconomy'
import { useGathering } from '@/composables/useGathering'

const tabs = [
  { id: 'build', label: 'Строительство' },
  { id: 'workers', label: 'Рабочие' },
  { id: 'diplomacy', label: 'Политика' },
  { id: 'saves', label: 'Сохранения' },
]

const store = useStore()
const activePanel = ref<string | null>(null)
const activeGroup = computed(() => store.state.game.activeGroup as number)
const message = computed(() =>
  store.state.game.economy?.groupMessages?.[activeGroup.value] || '',
)
const isPaused = computed(() => store.state.game.isPaused as boolean)
const selectedUnitIds = computed(() => store.state.game.selectedUnitIds as number[])
const selectedBuilding = computed(() => store.getters['game/selectedBuilding'])
const hasSelection = computed(() => selectedUnitIds.value.length > 0 || !!selectedBuilding.value)
const canRecruit = computed(() =>
  canSpawnUnits(selectedBuilding.value, activeGroup.value),
)

useEconomy(store)
useGathering(store)

const togglePanel = (id: string) => {
  activePanel.value = activePanel.value === id ? null : id
}

const closePanel = () => {
  activePanel.value = null
}

const togglePause = () => {
  store.commit('events/enqueue', { type: 'pause' })
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.game-hud {
  position: absolute;
  top: 16px;
  left: 16px;
  right: 16px;
  z-index: 2500;
  display: grid;
  gap: 8px;
  justify-items: start;
  pointer-events: none;
  color: tokens.$color-white;
  font: tokens.$font-ui;

  & > * {
    pointer-events: auto;
  }

  :deep(.controls-section) {
    display: grid;
    gap: 5px;
  }

  :deep(.controls-section__row) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  &__tab {
    @include mixins.control;
    @include mixins.interactive;
  }

  &__actions &__tab--active {
    border-color: tokens.$color-selection;
    background: rgba(114, 255, 114, 0.16);
  }

  &__message {
    flex: 1 1 140px;
    min-width: 0;
    color: tokens.$color-muted;
    font-size: 11px;
    text-align: right;
    @include mixins.truncate;
  }

  &__card {
    @include mixins.glass-panel(12px);
    padding: 10px 12px;

    :deep(strong) {
      color: tokens.$color-accent;
      letter-spacing: 0.02em;
    }

    :deep(button),
    :deep(select) {
      @include mixins.control;
      @include mixins.interactive;
    }

    :deep(select option) {
      color: #172019;
    }

    :deep(.controls-build__button--active),
    :deep(.editor-palette__button--active) {
      border-color: tokens.$color-selection;
      background: rgba(114, 255, 114, 0.16);
    }

    :deep(small) {
      color: tokens.$color-muted;
      font-size: 11px;
    }

    &--panel {
      position: relative;
      width: min(380px, 100%);
    }

    &--selection {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 14px;
      width: fit-content;
      max-width: 100%;

      :deep(.controls-section) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 10px;
      }

      :deep(.controls-section > strong) {
        display: none;
      }

      :deep(.controls-selected-building__storage) {
        margin: 0;
      }
    }
  }

  &__card--panel &__panel-close {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 26px;
    height: 26px;
    padding: 0;
    font-size: 16px;
    line-height: 1;
  }

  &__slot-end {
    justify-self: end;
    max-width: 100%;
  }

  @media (max-width: 700px) {
    top: 8px;
    left: 8px;
    right: 8px;

    &__card--panel {
      width: 100%;
    }
  }
}

.game-controls {
  @include mixins.glass-panel(12px);
  justify-self: stretch;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  width: 100%;
  padding: 8px 10px;

  :deep(strong) {
    color: tokens.$color-accent;
    letter-spacing: 0.02em;
  }

  :deep(button),
  :deep(select) {
    @include mixins.control;
    @include mixins.interactive;
  }

  :deep(select option) {
    color: #172019;
  }

  :deep(.controls-build__button--active),
  :deep(.editor-palette__button--active) {
    border-color: tokens.$color-selection;
    background: rgba(114, 255, 114, 0.16);
  }

  :deep(.controls-section--groups),
  :deep(.economy-panel) {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  :deep(.controls-section--groups .controls-section__row) {
    width: auto;
  }

  @media (max-width: 700px) {
    padding: 8px;
  }
}
</style>
