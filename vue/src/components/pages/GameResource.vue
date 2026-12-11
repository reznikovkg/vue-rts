<template>
  <g
      class="resource"
      role="button"
      :aria-label="resourceNames[node.resource]"
      tabindex="0"
      @contextmenu.stop.prevent="emit('gather')"
      @keydown.enter.stop.prevent="emit('gather')"
      @keydown.space.stop.prevent="emit('gather')"
  >
    <title>{{ resourceNames[node.resource] }}: {{ node.remaining }}</title>
    <polygon :points="points" fill="transparent" />
    <GameModel :model="node.resource" :x="center.x" :y="center.y" />
    <text pointer-events="none" :x="center.x" :y="center.y - 35" text-anchor="middle" fill="#fff" font-size="11">
      {{ node.remaining }}
    </text>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import GameModel from './GameModel.vue'
import { objectCorners, type ResourceNode } from '@/game/occupancy'
import { worldToScreen } from '@/game/map'
import { resourceNames } from '@/game/resources'

const props = defineProps<{ node: ResourceNode }>()
const emit = defineEmits<{ gather: [] }>()
const center = computed(() => worldToScreen(props.node.x, props.node.y))
const points = computed(() => objectCorners(props.node).map(point => `${point.x},${point.y}`).join(' '))
</script>

<style scoped lang="scss">
.resource {
  cursor: pointer;
}
</style>
