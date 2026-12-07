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

import { createUnit, canAttack, createBuilding } from './entities.js'
import { decideAlliance, changeRelation } from './diplomacy.js'
import { advanceFrame } from './frame.js'
import { addOrders, ORDER_TYPES } from './events.js'
test('strong recipient declines except when another stronger enemy exists', () => {
  const groups=createGroups(3), a=createUnit('fast',0,0,'group1'), b=createBuilding('castle',3,0,'group2'), c=createBuilding('castle',9,0,'group3')
  c.hp=1
  assert.equal(decideAlliance([a,b,c],groups,{},'group1','group2'),false)
  const extra=createBuilding('castle',12,0,'group3')
  c.hp=400
  assert.equal(decideAlliance([a,b,c,extra],groups,{},'group1','group2'),true)
})
test('alliance is symmetric, cancels attack and preserves next movement, war is immediate', () => {
  const groups=createGroups(2), a=createUnit('slow',0,0), b=createUnit('fast',1,0,'group2')
  let q=addOrders([],1,[a.id],{type:ORDER_TYPES.ATTACK,targetId:b.id})
  q=addOrders(q.events,q.nextEventId,[a.id],{type:ORDER_TYPES.MOVE,target:{x:0,y:4}},true)
  a.attackTargetId=b.id
  const state={groups,entities:[a,b],events:q.events,relations:{}}
  assert.equal(changeRelation(state,'group1','group2',RELATIONS.ALLY),true)
  assert.equal(relationOf(state.relations,'group2','group1'),RELATIONS.ALLY)
  assert.equal(canAttack(b,a,state.relations),false)
  assert.equal(a.attackTargetId,null); assert.equal(state.events.length,1)
  const next=advanceFrame(state.entities,state.events,.1,undefined,state.relations)
  assert.ok(next.entities[0].y>0); assert.equal(next.entities[1].hp,b.hp)
  assert.equal(changeRelation(state,'group2','group1',RELATIONS.ENEMY),true)
  assert.ok(canAttack(a,b,state.relations))
})
