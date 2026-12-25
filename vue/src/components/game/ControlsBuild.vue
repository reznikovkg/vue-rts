<template>
  <div class="controls-section controls-build">
    <strong class="controls-build__title">Строительство</strong>
    <div class="controls-build__list">
      <div v-for="option in buildOptions" :key="option.type" class="controls-build__option">
        <button
          type="button"
          class="controls-build__button"
          :class="{ 'controls-build__button--active': buildMode === option.type }"
          :disabled="!option.affordable"
          :title="option.affordable ? '' : 'Не хватает: ' + option.missing"
          @click="setBuildMode(option.type)"
        >
          <span class="controls-build__label">{{ option.label }}</span>
          <span class="controls-build__cost">
            <span v-for="item in option.cost" :key="item.key" class="controls-build__cost-item">
              {{ item.icon }}{{ item.amount }}
            </span>
          </span>
        </button>
        <small v-if="!option.affordable" class="controls-build__missing">
          Не хватает: {{ option.missing }}
        </small>
      </div>
    </div>
    <small v-if="buildMode" class="controls-build__hint">
      Кликни по суше, чтобы поставить здание
    </small>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import {
  BUILD_COSTS,
  canAfford,
  costItems,
  formatMissingResources,
} from '@/store/game/resources'

const store = useStore()
const buildMode = computed(() => store.state.game.buildMode as string | null)

const BUILD_OPTIONS = [
  { type: 'barracks', label: 'Казарма 2×2' },
  { type: 'outpost', label: 'Пост 3×3' },
  { type: 'storage', label: 'Склад 2×2' },
  { type: 'market', label: 'Рынок 3×3' },
] as const

const buildOptions = computed(() =>
  BUILD_OPTIONS.map((option) => {
    const cost = BUILD_COSTS[option.type] || {}
    return {
      ...option,
      cost: costItems(cost),
      affordable: canAfford(store.state.game, cost),
      missing: formatMissingResources(store.state.game, cost),
    }
  }),
)

const setBuildMode = (type: string) => {
  store.commit('events/enqueue', {
    type: 'buildMode',
    buildingType: buildMode.value === type ? null : type,
  })
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.controls-build {
  display: grid;
  gap: 5px;

  &__list {
    display: grid;
    gap: 6px;
  }

  &__option {
    display: grid;
    gap: 3px;
  }

  &__button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    &--active {
      border-color: tokens.$color-selection;
      background: rgba(114, 255, 114, 0.16);
    }
  }

  &__cost {
    display: inline-flex;
    gap: 6px;
    font-size: 12px;
    opacity: 0.85;
  }

  &__cost-item {
    white-space: nowrap;
  }

  &__missing {
    color: tokens.$color-danger;
    font-size: 11px;
  }

  &__hint {
    color: tokens.$color-muted;
    font-size: 11px;
  }
}
</style>
