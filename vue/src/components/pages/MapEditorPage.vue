<template>
  <main class="editor-page">
    <header>
      <h1>Редактор карты</h1>
      <RouterLink :to="{ name: $routes.INDEX }">Выход</RouterLink>
    </header>
    <div class="editor-tools">
      <label>Размер N: <input v-model.number="size" type="number" min="16" max="160" /></label>
      <button :disabled="!validMapSize(size)" @click="reset">Создать чистую карту</button>
      <label>Инструмент: <select v-model="tool">
          <option value="terrain">Местность</option>
          <option value="unit">Персонаж</option>
          <option value="building">Здание</option>
          <option value="resource">Ресурс</option>
          <option value="erase">Удаление объекта</option>
        </select></label>
      <select
        v-if="tool === 'terrain'"
        v-model="terrain"
        aria-label="Тип местности"
      >
        <option
          v-for="(label, key) in terrainLabels"
          :key="key"
          :value="key"
        >{{ label }}</option>
      </select>
      <select
        v-if="tool === 'unit'"
        v-model="unitType"
        aria-label="Тип персонажа"
      >
        <option
          v-for="(type, key) in UNIT_TYPES"
          :key="key"
          :value="key"
        >{{ type.name }}</option>
      </select>
      <select
        v-if="tool === 'building'"
        v-model="buildingType"
        aria-label="Тип здания"
      >
        <option
          v-for="(type, key) in BUILDING_TYPES"
          :key="key"
          :value="key"
        >{{ type.name }}</option>
      </select>
      <select
        v-if="tool === 'unit' || tool === 'building'"
        v-model="groupId"
        aria-label="Клан"
      >
        <option
          v-for="group in draft.groups"
          :key="group.id"
          :value="group.id"
        >{{ group.name }}</option>
      </select>
      <template v-if="tool === 'resource'">
        <select v-model="resourceType">
          <option
            v-for="(type, key) in RESOURCE_NODES"
            :key="key"
            :value="key"
          >{{ type.name }}</option>
        </select>
        <label>Запас: <input
            v-model.number="remaining"
            type="number"
            min="1"
          /></label>
      </template>
      <span>{{ draft.size }} × {{ draft.size }}; объектов: {{ draft.objects.length }}</span>
    </div>
    <details>
      <summary>Нации и стартовые ресурсы</summary>
      <button @click="createNation">+ Нация</button>
      <div v-for="group in draft.groups" :key="group.id" class="editor-tools">
        <i :style="{ background: group.color, width:'15px', height:'15px' }"></i>
        <input
          :value="group.name"
          aria-label="Имя нации"
          @change="renameNation(group, $event)"
        />
        <label
          v-for="(label, key) in resourceNames"
          :key="key"
        >{{ label }} <input
            type="number"
            min="0"
            :value="group.resources[key]"
            @change="changeNationResource(group, key, $event)"
          /></label>
        <button
          :disabled="draft.groups.length <= 2"
          @click="dropNation(group.id)"
        >Удалить нацию</button>
      </div>
    </details>
    <VictorySettings :value="draft.victory" @change="setVictory" />
    <div class="editor-tools">
      <label><input
          type="checkbox"
          :checked="draft.autoAttack === true"
          @change="setAutoAttack"
        /> Автоматические приказы атаки при старте</label>
      <label>Имя сценария <input v-model="scenarioName" /></label>
      <button @click="save">Сохранить сценарий</button>
      <select
        v-model="selectedScenario"
        aria-label="Сохраненные сценарии"
      >
        <option value="">Выберите сценарий</option>
        <option
          v-for="row in saved"
          :key="row.name"
          :value="row.name"
        >{{ row.name }}</option>
      </select>
      <button :disabled="!selectedScenario" @click="load">Открыть</button>
      <button :disabled="!selectedScenario" @click="removeSaved">Удалить сохранение</button>
      <button @click="play">Запустить сценарий</button>
    </div>
    <p>{{ editorHint }}</p>
    <p role="status" class="editor-message">{{ message }}</p>
    <svg ref="board" :viewBox="viewBox" class="editor-board" @click="onBoard">
      <defs>
        <pattern
          id="editor-grid"
          width="1"
          height="1"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M1 0H0V1"
            fill="none"
            stroke="#273c31"
            stroke-width="0.045"
          />
        </pattern>
      </defs>
      <rect :x="min" :y="min" :width="draft.size" :height="draft.size" fill="#567649" />
      <path
        v-for="kind in ['water','forest','mountain']"
        :key="kind"
        :d="terrainPath(map,kind)"
        :fill="terrainColors[kind]"
      />
      <rect :x="min" :y="min" :width="draft.size" :height="draft.size" fill="url(#editor-grid)" />
      <g v-for="(object, index) in draft.objects" :key="index" @click="onObject($event, index)">
        <rect
          v-if="object.kind === 'building'"
          :x="object.x - objectSize(object)/2"
          :y="object.y - objectSize(object)/2"
          :width="objectSize(object)"
          :height="objectSize(object)"
          :fill="objectColor(object)"
          stroke="#111"
          stroke-width=".08"
        />
        <circle
          v-else
          :cx="object.x"
          :cy="object.y"
          :r="objectSize(object)/2"
          :fill="objectColor(object)"
          stroke="#111"
          stroke-width=".08"
        />
        <title>{{ object.type }} / {{ object.groupId }}</title>
      </g>
    </svg>
    <h2>Объекты</h2>
    <div class="editor-list">
      <div
        v-for="(object, index) in draft.objects"
        :key="index"
      >
        {{ objectLabel(object) }} <button @click="erase(index)">Удалить</button>
      </div>
    </div>
  </main>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import VictorySettings from '@/components/game/VictorySettings.vue';
