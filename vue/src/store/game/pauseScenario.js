import { createInitialState, replaceGameState } from './initialState'
import { seedEconomy } from './resources'
import { ensureFog, recomputeFog } from './fog'
import { ensureNationsState } from './nations'
import { buildScenarioState, listSavedScenarios } from '../scenarios'

export const handlePause = (state, event) => {
  state.isPaused = typeof event.isPaused === 'boolean'
    ? event.isPaused
    : !state.isPaused
}

const resolveScenarioState = (state, event) => {
  if (event.scenarioState) return event.scenarioState

  if (state.customScenario && event.name) {
    const saved = listSavedScenarios().find(item => item.name === event.name)
    if (saved) return buildScenarioState(saved)
  }

  return createInitialState(event.name)
}

export const handleScenario = (state, event) => {
  const nextState = resolveScenarioState(state, event)
  replaceGameState(state, nextState)
  seedEconomy(state, state.scenario)
  ensureNationsState(state)
  ensureFog(state)
  recomputeFog(state)
  return state
}
