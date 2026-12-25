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

defineProps({ loadOnly: Boolean });
const emit = defineEmits(['loaded']);
const store = useStore();
const slots = ref([]);
const message = ref('');

const refresh = async () => {
  try {
    slots.value = await store.dispatch('game/listSaves');
  } catch (error) {
    message.value = error.message;
  }
};

onMounted(refresh);

const run = async (action, slot) => {
  try {
    await store.dispatch(action, slot);
    message.value = 'Готово';
    await refresh();
    return true;
  } catch (error) {
    message.value = error.message;
    return false;
  }
};

const save = async row => {
  if (!row.occupied || window.confirm('Перезаписать слот?')) {
    await run('game/saveGame', row.slot);
  }
};

const load = async row => {
  const warning = 'Загрузить сохраненную игру? Текущая партия будет заменена.';
  if (store.getters.hasGame && !window.confirm(warning)) {
    return;
  }
  if (await run('game/loadGame', row.slot)) {
    emit('loaded');
  }
};

const erase = async row => {
  if (window.confirm('Удалить сохранение?')) {
    await run('game/removeGame', row.slot);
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
