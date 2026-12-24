<template>
  <svg :viewBox="viewBox" aria-hidden="true">
    <UnitFigure :type="type" />
  </svg>
</template>

<script setup>
import { computed } from 'vue';
import UnitFigure from './UnitFigure.vue';

const props = defineProps({ type: { type: String, required: true } });

const topByType = { boat: -24, largeShip: -31, ship: -37 };
const viewBox = computed(() => `-24 ${topByType[props.type] ?? -43} 48 48`);
</script>
