import { computed, watch } from 'vue'
import {
  ensureEconomyState,
  getGroupResources,
  seedEconomy,
} from '@/store/game/resources'
import { ensureFog, recomputeFog } from '@/store/game/fog'

export const useEconomy = (store) => {
  const state = () => store.state.game

  ensureEconomyState(state())
  seedEconomy(state(), state().scenario)
  if (state()) {
    ensureFog(state())
    recomputeFog(state())
  }

  watch(
    () => store.state.game.scenario,
    (scenario) => {
      const game = store.state.game
      if (!game) return
      ensureEconomyState(game)
      seedEconomy(game, scenario)
      ensureFog(game)
      recomputeFog(game)
    },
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
