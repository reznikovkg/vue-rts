<template>
  <aside class="save-panel">
    <div class="save-panel-header">
      <strong>Сохранения</strong>
      <button type="button" class="save-close" aria-label="Закрыть" @click="$emit('close')">
        ×
      </button>
    </div>

    <label class="save-name">
      Название
      <input v-model="slotName" type="text" maxlength="24">
    </label>

    <div v-for="slot in slots" :key="slot.number" class="save-slot">
      <span class="save-slot-title">
        {{ slot.number }}. {{ slot.info ? slot.info.name : 'пусто' }}
      </span>
      <span v-if="slot.info" class="save-slot-date">
        {{ formatDate(slot.info.savedAt) }}
      </span>
      <span class="save-slot-actions">
        <button type="button" @click="save(slot.number)">Сохранить</button>
        <button type="button" :disabled="!slot.info" @click="load(slot.number)">
          Загрузить
        </button>
        <button type="button" :disabled="!slot.info" @click="remove(slot.number)">
          ✕
        </button>
      </span>
    </div>

    <small v-if="message">{{ message }}</small>
  </aside>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useStore } from 'vuex'
import {
  SAVE_SLOTS,
  deleteSaveSlot,
  listSaveSlots,
  loadGameFromSlot,
  saveGameToSlot,
} from '@/store/saveGame'

defineEmits(['close'])

const store = useStore()
const slotName = ref('Моя игра')
const saved = ref([])
const message = ref('')

const slots = computed(() =>
  SAVE_SLOTS.map((number) => ({
    number,
    info: saved.value.find(entry => entry.slot === number) || null,
  })),
)

const refresh = () => {
  saved.value = listSaveSlots()
}

onMounted(refresh)

const save = (slot) => {
  saved.value = saveGameToSlot(store, slot, { name: slotName.value })
  message.value = `Игра сохранена в слот ${slot}`
}

const load = (slot) => {
  if (!loadGameFromSlot(store, slot)) {
    message.value = 'Не удалось загрузить слот'
    return
  }
  message.value = `Загружен слот ${slot}`
}

const remove = (slot) => {
  saved.value = deleteSaveSlot(slot)
  message.value = `Слот ${slot} удалён`
}

const formatDate = (timestamp) => {
  if (!timestamp) return ''
  try {
    return new Date(timestamp).toLocaleString('ru-RU')
  } catch (error) {
    return ''
  }
}
</script>

<style scoped lang="scss">
.save-panel {
  display: grid;
  gap: 8px;
  width: min(320px, calc(100vw - 32px));
  max-height: calc(100vh - 140px);
  overflow-y: auto;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 12px;
  background: rgba(8, 15, 11, 0.9);
  color: #eef5ee;
  font: 12px/1.4 Arial, sans-serif;
}

.save-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.save-panel-header strong {
  color: #b7ffc1;
}

.save-panel button {
  padding: 3px 7px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  color: #f5f8f5;
  font: inherit;
  cursor: pointer;
}

.save-panel .save-close {
  width: 26px;
  height: 26px;
  padding: 0;
  font-size: 16px;
  line-height: 1;
}

.save-panel button:hover:not(:disabled) {
  border-color: rgba(143, 255, 161, 0.75);
}

.save-panel button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.save-name {
  display: grid;
  gap: 3px;
  font-size: 11px;
  color: #b7ffc1;
}

.save-name input {
  padding: 5px 7px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  color: #f5f8f5;
  font: inherit;
}

.save-slot {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 2px 6px;
  padding: 5px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.save-slot-title {
  font-weight: 600;
}

.save-slot-date {
  grid-column: 1 / -1;
  color: #a9b6a9;
  font-size: 10px;
}

.save-slot-actions {
  grid-column: 1 / -1;
  display: flex;
  gap: 4px;
}
</style>
