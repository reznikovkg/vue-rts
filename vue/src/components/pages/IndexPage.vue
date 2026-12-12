<template>
  <main>
    <h1>Игровое поле</h1>
    <RouterLink to="/editor">Редактор карты</RouterLink>
    <p>Карта {{ world.width / gridSize }} × {{ world.height / gridSize }} секций · шаг сетки {{ gridSize }}</p>
    <p>Камера: WASD или стрелки, масштаб: колесо мыши, пауза: P.</p>
    <p>Здания строятся из панели навигации под картой. ЛКМ по зданию — выбрать и создавать персонажей, ЛКМ по персонажу — выбрать, рамка мышью — выбрать группу, Shift+ЛКМ или Shift+рамка — добавить к выделению, ПКМ — идти к точке, ПКМ по врагу — атаковать, Shift+ПКМ — добавить команду в очередь.</p>
    <p>Выбери рабочего и нажми ПКМ по ресурсу. Рабочий сам доставит груз на склад и вернётся за новой партией. ЛКМ по своему рынку — обменять ресурсы.</p>

    <GameMap
        :grid="grid || !!buildSize"
        :axes="axes"
        @tick="nextFrame"
        @background-click="onBackgroundClick"
        @pointer-move="onPointerMove"
        @select-area="selectArea"
        @command="onCommand"
    >
      <template v-for="entity in visibleEntities" :key="`${entity.kind}-${entity.item.id}`">
        <GameObject
            v-if="entity.kind === 'object' && entity.item.kind !== 'resource'"
            :object="entity.item"
            :health="health"
            :selected="entity.item.id === selectedObject?.id"
            @select="selectObject(entity.item.id)"
            @target="queue => attack({ kind: 'object', id: entity.item.id }, queue)"
        />
        <GameResource
            v-else-if="entity.kind === 'object' && entity.item.kind === 'resource'"
            :node="entity.item"
            @gather="gather(entity.item.id)"
        />
        <GameUnit
            v-else-if="entity.kind === 'unit'"
            :unit="entity.item"
            :health="health"
            :move-event="events.find(event => event.unitId === entity.item.id)"
            :gather-elapsed="gathering.find(job => job.unitId === entity.item.id)?.elapsed"
            :queue="store.state.commandQueue.byUnit[entity.item.id]"
            @select="additive => selectUnit(entity.item.id, additive)"
            @target="queue => attack({ kind: 'unit', id: entity.item.id }, queue)"
        />
      </template>
      <polygon
          v-if="ghost"
          :points="ghostPoints"
          :fill="ghostValid ? 'rgba(141, 220, 120, 0.35)' : 'rgba(230, 90, 80, 0.35)'"
          :stroke="ghostValid ? '#8ddc78' : '#e65a50'"
          stroke-width="2"
          pointer-events="none"
      />
      <template #overlay>
        <DiplomacyHud />
        <MarketExchange
            v-if="selectedObject?.kind === 'market' && winners === null"
            :key="selectedObject.id"
            :stock="stock"
            @exchange="store.commit('game/exchange', $event)"
            @close="store.commit('game/selectUnits', [])"
        />
        <div v-if="winners !== null" class="map-message game-over" @mousedown.stop @click.stop @wheel.stop>
          <strong>Игра окончена</strong>
          <span v-if="winners.length">
            {{ winners.length > 1 ? 'Победил союз:' : 'Победила нация' }}
            {{ winners.map(groupName).join(', ') }}{{ winners.includes(playerGroup) ? ' — это вы!' : '' }}
          </span>
          <span v-else>Ничья: на карте никого не осталось</span>
          <GameStats />
          <button type="button" @click="loadScenario()">Сыграть ещё раз</button>
        </div>
        <div v-else-if="paused" class="map-message">Пауза</div>
      </template>
    </GameMap>

    <GamePanel
        :build-size="buildSize"
        :build-kind="buildKind"
        :building="selectedObject"
        :units="selectedUnits"
        :groups="groups"
        :player-group="playerGroup"
        :paused="paused"
        :scenario-index="scenarioIndex"
        :game-over="winners !== null"
        :stock="stock"
        @build="startBuilding"
        @cancel-build="buildSize = null"
        @spawn="spawnUnit"
        @destroy="destroySelected"
        @player-group="group => store.commit('game/setPlayerGroup', group)"
        @pause="setPaused"
        @scenario="loadScenario"
    />

    <DiplomacyPanel />

    <RouterLink :to="{ name: $routes.EXAMPLE }">Пример Vuex</RouterLink>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, toRaw } from 'vue'
