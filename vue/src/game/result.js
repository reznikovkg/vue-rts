import { isResource, isUnit } from './entities.js'

export const VICTORY_MODES = { UNITS: 'units', DESTRUCTION: 'destruction', ECONOMY: 'economy' }
export const DEFAULT_VICTORY = Object.freeze({ mode: VICTORY_MODES.DESTRUCTION, goldTarget: 200 })
export const normalizeVictory = (value = DEFAULT_VICTORY) => {
  if (!value || !Object.values(VICTORY_MODES).includes(value.mode) || !Number.isSafeInteger(value.goldTarget) || value.goldTarget <= 0) throw new Error('Некорректный режим победы или цель по золоту')
  return { mode: value.mode, goldTarget: value.goldTarget }
}
export const remainingGroups = (entities) => [...new Set(entities.filter((entity) => entity.hp > 0 && !isResource(entity)).map((entity) => entity.groupId))]

export const getGameResult = (entities, victory = DEFAULT_VICTORY, groups = [], relations = {}) => {
  const survivors = remainingGroups(victory.mode === VICTORY_MODES.UNITS ? entities.filter(isUnit) : entities)
  if (victory.mode === VICTORY_MODES.ECONOMY) {
    if (!survivors.length) return { finished: true, winnerGroupId: null }
    const eligible = groups.filter(group => survivors.includes(group.id) && (group.resources?.gold ?? 0) >= victory.goldTarget)
    if (!eligible.length) return { finished: false, winnerGroupId: null }
    const highest = Math.max(...eligible.map(group => group.resources.gold))
    const winners = eligible.filter(group => group.resources.gold === highest)
    return { finished: true, winnerGroupId: winners.length === 1 ? winners[0].id : null }
  }
  // Все оставшиеся нации должны быть попарно союзниками; не просто связаны цепочкой союзов.
  if (survivors.length > 1) {
    const allied = survivors.every((a,i) => survivors.slice(i+1).every(b => relations[JSON.stringify([a,b].sort())] === 'ally'))
    return allied ? { finished: true, winnerGroupId: survivors[0], winnerGroupIds: survivors } : { finished: false, winnerGroupId: null }
  }
  return { finished: true, winnerGroupId: survivors[0] ?? null }
}