import {
  saveScenario,
  readScenarios,
  deleteScenario,
  validateScenario,
} from '@/game/scenario-library';
import { useStore } from 'vuex';
import { BUILDING_TYPES, UNIT_TYPES, RESOURCE_NODES } from '@/game/entities';
import { validMapSize, terrainPath } from '@/game/map';
import {
  newDraft,
  draftMap,
  addObject,
  paintTerrain,
  removeObject,
  addNation,
  updateNation,
  removeNation,
} from '@/game/editor';

const store = useStore();
const draft = computed(() => store.state.editor.draft);
const update = next => store.commit('editor/SET_DRAFT', next);
const size = ref(draft.value.size);
const tool = ref('terrain');
const terrain = ref('water');
const unitType = ref('slow');
const buildingType = ref('house');
const groupId = ref('group1');
const message = ref('');
const board = ref(null);
const router = useRouter();
const scenarioName = ref('');
const selectedScenario = ref('');
const saved = ref([]);

const storageAction = fn => {
  try {
    fn();
    message.value = 'Готово';
  } catch (error) {
    message.value = error.message;
  }
};
onMounted(() => storageAction(() => {
  saved.value = readScenarios(window.localStorage);
}));
const save = () => storageAction(() => {
  saved.value = saveScenario(window.localStorage, scenarioName.value, draft.value);
  selectedScenario.value = scenarioName.value.trim();
});
const load = () => storageAction(() => {
  const row = saved.value.find(r => r.name === selectedScenario.value);
  const next = validateScenario(row.scenario);
  update(next);
  size.value = next.size;
  groupId.value = next.groups[0].id;
  scenarioName.value = row.name;
});

const removeSaved = () => {
  if (window.confirm('Удалить сценарий?')) {
    storageAction(() => {
      saved.value = deleteScenario(window.localStorage, selectedScenario.value);
      selectedScenario.value = '';
    });
  }
};
const play = () => storageAction(() => {
  if (!draft.value.objects.some(o => o.kind !== 'resource')) {
    throw new Error('Добавьте персонажей или здания');
  }
  store.commit('game/LOAD_SCENARIO', draft.value);
  router.push({ name: 'GAME' });
});
const resourceType = ref('wood');
const remaining = ref(40);
const editorHint = 'ЛКМ по клетке — применить инструмент. ' +
  'При удалении нажмите на объект. Колесом браузера можно прокручивать страницу.';
