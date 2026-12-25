<template>
  <div class="index-page">
    <h1 class="index-page__title">RTS Prototype</h1>

    <nav class="index-page__nav">
      <div class="index-page__item">
        <RouterLink class="index-page__link" to="/game">
          To Game
        </RouterLink>
      </div>

      <div class="index-page__item">
        <RouterLink class="index-page__link" to="/editor">
          Редактор карты
        </RouterLink>
      </div>

      <div class="index-page__item">
        <RouterLink class="index-page__link" to="/example">
          To Example
        </RouterLink>
      </div>
    </nav>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;

.index-page {
  width: 100%;
  min-height: 100vh;
  box-sizing: border-box;
  padding: 40px;
  background: tokens.$color-page;
  color: tokens.$color-white;

  &__title {
    margin: 0 0 20px;
    color: tokens.$color-accent;
  }

  &__nav {
    display: grid;
    gap: 12px;
    justify-items: start;
  }

  &__link {
    color: tokens.$color-accent;
    text-decoration: none;
    transition: color 120ms ease;

    &:hover {
      color: tokens.$color-white;
    }
  }
}
</style>
