<template>
  <div v-if="result && !hidden" class="session-stats">
    <div class="session-stats-card">
      <h2>Статистика сеанса</h2>
      <p class="session-stats-winner">
        {{ result.winner ? `Победила нация «${nationName(result.winner)}»` : 'Ничья' }}
      </p>

      <table>
        <thead>
          <tr>
            <th>Нация</th>
            <th>Собрано ресурсов</th>
            <th>Уничтожено персонажей</th>
            <th>Разрушено зданий</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.groupId">
            <td>{{ nationName(row.groupId) }}</td>
            <td>{{ row.gathered }}</td>
            <td>{{ row.unitsLost }}</td>
            <td>{{ row.buildingsLost }}</td>
          </tr>
        </tbody>
      </table>

      <button type="button" @click="hidden = true">
        Посмотреть карту
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useStore } from 'vuex'
import { useSessionStats } from '@/composables/useSessionStats'
import { statsRows } from '@/store/game/stats'
import { nationName } from '@/store/game/nations'

const store = useStore()
useSessionStats(store)

const hidden = ref(false)
const result = computed(() => store.state.game.result)
const rows = computed(() => statsRows(store.state.game))

watch(result, () => {
  hidden.value = false
})

</script>

<style scoped lang="scss">
.session-stats {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.6);
  color: #eef5ee;
  font: 14px/1.5 Arial, sans-serif;
  z-index: 3200;
}

.session-stats-card {
  min-width: min(560px, 90vw);
  padding: 22px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 14px;
  background: linear-gradient(145deg, rgba(24, 35, 29, 0.98), rgba(8, 15, 11, 0.98));
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.45);
}

.session-stats-card h2 {
  margin: 0 0 6px;
}

.session-stats-winner {
  margin: 0 0 14px;
  color: #b7ffc1;
}

.session-stats-card table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 14px;
}

.session-stats-card th,
.session-stats-card td {
  padding: 7px 9px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  text-align: left;
}

.session-stats-card th {
  color: #b7ffc1;
  font-size: 12px;
}

.session-stats-card button {
  padding: 7px 12px;
  border: 1px solid rgba(114, 255, 114, 0.7);
  border-radius: 8px;
  background: rgba(114, 255, 114, 0.16);
  color: #f5f8f5;
  font: inherit;
  cursor: pointer;
}
</style>
