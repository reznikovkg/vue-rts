import {
  areAtWar,
  ensureNationsState,
  nationIds,
  nationName,
  nationStrength,
  resolveAllianceRequest
} from './nations'

export const evaluateAllianceRequest = (state, request) => {
  const { from, to } = request
  const fromStrength = nationStrength(state, from)
  const toStrength = nationStrength(state, to)

  if (toStrength > fromStrength * 1.05) {
    return {
      accepted: false,
      reason: `${nationName(to)} сильнее и не нуждается в союзе`
    }
  }

  const dangerousEnemies = nationIds().filter(
    id => id !== to && id !== from &&
      areAtWar(state, to, id) &&
      nationStrength(state, id) > toStrength
  )

  if (dangerousEnemies.length > 0) {
    return {
      accepted: true,
      reason: `есть враг сильнее — ${nationName(dangerousEnemies[0])}`
    }
  }

  return {
    accepted: false,
    reason: 'нет врага, который сильнее и требует союза'
  }
}

export const processAllianceRequests = (state) => {
  const nations = ensureNationsState(state)
  if (!nations.pendingAlliance.length)
    return

  const pending = nations.pendingAlliance.slice()
  pending.forEach(request => {
    const decision = evaluateAllianceRequest(state, request)
    resolveAllianceRequest(state, request, decision.accepted, decision.reason)
  })
}