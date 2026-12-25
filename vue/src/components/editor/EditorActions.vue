<template>
  <section class="editor-actions">
    <label class="editor-actions__field">
      <span class="editor-actions__label">Название сценария</span>
      <input v-model="state.name" class="editor-actions__control" type="text" maxlength="40">
    </label>
    <button type="button" class="editor-actions__button" @click="save">Сохранить</button>

    <label class="editor-actions__field">
      <span class="editor-actions__label">Загрузить</span>
      <select v-model="selectedName" class="editor-actions__control">
        <option value="">Выберите...</option>
        <option
          v-for="scenario in saved"
          :key="scenario.name"
          :value="scenario.name"
        >{{ scenario.name }}</option>
      </select>
    </label>
    <button type="button" class="editor-actions__button" :disabled="!selectedScenario" @click="load">
      Загрузить
    </button>
    <button type="button" class="editor-actions__button" :disabled="!selectedScenario" @click="remove">
      Удалить
    </button>

    <button
      type="button"
      class="editor-actions__button editor-actions__button--launch"
      @click="launch"
    >
      Сохранить и запустить в игре
    </button>

    <small v-if="message" class="editor-actions__message">{{ message }}</small>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { useMapEditor } from '@/composables/useMapEditor'
import { buildScenarioState, deleteScenario, listSavedScenarios, saveScenario } from '@/store/scenarios'

const store = useStore()
const router = useRouter()
const { state, serialize, loadScenario } = useMapEditor()

const saved = ref([])
const selectedName = ref('')
const message = ref('')

const selectedScenario = computed(() =>
  saved.value.find((item) => item.name === selectedName.value))

const notify = (text) => (message.value = text)

const refresh = () => {
  saved.value = listSavedScenarios()
}

const persist = () => {
  const scenario = serialize()
  saved.value = saveScenario(scenario)
  selectedName.value = scenario.name
  return scenario
}

const save = () => {
  const scenario = persist()
  notify(`Сценарий «${scenario.name}» сохранен`)
}

const load = () => {
  const scenario = selectedScenario.value

  if (!scenario)
    return

  loadScenario(scenario)
  notify(`Сценарий «${scenario.name}» загружен`)
}

const remove = () => {
  const scenario = selectedScenario.value

  if (!scenario)
    return

  saved.value = deleteScenario(scenario.name)
  selectedName.value = ''
  notify(`Сценарий «${scenario.name}» удален`)
}

const launch = () => {
  const scenario = persist()
  store.commit('events/enqueue', {
    type: 'scenario',
    scenarioState: buildScenarioState(scenario)
  })
  notify('Запуск сценария...')
  router.push('/game')
}

onMounted(refresh)
</script>

<style scoped lang="scss">
@use '@/assets/styles/tokens' as tokens;
@use '@/assets/styles/mixins' as mixins;

.editor-actions {
  @include mixins.panel(rgba(24, 35, 29, 0.85), 10px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 20px 10px 10px;

  &__field {
    position: relative;
    display: inline-flex;
    font-size: 11px;
    color: tokens.$color-accent;
  }

  &__label {
    position: absolute;
    left: 0;
    bottom: 100%;
    margin-bottom: 3px;
    white-space: nowrap;
  }

  &__control {
    @include mixins.control;
    padding: 5px 7px;

    option {
      color: #000;
      background: tokens.$color-white;
    }
  }

  &__button {
    @include mixins.control;
    @include mixins.interactive;

    &--launch {
      border-color: rgba(114, 255, 114, 0.45);
    }
  }

  &__message {
    color: tokens.$color-muted;
  }
}
</style>