import { scenarios } from '@/game/scenarios'
import { useStore } from 'vuex'
import GameMap from '@/components/pages/GameMap.vue'
import GameObject from '@/components/pages/GameObject.vue'
import GameUnit from '@/components/pages/GameUnit.vue'
import GamePanel from '@/components/pages/GamePanel.vue'
import MarketExchange from '@/components/pages/MarketExchange.vue'
import GameResource from '@/components/pages/GameResource.vue'
import type { Unit, UnitRole, MoveEvent, AttackEvent, AttackTarget } from '@/game/Unit'
import { UNIT_RADIUS, canPlaceObject, objectCorners, snapObject, type Building, type MapObject } from '@/game/occupancy'
import { world, gridSize, worldToScreen, screenToWorld } from '@/game/map'
import { groupColor, groupName } from '@/game/groups'
import { isEnemy } from '@/game/diplomacy'
import DiplomacyHud from '@/components/pages/DiplomacyHud.vue'
import GameStats from '@/components/pages/GameStats.vue'
import DiplomacyPanel from '@/components/pages/DiplomacyPanel.vue'
import { groupStores, totalStock, canAfford, buildingCost } from '@/game/economy'
import { type GatherEvent } from '@/game/resources'

const store = useStore()
const grid = ref(true)
const axes = ref(false)
const health = ref(true)
const units = computed(() => store.state.game.units as Unit[])
const objects = computed(() => store.state.game.objects as MapObject[])
// Screen Y grows with world X + Y. Draw nearer models over distant ones.
const visibleEntities = computed(() => [
  ...objects.value.map(item => ({ kind: 'object' as const, item })),
  ...units.value.map(item => ({ kind: 'unit' as const, item })),
].sort((a, b) => (a.item.x + a.item.y) - (b.item.x + b.item.y)))
const events = computed(() => store.state.game.events as MoveEvent[])
const attacks = computed(() => store.state.game.attacks as AttackEvent[])
const gathering = computed(() => store.state.game.gathering as GatherEvent[])
const busyIds = () => new Set([...events.value, ...attacks.value, ...gathering.value].map(event => event.unitId))
const paused = computed(() => store.state.game.paused as boolean)
const winners = computed(() => store.state.game.winners as number[] | null)
const playerGroup = computed(() => store.state.game.playerGroup as number)
const stock = computed(() => totalStock(groupStores(store.state.game.reserves[playerGroup.value], objects.value, playerGroup.value)))
const groups = computed(() => [...new Set([
  ...Object.keys(store.state.game.reserves).map(Number),
  ...units.value.map(unit => unit.group),
  ...objects.value.flatMap(object => object.kind === 'resource' ? [] : [object.group]),
])].sort((a, b) => a - b))
const selectedUnits = computed(() => units.value.filter(unit => unit.selected))
const selectedObject = computed(() => objects.value.find((object): object is Building =>
  object.kind !== 'resource' && object.id === store.state.game.selectedObjectId))

const nextFrame = (delta: number) => {
  const activeBefore = busyIds()
  store.commit('game/nextFrame', delta)
  if (winners.value !== null) return
  const activeAfter = busyIds()
  activeBefore.forEach(id => {
    if (activeAfter.has(id)) return
    if (!units.value.some(unit => unit.id === id)) {
      store.commit('commandQueue/clear', [id])
      return
    }
    const next = (store.state.commandQueue.byUnit[id] as MoveEvent[] | undefined)?.[0]
    if (!next) return
    store.commit('commandQueue/shift', id)
    store.commit('game/setMoveEvents', [next])
  })
}

