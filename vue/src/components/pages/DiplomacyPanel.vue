<template>
  <section class="diplomacy" aria-label="Политика">
    <h2>Политика: {{ groupName(player) }} (сила {{ nationStrength(game, player) }})</h2>
    <p v-if="!others.length">Других наций на карте нет.</p>
    <ul>
      <li v-for="group in others" :key="group">
        <span class="swatch" :style="{ background: groupColor(group) }" />
        <span class="name">{{ groupName(group) }}</span>
        <span>сила {{ nationStrength(game, group) }}</span>
        <button type="button" :class="{ active: allied(group) }" :aria-pressed="allied(group)"
                :disabled="game.winners !== null" @click="store.commit('game/proposeAlliance', group)">Союз</button>
        <button type="button" :class="{ active: !allied(group) }" :aria-pressed="!allied(group)"
                :disabled="game.winners !== null" @click="store.commit('game/declareRivalry', group)">Соперничество</button>
      </li>
    </ul>
    <p role="status">{{ game.diplomacyReply }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import { aliveGroups, isAllied, nationStrength } from '@/game/diplomacy'
import { groupColor, groupName } from '@/game/groups'

const store = useStore()
const game = computed(() => store.state.game)
const player = computed(() => game.value.playerGroup as number)
const others = computed(() => aliveGroups(game.value).filter(group => group !== player.value))
const allied = (group: number) => isAllied(game.value.alliances, player.value, group)
</script>

<style scoped>
.diplomacy { margin: 16px 0; padding: 12px 16px; border: 1px solid #66805b; background: #2c3d29; color: #f0f4e7; }
h2 { margin: 0 0 8px; font-size: 16px; }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0; }
.name { min-width: 90px; }
.swatch { width: 10px; height: 10px; border-radius: 50%; }
button { padding: 4px 12px; border: 1px solid #b9cba5; background: #354c2e; color: inherit; cursor: pointer; }
button.active { border-color: #ffe08a; color: #ffe08a; }
button:disabled { opacity: 0.5; cursor: default; }
</style>
