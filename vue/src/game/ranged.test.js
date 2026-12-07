import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceBattle, attackRangeOf } from './combat.js'
import { createUnit, BUILDING_TYPES } from './entities.js'
test('archer attacks from afar while melee must approach', () => {
  const archer=createUnit('archer',0,0), enemy=createUnit('slow',4,0,'group2')
  archer.attackTargetId=enemy.id
  advanceBattle([archer,enemy],0.1)
  assert.equal(archer.x,0); assert.equal(enemy.hp,108)
  const melee=createUnit('slow',0,0); melee.attackTargetId=enemy.id
  advanceBattle([melee,enemy],0.1)
  assert.ok(melee.x>0); assert.equal(enemy.hp,108)
  assert.ok(attackRangeOf(archer)>attackRangeOf(melee))
  assert.ok(BUILDING_TYPES.barracks.spawns.includes('archer'))
})
