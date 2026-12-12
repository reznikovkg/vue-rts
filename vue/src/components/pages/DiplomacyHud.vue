<template>
  <details v-if="nations.length > 1" class="hud" open
           @mousedown.stop @click.stop @contextmenu.stop.prevent @wheel.stop>
    <summary>Альянсы</summary>
    <p v-if="!alliances.length">Союзов нет: все воюют друг с другом.</p>
    <ul v-else>
      <li v-for="(members, index) in alliances" :key="members.join()">
        <strong>Альянс {{ index + 1 }}</strong>
        <ul>
          <li v-for="nation in members" :key="nation" :class="{ player: nation === game.playerGroup }">
            <span class="swatch" :style="{ background: groupColor(nation) }" />
            {{ groupName(nation) }}
          </li>
        </ul>
      </li>
    </ul>
    <template v-if="alliances.length && loners.length">
      <strong>Без союзников</strong>
      <ul>
        <li v-for="nation in loners" :key="nation" :class="{ player: nation === game.playerGroup }">
          <span class="swatch" :style="{ background: groupColor(nation) }" />
          {{ groupName(nation) }}
        </li>
      </ul>
    </template>
    <div v-if="alliances.length">⚔ Вне своего альянса все враги.</div>
  </details>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import { aliveGroups, blocOf } from '@/game/diplomacy'
import { groupColor, groupName } from '@/game/groups'

const store = useStore()
const game = computed(() => store.state.game)
const nations = computed(() => aliveGroups(game.value))
// Все участники блока союзны друг другу, поэтому каждый блок выводим один раз.
const blocs = computed(() => nations.value
  .map(nation => blocOf(game.value, nation).sort((a, b) => a - b))
  .filter((members, index) => members[0] === nations.value[index]))
const alliances = computed(() => blocs.value.filter(members => members.length > 1))
const loners = computed(() => blocs.value.filter(members => members.length === 1).flat())
</script>

<style scoped>
.hud { position: absolute; top: 8px; right: 8px; max-width: calc(100% - 16px); max-height: calc(100% - 16px); overflow: auto;
  padding: 6px 10px; border: 1px solid #b9cba5; background: rgba(36, 52, 33, 0.9); color: #f0f4e7; font-size: 12px; cursor: default; }
summary { cursor: pointer; }
p { margin: 6px 0; }
ul { margin: 4px 0 8px; padding: 0; list-style: none; }
ul ul { padding-left: 8px; }
li.player { color: #ffe08a; }
.swatch { display: inline-block; width: 10px; height: 10px; border-radius: 50%; }
</style>
