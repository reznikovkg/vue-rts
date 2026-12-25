<template>
  <div class="editor-page">
    <MapEditor />
    <RouterLink class="editor-page__back" to="/">На главную</RouterLink>
  </div>
</template>

<script setup>
import MapEditor from '@/components/editor/MapEditor.vue'
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.editor-page {
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  background: tokens.$color-page;
  overflow: hidden;

  &__back {
    position: fixed;
    right: 20px;
    top: 20px;
    z-index: 10;
    padding: 8px 12px;
    @include mixins.panel(rgba(24, 35, 29, 0.9), 8px);
    color: tokens.$color-accent;
    text-decoration: none;
    font: 13px Arial, sans-serif;
  }
}
</style>