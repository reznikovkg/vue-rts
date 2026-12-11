<template>
  <main class="editor">
    <header><h1>Редактор карты</h1><RouterLink to="/">К игре</RouterLink></header>
    <template v-if="!draft">
      <form class="bar" @submit.prevent="create">
        <label>Секций на сторону <input v-model.number="size" type="number" min="1" max="80" required></label>
        <button>Создать карту {{ size }} × {{ size }}</button>
      </form>
      <section v-if="library.length">
        <h2>Сохранённые сценарии</h2>
        <div v-for="item in library" :key="item.id" class="bar">
          <strong>{{ item.name }}</strong><span>{{ item.size }} × {{ item.size }}</span>
          <button @click="openDraft(item)">Редактировать</button>
          <button @click="launch(item)">Запустить</button>
        </div>
      </section>
    </template>
    <template v-else>
      <div class="bar">
        <label>Название <input v-model.trim="draft.name" maxlength="80"></label>
        <strong>{{ draft.size }} × {{ draft.size }}</strong>
        <button @click="save(false)">Сохранить</button>
        <button @click="save(true)">Сохранить и играть</button>
        <button @click="close">К списку карт</button>
      </div>
      <div class="layout">
        <aside>
          <fieldset>
            <legend>Размещение</legend>
            <label>Инструмент
              <select v-model="brush">
                <option value="land">Суша</option><option value="water">Вода</option>
                <option v-for="(label, kind) in pieces" :key="kind" :value="kind">{{ label }}</option>
                <option value="erase">Убрать объект или персонажа</option>
              </select>
            </label>
            <label v-if="brush in roleNames || ['building','warehouse','boat'].includes(brush)">Владелец
              <select v-model.number="owner"><option v-for="(_, i) in draft.sides" :key="i" :value="i + 1">Группа {{ i + 1 }}</option></select>
            </label>
            <label v-if="brush === 'building' || brush === 'warehouse'">Сторона здания
              <select v-model.number="span"><option v-for="n in 4" :key="n" :value="n">{{ n }}</option></select>
            </label>
            <label v-if="brush in resourceNames">Количество ресурса <input v-model.number="amount" type="number" min="1"></label>
            <p>Нажмите клетку для размещения. Для здания выберите верхний левый угол.</p>
          </fieldset>
          <fieldset>
            <legend>Группы и начальные запасы</legend>
            <label>Играть за
              <select v-model.number="draft.player"><option v-for="(_, i) in draft.sides" :key="i" :value="i + 1">Группа {{ i + 1 }}</option></select>
            </label>
            <details v-for="(side, i) in draft.sides" :key="i" :open="i === 0">
              <summary :style="{ color: groupColor(i + 1) }">Группа {{ i + 1 }} · {{ i + 1 === draft.player ? 'свои' : 'враги' }}</summary>
              <label><input v-model="side.aggressive" type="checkbox"> Автоатака</label>
              <label v-for="(name, key) in resourceNames" :key="key">{{ name }}
                <input v-model.number="side.stock[key]" type="number" min="0">
              </label>
            </details>
            <button @click="draft.sides.push({ stock: startingStock(), aggressive: true })">Добавить группу</button>
          </fieldset>
        </aside>
        <div class="scroll"><div class="grid" :style="{ gridTemplateColumns: 'repeat(' + draft.size + ', 2.4rem)' }">
          <button v-for="(wet, cell) in draft.water" :key="cell" class="cell"
                  :class="{ water: wet }" :style="{ color: occupantColor(cell) }"
                  :title="cellLabel(cell)" :aria-label="cellLabel(cell)" @click="paint(cell)">
            {{ occupants[cell] ? signs[occupants[cell].kind] : wet ? '≈' : '' }}
          </button>
        </div></div>
      </div>
    </template>
    <p role="status" aria-live="polite">{{ message }}</p>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import { useStore } from 'vuex'
import { groupColor } from '@/game/groups'
import { resourceNames } from '@/game/resources'
import { startingStock } from '@/game/economy'
import { roleNames } from '@/game/Unit'
import { scenarios, refreshScenarios } from '@/game/scenarios'
import { pieces, footprint, newDraft, readDrafts, writeDraft, stockValid, type Draft, type Placement, type Piece } from '@/game/editor'

const router = useRouter()
const store = useStore()
const draft = ref<Draft | null>(null)
const library = ref<Draft[]>([])
const message = ref('')
try { library.value = readDrafts() } catch { message.value = 'Не удалось прочитать сохранённые карты.' }
const size = ref(16)
const owner = ref(1)
const span = ref(1)
const amount = ref(25)
const brush = ref<Piece | 'land' | 'water' | 'erase'>('land')
const signs: Record<Piece, string> = { fighter: 'Мч', archer: 'Лч', worker: 'Рб', boat: 'Лд', building: 'Зд',
  warehouse: 'Ск', forest: 'Др', stone: 'Км', ore: 'Рд', gold: 'Зл' }
