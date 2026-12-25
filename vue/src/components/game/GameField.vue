<template>
  <div
    ref="gameField"
    class="game-field"
    @mousedown="handleMouseDown"
    @mousemove="selection.handleMouseMove"
    @mouseup="selection.handleMouseUp"
    @mouseleave="selection.handleMouseLeave"
    @contextmenu.prevent="commands.handleRightClick"
  >
    <div class="game-field__world" :style="worldStyle">
      <GameMap
        :tiles="tiles"
        :buildings="visibleBuildings"
        :units="visibleUnits"
        :selected-unit-ids="selectedUnitIds"
        :selected-building-id="selectedBuildingId"
        :target-position="targetPosition"
        :world-to-screen-x="worldToScreenX"
        :world-to-screen-y="worldToScreenY"
        :tile-size="TILE_SIZE"
        @select-unit="selection.selectUnit"
        @select-building="selection.selectBuilding"
      />

      <FogLayer
        :world-to-screen-x="worldToScreenX"
        :world-to-screen-y="worldToScreenY"
        :tile-size="TILE_SIZE"
      />

      <GameSelectionBox
        v-if="selection.selectionBox.value"
        :start="selection.dragStart.value"
        :current="selection.dragCurrent.value"
      />
    </div>

    <GameControls />

    <MarketPanel
      v-if="marketPopup && !result"
      :x="marketPopup.x"
      :y="marketPopup.y"
      :group-id="marketPopup.groupId"
      @close="marketPopup = null"
    />

    <GameResult
      v-if="result"
      :result="result"
      :scenario="scenario"
      @restart="startScenario"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useStore } from 'vuex'
import GameControls from './GameControls.vue'
import GameMap from './GameMap.vue'
import GameResult from './GameResult.vue'
import MarketPanel from './MarketPanel.vue'
import GameSelectionBox from './GameSelectionBox.vue'
import FogLayer from './FogLayer.vue'
import { filterVisibleBuildings, filterVisibleUnits } from '@/store/game/fog'
import { useGameState } from './useGameState'
import { useGameLoop } from './useGameLoop'
import { useSelection } from './useSelection'
import { useBuildMode } from './useBuildMode'
import { useCommands } from './useCommands'
import { useAllianceAI } from '@/composables/useAllianceAI'
import { useNations } from '@/composables/useNations'

interface Position {
  x: number
  y: number
}

const TILE_SIZE = 50
const gameField = ref<HTMLElement | null>(null)
const marketPopup = ref<{ x: number, y: number, groupId: number } | null>(null)
const store = useStore()
const viewport = reactive({
  width: window.innerWidth,
  height: window.innerHeight,
})
const camera = reactive({ x: 0, y: 0, speed: 500 })
const keys = new Set<string>()

const {
  tiles,
  buildings,
  units,
  selectedUnitIds,
  selectedBuildingId,
  targetPosition,
  scenario,
  result,
} = useGameState(store)

const visibleUnits = computed(() => filterVisibleUnits(store.state.game))
const visibleBuildings = computed(() => filterVisibleBuildings(store.state.game))

const worldStyle = computed(() => ({
  width: `${viewport.width}px`,
  height: `${viewport.height}px`,
}))

const worldToScreenX = (worldX: number, worldY: number) => {
  return viewport.width / 2 + ((worldX - camera.x) - (worldY - camera.y)) / 2
}

const worldToScreenY = (worldX: number, worldY: number) => {
  return viewport.height / 2 + ((worldX - camera.x) + (worldY - camera.y)) / 4
}

const screenToWorld = (screenX: number, screenY: number): Position => {
  const x = screenX - viewport.width / 2
  const y = screenY - viewport.height / 2

  return {
    x: camera.x + x + 2 * y,
    y: camera.y - x + 2 * y,
  }
}

const localPosition = (event: MouseEvent): Position | null => {
  if (!gameField.value) return null
  const rect = gameField.value.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

const enqueue = (event: Record<string, unknown>) => {
  store.commit('events/enqueue', event)
}

const selection = useSelection({
  units: visibleUnits,
  selectedUnitIds,
  worldToScreenX,
  worldToScreenY,
  screenToWorld,
  localPosition,
  enqueue,
  gameField,
})

const buildMode = useBuildMode({
  store,
  localPosition,
  screenToWorld,
  enqueue,
})

const handleBuildingContextMenu = (buildingId: number, event: MouseEvent) => {
  const building = buildings.value.find(
    (item: { id: number, type: string, groupId: number }) =>
      item.id === buildingId,
  )
  if (
    !building ||
    building.type !== 'market' ||
    building.groupId !== store.state.game.activeGroup
  ) {
    return false
  }

  marketPopup.value = {
    x: event.clientX,
    y: event.clientY,
    groupId: building.groupId,
  }
  return true
}

const commands = useCommands({
  store,
  selectedUnitIds,
  localPosition,
  screenToWorld,
  enqueue,
  onBuildingContextMenu: handleBuildingContextMenu,
})

const handleMouseDown = (event: MouseEvent) => {
  marketPopup.value = null
  if (buildMode.tryBuild(event)) return
  selection.handleMouseDown(event)
}

const updateCamera = (deltaTime: number) => {
  let directionX = 0
  let directionY = 0

  if (keys.has('a') || keys.has('arrowleft')) directionX -= 1
  if (keys.has('d') || keys.has('arrowright')) directionX += 1
  if (keys.has('w') || keys.has('arrowup')) directionY -= 1
  if (keys.has('s') || keys.has('arrowdown')) directionY += 1
  if (directionX === 0 && directionY === 0) return

  const length = Math.hypot(directionX, directionY)
  directionX /= length
  directionY /= length
  const moveX = directionX * camera.speed * deltaTime
  const moveY = directionY * camera.speed * deltaTime
  camera.x += moveX + 2 * moveY
  camera.y += -moveX + 2 * moveY
}

const gameLoop = useGameLoop(store, updateCamera)
useNations(store)
useAllianceAI(store)

const handleKeyDown = (event: KeyboardEvent) => {
  const key = event.key.toLowerCase()
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    event.preventDefault()
    keys.add(key)
  }

  commands.handleGroupKeyDown(event)
}

const handleKeyUp = (event: KeyboardEvent) => {
  keys.delete(event.key.toLowerCase())
}

const handleResize = () => {
  viewport.width = window.innerWidth
  viewport.height = window.innerHeight
}

const startScenario = (name: string) => {
  enqueue({ type: 'scenario', name })
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
  window.addEventListener('resize', handleResize)
  gameLoop.start()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
  window.removeEventListener('resize', handleResize)
  gameLoop.stop()
})
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.game-field {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: tokens.$color-ground;
  user-select: none;

  &__world {
    @include mixins.absolute-fill;
    pointer-events: none;
  }
}
</style>