const resourceNames = {
  wood: 'Дерево',
  stone: 'Камень',
  ore: 'Руда',
  gold: 'Золото'
};
const setNation = (group, name, resources) =>
  perform(() => updateNation(draft.value, group.id, name, resources));
const createNation = () => perform(() => addNation(draft.value));
const renameNation = (group, event) => setNation(group, event.target.value, group.resources);
const changeNationResource = (group, key, event) => {
  const resources = { ...group.resources, [key]: Number(event.target.value) };
  setNation(group, group.name, resources);
};
const setVictory = victory => update({ ...draft.value, victory });
const setAutoAttack = event => update({ ...draft.value, autoAttack: event.target.checked });

const dropNation = id => {
  if (window.confirm('Удалить нацию и все ее объекты?')) {
    perform(() => removeNation(draft.value, id));
    groupId.value = draft.value.groups[0].id;
  }
};
const terrainLabels = {
  land: 'Суша',
  water: 'Вода',
  forest: 'Лес',
  mountain: 'Горы'
};
const terrainColors = { water: '#387d9c', forest: '#294e33', mountain: '#777' };
const map = computed(() => draftMap(draft.value));
const min = computed(() => map.value.bounds.minX);
const viewBox = computed(() => `${min.value} ${min.value} ${draft.value.size} ${draft.value.size}`);
const objectTypes = {
  resource: RESOURCE_NODES,
  building: BUILDING_TYPES,
  unit: UNIT_TYPES
};
const objectLabel = object =>
  `${object.kind} / ${object.type} / ${object.groupId ?? ''} (${object.x}, ${object.y})`;
const objectSize = object => (objectTypes[object.kind] ?? UNIT_TYPES)[object.type].size;
const objectColor = object => {
  if (object.kind === 'resource') return RESOURCE_NODES[object.type].color;
  return draft.value.groups.find(group => group.id === object.groupId)?.color ?? '#aaa';
};
const selectedObjectType = computed(() => {
  if (tool.value === 'resource') return resourceType.value;
  if (tool.value === 'unit') return unitType.value;
  return buildingType.value;
});

const perform = fn => {
  try {
    update(fn());
    message.value = 'Готово';
  } catch (error) {
    message.value = error.message;
  }
};

const reset = () => {
  if (window.confirm('Очистить редактор?')) {
    perform(() => newDraft(size.value));
    groupId.value = draft.value.groups[0].id;
  }
};
const erase = index => perform(() => removeObject(draft.value, index));

const onObject = (event, index) => {
  if (tool.value === 'erase') {
    event.stopPropagation();
    erase(index);
  }
};

const onBoard = event => {
  const p = board.value.createSVGPoint();
  p.x = event.clientX;
  p.y = event.clientY;
  const point = p.matrixTransform(board.value.getScreenCTM().inverse());
  const cell = {
    x: Math.floor(point.x) + .5,
    y: Math.floor(point.y) + .5
  };
  if (tool.value === 'terrain') {
    perform(() => paintTerrain(draft.value, cell, terrain.value));
  } else if (tool.value !== 'erase') {
    perform(() => addObject(
      draft.value,
      tool.value,
      selectedObjectType.value,
      groupId.value,
      cell,
      remaining.value
    ));
  }
};
</script>

<style scoped>
.editor-page {
  padding: 18px;
  color: #eee;
  background: #202722;
  min-height: 100vh;
}
header, .editor-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
header {
  justify-content: space-between;
}
.editor-board {
  display: block;
  width: min(100%,760px);
  background: #22312a;
  border: 1px solid #888;
  cursor: crosshair;
}
.editor-message {
  min-height: 1.5em;
  color: #f0cb84;
}
.editor-list {
  max-height: 180px;
  overflow: auto;
}
input, select, button {
  padding: 5px;
}
input[type=number] {
  width: 75px;
}
</style>
