<template>
  <div class="game-page">
    <GameField />
    <SessionStats />
  </div>
</template>

<script setup lang="ts">
import GameField from '@/components/game/GameField.vue'
import SessionStats from '@/components/game/SessionStats.vue'
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.game-page {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: tokens.$color-page;

  &:fullscreen {
    width: 100vw;
    height: 100vh;
  }
}
</style>
