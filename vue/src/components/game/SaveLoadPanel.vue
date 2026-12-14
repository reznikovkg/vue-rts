<template>
  <details class="save-panel" @toggle="refresh">
    <summary>Сохранения игры</summary>
    <div v-for="row in slots" :key="row.slot" class="save-row">
      <small>Слот {{ row.slot }}: {{ row.label }}</small>
      <button @click="save(row)">Сохранить</button>
      <button :disabled="!row.occupied" @click="load(row)">Загрузить</button>
      <button :disabled="!row.occupied" @click="erase(row)">Удалить</button>
    </div>
    <small role="status">{{ message }}</small>
  </details>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useStore } from 'vuex';
import { listSaves, saveGame, loadGame, removeGame } from '@/game/game-saves';

const store = useStore();
const slots = ref([]);
const message = ref('');

const refresh = () => {
  try {
    slots.value = listSaves(window.localStorage);
  } catch (error) {
    message.value = error.message;
  }
};

const run = fn => {
  try {
    fn();
    message.value = 'Готово';
    refresh();
  } catch (error) {
    message.value = error.message;
  }
};
onMounted(refresh);

const save = row => {
  if (!row.occupied || window.confirm('Перезаписать слот?')) {
    run(() => saveGame(window.localStorage, row.slot, store.state.game));
  }
};

const load = row => {
  if (window.confirm('Загрузить сохраненную игру? Текущая партия будет заменена.')) {
    run(() => store.commit('game/RESTORE_GAME', loadGame(window.localStorage, row.slot)));
  }
};

const erase = row => {
  if (window.confirm('Удалить сохранение?')) {
    run(() => removeGame(window.localStorage, row.slot));
  }
};
</script>

<style scoped>
.save-panel {
  margin: 6px 0;
  max-height: 190px;
  overflow: auto;
}
.save-row {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin: 5px 0;
}
.save-row small {
  width: 100%;
}
button {
  cursor: pointer;
  padding: 3px;
}
</style>
