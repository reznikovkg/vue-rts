// Сбор статистики сеанса через сравнение снимков состояния.
import { ensureSessionStats, snapshotSession } from '@/store/game/stats'
import { createRafLoop } from './useRafLoop'

export const useSessionStats = (store) => {
  const state = store.state.game
  if (state) {
    ensureSessionStats(state)
    snapshotSession(state)
  }

  const loop = createRafLoop(() => {
    const current = store.state.game
    if (current) snapshotSession(current)
  }, { interval: 400 })

  return { start: loop.start, stop: loop.stop }
}
