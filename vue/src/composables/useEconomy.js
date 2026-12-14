import { computed, watch } from 'vue'
import {
  ensureEconomyState,
  getGroupResources,
  seedEconomy,
} from '@/store/game/resources'

let loopStarted = false

function startEconomyLoop(store) {
  if (loopStarted || typeof window === 'undefined') return
  loopStarted = true

  const tick = () => {
    const state = store.state.game
    if (state) {
      ensureEconomyState(state)
      if (state.economy.seededScenario !== state.scenario) {
        seedEconomy(state, state.scenario)
      }
    }
    requestAnimationFrame(tick)
  }

  requestAnimationFrame(tick)
}

export function useEconomy(store) {
  const state = () => store.state.game

  ensureEconomyState(state())
  seedEconomy(state(), state().scenario)
  startEconomyLoop(store)

  watch(
    () => store.state.game.scenario,
    (scenario) => seedEconomy(store.state.game, scenario),
  )

  const resources = computed(() => {
    const pile = getGroupResources(
      store.state.game,
      store.state.game.activeGroup,
    )
    const result = {}
    Object.keys(pile).forEach((type) => {
      result[type] = Math.floor(pile[type] || 0)
    })
    return result
  })

  const resourceNodes = computed(() =>
    (store.state.game.buildings || []).filter(building => building.isResourceNode),
  )

  const storages = computed(() =>
    (store.state.game.buildings || []).filter(building => building.type === 'storage'),
  )

  return {
    resources,
    resourceNodes,
    storages,
    seedScenario: () => seedEconomy(store.state.game, store.state.game.scenario),
  }
}
