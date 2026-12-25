<template>
  <div
    v-if="selectedUnits.length && !selectedBuilding"
    class="controls-section controls-selected-units"
  >
    <strong class="controls-selected-units__title">Выбрано</strong>
    <span class="controls-selected-units__summary">
      {{ selectedUnits.length }} персонаж(а) · {{ nationName(selectedUnits[0].groupId) }}
    </span>
    <span v-if="selectedUnits.length === 1" class="controls-selected-units__details">
      HP {{ Math.ceil(selectedUnits[0].health) }} · атака {{ selectedUnits[0].attackPower }}
      · скорость {{ selectedUnits[0].speed }} · перезарядка {{ selectedUnits[0].attackSpeed }}/с
    </span>
    <div v-if="workerCargo.length" class="controls-selected-units__cargo">
      <span
        v-for="line in workerCargo"
        :key="line.id"
        class="controls-selected-units__cargo-line"
      >
        <template v-if="selectedUnits.length > 1">Рабочий #{{ line.id }}: </template>
        <template v-if="line.items.length">
          Груз:
          <template v-for="(item, index) in line.items" :key="item.key">
            {{ index ? ' · ' : '' }}{{ item.icon }} {{ item.amount }}/{{ line.capacity }}
          </template>
        </template>
        <template v-else>Груз: пусто 0/{{ line.capacity }}</template>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import { nationName } from '@/store/game/nations'
import { RESOURCE_TYPES } from '@/store/game/resources'
import { CARRY_CAPACITY } from '@/store/game/units'

interface SelectedUnit {
  id: number
  groupId: number
  health: number
  attackPower: number
  speed: number
  attackSpeed: number
  worker?: boolean
  cargo?: Record<string, number>
  carryCapacity?: number
}

const store = useStore()
const selectedUnits = computed(() =>
  store.getters['game/selectedUnits'] as SelectedUnit[],
)
const selectedBuilding = computed(() => store.getters['game/selectedBuilding'])

const workerCargo = computed(() =>
  selectedUnits.value
    .filter(unit => unit.worker)
    .map(unit => ({
      id: unit.id,
      capacity: Math.floor(Number(unit.carryCapacity || CARRY_CAPACITY)),
      items: Object.entries(RESOURCE_TYPES)
        .map(([key, info]) => ({
          key,
          icon: info.icon,
          amount: Math.floor(Number(unit.cargo?.[key] || 0)),
        }))
        .filter(item => item.amount > 0),
    })),
)
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.controls-selected-units {
  &__details {
    color: tokens.$color-muted;
    font-size: 12px;
  }

  &__cargo {
    display: grid;
    gap: 2px;
    font-size: 12px;
  }

  &__cargo-line {
    white-space: nowrap;
  }
}
</style>
