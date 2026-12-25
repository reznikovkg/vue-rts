import { processAllianceRequests } from '@/store/game/allianceAI'
import { createRafLoop } from './useRafLoop'

export const useAllianceAI = (store) => {
  const loop = createRafLoop(() => {
    const state = store.state.game
    if (state && !state.isPaused && !state.result) {
      processAllianceRequests(state)
    }
  }, { interval: 900 })

  return { start: loop.start, stop: loop.stop }
}