const snapshot = ref('')
const dirty = () => draft.value && JSON.stringify(draft.value) !== snapshot.value
const canLeave = () => !dirty() || window.confirm('Выйти без сохранения изменений карты?')
onBeforeRouteLeave(canLeave)

function openDraft(item: Draft) {
  draft.value = JSON.parse(JSON.stringify(item))
  snapshot.value = JSON.stringify(item)
  owner.value = item.player
  brush.value = 'land'
  message.value = ''
}
function create() {
  if (Number.isInteger(size.value) && size.value >= 1 && size.value <= 80) openDraft(newDraft(size.value))
}
function close() {
  if (canLeave()) { draft.value = null; message.value = '' }
}

const occupants = computed(() => {
  const result: Record<number, Placement> = {}
  if (draft.value) for (const p of draft.value.placements)
    for (const cell of footprint(draft.value.size, p)) result[cell] = p
  return result
})
function occupantColor(cell: number) {
  const p = occupants.value[cell]
  return p && !(p.kind in resourceNames) ? groupColor(p.group) : '#fff'
}
function cellLabel(cell: number) {
  const d = draft.value!
  const p = occupants.value[cell]
  const detail = p ? pieces[p.kind] + (p.kind in resourceNames ? ' · ' + p.amount : ' · группа ' + p.group) : ''
  return [cell % d.size + 1, Math.floor(cell / d.size) + 1].join(', ') + ' · ' + (d.water[cell] ? 'Вода' : 'Суша') + ' ' + detail
}
function paint(cell: number) {
  const d = draft.value!
  const kind = brush.value
  const existing = occupants.value[cell]
  message.value = ''
  if (kind === 'erase') {
    if (existing) d.placements = d.placements.filter(p => p !== existing)
    return
  }
  if (kind === 'land' || kind === 'water') {
    if (existing && (existing.kind === 'boat') !== (kind === 'water')) {
      message.value = 'Сначала уберите объект с клетки.'
      return
    }
    d.water[cell] = kind === 'water'
    return
  }
  if (kind in resourceNames && (!Number.isSafeInteger(amount.value) || amount.value < 1)) {
    message.value = 'Укажите положительное целое количество ресурса.'
    return
  }
  const p = { cell, kind, group: owner.value, size: kind === 'building' || kind === 'warehouse' ? span.value : 1, amount: amount.value }
  const cells = footprint(d.size, p)
  if (!cells.length || cells.some(i => occupants.value[i] || d.water[i] !== (kind === 'boat'))) {
    message.value = kind === 'boat' ? 'Для лодки нужна свободная клетка воды.' : 'Нужны свободные клетки суши в пределах карты.'
    return
  }
  d.placements.push(p)
}

function save(play: boolean) {
  const d = draft.value!
  if (!d.name || d.sides.some(side => !stockValid(side.stock))) {
    message.value = 'Укажите название и целые неотрицательные запасы для каждой группы.'
    return
  }
  try {
    library.value = writeDraft(d)
    refreshScenarios(library.value)
    snapshot.value = JSON.stringify(d)
    message.value = 'Сценарий сохранён в этом браузере.'
    if (play) launch(d)
  } catch { message.value = 'Не удалось сохранить карту в хранилище браузера.' }
}
function launch(item: Draft) {
  refreshScenarios(library.value)
  const index = scenarios.length - library.value.length + library.value.findIndex(d => d.id === item.id)
  store.commit('commandQueue/reset')
  store.commit('game/loadScenario', index)
  router.push('/')
}
</script>

<style scoped>
.editor { color: #eef4ea; background: #243421; padding: 1.2rem; }
header, .bar { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
header { justify-content: space-between; }
header a { color: #cde7bc; }
.layout { display: grid; grid-template-columns: minmax(13rem, 17rem) minmax(0, 1fr); gap: 1rem; }
fieldset { border: 1px solid #72896c; margin: 0 0 1rem; padding: .8rem; }
aside label { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin: .4rem 0; }
input[type=number] { width: 5rem; }
button, select, summary { cursor: pointer; }
details { margin: .6rem 0; }
.scroll { overflow: auto; max-height: 72vh; align-self: start; }
.grid { display: grid; width: max-content; }
.cell { height: 2.4rem; border: 1px solid #78916c; background: #395633; font-weight: bold; }
.cell.water { background: #325f79; border-color: #709bad; }
.cell:hover, .cell:focus-visible { outline: 2px solid #ffe08a; outline-offset: -2px; }
@media (max-width: 700px) { .layout { grid-template-columns: minmax(0, 1fr); } }
</style>
