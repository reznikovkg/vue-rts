<template>
  <main class="editor-page">
    <header>
      <h1>Редактор карты</h1>
      <RouterLink :to="{ name: $routes.INDEX }">Выход</RouterLink>
    </header>
    <aside>
      <div class="editor-tools">
        <label>Сторона карты <input v-model.number="size" type="number" min="16" max="160" /></label>
        <button :disabled="!validMapSize(size)" @click="reset">Создать чистую карту</button>
        <label>Инструмент <select v-model="tool">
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
        <UnitIcon
          v-if="tool === 'unit'"
          :type="unitType"
          :color="draft.groups.find(group => group.id === groupId)?.color"
          width="38"
          height="38"
        />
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
        <span>{{ draft.size }} × {{ draft.size }} · Объектов {{ draft.objects.length }}</span>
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
            v-for="(label, key) in RESOURCE_TYPES"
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
        <button class="primary" @click="play">Запустить сценарий</button>
      </div>
    </aside>
    <section class="editor-map">
      <p>{{ editorHint }}</p>
      <p role="status" class="editor-message">{{ message }}</p>
      <EditorBoard
        :draft="draft"
        :erasing="tool === 'erase'"
        @erase="erase"
        @place="applyTool"
      />
    </section>
    <section>
      <h2>Объекты на карте</h2>
      <p v-if="!draft.objects.length">Выберите инструмент и нажмите на клетку карты.</p>
      <div class="editor-list">
        <div
          v-for="(object, index) in draft.objects"
          :key="index"
        >
          {{ objectLabel(object) }} <button @click="erase(index)">Удалить</button>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import EditorBoard from '@/components/game/EditorBoard.vue';
import UnitIcon from '@/components/game/UnitIcon.vue';
import VictorySettings from '@/components/game/VictorySettings.vue';
import {
  saveScenario,
  readScenarios,
  deleteScenario,
  validateScenario,
} from '@/game/scenario-library';
import { useStore } from 'vuex';
import { BUILDING_TYPES, UNIT_TYPES, RESOURCE_NODES } from '@/game/entities';
import { validMapSize } from '@/game/map';
import { RESOURCE_TYPES } from '@/game/economy';
import {
  newDraft,
  objectLabel,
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
const resourceType = ref('wood');
const remaining = ref(40);
const terrain = ref('water');
const unitType = ref('slow');
const buildingType = ref('house');
const groupId = ref('group1');
const message = ref('');
const router = useRouter();
const scenarioName = ref('');
const selectedScenario = ref('');
const saved = ref([]);

const runAction = action => {
  try {
    action();
    message.value = 'Готово';
  } catch (error) {
    message.value = error.message;
  }
};

const changeDraft = transform => runAction(() => update(transform()));

onMounted(() => runAction(() => {
  saved.value = readScenarios(window.localStorage);
}));
const save = () => runAction(() => {
  saved.value = saveScenario(window.localStorage, scenarioName.value, draft.value);
  selectedScenario.value = scenarioName.value.trim();
});

const load = () => runAction(() => {
  const row = saved.value.find(r => r.name === selectedScenario.value);
  const next = validateScenario(row.scenario);
  update(next);
  size.value = next.size;
  groupId.value = next.groups[0].id;
  scenarioName.value = row.name;
});

const removeSaved = () => {
  if (window.confirm('Удалить сценарий?')) {
    runAction(() => {
      saved.value = deleteScenario(window.localStorage, selectedScenario.value);
      selectedScenario.value = '';
    });
  }
};

const play = () => {
  if (store.state.hasGame && !window.confirm('Заменить текущую партию сценарием из редактора?')) {
    return;
  }
  runAction(() => {
    if (!draft.value.objects.some(object => object.kind !== 'resource')) {
      throw new Error('Добавьте персонажей или здания');
    }
    store.commit('game/LOAD_SCENARIO', draft.value);
    router.push({ name: 'GAME' });
  });
};

const editorHint = 'ЛКМ по клетке — применить инструмент. ' +
  'При удалении нажмите на объект. Колесом браузера можно прокручивать страницу.';
const setNation = (group, name, resources) =>
  changeDraft(() => updateNation(draft.value, group.id, name, resources));
const createNation = () => changeDraft(() => addNation(draft.value));
const renameNation = (group, event) => setNation(group, event.target.value, group.resources);
const changeNationResource = (group, key, event) => {
  const resources = { ...group.resources, [key]: Number(event.target.value) };
  setNation(group, group.name, resources);
};

const setVictory = victory => update({ ...draft.value, victory });
const setAutoAttack = event => update({ ...draft.value, autoAttack: event.target.checked });

const dropNation = id => {
  if (window.confirm('Удалить нацию и все ее объекты?')) {
    changeDraft(() => removeNation(draft.value, id));
    groupId.value = draft.value.groups[0].id;
  }
};

const terrainLabels = {
  land: 'Суша',
  water: 'Вода',
  forest: 'Лес',
  mountain: 'Горы'
};

const selectedObjectType = computed(() => {
  if (tool.value === 'resource') {
    return resourceType.value;
  }
  if (tool.value === 'unit') {
    return unitType.value;
  }
  return buildingType.value;
});

const reset = () => {
  if (window.confirm('Очистить редактор?')) {
    changeDraft(() => newDraft(size.value));
    groupId.value = draft.value.groups[0].id;
  }
};

const erase = index => changeDraft(() => removeObject(draft.value, index));

const applyTool = cell => {
  if (tool.value === 'terrain') {
    changeDraft(() => paintTerrain(draft.value, cell, terrain.value));
  } else if (tool.value !== 'erase') {
    changeDraft(() => addObject(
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

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
.editor-page {
  display: grid;
  grid-template-columns: minmax(340px, 430px) minmax(0, 1fr);
  gap: 18px;
  max-width: 1540px;
  margin: 0 auto;
  padding: clamp(12px, 2vw, 32px);
  color: ui.$text;
}
header, .editor-tools, .editor-list div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
header {
  grid-column: 1 / -1;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid ui.$border;
}
h1, h2 { @include ui.title; }
h1 { font-size: clamp(22px, 3vw, 31px); }
aside {
  @include ui.panel;
  display: grid;
  align-content: start;
  gap: 16px;
  padding: 18px;
}
summary { cursor: pointer; color: ui.$silver; }
details[open] > * { margin-bottom: 10px; }
.editor-tools + details, .editor-list div, aside .editor-tools:last-child {
  padding-top: 12px;
  border-top: 1px solid ui.$border;
}
.editor-list div { justify-content: space-between; padding-block: 7px; }
.editor-list { max-height: 220px; overflow: auto; }
.editor-map {
  position: sticky;
  top: 12px;
  align-self: start;
  color: ui.$muted;
  font-size: 14px;
}
.editor-message { min-height: 1.65em; color: ui.$silver; }
input, select, button, header a {
  @include ui.button;
  max-width: 100%;
}
input, select { background: #102130; }
input { cursor: text; }
input[type=number] { width: 80px; }
input[type=checkbox] { cursor: pointer; accent-color: ui.$accent; }
.primary {
  background: #edc77f;
  border-color: #ffdfa8;
  font-weight: 600;
  color: #141d29;
}
.primary:hover:not(:disabled) { background: #ffdaa0; }
@media (max-width: 845px) {
  .editor-page { grid-template-columns: minmax(0, 1fr); }
  .editor-map { position: static; }
}
</style>
