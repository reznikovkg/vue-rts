<template>
  <div class="controls-section controls-section--groups controls-groups" :title="summary">
    <div class="controls-section__row controls-groups__row">
      <label class="controls-groups__label" for="active-nation">Нация</label>
      <select id="active-nation" class="controls-groups__select" :value="activeGroup" @change="selectGroup">
        <option v-for="nation in nations" :key="nation.id" :value="nation.id">
          {{ nation.name }}
        </option>
      </select>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import { NATIONS, nationName } from '@/store/game/nations'

interface Unit {
  id: number
  groupId: number
  health: number
}

const store = useStore()
const nations = Object.values(NATIONS)
const activeGroup = computed(() => store.state.game.activeGroup as number)
const activeNationName = computed(() => nationName(activeGroup.value))
const units = computed(() => store.state.game.units as Unit[])

const groupUnits = computed(() =>
  units.value.filter(unit => unit.groupId === activeGroup.value),
)

const totalHealth = computed(() =>
  Math.ceil(groupUnits.value.reduce((sum, unit) => sum + unit.health, 0)),
)

const summary = computed(() =>
  `${activeNationName.value}: ${groupUnits.value.length} персонаж(а) · суммарно HP ${totalHealth.value}`,
)

const selectGroup = (event: Event) => {
  const target = event.target
  if (!(target instanceof HTMLSelectElement))
    return
  store.commit('events/enqueue', {
    type: 'selectGroup',
    groupId: Number(target.value),
  })
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.controls-groups {
  &__row {
    width: auto;
  }

  &__label {
    color: tokens.$color-muted;
  }

  &__select {
    flex: 1;
    min-width: 0;
  }
}
</style>
