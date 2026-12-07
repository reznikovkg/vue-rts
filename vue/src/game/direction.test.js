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

import { unitLook } from './unit-look.js'
import { shipPoints } from './entities.js'
test('cube has distinct front markers for all directions and ship rotates', () => {
  const unit = createUnit('slow',0,0)
  const looks = DIRECTIONS.map(direction => unitLook({...unit,direction},0.8))
  assert.equal(new Set(looks.map(look => look.arrow)).size,8)
  assert.ok(looks.every(look => look.left && look.right && look.roof && look.back))
  assert.notEqual(shipPoints(0,0,1,'east'),shipPoints(0,0,1,'west'))
})
