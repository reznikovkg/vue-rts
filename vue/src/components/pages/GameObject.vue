<template>
  <g
      class="building"
      role="button"
      aria-label="Здание"
      :aria-pressed="selected"
      tabindex="0"
      @click.stop="emit('select')"
      @contextmenu.stop.prevent="emit('target', $event.shiftKey)"
      @keydown.enter.stop.prevent="emit('select')"
      @keydown.space.stop.prevent="emit('select')"
  >
    <polygon
        :points="points"
        fill="transparent"
        :stroke="selected ? '#ffe08a' : 'none'"
        stroke-width="3"
    />
    <GameModel
        model="barracks"
        :view="view"
        :x="center.x"
        :y="center.y"
        :scale="scale"
        :color="groupColor(object.group)"
    />
    <text pointer-events="none" :x="center.x" :y="center.y - 55.05 * scale - 8" text-anchor="middle" fill="#fff" font-size="11">
      {{ object.health }}/{{ object.maxHealth }} HP
    </text>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import GameModel from './GameModel.vue'
import { objectCorners, type MapObject } from '@/game/occupancy'
import { groupColor } from '@/game/groups'
import { tileWidth, worldToScreen } from '@/game/map'
import type { BuildingView } from '@/game/facing'

const props = withDefaults(defineProps<{
  object: MapObject
  selected?: boolean
  view?: BuildingView
}>(), { view: '0' })
const emit = defineEmits<{ select: []; target: [queue: boolean] }>()
const corners = computed(() => objectCorners(props.object))
const points = computed(() => corners.value.map(point => `${point.x},${point.y}`).join(' '))
const center = computed(() => worldToScreen(props.object.x, props.object.y))
// The base of the barracks symbol is 84 units wide.
const scale = computed(() => props.object.size * tileWidth / 84)
</script>

<style scoped lang="scss">
.building {
  cursor: pointer;

  &:focus:not(:focus-visible) {
    outline: none;
  }
}
</style>
