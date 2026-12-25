<template>
  <div
    class="game-building"
    :class="[{ 'game-building--selected': selected }, `game-building--group-${groupId}`]"
    :style="[buildingStyle, groupStyle]"
    v-bind="entityAttributes"
    @click.stop="$emit('select')"
  >
    <BuildingArt v-if="isEconomyVisual" :kind="kind" />
    <template v-else>
      <div class="game-building__wall game-building__wall--left"></div>
      <div class="game-building__wall game-building__wall--right"></div>
      <div class="game-building__door"></div>
      <div class="game-building__roof">
        <div class="game-building__roof-left"></div>
        <div class="game-building__roof-right"></div>
      </div>
    </template>
    <BuildingHealthBar
      v-if="showsHealth"
      :health="health"
      :max-health="maxHealth"
    />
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
import { nationName } from '@/store/game/nations'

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
const showsHealth = computed(() =>
  kind.value === 'storage' || !isEconomyVisual.value,
)

const buildingStyle = computed(() => ({
  left: `${props.x}px`,
  top: `${props.y}px`,
  transform: `translate(-50%, -72%) scale(${props.size / 4.5})`,
}))

const groupStyle = computed(() => getGroupStyle(props.groupId))

const buildingTitle = computed(() => {
  const nation = nationName(props.groupId)
  const base = nation ? `${props.name} · ${nation}` : props.name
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
    return `${base} · HP ${Math.ceil(props.health)} · ${contents}`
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
@use '@/assets/styles/tokens' as tokens;

.game-building {
  position: absolute;
  width: 280px;
  height: 250px;
  transform-origin: 50% 72%;
  pointer-events: none;
  cursor: pointer;
  color: tokens.$color-light;
  z-index: 4;

  &__wall,
  &__door,
  &__roof-left,
  &__roof-right {
    pointer-events: auto;
  }

  &__wall {
    position: absolute;
    top: 61px;
    width: 104px;
    height: 103px;
    border: 2px solid #65452e;
    z-index: 2;

    &--left {
      left: 23px;
      background: linear-gradient(90deg, #c9a071, #b88b59);
      clip-path: polygon(0 0, 100% 50%, 100% 100%, 0 50%);
    }

    &--right {
      right: 23px;
      background: linear-gradient(90deg, #9a7049, #805536);
      clip-path: polygon(0 50%, 100% 0, 100% 50%, 0 100%);
    }
  }

  &__door {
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

  &__roof {
    position: absolute;
    left: 50%;
    top: 0;
    width: 260px;
    height: 140px;
    transform: translateX(-50%);
    z-index: 5;

    &::after {
      content: '';
      position: absolute;
      left: 50%;
      top: 0;
      width: 4px;
      height: 100%;
      background: rgba(70, 35, 25, 0.45);
      transform: translateX(-50%);
    }
  }

  &__roof-left {
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, #d36b4b, #b94f38);
    clip-path: polygon(0 44%, 50% 0, 50% 100%, 0 55%);
  }

  &__roof-right {
    position: absolute;
    inset: 0;
    background: linear-gradient(225deg, #98412f, #773326);
    clip-path: polygon(50% 0, 100% 44%, 100% 55%, 50% 100%);
  }
}
</style>
