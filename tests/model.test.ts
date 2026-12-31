import test from 'node:test'
import assert from 'node:assert/strict'
import { judge, percent, prize, original, total } from '../src/model.ts'
import { choose } from '../src/engine.ts'

test('截图费用核算与百分比显示', () => {
  const all = choose(original.red.length, 6) * original.blue.length
  assert.equal(all, 193800)
  assert.equal(percent(15, all), '0.0077%')
  assert.equal(percent(all - 15, all), '99.9923%')
  assert.equal(percent(1, 17721088), '<0.0001%')
  assert.equal(percent(252 - 84, 84), '200%')
  assert.equal(percent(17721087, 17721088), '>99.9999%')
})
test('奖级与特别规定', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6].map((n) => prize(n, true, true)),
    [5, 5, 5, 4, 3, 2, 0],
  )
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6].map((n) => prize(n, false, false)),
    [7, 7, 7, 7, 4, 3, 1],
  )
  assert.equal(prize(3, false, true), 6)
})
test('小复式分别计注和对奖', () => {
  const row = { red: [1, 2, 3, 4, 5, 6, 7], blue: [1] }
  const check = judge([row, row], { red: [1, 2, 3, 4, 5, 6], blue: [1] }, false)
  assert.equal(total([row, row]), 14)
  assert.equal(check.hits, 14)
  assert.equal(check.counts[0], 2)
  assert.equal(check.counts[2], 12)
})