const setPaused = (value: boolean) => {
  store.commit('game/setPaused', value)
}

const scenarioIndex = computed(() => {
  const active = toRaw(store.state.game.scenario)
  return Math.max(0, scenarios.findIndex(item => active.draftId ? item.draftId === active.draftId : item === active))
})
const loadScenario = (index?: number) => {
  buildSize.value = null
  store.commit('commandQueue/reset')
  store.commit('game/loadScenario', index)
}

const onKeyDown = (event: KeyboardEvent) => {
  if (event.code !== 'KeyP' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return
  if (winners.value !== null) return
  setPaused(!paused.value)
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onKeyDown))

const buildSize = ref<number | null>(null)
const buildKind = ref<Building['kind']>('building')
const startBuilding = (size: number, kind: Building['kind']) => {
  if (selectedObject.value?.kind === 'market') store.commit('game/selectUnits', [])
  buildSize.value = size
  buildKind.value = kind
}
const pointer = ref<{ x: number; y: number } | null>(null)
const ghost = computed(() => buildSize.value && pointer.value
  ? { ...snapObject(pointer.value.x, pointer.value.y, buildSize.value), size: buildSize.value }
  : null)
const ghostPoints = computed(() => ghost.value
  ? objectCorners(ghost.value).map(point => `${point.x},${point.y}`).join(' ')
  : '')
const ghostValid = computed(() => !!ghost.value && canAfford(stock.value, buildingCost(ghost.value.size, buildKind.value)) && canPlaceObject(ghost.value, units.value, objects.value))

const onPointerMove = (x: number, y: number) => {
  pointer.value = { x, y }
}

const onBackgroundClick = (x: number, y: number, additive: boolean) => {
  if (buildSize.value) {
    store.commit('game/placeBuilding', { ...snapObject(x, y, buildSize.value), size: buildSize.value, kind: buildKind.value })
    return
  }
  if (!additive) store.commit('game/selectUnits', [])
}

const selectUnit = (id: number, additive: boolean) => {
  if (units.value.find(unit => unit.id === id)?.group !== playerGroup.value) return
  const ids = selectedUnits.value.map(unit => unit.id)
  if (!additive) {
    store.commit('game/selectUnits', [id])
  } else if (ids.includes(id)) {
    store.commit('game/selectUnits', ids.filter(selectedId => selectedId !== id))
  } else {
    store.commit('game/selectUnits', [...ids, id])
  }
}

const selectObject = (id: number) => {
  const object = objects.value.find(object => object.id === id)
  if (!object || object.kind === 'resource' || object.group !== playerGroup.value) return
  if (object.kind === 'market') buildSize.value = null
  store.commit('game/selectObject', id)
}

const spawnUnit = (role: UnitRole) => {
  if (selectedObject.value) store.commit('game/spawnUnit', { objectId: selectedObject.value.id, role })
}

const destroySelected = () => {
  const ids = selectedUnits.value.map(unit => unit.id)
  store.commit('commandQueue/clear', ids)
  store.commit('game/destroyUnits', ids)
}

const attack = (target: AttackTarget, queue: boolean) => {
  if (buildSize.value) {
    buildSize.value = null
    return
  }
  const place = target.kind === 'unit'
    ? units.value.find(unit => unit.id === target.id)
    : objects.value.find(object => object.id === target.id)
  if (!place || ('kind' in place && place.kind === 'resource')) return
  if (!isEnemy(store.state.game.alliances, playerGroup.value, place.group)) {
    if ('kind' in place && place.kind === 'warehouse' && !queue && place.group === playerGroup.value
        && selectedUnits.value.some(unit => unit.role === 'worker' && unit.cargo)) {
      gather(place.id)
    } else {
      onCommand(place.x, place.y, queue)
    }
    return
  }
  const ids = selectedUnits.value.filter(unit => unit.role !== 'worker').map(unit => unit.id)
  if (!ids.length) return
  store.commit('commandQueue/clear', ids)
  store.commit('game/attack', { unitIds: ids, target })
}

