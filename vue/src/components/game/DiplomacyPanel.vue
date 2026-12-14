<template>
  <section class="diplomacy">
    <h2 class="diplomacy__title">Дипломатия</h2>
    <div class="diplomacy__choices">
      <select
        :value="from"
        :disabled="locked"
        aria-label="Кто созывает совет"
        @change="onFromChange"
      >
        <option
          v-for="group in leaders"
          :key="group.id"
          :value="group.id"
        >{{ group.name }}</option>
      </select>
      <select
        :value="to"
        :disabled="locked"
        aria-label="С каким кланом"
        @change="onToChange"
      >
        <option
          v-for="group in targets"
          :key="group.id"
          :value="group.id"
        >{{ group.name }}</option>
      </select>
    </div>
    <p v-if="relationLabel" class="diplomacy__relation">{{ relationLabel }}</p>
    <div class="diplomacy__choices">
      <button
        type="button"
        :disabled="allianceDisabled"
        @click="offerAlliance"
      >Предложить союз</button>
      <button
        type="button"
        :disabled="rivalryDisabled"
        @click="declareRivalry"
      >Объявить войну</button>
    </div>

    <Transition name="council">
      <div v-if="council" class="diplomacy__backdrop">
        <section class="diplomacy__council" aria-label="Совет кланов">
          <h2 class="diplomacy__title">{{ councilTitle }}</h2>
          <div class="diplomacy__banners">
            <strong
              v-for="side in sides"
              :key="side.id"
              :style="side.bannerStyle"
            >{{ side.name }}</strong>
          </div>
          <svg
            class="diplomacy__stage"
            :class="stageClasses"
            viewBox="0 0 420 170"
            aria-hidden="true"
          >
            <ellipse
              cx="210"
              cy="105"
              rx="192"
              ry="54"
              class="diplomacy__ground"
            />
            <g
              v-for="side in sides"
              :key="side.id"
              :style="side.style"
            >
              <g
                v-for="member in side.members"
                :key="member.id"
                :transform="member.transform"
              >
                <g class="diplomacy__delegate">
                  <component
                    :is="shape.tag"
                    v-for="(shape, index) in member.figure"
                    :key="index"
                    v-bind="shape"
                  />
                </g>
              </g>
              <g :transform="side.leaderTransform">
                <g class="diplomacy__leader">
                  <path d="M-13 24L-8 -5H8L13 24L0 20Z" fill="var(--clan)" />
                  <circle cy="-12" r="6" fill="#e0bc91" />
                  <path d="M-7 -17L-8 -24L-3 -21L0 -26L3 -21L8 -24L7 -17Z" fill="#f0c67b" />
                  <path
                    d="M6 -1L21 1"
                    class="diplomacy__arm"
                    :class="armClass"
                  />
                </g>
              </g>
            </g>
          </svg>
          <button type="button" @click="closeCouncil">Пропустить совет</button>
        </section>
      </div>
    </Transition>

    <div v-if="notice" class="diplomacy__notice">
      <p role="status">{{ notice }}</p>
      <button
        type="button"
        aria-label="Закрыть сообщение"
        @click="dismissNotice"
      >×</button>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useStore } from 'vuex'
import { typeOf } from '@/game/entities'
import { areAllied, isRival, RELATIONS } from '@/game/groups'
import { FIGURES } from '@/game/visuals'
import { PHASES } from '@/store/game'

const props = defineProps({
  actions: { type: Object, required: true },
})

const store = useStore()
const game = computed(() => store.state.game)
const council = computed(() => game.value.council)
const notice = computed(() => game.value.diplomacyNotice)
const locked = computed(() => !!council.value || game.value.phase === PHASES.FINISHED)
const alive = computed(() => {
  const remaining = store.getters['game/getRemainingGroups']
  return game.value.groups.filter((group) => remaining.includes(group.id))
})
const leaders = computed(() => alive.value.filter((group) => store.getters['game/getGroupLeader'](group.id)))

const selectedClanId = (groups, selectedId) =>
  groups.find((group) => group.id === selectedId)?.id ?? groups[0]?.id

const chosenFrom = ref(null)
const chosenTo = ref(null)
const from = computed(() => selectedClanId(leaders.value, chosenFrom.value))
const targets = computed(() => alive.value.filter((group) => group.id !== from.value))
const to = computed(() => selectedClanId(targets.value, chosenTo.value))

const allies = computed(() => areAllied(game.value.relations, from.value, to.value))
const declared = computed(() => isRival(game.value.relations, from.value, to.value))
const canNegotiate = computed(() => !locked.value && !!from.value && !!to.value)
const rivalryDisabled = computed(() => !canNegotiate.value || declared.value)
const allianceDisabled = computed(() => !canNegotiate.value || allies.value ||
  !store.getters['game/getGroupLeader'](to.value))
