<template>
  <main class="menu">
    <MenuLandscape />
    <div v-if="!page" class="menu__home">
      <div class="crest">
        <svg width="66" height="58" viewBox="0 0 66 58" fill="none" aria-hidden="true">
          <path d="M33 2L58 10 54 36 33 55 12 36 8 10Z" fill="#132638" stroke="currentColor" stroke-width="2" />
          <path d="M33 7L53 14 49 34 33 49 17 34 13 14Z" stroke="currentColor" opacity=".55" />
          <path d="M19 18L29 24 33 14 37 24 47 18 42 32H24ZM25 35H41L33 41Z" fill="currentColor" />
        </svg>
      </div>
      <h1>Битва <span>кланов</span></h1>
      <nav aria-label="Главное меню">
        <RouterLink v-if="resume" class="choice primary" :to="{ name: $routes.GAME }">
          <HudIcon name="play" />Продолжить<HudIcon name="arrow" />
        </RouterLink>
        <button class="choice" :class="{ primary: !resume }" @click="page = 'setup'">
          <HudIcon name="battle" />Новая игра<HudIcon name="arrow" />
        </button>
        <button class="choice" @click="page = 'load'">
          <HudIcon name="load" />Загрузить игру<HudIcon name="arrow" />
        </button>
        <RouterLink class="choice" :to="{ name: $routes.EDITOR }">
          <HudIcon name="editor" />Редактор карты<HudIcon name="arrow" />
        </RouterLink>
      </nav>
      <div class="links">
        <button @click="page = 'troops'"><HudIcon name="book" />Войска</button>
        <button @click="page = 'help'"><HudIcon name="keys" />Управление</button>
      </div>
    </div>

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
            min="16"
            max="160"
            required
            aria-label="Размер карты"
          />
        </div>
        <small v-if="!validMapSize(mapSize)" role="alert">Введите целое число от 16 до 160.</small>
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
import MenuLandscape from '@/components/game/MenuLandscape.vue';
import VictorySettings from '@/components/game/VictorySettings.vue';
import SaveLoadPanel from '@/components/game/SaveLoadPanel.vue';
import UnitIcon from '@/components/game/UnitIcon.vue';
import { BUILDING_TYPES, UNIT_TYPES, recruitableTypes } from '@/game/entities';
import { DEFAULT_VICTORY } from '@/game/result';
import { validMapSize } from '@/game/map';
import { PHASES } from '@/store/game';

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
const initialBounds = store.state.game.map.bounds;
const initialSize = initialBounds.maxX - initialBounds.minX;
const mapSize = ref(initialSize);
const victory = ref({ ...DEFAULT_VICTORY });
const resume = computed(() => store.state.hasGame && store.state.game.phase !== PHASES.FINISHED);
const openGame = () => router.push({ name: 'GAME' });
const create = async () => {
  if (!validMapSize(mapSize.value)) {
    return;
  }
  if (resume.value && !window.confirm('Заменить текущую партию? Несохраненный прогресс будет потерян.')) {
    return;
  }

  if (store.state.hasGame || mapSize.value !== initialSize) {
    await store.dispatch('game/resizeMap', mapSize.value);
  }
  store.commit('game/SET_VICTORY', victory.value);
  openGame();
};

const onKey = event => {
  if (event.code === 'Escape') {
    page.value = '';
  }
};
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

const groups = computed(() => store.state.game.groups);
const clanId = ref(store.state.game.buildGroupId);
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
  background: #071322;
  color: #f5f0e2;
  color-scheme: dark;
}
.menu__home, .sheet {
  position: relative;
  width: min(390px, 90%);
  margin: auto auto auto clamp(36px, 13vw, 320px);
}
.crest, .links, .links button, .back {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.crest, .back, dt { color: #e6be7c; }
.crest::before, .crest::after {
  content: '';
  width: 27%;
  height: 1px;
  background: linear-gradient(90deg, transparent, #e6be7c);
}
.crest::after { transform: rotate(180deg); }
h1 {
  margin: 20px 0 clamp(28px, 5vh, 60px);
  text-align: center;
  text-shadow: 0 4px 18px #041220;
  font: bold clamp(33px, 6vw, 52px)/1.07 Georgia, serif;
  letter-spacing: .3em;
  padding-left: .3em;
  text-transform: uppercase;
}
h1 span {
  display: block;
  margin-left: -.2em;
  font-size: 1.42em;
  letter-spacing: .025em;
  color: #f1cf94;
}
nav { display: grid; gap: 12px; }
button, select, input {
  font: inherit;
  color: inherit;
  border: none;
  background: transparent;
  cursor: pointer;
}
.choice {
  display: grid;
  grid-template-columns: 24px 1fr 20px;
  align-items: center;
  gap: 17px;
  width: 100%;
  padding: 0 21px;
  min-height: 57px;
  color: inherit;
  text-align: left;
  border: 1px solid #405465;
  background: linear-gradient(105deg, #1d3448f5, #122537f2);
  border-radius: 6px;
  font-size: 18px;
  font-weight: 600;
  box-shadow: inset 0 1px 0 #ffffff0f, 0 6px 15px #0512204d;
  transition: border-color .15s, filter .15s;
}
.choice svg:first-child { color: #e5bf7d; }
.choice svg:last-child { opacity: .63; width: 18px; }
.choice.primary {
  color: #211a12;
  border-color: #ffe4a3;
  background: linear-gradient(#f6d697,#d7a45c);
  box-shadow: inset 0 0 0 3px #ab71313b, 0 6px 19px #030d1877;
}
.choice.primary svg { color: inherit; }
.choice:disabled { opacity: .55; cursor: default; }
.choice:hover:not(:disabled) { filter: brightness(1.13); border-color: #f7d597; }
.links { margin-top: 21px; gap: 24px; }
.links button { gap: 8px; color: #c3d2db; font-size: 15px; padding: 7px 0; }
.links button:hover, .back:hover { color: #ffdf9a; }
.sheet {
  width: min(468px, 92%);
  padding: clamp(18px, 3vw, 34px);
  background: #091928f5;
  border: 1px solid #516273;
  border-radius: 12px;
  box-shadow: 0 18px 70px #03071188;
}
.sheet--wide { width: min(730px, 92%); margin-inline: auto; }
h2 { font: 34px Georgia, serif; margin: 16px 0 22px; }
.back { padding: 0; font-size: 15px; }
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
  .menu__home, .sheet { margin-inline: auto; }
  .menu::after { content: ''; position: fixed; inset: 0; background: #030f1c77; }
  .menu__home, .sheet { z-index: 1; }
  .roster { grid-template-columns: 1fr 1fr; }
  .sizes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-height: 670px) {
  .menu { padding: 16px 0; }
  h1 { font-size: 34px; margin: 12px 0 23px; }
  .choice { min-height: 46px; }
  .links { margin-top: 12px; }
  .crest svg { height: 39px; }
}
</style>
