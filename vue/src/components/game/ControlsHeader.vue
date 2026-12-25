<template>
  <div class="controls-section__row controls-header">
    <strong class="controls-header__title">RTS · {{ activeNationName }}</strong>
    <button type="button" class="controls-header__button" @click="$emit('togglePause')">
      {{ isPaused ? 'Продолжить' : 'Пауза' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { nationName } from '@/store/game/nations'

interface Props {
  activeGroup: number
  isPaused: boolean
}

const props = defineProps<Props>()
const activeNationName = computed(() => nationName(props.activeGroup))

defineEmits<{
  togglePause: []
}>()
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.controls-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;

  &__title {
    color: tokens.$color-accent;
    letter-spacing: 0.02em;
  }

  &__button {
    @include mixins.control;
    @include mixins.interactive;
  }
}
</style>
