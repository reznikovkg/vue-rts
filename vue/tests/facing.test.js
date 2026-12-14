import test from 'node:test'
import assert from 'node:assert/strict'
import { facingOf, facingTowards, facingVector, FACINGS } from '../src/game/facing.js'

test('8 сторон по смещению в мире: север - вверх по экрану', () => {
  // вверх по экрану - уменьшение x и y мира, вправо - рост x и уменьшение y
  assert.equal(facingOf(-1, -1), 'north')
  assert.equal(facingOf(0, -1), 'northEast')
  assert.equal(facingOf(1, -1), 'east')
  assert.equal(facingOf(1, 0), 'southEast')
  assert.equal(facingOf(1, 1), 'south')
  assert.equal(facingOf(0, 1), 'southWest')
  assert.equal(facingOf(-1, 1), 'west')
  assert.equal(facingOf(-1, 0), 'northWest')
})

test('без смещения направление не определено', () => {
  assert.equal(facingOf(0, 0), null)
})

test('небольшое отклонение остается в той же стороне', () => {
  assert.equal(facingOf(1, -0.9), 'east')
  assert.equal(facingOf(1.1, 1), 'south')
})

test('взгляд на цель', () => {
  assert.equal(facingTowards({ x: 5, y: 5 }, { x: 7, y: 3 }), 'east')
  assert.equal(facingTowards({ x: 5, y: 5 }, { x: 3, y: 3 }), 'north')
})

test('направление в мире для каждой стороны снова дает ту же сторону', () => {
  FACINGS.forEach((facing) => {
    const vector = facingVector(facing)
    assert.ok(Math.abs(Math.hypot(vector.x, vector.y) - 1) < 1e-9, facing)
    assert.equal(facingOf(vector.x, vector.y), facing)
  })
})
