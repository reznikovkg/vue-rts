<template>
  <nav class="game-panel" aria-label="Панель навигации">
    <section>
      <h2>Игра</h2>
      <div class="buttons">
        <button type="button" :class="{ active: paused }" :disabled="gameOver" @click="emit('pause', !paused)">
          {{ paused ? 'Продолжить' : 'Пауза' }} (P)
        </button>
      </div>
      <label class="scenario">
        Сценарий
        <select v-model="chosenScenario">
          <option v-for="(scenario, index) in scenarios" :key="index" :value="index">
            {{ scenario.name }}
          </option>
        </select>
      </label>
      <p>{{ scenarios[chosenScenario].description }}</p>
      <div class="buttons">
        <button type="button" @click="emit('scenario', chosenScenario)">Запустить сценарий</button>
      </div>
    </section>
    <section>
      <h2>Нация игрока</h2>
      <div class="buttons">
        <button
            v-for="group in groups"
            :key="group"
            type="button"
            :class="{ active: playerGroup === group }"
            @click="emit('player-group', group)"
        >
          <span class="swatch" :style="{ background: groupColor(group) }" />
          {{ groupName(group) }}
        </button>
      </div>
    </section>
    <section>
      <h2>Строительство</h2>
      <div class="buttons">
        <button
            v-for="size in buildingSizes"
            :key="size"
            :disabled="!canAfford(stock, buildingCost(size))"
            type="button"
            :class="{ active: buildKind === 'building' && buildSize === size }"
            @click="emit('build', size, 'building')"
        >
          Здание {{ size }}×{{ size }} · {{ describeCost(buildingCost(size)) }}
        </button>
        <button v-for="kind in specialBuildings" :key="kind" type="button"
                :class="{ active: buildSize && buildKind === kind }"
                :disabled="!canAfford(stock, buildingCost(2, kind))" @click="emit('build', 2, kind)">
          {{ buildingNames[kind] }} 2×2 · {{ describeCost(buildingCost(2, kind)) }}
        </button>
        <button v-if="buildSize" type="button" @click="emit('cancel-build')">Отмена</button>
      </div>
      <p v-if="buildSize">ЛКМ по карте — поставить здание, ПКМ — отмена.</p>
    </section>
    <section>
      <h2>Запасы: {{ groupName(playerGroup) }}</h2>
      <dl>
        <template v-for="(label, type) in resourceNames" :key="type">
          <dt>{{ label }}</dt>
          <dd>{{ stock[type] }}</dd>
        </template>
      </dl>
    </section>
    <section v-if="building">
      <h2>{{ buildingNames[building.kind] }} {{ building.size }}×{{ building.size }}</h2>
      <p>{{ groupName(building.group) }} · здоровье: {{ building.health }}/{{ building.maxHealth }}</p>
      <div v-if="building.kind === 'building'" class="buttons">
        <button v-for="(label, role) in roleNames" :key="role" type="button"
                :disabled="building.group !== playerGroup || !canAfford(stock, unitCosts[role])"
                @click="emit('spawn', role)">
          {{ label }} · {{ describeCost(unitCosts[role]) }}
        </button>
      </div>
    </section>
    <section v-if="units.length">
      <h2 v-if="units.length === 1">{{ roleNames[units[0].role] }} #{{ units[0].id }}</h2>
      <h2 v-else>Выбрано персонажей: {{ units.length }}</h2>
      <dl v-if="units.length === 1">
        <dt>Нация</dt>
        <dd>{{ groupName(units[0].group) }}</dd>
        <dt>Здоровье</dt>
        <dd>{{ units[0].health }}/{{ units[0].maxHealth }}</dd>
        <dt>Сила</dt>
        <dd>{{ units[0].power }}</dd>
        <dt>Скорость</dt>
        <dd>{{ units[0].speed }}</dd>
        <dt>Скорость атаки</dt>
        <dd>{{ units[0].attackSpeed }}</dd>
        <template v-if="units[0].role !== 'worker'">
          <dt>Дальность атаки</dt>
          <dd>{{ units[0].attackRange }}</dd>
        </template>
        <dt>Местность</dt>
        <dd>{{ units[0].terrain === 'water' ? 'вода' : 'суша' }}</dd>
        <template v-if="units[0].role === 'worker'">
          <dt>Груз</dt>
          <dd>
            {{ units[0].cargo ? stockAmount(units[0].cargo) : 0 }}/{{ WORKER_CAPACITY }}
            <div v-for="({ name, amount }) in cargoContents" :key="name">{{ name }}: {{ amount }}</div>
          </dd>
        </template>
      </dl>
      <div class="buttons">
        <button type="button" class="danger" @click="emit('destroy')">Самоуничтожение</button>
      </div>
    </section>
  </nav>
</template>

<script setup lang="ts">
import { buildingCost, unitCosts, describeCost, canAfford } from '@/game/economy'
import { buildingNames, type Building } from '@/game/occupancy'
import { roleNames, type Unit, type UnitRole } from '@/game/Unit'
import { computed, ref, watch } from 'vue'
import { groupColor, groupName } from '@/game/groups'
import { scenarios } from '@/game/scenarios'
import { resourceNames, resourceTypes, stockAmount, WORKER_CAPACITY, type ResourceStock } from '@/game/resources'

const props = defineProps<{
  buildSize: number | null
  buildKind: Building['kind']
  building?: Building
  units: Unit[]
  groups: number[]
  playerGroup: number
  paused: boolean
  scenarioIndex: number
  gameOver: boolean
  stock: ResourceStock
}>()
const emit = defineEmits<{
  build: [size: number, kind: Building['kind']]
  'cancel-build': []
  spawn: [role: UnitRole]
  destroy: []
  'player-group': [group: number]
  pause: [paused: boolean]
  scenario: [index: number]
}>()

const chosenScenario = ref(props.scenarioIndex)
watch(() => props.scenarioIndex, index => chosenScenario.value = index)
const cargoContents = computed(() => {
  const cargo = props.units[0]?.cargo
  if (!cargo) return []
  return resourceTypes.filter(type => cargo[type] > 0)
    .map(type => ({ name: resourceNames[type], amount: cargo[type] }))
})

const buildingSizes = [1, 2, 3, 4]
const specialBuildings = ['warehouse', 'market'] as const
</script>

<style scoped lang="scss">
.game-panel {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin: 16px 0;
  padding: 12px 16px;
  border: 1px solid #66805b;
  background: #2c3d29;
  color: #f0f4e7;

  h2 {
    margin: 0 0 8px;
    font-size: 16px;
  }

  p {
    max-width: 320px;
    margin: 0 0 8px;
  }

  dl {
    display: grid;
    grid-template-columns: auto auto;
    gap: 2px 12px;
    margin: 0 0 8px;
  }

  dd {
    margin: 0;
  }

  .scenario {
    display: flex;
    gap: 8px;
    align-items: center;
    margin: 8px 0;

    select {
      padding: 2px 4px;
      border: 1px solid #b9cba5;
      background: #354c2e;
      color: inherit;
    }
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  button {
    padding: 4px 12px;
    border: 1px solid #b9cba5;
    background: #354c2e;
    color: inherit;
    cursor: pointer;

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    &.active {
      border-color: #ffe08a;
      color: #ffe08a;
    }

    .swatch {
      display: inline-block;
      width: 10px;
      height: 10px;
      margin-right: 4px;
      border: 1px solid #303b31;
      border-radius: 50%;
    }

    &.danger {
      border-color: #e65a50;
      color: #ffb3ad;
    }
  }
}
</style>
