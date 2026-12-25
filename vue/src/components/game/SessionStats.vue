<template>
  <div v-if="result && !hidden" class="session-stats">
    <div class="session-stats__card">
      <h2 class="session-stats__title">Статистика сеанса</h2>
      <p class="session-stats__winner">
        {{ result.winner ? `Победила нация «${nationName(result.winner)}»` : 'Ничья' }}
      </p>

      <table class="session-stats__table">
        <thead>
          <tr>
            <th class="session-stats__cell session-stats__cell--head">Нация</th>
            <th class="session-stats__cell session-stats__cell--head">Собрано ресурсов</th>
            <th class="session-stats__cell session-stats__cell--head">Уничтожено персонажей</th>
            <th class="session-stats__cell session-stats__cell--head">Разрушено зданий</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.groupId">
            <td class="session-stats__cell">{{ nationName(row.groupId) }}</td>
            <td class="session-stats__cell">{{ row.gathered }}</td>
            <td class="session-stats__cell">{{ row.unitsLost }}</td>
            <td class="session-stats__cell">{{ row.buildingsLost }}</td>
          </tr>
        </tbody>
      </table>

      <button type="button" class="session-stats__button" @click="hidden = true">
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
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.session-stats {
  @include mixins.absolute-fill;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.6);
  color: #eef5ee;
  font: 14px/1.5 Arial, sans-serif;
  z-index: 3200;

  &__card {
    min-width: min(560px, 90vw);
    padding: 22px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 14px;
    background: linear-gradient(145deg, rgba(24, 35, 29, 0.98), rgba(8, 15, 11, 0.98));
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.45);
  }

  &__title {
    margin: 0 0 6px;
  }

  &__winner {
    margin: 0 0 14px;
    color: tokens.$color-accent;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 14px;
  }

  &__cell {
    padding: 7px 9px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    text-align: left;

    &--head {
      color: tokens.$color-accent;
      font-size: 12px;
    }
  }

  &__button {
    @include mixins.control;
    @include mixins.interactive;
    padding: 7px 12px;
    border-color: rgba(114, 255, 114, 0.7);
    border-radius: 8px;
    background: rgba(114, 255, 114, 0.16);
  }
}
</style>
