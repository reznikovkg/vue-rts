<template>
  <div class="controls-section">
    <strong>Строительство</strong>
    <div class="build-list">
      <div v-for="option in buildOptions" :key="option.type" class="build-option">
        <button
          type="button"
          :class="{ active: buildMode === option.type }"
          :disabled="!option.affordable"
          :title="option.affordable ? '' : 'Не хватает: ' + option.missing"
          @click="setBuildMode(option.type)"
        >
          <span>{{ option.label }}</span>
          <span class="build-cost">
            <span v-for="item in option.cost" :key="item.key" class="cost-item">
              {{ item.icon }}{{ item.amount }}
            </span>
          </span>
        </button>
        <small v-if="!option.affordable" class="build-missing">
          Не хватает: {{ option.missing }}
        </small>
      </div>
    </div>
    <small v-if="buildMode">Кликни по суше, чтобы поставить здание</small>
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

function setBuildMode(type: string) {
  store.commit('events/enqueue', {
    type: 'buildMode',
    buildingType: buildMode.value === type ? null : type,
  })
}
</script>

<style scoped>
.build-list {
  display: grid;
  gap: 6px;
}

.build-option {
  display: grid;
  gap: 3px;
}

.build-option button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.build-cost {
  display: inline-flex;
  gap: 6px;
  font-size: 12px;
  opacity: 0.85;
}

.cost-item {
  white-space: nowrap;
}

.build-missing {
  color: #ffb4a8;
  font-size: 11px;
}
</style>
