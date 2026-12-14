import { tickGathering } from '@/store/game/gathering'

let loopStarted = false
let lastTime = 0

export function useGathering(store) {
  if (loopStarted || typeof window === 'undefined') return
  loopStarted = true

  const step = (time) => {
    const deltaTime = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0
    lastTime = time
    const state = store.state.game
    if (state && !state.isPaused && !state.result) {
      tickGathering(state, deltaTime)
    }
    requestAnimationFrame(step)
  }

  requestAnimationFrame(step)
}
