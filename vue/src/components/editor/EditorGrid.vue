<template>
  <div class="editor-grid">
    <div class="editor-grid__canvas" :style="gridStyle">
      <button
        v-for="cell in cells"
        :key="cell.key"
        type="button"
        class="editor-grid__cell"
        :class="cellClass(cell)"
        :title="cellTitle(cell)"
        @click="handleCell(cell)"
        @contextmenu.prevent="removeCell(cell)"
      >
        <span v-if="cell.entity" class="editor-grid__icon">{{ cell.entity.icon }}</span>
        <span class="editor-grid__coord">{{ cell.col }},{{ cell.row }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useMapEditor } from '@/composables/useMapEditor'

const { state, cells, paintAt, removeAt } = useMapEditor()

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))`
}))

const cellClass = (cell) => [
  `editor-grid__cell--${cell.terrain}`,
  cell.entity && `editor-grid__cell--${cell.entity.kind}`,
  cell.entity && `editor-grid__cell--group-${cell.entity.groupId}`
]

const cellTitle = (cell) =>
  `${cell.col},${cell.row}${cell.entity ? ` · ${cell.entity.label}` : ''}`

const handleCell = (cell) => paintAt(cell.col, cell.row)
const removeCell = (cell) => removeAt(cell.col, cell.row)
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.editor-grid {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: auto;
  padding: 6px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.28);
  container-type: size;

  &__canvas {
    display: grid;
    gap: 3px;
    width: min(100cqw, 100cqh);
    aspect-ratio: 1;
  }

  &__cell {
    position: relative;
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    min-width: 0;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 4px;
    cursor: pointer;
    font: inherit;
    color: tokens.$color-light;
    transition: transform 80ms ease, border-color 80ms ease;

    &:hover {
      transform: scale(1.04);
      border-color: rgba(143, 255, 161, 0.8);
    }

    &--land {
      background: tokens.$color-grass;
    }

    &--water {
      background: #327ba0;
    }

    &--unit {
      background: #2f4a35;
    }

    &--building {
      background: #4b3a2a;
    }

    &--resource {
      background: #3d4a2a;
    }

    &--group-1 {
      box-shadow: inset 0 0 0 2px tokens.$color-group-1;
    }

    &--group-2 {
      box-shadow: inset 0 0 0 2px tokens.$color-group-2;
    }

    &--group-3 {
      box-shadow: inset 0 0 0 2px tokens.$color-group-3;
    }

    &--group-0 {
      box-shadow: inset 0 0 0 2px #e0b64a;
    }
  }

  &__icon {
    font-size: clamp(14px, 2.4vw, 24px);
    line-height: 1;
  }

  &__coord {
    position: absolute;
    right: 2px;
    bottom: 1px;
    font-size: 8px;
    opacity: 0.55;
  }
}
</style>