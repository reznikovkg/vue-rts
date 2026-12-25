<template>
  <div class="app">
    <RouterView />
  </div>
</template>

<script setup>
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.app {
  width: 100%;
  min-height: 100vh;
  background: tokens.$color-page;
  color: tokens.$color-white;

  & > * {
    box-sizing: border-box;
  }
}
</style>
