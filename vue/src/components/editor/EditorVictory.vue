<template>
  <section class="editor-victory">
    <strong class="editor-victory__title">Режим победы</strong>
    <select v-model="state.victory.mode" class="editor-victory__select">
      <option
        v-for="mode in modes"
        :key="mode.value"
        :value="mode.value"
      >{{ mode.name }}</option>
    </select>

    <label v-if="isEconomy" class="editor-victory__label">
      Цель по золоту
      <input
        v-model.number="state.victory.goldTarget"
        class="editor-victory__input"
        type="number"
        min="10"
        step="10"
      >
    </label>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useMapEditor } from '@/composables/useMapEditor'
import { VICTORY_MODES } from '@/store/game/victory'

const { state } = useMapEditor()

const modes = Object.values(VICTORY_MODES)

const isEconomy = computed(() => state.victory.mode === 'economy_gold')
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.editor-victory {
  @include mixins.panel(rgba(24, 35, 29, 0.85), 10px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 10px;

  &__title {
    color: tokens.$color-accent;
  }

  &__label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
  }

  &__select,
  &__input {
    @include mixins.control;
    padding: 5px 7px;
  }

  &__select option {
    color: #000;
    background: tokens.$color-white;
  }

  &__input {
    width: 90px;
  }
}
</style>