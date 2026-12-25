<template>
  <g class="map-fog" pointer-events="none">
    <path :d="paths.unknown" fill="#10151b" />
    <path :d="paths.remembered" fill="#10151b" fill-opacity="0.64" />
  </g>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';

const store = useStore();
const paths = computed(() => store.getters['game/getFogPaths']);
</script>
