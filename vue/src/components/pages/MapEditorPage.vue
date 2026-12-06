<template>
  <main class="editor-page">
    <header><h1>Редактор карты</h1><RouterLink :to="{ name: $routes.INDEX }">Выход</RouterLink></header>
    <div class="editor-tools">
      <label>Размер N: <input v-model.number="size" type="number" min="16" max="160" /></label>
      <button :disabled="!validMapSize(size)" @click="reset">Создать чистую карту</button>
      <label>Инструмент: <select v-model="tool"><option value="terrain">Местность</option><option value="unit">Персонаж</option><option value="building">Здание</option><option value="erase">Удаление объекта</option></select></label>
      <select v-if="tool === 'terrain'" v-model="terrain" aria-label="Тип местности"><option v-for="(label,key) in terrainLabels" :key="key" :value="key">{{ label }}</option></select>
      <select v-if="tool === 'unit'" v-model="unitType" aria-label="Тип персонажа"><option v-for="(type,key) in UNIT_TYPES" :key="key" :value="key">{{ type.name }}</option></select>
      <select v-if="tool === 'building'" v-model="buildingType" aria-label="Тип здания"><option v-for="(type,key) in BUILDING_TYPES" :key="key" :value="key">{{ type.name }}</option></select>
      <select v-if="tool === 'unit' || tool === 'building'" v-model="groupId" aria-label="Клан"><option v-for="group in draft.groups" :key="group.id" :value="group.id">{{ group.name }}</option></select>
      <span>{{ draft.size }} × {{ draft.size }}; объектов: {{ draft.objects.length }}</span>
    </div>
    <p>ЛКМ по клетке — применить инструмент. При удалении нажмите на объект. Колесом браузера можно прокручивать страницу.</p>
    <p role="status" class="editor-message">{{ message }}</p>
    <svg ref="board" :viewBox="viewBox" class="editor-board" @click="onBoard">
      <defs><pattern id="editor-grid" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="#273c31" stroke-width="0.045" /></pattern></defs>
      <rect :x="min" :y="min" :width="draft.size" :height="draft.size" fill="#567649" />
      <path v-for="kind in ['water','forest','mountain']" :key="kind" :d="terrainPath(map,kind)" :fill="terrainColors[kind]" />
      <rect :x="min" :y="min" :width="draft.size" :height="draft.size" fill="url(#editor-grid)" />
      <g v-for="(object,index) in draft.objects" :key="index" @click="onObject($event,index)">
        <rect v-if="object.kind === 'building'" :x="object.x - objectSize(object)/2" :y="object.y - objectSize(object)/2" :width="objectSize(object)" :height="objectSize(object)" :fill="objectColor(object)" stroke="#111" stroke-width=".08" />
        <circle v-else :cx="object.x" :cy="object.y" :r="objectSize(object)/2" :fill="objectColor(object)" stroke="#111" stroke-width=".08" />
        <title>{{ object.type }} / {{ object.groupId }}</title>
      </g>
    </svg>
    <h2>Объекты</h2><div class="editor-list"><div v-for="(object,index) in draft.objects" :key="index">{{ object.kind }} / {{ object.type }} / {{ object.groupId }} ({{ object.x }}, {{ object.y }}) <button @click="erase(index)">Удалить</button></div></div>
  </main>
</template>
<script setup>
import { computed, ref } from 'vue'
import { useStore } from 'vuex'
import { BUILDING_TYPES, UNIT_TYPES } from '@/game/entities'
import { validMapSize, terrainPath } from '@/game/map'
import { newDraft, draftMap, addObject, paintTerrain, removeObject } from '@/game/editor'
const store = useStore(), draft = computed(() => store.state.editor.draft)
const update = next => store.commit('editor/SET_DRAFT', next)
const size = ref(draft.value.size), tool = ref('terrain'), terrain = ref('water'), unitType = ref('slow'), buildingType = ref('house'), groupId = ref('group1'), message = ref(''), board = ref(null)
const terrainLabels = { land: 'Суша', water: 'Вода', forest: 'Лес', mountain: 'Горы' }
const terrainColors = { water: '#387d9c', forest: '#294e33', mountain: '#777' }
const map = computed(() => draftMap(draft.value)), min = computed(() => map.value.bounds.minX)
const viewBox = computed(() => `${min.value} ${min.value} ${draft.value.size} ${draft.value.size}`)
const objectSize = o => (o.kind === 'building' ? BUILDING_TYPES : UNIT_TYPES)[o.type].size
const objectColor = o => draft.value.groups.find(g => g.id === o.groupId)?.color ?? '#aaa'
const perform = fn => { try { update(fn()); message.value = 'Готово' } catch (error) { message.value = error.message } }
const reset = () => { if (window.confirm('Очистить редактор?')) perform(() => newDraft(size.value)) }
const erase = index => perform(() => removeObject(draft.value,index))
const onObject = (event,index) => { if (tool.value === 'erase') { event.stopPropagation(); erase(index) } }
const onBoard = event => {
  const p = board.value.createSVGPoint(); p.x = event.clientX; p.y = event.clientY
  const point = p.matrixTransform(board.value.getScreenCTM().inverse())
  const cell = { x: Math.floor(point.x)+.5, y: Math.floor(point.y)+.5 }
  if (tool.value === 'terrain') perform(() => paintTerrain(draft.value,cell,terrain.value))
  else if (tool.value !== 'erase') perform(() => addObject(draft.value,tool.value,tool.value === 'unit' ? unitType.value : buildingType.value,groupId.value,cell))
}
</script>
<style scoped>
.editor-page { padding: 18px; color: #eee; background: #202722; min-height: 100vh; }
header,.editor-tools { display:flex; flex-wrap:wrap; align-items:center; gap:12px; margin-bottom:12px; }
header { justify-content:space-between; }
.editor-board { display:block; width:min(100%,760px); background:#22312a; border:1px solid #888; cursor:crosshair; }
.editor-message { min-height:1.5em; color:#f0cb84; }
.editor-list { max-height:180px; overflow:auto; }
input,select,button { padding:5px; } input[type=number] { width:75px; }
</style>
