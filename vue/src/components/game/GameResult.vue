<template>
  <div class="game-result" @mousedown.stop @contextmenu.stop.prevent>
    <strong class="game-result__title">
      {{ result.winner ? `Победила нация «${nationName(result.winner)}»` : 'Ничья' }}
    </strong>
    <button type="button" class="game-result__button" @click="$emit('restart', scenario)">
      Начать заново
    </button>
  </div>
</template>

<script setup lang="ts">
import { nationName } from '@/store/game/nations'

interface Props {
  result: { winner: number | null }
  scenario: string
}

defineProps<Props>()

defineEmits<{
  restart: [scenario: string]
}>()
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.game-result {
  @include mixins.absolute-fill;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 16px;
  background: rgba(0, 0, 0, 0.65);
  color: tokens.$color-white;
  font-size: 24px;
  z-index: 3000;

  &__button {
    @include mixins.control;
    @include mixins.interactive;
    padding: 8px 14px;
    font-size: 14px;
  }
}
</style>
