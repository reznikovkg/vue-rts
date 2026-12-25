<template>
  <div class="building-health">
    <span class="building-health__fill" :style="{ width: `${healthPercent}%` }" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  health: number
  maxHealth: number
}

const props = defineProps<Props>()

const healthPercent = computed(() =>
  Math.max(0, Math.min(100, (props.health / props.maxHealth) * 100)),
)
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.building-health {
  position: absolute;
  @include mixins.center-x;
  top: 148px;
  width: 80px;
  height: 6px;
  background: tokens.$color-health-bg;
  z-index: 6;

  &__fill {
    display: block;
    height: 100%;
    background: tokens.$color-health;
  }
}
</style>
