import { tickGathering } from '@/store/game/gathering'
import { createRafLoop } from './useRafLoop'

export const useGathering = (store) => {
  const loop = createRafLoop((deltaMs) => {
    const state = store.state.game
    if (!state || state.isPaused || state.result || !deltaMs) return
    const deltaTime = Math.min(deltaMs / 1000, 0.1)
    tickGathering(state, deltaTime)
  })

  return { start: loop.start, stop: loop.stop }
}
