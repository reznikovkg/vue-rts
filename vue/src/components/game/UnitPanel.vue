<template>
  <div class="controls-section unit-panel">
    <strong>Армия</strong>
    <div class="controls-row">
      <button
        type="button"
        :disabled="!barracks || !affordable"
        :title="buttonTitle"
        @click="buyUnit"
      >
        <span>Купить юнита</span>
        <span class="unit-cost">
          <span v-for="item in cost" :key="item.key">{{ item.icon }}{{ item.amount }}</span>
        </span>
      </button>
    </div>
    <small v-if="!barracks">Нужна казарма</small>
    <small v-else-if="!affordable">Не хватает: {{ missing }}</small>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import {
  SPAWN_COST,
  canAfford,
  costItems,
  formatMissingResources,
} from '@/store/game/resources'

const store = useStore()
const cost = costItems(SPAWN_COST)
const affordable = computed(() => canAfford(store.state.game, SPAWN_COST))
const missing = computed(() => formatMissingResources(store.state.game, SPAWN_COST))

const barracks = computed(() => {
  const state = store.state.game
  const selected = store.getters['game/selectedBuilding']
  if (
    selected &&
    selected.type === 'barracks' &&
    selected.groupId === state.activeGroup
  ) {
    return selected
  }

  return (state.buildings || []).find(
    building =>
      building.type === 'barracks' &&
      building.groupId === state.activeGroup,
  ) || null
})

const buttonTitle = computed(() => {
  if (!barracks.value) return 'Сначала постройте казарму'
  if (!affordable.value) return `Не хватает: ${missing.value}`
  return ''
})

function buyUnit() {
  if (!barracks.value || !affordable.value) return

  store.commit('events/enqueue', {
    type: 'spawn',
    buildingId: barracks.value.id,
  })
}
</script>

<style scoped>
.unit-panel button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.unit-cost {
  display: inline-flex;
  gap: 6px;
  font-size: 12px;
  opacity: 0.85;
}
</style>
