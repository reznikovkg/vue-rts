<template>
  <main class="menu">
    <nav v-if="!page" class="menu__home" aria-label="Главное меню">
      <RouterLink v-if="resume" class="choice primary" :to="{ name: $routes.GAME }">
        Продолжить
      </RouterLink>
      <button class="choice" :class="{ primary: !resume }" @click="page = 'setup'">
        Новая игра
      </button>
      <button class="choice" @click="page = 'load'">Загрузить игру</button>
      <RouterLink class="choice" :to="{ name: $routes.EDITOR }">Редактор карты</RouterLink>
      <button class="choice" @click="page = 'troops'">Войска</button>
      <button class="choice" @click="page = 'help'">Управление</button>
    </nav>

    <section v-else class="sheet" :class="{ 'sheet--wide': page === 'troops' }">
      <button class="back" @click="page = ''"><HudIcon name="back" />В меню</button>
      <h2>{{ titles[page] }}</h2>
      <form v-if="page === 'setup'" @submit.prevent="create">
        <label for="size">Сторона карты в клетках</label>
        <div class="sizes">
          <button
            v-for="size in [40, 80, 120]"
            :key="size"
            type="button"
            :aria-pressed="mapSize === size"
            @click="mapSize = size"
          >{{ size }} × {{ size }}</button>
          <input
            id="size"
            v-model.number="mapSize"
            type="number"
            :min="MIN_MAP_SIZE"
            :max="MAX_MAP_SIZE"
            required
            aria-label="Размер карты"
          />
        </div>
        <small v-if="!validMapSize(mapSize)" role="alert">
          Введите целое число от {{ MIN_MAP_SIZE }} до {{ MAX_MAP_SIZE }}.
        </small>
        <VictorySettings :value="victory" @change="victory = $event" />
        <button type="submit" class="choice primary" :disabled="!validMapSize(mapSize)">
          <HudIcon name="editor" />Создать карту<HudIcon name="arrow" />
        </button>
        <p>Перед боем можно добавить кланы, построить здания и отдать приказы.</p>
      </form>
      <SaveLoadPanel v-else-if="page === 'load'" load-only @loaded="openGame" />
      <template v-else-if="page === 'troops'">
        <select v-model="clanId" aria-label="Клан для просмотра">
          <option v-for="group in groups" :key="group.id" :value="group.id">
            {{ group.name }}
          </option>
        </select>
        <div class="roster" :style="{ color: clan.color }">
          <figure v-for="(unit, type) in UNIT_TYPES" :key="type">
            <UnitIcon :type="type" width="82" height="82" />
            <figcaption>{{ unit.name }}</figcaption>
            <small>{{ origins[type] }}</small>
          </figure>
        </div>
      </template>
      <dl v-else>
        <div v-for="(label, key) in controls" :key="key">
          <dt>{{ key }}</dt>
          <dd>{{ label }}</dd>
        </div>
      </dl>
    </section>
  </main>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import HudIcon from '@/components/game/HudIcon.vue';
import VictorySettings from '@/components/game/VictorySettings.vue';
import SaveLoadPanel from '@/components/game/SaveLoadPanel.vue';
import UnitIcon from '@/components/game/UnitIcon.vue';
import { BUILDING_TYPES, UNIT_TYPES, recruitableTypes } from '@/game/entities';
import { DEFAULT_VICTORY } from '@/game/result';
import { MAX_MAP_SIZE, MIN_MAP_SIZE, validMapSize } from '@/game/map';

const titles = {
  setup: 'Новая игра',
  load: 'Загрузить игру',
  troops: 'Войска клана',
  help: 'Управление'
};

const controls = {
  'ЛКМ': 'Выбрать объект или выделить отряд рамкой',
  'ПКМ': 'Идти, атаковать, добывать или доставить груз',
  'Shift + клик': 'Добавить к выбору или в очередь приказов',
  'WASD / стрелки': 'Двигать камеру',
  'Колесо': 'Изменить масштаб у курсора',
  'F': 'Вернуться к базе',
  'B': 'Открыть строительство',
  'Esc': 'Отменить стройку, закрыть панель или снять выбор',
  'Пробел': 'Начать бой или поставить на паузу'
};

