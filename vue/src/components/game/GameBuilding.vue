<template>
  <div
    class="building"
    :class="[{ selected }, `building--group-${groupId}`]"
    :style="[buildingStyle, groupStyle]"
    v-bind="entityAttributes"
    @click.stop="$emit('select')"
  >
    <BuildingArt v-if="isEconomyVisual" :kind="kind" />
    <template v-else>
    <div class="building-wall building-wall--left"></div>
    <div class="building-wall building-wall--right"></div>
    <div class="building-door"></div>
    <div class="building-roof">
      <div class="roof-left"></div>
      <div class="roof-right"></div>
    </div>
    <BuildingHealthBar :health="health" :max-health="maxHealth" />
    <div v-if="selected" class="building-selection" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import BuildingHealthBar from './BuildingHealthBar.vue'
import BuildingArt from './BuildingArt.vue'
import {
  getEntityAttributes,
  getGroupStyle,
} from './useGroupAppearance'
import { RESOURCE_TYPES } from '@/store/game/resources'

interface Props {
  buildingId: number
  groupId: number
  name: string
  health: number
  maxHealth: number
  size: number
  selected: boolean
  x: number
  y: number
}

const props = defineProps<Props>()

defineEmits<{
  select: []
}>()

const store = useStore()
const ECONOMY_KINDS = ['forest', 'stone', 'ore', 'gold', 'storage', 'market']

const currentBuilding = computed(() => {
  const game = (store.state as any).game
  return (game?.buildings || []).find(
    (item: { id: number }) => item.id === props.buildingId,
  ) || null
})
const kind = computed(() => currentBuilding.value?.type || 'barracks')

const isEconomyVisual = computed(() => ECONOMY_KINDS.includes(kind.value))

const buildingStyle = computed(() => ({
  left: `${props.x}px`,
  top: `${props.y}px`,
  transform: `translate(-50%, -72%) scale(${props.size / 4.5})`,
}))

const groupStyle = computed(() => getGroupStyle(props.groupId))

const buildingTitle = computed(() => {
  const base = `${props.name} · группа ${props.groupId}`
  if (kind.value === 'market') return base
  if (kind.value === 'storage') {
    const stored = currentBuilding.value?.stored
    const record = typeof stored === 'object' && stored ? stored : {}
    const capacity = Math.floor(currentBuilding.value?.capacity ?? 100)
    const contents = Object.entries(RESOURCE_TYPES)
      .map(([key, info]) =>
        `${info.icon} ${Math.floor(Number(record[key] || 0))}/${capacity}`,
      )
      .join(' · ')
    return `${base} · ${contents}`
  }
  if (currentBuilding.value?.isResourceNode) {
    return `${base} · запас ${Math.floor(currentBuilding.value.supply ?? 0)}`
  }
  return `${base} · HP ${Math.ceil(props.health)}`
})

const entityAttributes = computed(() => getEntityAttributes(
  'building',
  props.buildingId,
  buildingTitle.value,
))
</script>

<style scoped lang="scss">
.building {
  position: absolute;
  width: 280px;
  height: 250px;
  transform-origin: center;
  pointer-events: none;
  cursor: pointer;
  z-index: 4;
}

.building-wall,
.building-door,
.roof-left,
.roof-right {
  pointer-events: auto;
}
.building-selection {
  position: absolute;
  left: 50%;
  top: 125px;
  width: 236px;
  height: 118px;
  border: 3px solid var(--group-color);
  clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 7;
}

.building-wall {
  position: absolute;
  top: 61px;
  width: 104px;
  height: 103px;
  border: 2px solid #65452e;
  z-index: 2;
}

.building-wall--left {
  left: 23px;
  background: linear-gradient(90deg, #c9a071, #b88b59);
  clip-path: polygon(0 0, 100% 50%, 100% 100%, 0 50%);
}

.building-wall--right {
  right: 23px;
  background: linear-gradient(90deg, #9a7049, #805536);
  clip-path: polygon(0 50%, 100% 0, 100% 50%, 0 100%);
}

.building-door {
  position: absolute;
  left: 50%;
  top: 96px;
  width: 30px;
  height: 56px;
  background: #493124;
  border: 3px solid #67452d;
  transform: translateX(-50%);
  z-index: 3;
}

.building-roof {
  position: absolute;
  left: 50%;
  top: 0;
  width: 260px;
  height: 140px;
  transform: translateX(-50%);
  z-index: 5;
}

.roof-left {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #d36b4b, #b94f38);
  clip-path: polygon(0 44%, 50% 0, 50% 100%, 0 55%);
}

.roof-right {
  position: absolute;
  inset: 0;
  background: linear-gradient(225deg, #98412f, #773326);
  clip-path: polygon(50% 0, 100% 44%, 100% 55%, 50% 100%);
}

.building-roof::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  width: 4px;
  height: 100%;
  background: rgba(70, 35, 25, 0.45);
  transform: translateX(-50%);
}
</style>
