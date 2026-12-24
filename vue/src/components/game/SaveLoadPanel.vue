<template>
  <div class="save-panel">
    <div v-for="row in slots" :key="row.slot" class="save-row">
      <div>Слот {{ row.slot }} <small>{{ row.label }}</small></div>
      <button v-if="!loadOnly" @click="save(row)">Сохранить</button>
      <button :disabled="!row.occupied" @click="load(row)">Загрузить</button>
      <button v-if="!loadOnly && row.occupied" @click="erase(row)">Удалить</button>
    </div>
    <p v-if="message" role="status">{{ message }}</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useStore } from 'vuex';
import { listSaves, saveGame, loadGame, removeGame } from '@/game/game-saves';

defineProps({ loadOnly: Boolean });
const emit = defineEmits(['loaded']);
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
  if (!store.state.hasGame || window.confirm('Загрузить сохраненную игру? Текущая партия будет заменена.')) {
    run(() => {
      store.commit('game/RESTORE_GAME', loadGame(window.localStorage, row.slot));
      emit('loaded');
    });
  }
};

const erase = row => {
  if (window.confirm('Удалить сохранение?')) {
    run(() => removeGame(window.localStorage, row.slot));
  }
};
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
.save-row {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  padding: 12px 0;
  border-top: 1px solid ui.$border;
}
.save-row div {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
small { color: ui.$muted; }
button { @include ui.button; }
p { color: ui.$accent; }
</style>