const gather = (targetId: number) => {
  if (buildSize.value) {
    buildSize.value = null
    return
  }
  const target = objects.value.find(object => object.id === targetId)
  const unitIds = selectedUnits.value
    .filter(unit => unit.role === 'worker' && (target?.kind === 'resource' || unit.cargo))
    .map(unit => unit.id)
  if (!unitIds.length) return
  store.commit('commandQueue/clear', unitIds)
  store.commit('game/gather', { unitIds, targetId })
}

const selectArea = (left: number, top: number, right: number, bottom: number, additive: boolean) => {
  const ids = units.value.filter(unit => {
    if (unit.group !== playerGroup.value) return false
    const point = worldToScreen(unit.x, unit.y)
    return point.x >= left && point.x <= right
      && point.y - 10 >= top && point.y - 10 <= bottom
  }).map(unit => unit.id)
  const previous = additive ? selectedUnits.value.map(unit => unit.id) : []
  store.commit('game/selectUnits', [...new Set([...previous, ...ids])])
}

const onCommand = (x: number, y: number, queue: boolean) => {
  if (buildSize.value) {
    buildSize.value = null
    return
  }
  const selected = units.value.filter(unit => unit.selected)
  if (!selected.length) return

  const destination = worldToScreen(x, y)
  const spacing = UNIT_RADIUS * 2
  const columns = Math.ceil(Math.sqrt(selected.length))
  const rows = Math.ceil(selected.length / columns)

  const slots = selected.map((_, index) => {
    const row = Math.floor(index / columns)
    const countInRow = Math.min(columns, selected.length - row * columns)
    const column = index % columns
    return {
      x: destination.x + (column - (countInRow - 1) / 2) * spacing,
      y: destination.y + (row - (rows - 1) / 2) * spacing,
    }
  }).sort((a, b) => a.x - b.x)
  selected.sort((a, b) => worldToScreen(a.x, a.y).x - worldToScreen(b.x, b.y).x)

  const moves = selected.map((unit, index) => {
    const target = screenToWorld(slots[index].x, slots[index].y)
    return {
      unitId: unit.id,
      x: Math.max(-world.width / 2, Math.min(world.width / 2, target.x)),
      y: Math.max(-world.height / 2, Math.min(world.height / 2, target.y)),
    }
  })
  if (queue) {
    moves.forEach(move => {
      if (busyIds().has(move.unitId)) {
        store.commit('commandQueue/add', move)
      } else {
        store.commit('game/setMoveEvents', [move])
      }
    })
  } else {
    store.commit('commandQueue/clear', moves.map(move => move.unitId))
    store.commit('game/stopAttacks', moves.map(move => move.unitId))
    store.commit('game/setMoveEvents', moves)
  }
}
</script>

<style scoped lang="scss">
.map-message {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 12px 24px;
  border: 1px solid #b9cba5;
  background: rgba(36, 52, 33, 0.85);
  color: #f0f4e7;
  font-size: 24px;
  text-align: center;
  pointer-events: none;

  &.game-over {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    font-size: 18px;
    pointer-events: auto;
    width: max-content;
    max-width: 95%;
    max-height: 95%;
    overflow: auto;
    z-index: 1;

    strong {
      font-size: 24px;
    }

    .swatch {
      display: inline-block;
      width: 12px;
      height: 12px;
      border: 1px solid #303b31;
      border-radius: 50%;
    }

    button {
      padding: 4px 12px;
      border: 1px solid #b9cba5;
      background: #354c2e;
      color: inherit;
      font-size: 16px;
      cursor: pointer;
    }
  }
}
</style>
