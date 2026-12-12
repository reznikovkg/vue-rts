<template>
  <g
      class="building"
      role="button"
      :aria-label="object.kind === 'warehouse' ? 'Склад' : 'Здание'"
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
        :model="object.kind === 'warehouse' ? 'warehouse' : 'barracks'"
        :view="view"
        :x="center.x"
        :y="center.y"
        :scale="scale"
        :color="groupColor(object.group)"
    />
    <text pointer-events="none" :x="center.x" :y="labelY" text-anchor="middle" fill="#fff" font-size="11">
      {{ object.health }}/{{ object.maxHealth }} HP
    </text>
    <text v-if="object.kind === 'warehouse'" class="warehouse-stock" pointer-events="none"
        :x="center.x" :y="labelY + 12" text-anchor="middle" fill="#ffe08a" font-size="11">
      Запасы: {{ storedAmount }}
    </text>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import GameModel from './GameModel.vue'
import { objectCorners, type Building } from '@/game/occupancy'
import { groupColor } from '@/game/groups'
import { tileWidth, worldToScreen } from '@/game/map'
import type { BuildingView } from '@/game/facing'

const props = withDefaults(defineProps<{
  object: Building
  selected?: boolean
  view?: BuildingView
}>(), { view: '0' })
const emit = defineEmits<{ select: []; target: [queue: boolean] }>()
const corners = computed(() => objectCorners(props.object))
const points = computed(() => corners.value.map(point => `${point.x},${point.y}`).join(' '))
const center = computed(() => worldToScreen(props.object.x, props.object.y))
const scale = computed(() => props.object.size * tileWidth / (props.object.kind === 'warehouse' ? 82 : 84))
const labelHeight = computed(() => props.object.kind === 'warehouse' ? 49 : 55.05)
const labelY = computed(() => center.value.y - labelHeight.value * scale.value - (props.object.kind === 'warehouse' ? 20 : 8))
const storedAmount = computed(() => props.object.kind === 'warehouse'
  ? Object.values(props.object.stock).reduce((sum, amount) => sum + amount, 0)
  : 0)
</script>

<style scoped lang="scss">
.building {
  cursor: pointer;

  &:focus:not(:focus-visible) {
    outline: none;
  }
}
</style>