const relationLabel = computed(() => {
  if (!to.value) return ''
  if (allies.value) return 'Союз'
  if (declared.value) return 'Объявили войну'
  if (isRival(game.value.relations, to.value, from.value)) return 'Нам объявили войну'
  return ''
})

const onFromChange = (event) => {
  chosenFrom.value = event.target.value
}
const onToChange = (event) => {
  chosenTo.value = event.target.value
}
const negotiate = (type) => props.actions.negotiate({ from: from.value, to: to.value, type })
const offerAlliance = () => negotiate(RELATIONS.ALLIANCE)
const declareRivalry = () => negotiate(RELATIONS.RIVALRY)
const closeCouncil = () => props.actions.closeCouncil()
const dismissNotice = () => props.actions.dismissDiplomacyNotice()

const councilTitle = computed(() => council.value?.isAlliance ? 'Совет двух кланов' : 'Военный совет')
const stageClasses = computed(() => ({ 'diplomacy__stage--war': council.value && !council.value.isAlliance }))
const armClass = computed(() => ({ 'diplomacy__arm--raised': council.value?.isAlliance }))
watch(council, (scene, previous, onCleanup) => {
  if (!scene) return

  const close = setTimeout(closeCouncil, scene.isAlliance ? 1800 : 2100)
  onCleanup(() => clearTimeout(close))
})

const figureOf = (unit) => (FIGURES[unit.type] ?? [{ tag: 'path', d: 'M-0.6 -0.3H0.6L0.4 0H-0.4Z' }])
  .map(({ part, ...shape }) => ({ ...shape, fill: part === 'skin' || part === 'pale' ? '#e0bc91' : 'var(--clan)' }))

// в каждом ряду клина на одного участника больше; оба клина смотрят в центр
const wedgeFormation = (members, origin, direction) => {
  const rowCount = Math.ceil((Math.sqrt(8 * members.length + 1) - 1) / 2)
  const spacing = Math.min(25, 120 / Math.max(1, rowCount))
  const scale = Math.min(16, spacing * 0.75)
  let row = 0
  let column = 0

  return members.map((member) => {
    const x = origin - direction * (28 + row * spacing)
    const y = 112 + (column - row / 2) * spacing
    const transform = `translate(${x} ${y}) scale(${direction * scale} ${scale})`

    column++
    if (column > row) {
      row++
      column = 0
    }

    return { id: member.id, transform, figure: figureOf(member) }
  })
}

const sides = computed(() => council.value?.sides.map(({ group, leader, members }, index) => {
  const direction = index === 0 ? 1 : -1
  const origin = council.value.isAlliance ? 210 - direction * 19 : 210
  return {
    id: group.id,
    name: `${group.name} · ${typeOf(leader).name}`,
    bannerStyle: { color: group.color },
    style: { '--clan': group.color },
    leaderTransform: `translate(${origin} 100) scale(${direction} 1)`,
    members: wedgeFormation(members, origin, direction),
  }
}) ?? [])
</script>

<style scoped lang="scss">
@use '@/assets/game-ui' as ui;

.diplomacy {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid ui.$border;

  button,
  select {
    @include ui.button;
    min-width: 0;
  }

  &__title { @include ui.title; }

  &__choices {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
    margin-top: 4px;
  }

  &__relation { color: ui.$accent; }

  &__backdrop {
    position: fixed;
    z-index: 5;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 12px;
    background: rgba(4, 10, 13, 0.72);
  }

  &__council {
    @include ui.panel;
    width: min(460px, 100%);
    padding: 14px;
    text-align: center;
  }

  &__banners { display: flex; justify-content: space-evenly; }
  &__stage { display: block; width: 100%; }
  &__ground { fill: #19262a; stroke: #46585a; }
  &__stage--war &__delegate,
  &__stage--war &__leader { animation: assemble 1.05s ease-out both; }

  &__arm {
    fill: none;
    stroke: #e0bc91;
    stroke-width: 4;
    stroke-linecap: round;
    transform-origin: 6px -1px;
    transform: rotate(48deg);

    &--raised { animation: raise-arm 0.45s ease-out 0.25s both; }
  }

  &__notice {
    @include ui.panel;
    position: fixed;
    z-index: 6;
    top: 35%;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 12px;
    width: max-content;
    max-width: min(360px, calc(100% - 24px));
    padding: 10px;
    border-color: ui.$accent;
  }
}

.council-enter-active, .council-leave-active { transition: opacity 0.2s; }
.council-enter-from, .council-leave-to { opacity: 0; }

@keyframes assemble {
  from { opacity: 0; transform: translateX(-24px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes raise-arm {
  from { transform: rotate(48deg); }
  to { transform: rotate(0deg); }
}

@media (prefers-reduced-motion: reduce) {
  .diplomacy__stage--war .diplomacy__delegate,
  .diplomacy__stage--war .diplomacy__leader { animation: none; }

  .diplomacy__arm--raised {
    animation: none;
    transform: rotate(0deg);
  }
}
</style>
