<template>
  <section class="diplomacy-panel">
    <h3>Дипломатия</h3>
    <div class="diplomacy-panel__rows">
      <div v-for="group in relationRows" :key="group.id" class="diplomacy-panel__row">
        <span>{{ group.name }} · {{ group.statusLabel }}</span>
        <button
          type="button"
          :disabled="finished"
          @click="change(group.id, group.nextRelation)"
        >{{ group.actionLabel }}</button>
      </div>
    </div>
    <small>{{ message }}</small>
    <div>Открыто клеток: {{ exploredCount }} · Сейчас видно: {{ visibleCount }}</div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import { relationOf, RELATIONS } from '@/game/relations';

const store = useStore();
const groups = computed(() => store.getters['game/getGroups']);
const message = computed(() => store.getters['game/getDiplomacyMessage']);
const relations = computed(() => store.getters['game/getRelations']);
const current = computed(() => store.getters['game/getActiveGroupId']);
const visibility = computed(() => store.getters['game/getVisibility']);
const exploredCount = computed(() => Object.keys(visibility.value?.explored ?? {}).length);
const visibleCount = computed(() => Object.keys(visibility.value?.visible ?? {}).length);
const finished = computed(() => store.getters['game/isFinished']);
const relationRows = computed(() => groups.value
  .filter(group => group.id !== current.value)
  .map(group => {
    const allied = relationOf(relations.value, current.value, group.id) === RELATIONS.ALLY;
    return {
      id: group.id,
      name: group.name,
      statusLabel: allied ? 'союзник' : 'соперник',
      actionLabel: allied ? 'Объявить войну' : 'Предложить союз',
      nextRelation: allied ? RELATIONS.ENEMY : RELATIONS.ALLY
    };
  })
);
const change = async (recipient, relation) => {
  await store.dispatch('game/changeRelation', { recipient, relation });
};
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
.diplomacy-panel { margin-top: 10px; font-size: 13px; color: ui.$muted; }
h3 { @include ui.title; }
.diplomacy-panel__row {
  display: grid;
  gap: 6px;
  margin: 10px 0;
  color: ui.$text;
}
button { @include ui.button; }
small { display: block; font-size: inherit; margin-bottom: 5px; color: ui.$accent; }
</style>
