import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { games, gameIds } from '../src/games/registry.ts'
import { gameInclusion, UNCOLLECTED } from '../src/data/load.ts'
import type { DataIndex, GameSnapshot } from '../src/games/models.ts'

const expected = [
  ['ssq', '双色球', 'lotto-period'],
  ['dlt', '大乐透', 'lotto-period'],
  ['kl8', '快乐8', 'lotto-period'],
  ['fc3d', '福彩3D', 'lotto-period'],
  ['pl3', '排列3', 'lotto-period'],
  ['pl5', '排列5', 'lotto-period'],
  ['jczq', '竞彩足球', 'sport-match'],
  ['jclq', '竞彩篮球', 'sport-match'],
  ['sfc14', '传统足彩14场', 'sport-issue'],
] as const

test('注册表覆盖当前全部玩法，并拆开竞彩足球和竞彩篮球', () => {
  assert.deepEqual(
    games.map((game) => [game.id, game.name, game.model]),
    expected.map((row) => [...row]),
  )
  assert.equal(new Set(gameIds).size, 9)
})

test('空快照不含记录，索引全部标记 empty', () => {
  const index = JSON.parse(readFileSync(new URL('../data/index.json', import.meta.url), 'utf8')) as DataIndex
  assert.equal(index.games.length, 9)
  for (const game of games) {
    const snapshot = JSON.parse(
      readFileSync(new URL('../data/games/' + game.id + '.json', import.meta.url), 'utf8'),
    ) as GameSnapshot
    const row = index.games.find((item) => item.game === game.id)
    assert.equal(snapshot.gameId, game.id)
    assert.equal(snapshot.model, game.model)
    assert.equal(snapshot.recordCount, 0)
    assert.deepEqual(snapshot.records, [])
    assert.equal(row?.status, 'empty')
    assert.equal(row?.recordCount, 0)
  }
})

test('没有快照的游戏显示未收录', () => {
  const index = JSON.parse(readFileSync(new URL('../data/index.json', import.meta.url), 'utf8')) as DataIndex
  const snapshots = Object.fromEntries(
    games.map((game) => [
      game.id,
      JSON.parse(readFileSync(new URL('../data/games/' + game.id + '.json', import.meta.url), 'utf8')),
    ]),
  )
  const rows = gameInclusion(index, snapshots)
  assert.equal(rows.length, 9)
  for (const row of rows) {
    assert.equal(row.label, UNCOLLECTED)
    assert.equal(row.status, 'empty')
    assert.equal(row.recordCount, 0)
  }
})

test('数据校验脚本通过空快照', () => {
  const result = spawnSync(process.execPath, ['scripts/validate-data'], {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /数据校验通过/)
})
