<template>
  <aside class="save-panel">
    <div class="save-panel__header">
      <strong class="save-panel__title">Сохранения</strong>
      <button
        type="button"
        class="save-panel__button save-panel__close"
        aria-label="Закрыть"
        @click="$emit('close')"
      >
        ×
      </button>
    </div>

    <label class="save-panel__name">
      Название
      <input
        v-model="slotName"
        class="save-panel__input"
        type="text"
        maxlength="24"
      >
    </label>

    <div v-for="slot in slots" :key="slot.number" class="save-panel__slot">
      <span class="save-panel__slot-title">
        {{ slot.number }}. {{ slot.info ? slot.info.name : 'пусто' }}
      </span>
      <span v-if="slot.info" class="save-panel__slot-date">
        {{ formatDate(slot.info.savedAt) }}
      </span>
      <span class="save-panel__slot-actions">
        <button type="button" class="save-panel__button" @click="save(slot.number)">
          Сохранить
        </button>
        <button
          type="button"
          class="save-panel__button"
          :disabled="!slot.info"
          @click="load(slot.number)"
        >
          Загрузить
        </button>
        <button
          type="button"
          class="save-panel__button"
          :disabled="!slot.info"
          @click="remove(slot.number)"
        >
          ✕
        </button>
      </span>
    </div>

    <small v-if="message" class="save-panel__message">{{ message }}</small>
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
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.save-panel {
  display: grid;
  gap: 8px;
  width: min(320px, calc(100vw - 32px));
  max-height: calc(100vh - 140px);
  overflow-y: auto;
  padding: 12px;
  @include mixins.panel(rgba(8, 15, 11, 0.9), 12px);
  color: #eef5ee;
  font: 12px/1.4 Arial, sans-serif;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    color: tokens.$color-accent;
  }

  &__button {
    @include mixins.control;
    padding: 3px 7px;
    @include mixins.interactive;

    &:disabled {
      opacity: 0.45;
    }
  }

  &__close {
    width: 26px;
    height: 26px;
    padding: 0;
    font-size: 16px;
    line-height: 1;
  }

  &__name {
    display: grid;
    gap: 3px;
    font-size: 11px;
    color: tokens.$color-accent;
  }

  &__input {
    @include mixins.control;
    padding: 5px 7px;
  }

  &__slot {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 6px;
    padding: 5px 0;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }

  &__slot-title {
    font-weight: 600;
  }

  &__slot-date {
    grid-column: 1 / -1;
    color: #a9b6a9;
    font-size: 10px;
  }

  &__slot-actions {
    grid-column: 1 / -1;
    display: flex;
    gap: 4px;
  }

  &__message {
    color: tokens.$color-muted;
  }
}
</style>
