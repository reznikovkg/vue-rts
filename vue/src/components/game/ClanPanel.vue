<template>
  <div class="clans">
    <div v-for="group in rows" :key="group.id" class="clan">
      <span :style="{ borderColor: group.color }">{{ group.name }}</span>
      <small>{{ group.count }}</small>
    </div>
    <button :disabled="finished" @click="addGroup">+ Добавить клан</button>
    <p v-if="message" role="status">{{ message }}</p>
    <DiplomacyPanel />
    <template v-if="reports.length">
      <h3>Последние сведения</h3>
      <p>Замеченные здания за пределами обзора. Они могли быть разрушены.</p>
      <button
        v-for="building in reports"
        :key="building.id"
        class="report"
        @click="store.dispatch('game/centerCamera', building)"
      >{{ typeOf(building).name }} · {{ Math.floor(building.x) }}, {{ Math.floor(building.y) }}</button>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';
import { PHASES } from '@/store/game';
import { isUnit, isBuilding, typeOf } from '@/game/entities';
import DiplomacyPanel from './DiplomacyPanel.vue';

const store = useStore();
const game = store.state.game;
const message = ref('');
const finished = computed(() => game.phase === PHASES.FINISHED);
const reports = computed(() => store.getters['game/getRememberedBuildings']);
const rows = computed(() => {
  const visible = finished.value ? game.entities : store.getters['game/getVisibleEntities'];
  return game.groups.map(group => {
    const members = visible.filter(entity => entity.groupId === group.id);
    const units = members.filter(isUnit).length;
    const buildings = members.filter(isBuilding).length;
    const limited = group.id !== game.buildGroupId && !finished.value;
    return {
      ...group,
      count: `${limited ? 'Видно ' : ''}${units} бойц. · ${buildings} зд.`
    };
  });
});

const addGroup = async () => {
  const count = game.groups.length;
  await store.dispatch('game/addGroup');
  message.value = game.groups.length === count ? 'Нет места для новой базы.' : '';
};
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;
.clans { display: grid; gap: 9px; }
.clan { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px; }
.clan span { border-left: 4px solid; padding-left: 7px; }
small, p { color: ui.$muted; font-size: 13px; }
button { @include ui.button; }
h3 { @include ui.title; margin-top: 12px; }
.report { text-align: left; }
</style>
