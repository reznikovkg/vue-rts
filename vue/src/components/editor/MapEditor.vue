<template>
  <div class="map-editor">
    <header class="map-editor__header">
      <h1 class="map-editor__title">Редактор карты</h1>
      <span class="map-editor__size">Карта: {{ size }}×{{ size }}</span>
    </header>

    <div class="map-editor__layout">
      <div class="map-editor__stage">
        <EditorGrid />
      </div>

      <aside class="map-editor__sidebar">
        <section class="map-editor__size-setup">
          <label class="map-editor__size-label">
            Количество секций на сторону:
            <input
              v-model.number="sizeInput"
              class="map-editor__size-input"
              type="number"
              min="2"
              max="12"
            >
          </label>
          <button type="button" class="map-editor__button" @click="applySize">
            Создать карту N×N
          </button>
          <button type="button" class="map-editor__button" @click="clearAll">Очистить</button>
        </section>

        <EditorPalette />

        <EditorActions />

        <EditorVictory />
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useMapEditor } from '@/composables/useMapEditor'
import EditorGrid from './EditorGrid.vue'
import EditorPalette from './EditorPalette.vue'
import EditorActions from './EditorActions.vue'
import EditorVictory from './EditorVictory.vue'

const editor = useMapEditor()

const size = computed(() => editor.state.size)
const sizeInput = ref(size.value)

const applySize = () => editor.initGrid(sizeInput.value)
const clearAll = () => editor.clearAll()
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.map-editor {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  gap: 14px;
  padding: 20px;
  color: #eef5ee;
  overflow: hidden;

  &__header {
    flex: 0 0 auto;
    display: flex;
    align-items: baseline;
    gap: 12px;
    padding-right: 140px;
  }

  &__title {
    margin: 0;
    font-size: 22px;
  }

  &__size {
    font-size: 13px;
    color: tokens.$color-accent;
  }

  &__layout {
    flex: 1;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: minmax(0, 1fr);
    gap: 14px;
    min-height: 0;
    overflow: hidden;
  }

  &__stage {
    min-width: 0;
    min-height: 0;
    display: flex;
    overflow: hidden;
  }

  &__sidebar {
    display: grid;
    gap: 10px;
    align-content: start;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
  }

  &__size-setup {
    @include mixins.panel(rgba(24, 35, 29, 0.85), 10px);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 10px;
  }

  &__size-input {
    @include mixins.control;
    width: 70px;
    margin-left: 6px;
    padding: 4px 6px;
  }

  &__button {
    @include mixins.control;
    @include mixins.interactive;
    padding: 6px 10px;
  }
}
</style>