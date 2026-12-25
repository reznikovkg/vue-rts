<template>
  <div class="controls-section workers-panel">
    <strong class="workers-panel__title">Рабочие и добыча</strong>

    <div class="controls-section__row workers-panel__row">
      <button
        type="button"
        class="workers-panel__button"
        :disabled="!canConvertSelected"
        :title="convertTitle"
        @click="convertSelected"
      >
        Сделать выбранных рабочими ({{ convertCost.gold }} золота)
      </button>
      <button
        type="button"
        class="workers-panel__button"
        :disabled="!canAssignNearest"
        :title="assignTitle"
        @click="assignNearest"
      >
        Добывать ближайшее
      </button>
    </div>

    <small v-if="hint" class="workers-panel__hint">{{ hint }}</small>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { canSpawnUnits } from '@/store/game/buildings'
import {
  CONVERT_WORKER_COST,
  MAX_WORKERS_PER_NODE,
  applyWorkerProfile,
  orderWorkerToNode,
} from '@/store/game/gathering'
import {
  getGroupResources,
  setGroupMessage,
  spendResources,
} from '@/store/game/resources'
import { nationName } from '@/store/game/nations'

const store = useStore()
const convertCost = CONVERT_WORKER_COST

const activeGroup = computed(() => store.state.game.activeGroup || 1)

const hasSpawnBuilding = computed(() =>
  (store.state.game.buildings || []).some(building =>
    canSpawnUnits(building, activeGroup.value),
  ),
)

const workers = computed(() =>
  (store.state.game.units || []).filter(
    unit => unit.worker && unit.groupId === activeGroup.value,
  ),
)

const selectedUnits = computed(() => {
  const ids = store.state.game.selectedUnitIds || []
  return (store.state.game.units || []).filter(
    unit => ids.includes(unit.id) && unit.groupId === activeGroup.value,
  )
})

const canConvert = computed(() =>
  selectedUnits.value.some(unit => !unit.worker),
)

const nodes = computed(() =>
  (store.state.game.buildings || []).filter(
    building => building.isResourceNode && building.supply > 0,
  ),
)

const gold = computed(() => {
  const pile = getGroupResources(store.state.game, activeGroup.value)
  return Math.floor(Number(pile.gold || 0))
})

const canConvertSelected = computed(() =>
  canConvert.value && hasSpawnBuilding.value && gold.value >= convertCost.gold,
)

const convertTitle = computed(() => {
  if (!hasSpawnBuilding.value)
    return 'Нужна казарма или пост'
  if (!canConvert.value)
    return 'Выберите персонажа, чтобы сделать его рабочим'
  if (gold.value < convertCost.gold)
    return `Не хватает золота: ${convertCost.gold - gold.value}`
  return ''
})

const hasFreeNode = computed(() =>
  nodes.value.some((node) => {
    const busy = (store.state.game.units || []).filter(
      unit => unit.worker && unit.gatherNodeId === node.id,
    ).length
    return busy < MAX_WORKERS_PER_NODE
  }),
)

const canAssignNearest = computed(() =>
  workers.value.length > 0 && nodes.value.length > 0 && hasFreeNode.value,
)

const assignTitle = computed(() => {
  if (!workers.value.length)
    return 'Сначала наймите рабочего'
  if (!nodes.value.length)
    return 'Нет доступных объектов ресурсов с запасом'
  if (!hasFreeNode.value)
    return `На всех объектах уже максимум рабочих (${MAX_WORKERS_PER_NODE})`
  return ''
})

const hint = computed(() => {
  if (!hasSpawnBuilding.value)
    return 'Нужна казарма или пост'
  if (canConvert.value && gold.value < convertCost.gold)
    return convertTitle.value
  if (!canAssignNearest.value)
    return assignTitle.value
  return ''
})

const setMessage = (text) => {
  setGroupMessage(store.state.game, store.state.game.activeGroup, text)
}

const convertSelected = () => {
  const state = store.state.game
  const candidates = selectedUnits.value.filter(
    unit => !unit.worker && unit.groupId === state.activeGroup,
  )
  let converted = 0

  for (const unit of candidates) {
    if (!spendResources(state, convertCost, state.activeGroup)) {
      setMessage(`${nationName(state.activeGroup)}: недостаточно золота — ${convertCost.gold} за рабочего`)
      break
    }

    applyWorkerProfile(unit, 'idle')
    converted++
  }

  if (converted > 0) {
    setMessage(`${nationName(state.activeGroup)}: рабочих из выбранных — ${converted}`)
  }
}

const assignNearest = () => {
  const state = store.state.game
  const pool = selectedUnits.value.filter(unit => unit.worker).length
    ? selectedUnits.value.filter(unit => unit.worker)
    : workers.value
  if (!pool.length) return

  const available = nodes.value.slice()
  if (!available.length) {
    setMessage('Нет доступных объектов ресурсов')
    return
  }

  let assigned = 0
  pool.forEach((unit) => {
    const ordered = available
      .slice()
      .sort((first, second) =>
        Math.hypot(first.x - unit.x, first.y - unit.y) -
        Math.hypot(second.x - unit.x, second.y - unit.y),
      )

    for (const node of ordered) {
      if (orderWorkerToNode(state, unit, node)) {
        assigned++
        break
      }
    }
  })

  if (!assigned) {
    setMessage('На ближайших объектах уже максимум рабочих')
    return
  }
  setMessage(
    `Рабочих отправлено на добычу: ${assigned} (не более 3 на объект)`,
  )
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.workers-panel {
  &__row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  &__button {
    @include mixins.control;
    @include mixins.interactive;
  }

  &__hint {
    color: tokens.$color-muted;
    font-size: 11px;
  }
}
</style>