const store = useStore();
const router = useRouter();
const page = ref('');
const initialSize = store.getters['game/getMapSize'];
const mapSize = ref(initialSize);
const victory = ref({ ...DEFAULT_VICTORY });
const resume = computed(() => store.getters.hasGame && !store.getters['game/isFinished']);
const openGame = () => router.push({ name: 'GAME' });
const create = async () => {
  if (!validMapSize(mapSize.value)) {
    return;
  }
  if (resume.value && !window.confirm('Заменить текущую партию? Несохраненный прогресс будет потерян.')) {
    return;
  }

  if (store.getters.hasGame || mapSize.value !== initialSize) {
    await store.dispatch('game/resizeMap', mapSize.value);
  }
  await store.dispatch('game/setVictory', victory.value);
  await openGame();
};

const onKey = event => {
  if (event.code === 'Escape') {
    page.value = '';
  }
};
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

const groups = computed(() => store.getters['game/getGroups']);
const clanId = ref(store.getters['game/getActiveGroupId']);
const clan = computed(() => groups.value.find(group => group.id === clanId.value) ?? groups.value[0]);
const origins = {};
for (const building of Object.values(BUILDING_TYPES)) {
  for (const type of recruitableTypes(building)) {
    origins[type] = building.name;
  }
}
</script>

<style scoped>
.menu {
  position: fixed;
  inset: 0;
  display: flex;
  padding: 32px 0;
  overflow: auto;
  background: #000;
  color: #f5f0e2;
  color-scheme: dark;
}
.menu__home {
  display: grid;
  gap: 12px;
  width: min(320px, 90%);
  margin: auto;
}

button, select, input {
  font: inherit;
  color: inherit;
  border: none;
  background: transparent;
  cursor: pointer;
}
.choice {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  min-height: 52px;
  padding: 8px 16px;
  border: 1px solid #444;
  border-radius: 6px;
  background: #191919;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  transition: background-color .15s, border-color .15s;
}

.choice:hover:not(:disabled) {
  background: #303030;
  border-color: #bbb;
}

.choice.primary {
  background: #edc781;
  border-color: #edc781;
  color: #17120a;
}

.choice.primary:hover:not(:disabled) {
  background: #ffda95;
  border-color: #ffda95;
}

.choice:disabled { opacity: .55; cursor: default; }
.back, dt { color: #e6be7c; }
.back:hover { color: #ffdf9a; }

.sheet {
  margin: auto;
  width: min(468px, 92%);
  padding: clamp(18px, 3vw, 34px);
  background: #091928f5;
  border: 1px solid #516273;
  border-radius: 12px;
  box-shadow: 0 18px 70px #03071188;
}
.sheet--wide { width: min(730px, 92%); }
h2 { font: 34px Georgia, serif; margin: 16px 0 22px; }
.back { display: flex; align-items: center; gap: 12px; padding: 0; font-size: 15px; }
.sizes {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  margin: 6px 0 16px;
}
.sizes button, input, select {
  border-radius: 5px;
  background: #172d40;
  border: 1px solid #415667;
  padding: 9px 4px;
  font-size: 14px;
}
.sizes button[aria-pressed="true"], .sizes button:hover { border-color: #edc781; color: #edc781; }
input { text-align: center; cursor: text; }
form .choice { margin-top: 24px; }
p, small { color: #adbecc; font-size: 14px; }
p { margin-top: 12px; line-height: 1.45; }
.roster {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-top: 16px;
  text-align: center;
}
figure { padding: 10px 0; background: #172c3c; border-radius: 6px; }
figcaption { color: #f5f0e2; }
dl div {
  padding: 9px 0;
  display: grid;
  grid-template-columns: 36% 1fr;
  gap: 8px;
  border-top: 1px solid #273c49;
  font-size: 14px;
}
@media (max-width: 860px) {
  .roster { grid-template-columns: 1fr 1fr; }
  .sizes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-height: 670px) {
  .menu { padding: 16px 0; }
  .choice { min-height: 46px; }
}
</style>
