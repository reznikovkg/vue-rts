import { ensureFog, recomputeFog } from '@/store/game/fog'
import { createRafLoop } from './useRafLoop'

export const useFog = (store) => {
  const state = store.state.game
  if (state) {
    ensureFog(state)
    recomputeFog(state)
  }

  const loop = createRafLoop(() => {
    const current = store.state.game
    if (current && !current.isPaused && !current.result) recomputeFog(current)
  }, { interval: 300 })

  return { start: loop.start, stop: loop.stop }
}
