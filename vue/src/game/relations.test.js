import test from 'node:test'
import assert from 'node:assert/strict'
import { createGroups } from './groups.js'
import { areEnemies, relationOf, RELATIONS } from './relations.js'
test('any number of nations are independent and hostile by default', () => {
  const groups=createGroups(12)
  assert.equal(new Set(groups.map(g=>g.nationNumber)).size,12)
  for(const a of groups) for(const b of groups) assert.equal(areEnemies({},a.id,b.id),a.id!==b.id)
  assert.equal(relationOf({},'group1','group1'),RELATIONS.OWN)
})
