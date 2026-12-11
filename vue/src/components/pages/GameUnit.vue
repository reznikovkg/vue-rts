<template>
  <g v-if="unit.selected && queuePoints.length" class="queue" pointer-events="none">
    <polyline :points="queueLine" fill="none" stroke="#ffe08a" stroke-width="1.5" stroke-dasharray="6 4" />
    <g v-for="(point, index) in queuePoints" :key="index" :transform="`translate(${point.x} ${point.y})`">
      <ellipse rx="9" ry="5" fill="#243421" stroke="#ffe08a" stroke-width="1.5" />
      <text y="3.5" text-anchor="middle" fill="#ffe08a" font-size="10">{{ index + 1 }}</text>
    </g>
  </g>
  <ellipse
      v-if="moveEvent"
      :cx="targetScreen.x"
      :cy="targetScreen.y"
      rx="7"
      ry="4"
      fill="none"
      stroke="#ffe08a"
      stroke-width="2"
      pointer-events="none"
  />
  <g
      class="unit"
      :transform="`translate(${unitScreen.x} ${unitScreen.y})`"
      role="button"
      :aria-label="unit.terrain === 'water' ? 'Лодка' : unit.role === 'worker' ? 'Рабочий' : 'Персонаж'"
      :aria-pressed="unit.selected"
      tabindex="0"
      @click.stop="emit('select', $event.shiftKey)"
      @contextmenu.stop.prevent="emit('target', $event.shiftKey)"
      @keydown.enter.stop.prevent="emit('select', $event.shiftKey)"
      @keydown.space.stop.prevent="emit('select', $event.shiftKey)"
  >
    <ellipse v-if="unit.selected" rx="18" ry="9" fill="none" stroke="#ffe08a" stroke-width="2" />
    <ellipse rx="12" ry="4" fill="#19261e" opacity="0.42" pointer-events="none" />
    <circle cy="-10" :r="UNIT_RADIUS" fill="transparent" />
    <GameModel
        :model="model"
        :view="facing"
        :scale="0.7"
        :color="groupColor(unit.group)"
    />
    <g v-if="unit.health < unit.maxHealth" pointer-events="none">
      <rect x="-12" y="-37" width="24" height="4" fill="#303b31" />
      <rect x="-12" y="-37" :width="24 * unit.health / unit.maxHealth" height="4" fill="#e65a50" />
    </g>
    <g v-if="gatherElapsed != null" class="gather-progress" pointer-events="none"
        role="progressbar" aria-label="Добыча одной единицы"
        :aria-valuenow="Math.round(gatherProgress * 100)">
      <rect x="-12" :y="gatherBarY" width="24" height="4" fill="#303b31" />
      <rect x="-12" :y="gatherBarY" :width="24 * gatherProgress" height="4" fill="#ffe08a" />
    </g>
  </g>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import GameModel from './GameModel.vue'
import type { Unit, MoveEvent } from '@/game/Unit'
import { UNIT_RADIUS } from '@/game/occupancy'
import { worldToScreen } from '@/game/map'
import { groupColor } from '@/game/groups'
import { facingFromStep, type UnitFacing } from '@/game/facing'
import { GATHER_INTERVAL } from '@/game/resources'

const props = defineProps<{ unit: Unit; moveEvent?: MoveEvent; queue?: MoveEvent[]; gatherElapsed?: number | null }>()
const emit = defineEmits<{ select: [additive: boolean]; target: [queue: boolean] }>()

const unitScreen = computed(() => worldToScreen(props.unit.x, props.unit.y))
const gatherProgress = computed(() => Math.min(1, (props.gatherElapsed ?? 0) / GATHER_INTERVAL))
const gatherBarY = computed(() => props.unit.health < props.unit.maxHealth ? -43 : -37)
const model = computed(() => {
  if (props.unit.terrain === 'water') return 'boat'
  if (props.unit.role === 'worker') return props.unit.cargo ? 'worker-loaded' : 'worker'
  return 'guard'
})
const facing = ref<UnitFacing>('sw')

watch([() => props.unit, unitScreen], ([unit, point], [previousUnit, previousPoint]) => {
  if (unit !== previousUnit) {
    facing.value = 'sw'
    return
  }
  // Use the actual step, including any sidestep around a collision.
  facing.value = facingFromStep(point.x - previousPoint.x, point.y - previousPoint.y) ?? facing.value
})

const targetScreen = computed(() => worldToScreen(
  props.moveEvent?.x ?? props.unit.x,
  props.moveEvent?.y ?? props.unit.y,
))
const queuePoints = computed(() => (props.queue ?? []).map(move => worldToScreen(move.x, move.y)))
const queueLine = computed(() => [targetScreen.value, ...queuePoints.value]
  .map(point => `${point.x},${point.y}`).join(' '))
</script>

<style scoped lang="scss">
.unit {
  cursor: pointer;

  &:focus:not(:focus-visible) {
    outline: none;
  }
}
</style>
