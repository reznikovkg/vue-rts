<template>
  <div v-if="building" class="controls-section unit-panel">
    <strong class="unit-panel__title">Армия</strong>
    <div class="controls-section__row unit-panel__row">
      <button
        v-for="option in options"
        :key="option.role"
        type="button"
        class="unit-panel__button"
        :disabled="!option.affordable"
        :title="buttonTitle(option)"
        @click="buyUnit(option.role)"
      >
        <span class="unit-panel__label">{{ option.label }}</span>
        <span class="unit-panel__cost">
          <span
            v-for="item in option.cost"
            :key="item.key"
            class="unit-panel__cost-item"
          >{{ item.icon }}{{ item.amount }}</span>
        </span>
      </button>
    </div>
    <small v-if="!anyAffordable" class="unit-panel__hint">
      Не хватает: {{ missing }}
    </small>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { canSpawnUnits } from '@/store/game/buildings'
import {
  SPAWN_COST,
  WORKER_COST,
  canAfford,
  costItems,
  formatMissingResources,
} from '@/store/game/resources'
import { UNIT_ROLES } from '@/store/game/units'

const store = useStore()
const missing = computed(() => formatMissingResources(store.state.game, SPAWN_COST))

const options = computed(() =>
  [
    {
      role: 'melee',
      label: `Купить: ${UNIT_ROLES.melee.roleName.toLowerCase()}`,
      cost: SPAWN_COST,
    },
    {
      role: 'ranged',
      label: `Купить: ${UNIT_ROLES.ranged.roleName.toLowerCase()}`,
      cost: SPAWN_COST,
    },
    {
      role: 'worker',
      label: 'Нанять рабочего',
      cost: WORKER_COST,
    },
  ].map((option) => ({
    ...option,
    cost: costItems(option.cost),
    affordable: canAfford(store.state.game, option.cost),
    missing: formatMissingResources(store.state.game, option.cost),
  })),
)

const anyAffordable = computed(() =>
  options.value.some(option => option.affordable),
)

const building = computed(() => {
  const state = store.state.game
  const selected = store.getters['game/selectedBuilding']
  return canSpawnUnits(selected, state.activeGroup) ? selected : null
})

const buttonTitle = (option) => {
  if (!building.value) return 'Выберите казарму или пост'
  if (!option.affordable) return `Не хватает: ${option.missing}`
  return ''
}

const buyUnit = (role) => {
  const option = options.value.find(item => item.role === role)
  if (!building.value || !option?.affordable) return

  store.commit('events/enqueue', {
    type: 'spawn',
    buildingId: building.value.id,
    role,
  })
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.unit-panel {
  &__button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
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

  &__hint {
    color: tokens.$color-danger;
    font-size: 11px;
  }
}
</style>
