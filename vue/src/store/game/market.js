import {
  RESOURCE_TYPES,
  addResources,
  canAfford,
  ensureEconomyState,
  getGroupResources,
} from './resources'
import { nationName } from './nations'

export const MARKET_RATES = {
  wood: 1,
  stone: 2,
  ore: 4,
  gold: 8,
}

export const priceFor = (giveType, getType, amount) => {
  const giveRate = MARKET_RATES[giveType]
  const getRate = MARKET_RATES[getType]
  if (!giveRate || !getRate || giveType === getType) return 0
  return (Number(amount) || 0) * giveRate / getRate
}

export const exchange = (state, giveType, getType, amount, groupId = state.activeGroup) => {
  ensureEconomyState(state)
  const tradeGroup = Number(groupId ?? state.activeGroup ?? 1)
  const quantity = Math.floor(Number(amount) || 0)

  if (!Number.isFinite(tradeGroup) || tradeGroup <= 0) return null
  if (quantity <= 0 || giveType === getType) return null
  if (!MARKET_RATES[giveType] || !MARKET_RATES[getType]) return null

  const market = (state.buildings || []).find(
    building => building.type === 'market' && building.groupId === tradeGroup,
  )
  if (!market) return null

  if (!canAfford(state, { [giveType]: quantity }, tradeGroup)) return null

  const commission = state.economy.commission ?? 0.1
  const gross = priceFor(giveType, getType, quantity)
  const net = gross * (1 - commission)
  if (net <= 0) return null

  const pile = getGroupResources(state, tradeGroup)
  pile[giveType] -= quantity
  addResources(state, getType, net, tradeGroup)
  ensureEconomyState(state).marketMessages[tradeGroup] =
    `Рынок (${nationName(tradeGroup)}): ${quantity} ${RESOURCE_TYPES[giveType].name} → ` +
    `${net.toFixed(2)} ${RESOURCE_TYPES[getType].name} ` +
    `(комиссия ${Math.round(commission * 100)}%)`

  return net
}
