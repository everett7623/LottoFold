import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  atRank,
  choose,
  expand,
  filtered,
  generate,
  parseNumbers,
  randomPool,
  sampleIndices,
  stats,
  type Filters,
  type PickSet,
} from '../src/engine.ts'

const original = {
  red: [1, 2, 4, 5, 6, 7, 8, 9, 10, 12, 15, 17, 19, 21, 22, 26, 27, 30, 32, 33],
  blue: [8, 2, 5, 12, 13],
}
const all: Filters = { minSum: 21, maxSum: 183, odd: null, maxRun: 6, include: [], exclude: [] }
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const freq = (pool: number[], values: number[]) => pool.map((n) => values.filter((x) => x === n).length)

function checkRows(rows: PickSet[], pool: PickSet, size: number, count: number) {
  assert.equal(rows.length, count)
  assert.equal(new Set(rows.map((r) => `${r.red}+${r.blue}`)).size, count)
  for (const { red, blue } of rows) {
    assert.equal(red.length, size)
    assert.equal(blue.length, 1)
    assert.ok(red.every((n, i) => pool.red.includes(n) && (!i || n > red[i - 1])))
    assert.ok(pool.blue.includes(blue[0]))
  }
}

test('组合数与字典序下标覆盖首尾和空集', () => {
  assert.equal(choose(0, 0), 1)
  assert.equal(choose(5, 6), 0)
  assert.equal(choose(5, -1), 0)
  assert.equal(choose(80, 10), 1_646_492_110_120)
  assert.deepEqual(
    atRank(range(80), 10, choose(80, 10) - 1),
    range(10).map((x) => x + 70),
  )
  assert.deepEqual(sampleIndices(5, 100).sort(), [0, 1, 2, 3, 4])
})

test('原图 20 红 5 蓝，均衡轮转后每蓝 3 次、每红 4 或 5 次', () => {
  const input = structuredClone(original)
  const rows = generate(input, 15, 'balanced')
  checkRows(rows, original, 6, 15)
  assert.deepEqual(input, original)
  assert.equal(choose(20, 6) * 5, 193800)
  assert.equal((193800 - rows.length) * 2, 387570)
  assert.deepEqual(
    freq(
      input.blue,
      rows.flatMap((r) => r.blue),
    ),
    [3, 3, 3, 3, 3],
  )
  assert.ok(
    freq(
      input.red,
      rows.flatMap((r) => r.red),
    ).every((x) => x === 4 || x === 5),
  )
})

test('随机源反复给出相同值，仍能去重并均衡', (t) => {
  t.mock.method(Math, 'random', () => 0)
  const pool = { red: range(20), blue: range(5) }
  const rows = generate(pool, 15, 'balanced')
  checkRows(rows, pool, 6, 15)
  assert.ok(
    freq(
      pool.red,
      rows.flatMap((r) => r.red),
    ).every((x) => x === 4 || x === 5),
  )
  checkRows(generate(pool, 100, 'random'), pool, 6, 100)
})

test('极小池遍历到容量即停止，最大池按请求返回', () => {
  const tiny = { red: range(8), blue: range(2) }
  const full = { red: range(33), blue: range(16) }
  for (const strategy of ['balanced', 'random', 'spread'] as const) {
    for (const size of [6, 7] as const) {
      checkRows(generate(tiny, 100, strategy, size), tiny, size, choose(8, size) * 2)
      checkRows(generate(full, 100, strategy, size), full, size, 100)
    }
  }
  assert.deepEqual(generate({ red: range(5), blue: [1] }, 2, 'random'), [])
  assert.deepEqual(generate({ red: range(6), blue: [] }, 2, 'balanced'), [])
  assert.deepEqual(generate({ red: range(6), blue: [1] }, 2, 'spread', 7), [])
})

test('三区均匀分配，统计不改变原号码顺序', () => {
  const rows = generate({ red: range(33), blue: range(16) }, 10, 'spread')
  for (const row of rows) assert.deepEqual(stats(row.red).zones, [2, 2, 2])
  const red = [33, 12, 11, 23, 10, 22]
  assert.deepEqual(stats(red), { sum: 111, odd: 3, zones: [2, 2, 2], run: 3, span: 23 })
  assert.equal(red[0], 33)
  assert.deepEqual(stats([]), { sum: 0, odd: 0, zones: [0, 0, 0], run: 0, span: 0 })
})

test('小复式展开去重按完整红蓝组合区分', () => {
  const first = { red: range(7), blue: [2] }
  const second = { red: [8, 6, 5, 4, 3, 2, 1], blue: [2] }
  assert.equal(expand([first]).length, 7)
  assert.equal(expand([first, second, first]).length, 13)
  assert.equal(expand([first, { ...second, blue: [3] }]).length, 14)
  assert.equal(expand([{ red: range(7), blue: [2, 4] }]).length, 14)
  assert.throws(() => expand([{ red: range(5), blue: [1] }]))
})

test('粘贴支持中文标点、换行和全角数字，拒绝越界、重复和非整数', () => {
  assert.deepEqual(parseNumbers('　 ', 33), [])
  assert.deepEqual(parseNumbers('０８，02、05\n12 13', 16), original.blue)
  for (const bad of ['1 01', '0', '34', '001', '-1', '2.5', '01 A', ',,,']) {
    assert.throws(() => parseNumbers(bad, 33))
  }
  assert.throws(() => parseNumbers('17', 16))
  assert.deepEqual(randomPool(33, 16), { red: range(33), blue: range(16) })
  assert.throws(() => randomPool(34, 1))
  assert.throws(() => generate({ red: range(6), blue: [2, 2] }, 1, 'random'))
  for (const count of [0, -1, 1.5, 101, NaN]) {
    assert.throws(() => generate(original, count, 'balanced'))
    assert.throws(() => filtered(all, count))
  }
})

test('窄条件覆盖所有可行结果，不足时返回实际条数', () => {
  for (const [sum, red] of [
    [21, range(6)],
    [183, [28, 29, 30, 31, 32, 33]],
  ] as const) {
    const values = filtered({ ...all, minSum: sum, maxSum: sum }, 100)
    checkRows(values, { red: [...red], blue: range(16) }, 6, 16)
  }
  assert.deepEqual(filtered({ ...all, odd: 0, include: [1] }, 5), [])
  assert.deepEqual(filtered({ ...all, maxRun: 1, include: [2, 3] }, 5), [])
  assert.deepEqual(filtered({ ...all, exclude: range(28) }, 100), [])
  assert.throws(() => filtered({ ...all, include: [3], exclude: [3] }, 1))
  assert.throws(() => filtered({ ...all, minSum: 180, maxSum: 90 }, 1))
})

test('复合条件同时约束和值、奇偶、必选、排除与最长连号', () => {
  const filters = { minSum: 99, maxSum: 105, odd: 3, include: [4, 33], exclude: [5, 10, 32], maxRun: 1 }
  const rows = filtered(filters, 100)
  checkRows(rows, { red: range(33), blue: range(16) }, 6, 100)
  for (const { red } of rows) {
    const { sum, odd, run } = stats(red)
    assert.ok(sum >= 99 && sum <= 105)
    assert.equal(odd, 3)
    assert.equal(run, 1)
    assert.ok(filters.include.every((n) => red.includes(n)))
    assert.ok(!filters.exclude.some((n) => red.includes(n)))
  }
})
