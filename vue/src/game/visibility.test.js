import test from 'node:test'
import assert from 'node:assert/strict'
import { createSquareMap } from './map.js'
import { createGroups } from './groups.js'
import { createUnit,createBuilding } from './entities.js'
import { updateVisibility,canObserve,rememberedBuildings,pointVisible,visibilityPaths } from './visibility.js'
const map=createSquareMap(120), groups=createGroups(2)
test('each nation has separate visible and permanently explored cells',()=>{
  const a=createUnit('slow',0,0), b=createUnit('slow',30,30,'group2')
  const first=updateVisibility(map,[a,b],groups)
  assert.ok(pointVisible(first.group1,a)); assert.ok(!pointVisible(first.group1,b)); assert.ok(pointVisible(first.group2,b))
  const next=updateVisibility(map,[{...a,x:-25},b],groups,first)
  assert.ok(next.group1.explored['0,0']); assert.ok(!next.group1.visible['0,0']); assert.ok(!next.group2.explored['0,0'])
  assert.ok(visibilityPaths(map,next.group1).unknown); assert.ok(visibilityPaths(map,next.group1).remembered)
})
test('building memory does not reveal hidden construction or destruction until revisited',()=>{
  const a=createUnit('slow',0,0), b=createBuilding('house',3,0,'group2'), enemy=createUnit('slow',2,0,'group2')
  const first=updateVisibility(map,[a,b,enemy],groups)
  assert.ok(canObserve(first.group1,enemy,'group1')); assert.ok(first.group1.buildings[b.id])
  const hidden=createBuilding('tower',4,0,'group2'), far={...a,x:-25}
  const next=updateVisibility(map,[far,enemy,hidden],groups,first)
  assert.ok(!canObserve(next.group1,enemy,'group1')); assert.ok(!next.group1.buildings[hidden.id])
  assert.deepEqual(rememberedBuildings(next.group1,[far,enemy,hidden],'group1').map(e=>e.id),[b.id])
  const last=updateVisibility(map,[a,enemy,hidden],groups,next)
  assert.ok(!last.group1.buildings[b.id]); assert.ok(last.group1.buildings[hidden.id])
})
