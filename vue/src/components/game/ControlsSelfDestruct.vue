<template>
  <div v-if="selectedUnitIds.length && !selectedBuilding" class="controls-section controls-self-destruct">
    <strong class="controls-self-destruct__title">Действия</strong>
    <button type="button" class="controls-self-destruct__button" @click="selfDestruct">
      Самоуничтожение
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'

const store = useStore()
const selectedUnitIds = computed(() => store.state.game.selectedUnitIds as number[])
const selectedBuilding = computed(() => store.getters['game/selectedBuilding'])

const selfDestruct = () => {
  store.commit('events/enqueue', {
    type: 'selfDestruct',
    unitIds: selectedUnitIds.value,
  })
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/mixins' as mixins;

.controls-self-destruct {
  &__button {
    @include mixins.control;
    @include mixins.interactive;
  }
}
</style>
