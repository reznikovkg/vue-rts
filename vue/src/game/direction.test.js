import test from 'node:test'
import assert from 'node:assert/strict'
import { directionOf, DIRECTIONS } from './direction.js'
import { createUnit, stepToTarget } from './entities.js'
import { advanceBattle } from './combat.js'
test('eight directions, stopped unit keeps facing', () => {
  const vectors = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]
  assert.deepEqual(vectors.map(([x,y]) => directionOf(x,y)), DIRECTIONS)
  const unit = createUnit('fast', 0, 0)
  unit.target = { x: -1, y: -1 }
  Object.assign(unit, stepToTarget(unit, 1))
  assert.equal(unit.direction, 'northWest')
  assert.equal(stepToTarget(unit, 1).direction, 'northWest')
})
test('attack faces the enemy', () => {
  const a = createUnit('fast',0,0), b = createUnit('slow',0,-1,'group2')
  a.attackTargetId = b.id
  advanceBattle([a,b],0.1)
  assert.equal(a.direction,'north')
})
