<template>
  <details class="diplomacy-panel">
    <summary>Политика наций</summary>
    <label>От лица <select :value="current" @change="store.dispatch('game/setBuildGroup',$event.target.value)">
      <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.name }}</option>
    </select></label>
    <div class="diplomacy-panel__rows">
      <div v-for="group in others" :key="group.id" class="diplomacy-panel__row">
        <span>{{ group.name }} — {{ allied(group.id) ? 'союзник' : 'соперник' }}</span>
        <button type="button" :disabled="finished" @click="change(group.id,allied(group.id) ? 'enemy' : 'ally')">{{ allied(group.id) ? 'Объявить войну' : 'Предложить союз' }}</button>
      </div>
    </div>
    <small>{{ store.state.game.diplomacyMessage }}</small>
    <div>Открыто клеток: {{ exploredCount }} · Сейчас видно: {{ visibleCount }}</div>
  </details>
</template>
<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { relationOf, RELATIONS } from '@/game/relations'
import { PHASES } from '@/store/game'
const store = useStore()
const groups = computed(() => store.state.game.groups)
const current = computed(() => store.state.game.buildGroupId)
const exploredCount = computed(() => Object.keys(store.getters['game/getVisibility']?.explored ?? {}).length)
const visibleCount = computed(() => Object.keys(store.getters['game/getVisibility']?.visible ?? {}).length)
const others = computed(() => groups.value.filter(g => g.id !== current.value))
const finished = computed(() => store.state.game.phase === PHASES.FINISHED)
const allied = id => relationOf(store.state.game.relations,current.value,id) === RELATIONS.ALLY
const change = (recipient, relation) => store.dispatch('game/changeRelation',{recipient,relation})
</script>
<style scoped>
.diplomacy-panel { margin-top: 8px; font-size: 12px; }
.diplomacy-panel summary { cursor: pointer; margin-bottom: 4px; }
.diplomacy-panel__rows { max-height: 140px; overflow-y: auto; }
.diplomacy-panel__row { display: flex; gap: 4px; align-items: center; justify-content: space-between; margin: 4px 0; }
.diplomacy-panel button, .diplomacy-panel select { font-size: 11px; }
</style>
