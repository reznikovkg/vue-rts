import { ensureNationsState } from '@/store/game/nations'

export const useNations = (store) => {
  ensureNationsState(store.state.game)
}
