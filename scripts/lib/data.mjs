import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
export const gamesDir = join(root, 'data/games')
export const indexPath = join(root, 'data/index.json')

export const registry = [
  { id: 'ssq', name: '双色球', model: 'lotto-period', key: 'period' },
  { id: 'dlt', name: '大乐透', model: 'lotto-period', key: 'period' },
  { id: 'kl8', name: '快乐8', model: 'lotto-period', key: 'period' },
  { id: 'fc3d', name: '福彩3D', model: 'lotto-period', key: 'period' },
  { id: 'pl3', name: '排列3', model: 'lotto-period', key: 'period' },
  { id: 'pl5', name: '排列5', model: 'lotto-period', key: 'period' },
  { id: 'jczq', name: '竞彩足球', model: 'sport-match', key: 'matchId' },
  { id: 'jclq', name: '竞彩篮球', model: 'sport-match', key: 'matchId' },
  { id: 'sfc14', name: '传统足彩14场', model: 'sport-issue', key: 'period' },
]

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function snapshotPath(id) {
  return join(gamesDir, id + '.json')
}

export function fileBytes(path) {
  return statSync(path).size
}

export function listSnapshotFiles() {
  try {
    return readdirSync(gamesDir).filter((name) => name.endsWith('.json'))
  } catch {
    return []
  }
}

function fail(errors, message) {
  errors.push(message)
}

function uniqueSorted(values) {
  return [...values].sort((a, b) => a - b)
}

function sameList(a, b) {
  return a.length === b.length && a.every((n, i) => n === b[i])
}

function isInt(n) {
  return Number.isInteger(n)
}

function uniqueInts(list, count, min, max, label, errors, where) {
  if (!Array.isArray(list) || list.length !== count) {
    fail(errors, where + '：' + label + '数量应为 ' + count)
    return
  }
  if (list.some((n) => !isInt(n) || n < min || n > max)) {
    fail(errors, where + '：' + label + '超出 ' + min + '–' + max)
    return
  }
  if (new Set(list).size !== list.length) fail(errors, where + '：' + label + '有重复')
  if (!sameList(list, uniqueSorted(list))) fail(errors, where + '：' + label + '未按升序排列')
}

function digits(list, count, errors, where) {
  if (!Array.isArray(list) || list.length !== count) {
    fail(errors, where + '：位数应为 ' + count)
    return
  }
  if (list.some((n) => !isInt(n) || n < 0 || n > 9)) fail(errors, where + '：每位须为 0–9')
}

function checkDate(date, errors, where) {
  if (typeof date !== 'string' || !DATE.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z'))) {
    fail(errors, where + '：日期须为 YYYY-MM-DD')
  }
}

function checkLotto(game, record, errors, where) {
  if (typeof record.period !== 'string' || !record.period.trim()) fail(errors, where + '：期号不能为空')
  checkDate(record.date, errors, where)
  const result = record.result
  if (!result || typeof result !== 'object') {
    fail(errors, where + '：缺少结果')
    return
  }
  if (game.id === 'ssq') {
    uniqueInts(result.red, 6, 1, 33, '红球', errors, where)
    uniqueInts(result.blue, 1, 1, 16, '蓝球', errors, where)
    if (record.luckyRule != null && typeof record.luckyRule !== 'boolean') {
      fail(errors, where + '：luckyRule 须为布尔值')
    }
  } else if (game.id === 'dlt') {
    uniqueInts(result.front, 5, 1, 35, '前区', errors, where)
    uniqueInts(result.back, 2, 1, 12, '后区', errors, where)
  } else if (game.id === 'kl8') {
    uniqueInts(result.numbers, 20, 1, 80, '开奖号码', errors, where)
  } else if (game.id === 'fc3d' || game.id === 'pl3') {
    digits(result.digits, 3, errors, where)
  } else if (game.id === 'pl5') {
    digits(result.digits, 5, errors, where)
  }
}

function checkSportIssue(record, errors, where) {
  if (typeof record.period !== 'string' || !record.period.trim()) fail(errors, where + '：期号不能为空')
  checkDate(record.date, errors, where)
  const matches = record.result?.matches
  if (!Array.isArray(matches) || matches.length !== 14) {
    fail(errors, where + '：须包含 14 场赛果')
    return
  }
  matches.forEach((match, i) => {
    const at = where + ' 第' + (i + 1) + '场'
    if (match?.index !== i + 1) fail(errors, at + '：场次序号应为 ' + (i + 1))
    if (typeof match?.home !== 'string' || !match.home.trim()) fail(errors, at + '：缺少主队')
    if (typeof match?.away !== 'string' || !match.away.trim()) fail(errors, at + '：缺少客队')
    if (![null, '3', '1', '0'].includes(match?.result)) fail(errors, at + '：赛果只能是 3、1、0 或 null')
  })
}

function scores(result, errors, where) {
  const home = result?.homeScore
  const away = result?.awayScore
  const homeEmpty = home == null
  const awayEmpty = away == null
  if (homeEmpty !== awayEmpty) fail(errors, where + '：主客比分须同时有值或同时为空')
  if (!homeEmpty && (!isInt(home) || home < 0 || !isInt(away) || away < 0)) {
    fail(errors, where + '：比分须为非负整数')
  }
  return { home, away, known: !homeEmpty && !awayEmpty && isInt(home) && isInt(away) }
}

function checkSportMatch(game, record, errors, where) {
  if (typeof record.matchId !== 'string' || !record.matchId.trim()) fail(errors, where + '：场次编号不能为空')
  checkDate(record.date, errors, where)
  const result = record.result
  if (!result || typeof result !== 'object') {
    fail(errors, where + '：缺少结果')
    return
  }
  if (typeof result.home !== 'string' || !result.home.trim()) fail(errors, where + '：缺少主队')
  if (typeof result.away !== 'string' || !result.away.trim()) fail(errors, where + '：缺少客队')
  const { home, away, known } = scores(result, errors, where)
  if (game.id === 'jczq') {
    if (![null, '胜', '平', '负'].includes(result.spf)) fail(errors, where + '：胜平负只能是 胜、平、负 或 null')
    if (known && result.spf != null) {
      const expected = home > away ? '胜' : home < away ? '负' : '平'
      if (result.spf !== expected) fail(errors, where + '：比分与胜平负互相矛盾')
    }
  } else {
    if (![null, '主胜', '主负'].includes(result.winner)) {
      fail(errors, where + '：胜负只能是 主胜、主负 或 null')
    }
    if (known && result.winner != null) {
      if (home === away) fail(errors, where + '：篮球比分不能打平')
      const expected = home > away ? '主胜' : '主负'
      if (result.winner !== expected) fail(errors, where + '：比分与胜负互相矛盾')
    }
  }
}

export function recordKey(game, record) {
  return game.key === 'matchId' ? record.matchId : record.period
}

export function validateSnapshot(game, snapshot, errors) {
  const where = game.id
  if (!snapshot || typeof snapshot !== 'object') {
    fail(errors, where + '：快照不是对象')
    return
  }
  if (snapshot.gameId !== game.id) fail(errors, where + '：gameId 与注册表不一致')
  if (snapshot.model !== game.model) fail(errors, where + '：model 与注册表不一致')
  if (typeof snapshot.version !== 'string' || !snapshot.version) fail(errors, where + '：缺少 version')
  if (snapshot.updatedAt != null && typeof snapshot.updatedAt !== 'string') {
    fail(errors, where + '：updatedAt 须为字符串或 null')
  }
  if (typeof snapshot.sourceNote !== 'string') fail(errors, where + '：缺少 sourceNote')
  if (!Array.isArray(snapshot.records)) {
    fail(errors, where + '：records 须为数组')
    return
  }
  if (snapshot.recordCount !== snapshot.records.length) {
    fail(errors, where + '：recordCount 与 records 长度不一致')
  }
  if (snapshot.records.length === 0 && snapshot.version !== 'empty' && snapshot.recordCount === 0) {
    // 空快照允许 version 为 empty，也允许后续版本号；只要没有记录即可。
  }
  const keys = new Set()
  snapshot.records.forEach((record, i) => {
    const at = where + '[' + i + ']'
    if (game.model === 'lotto-period') checkLotto(game, record, errors, at)
    else if (game.model === 'sport-issue') checkSportIssue(record, errors, at)
    else checkSportMatch(game, record, errors, at)
    const key = recordKey(game, record)
    if (typeof key === 'string' && key) {
      if (keys.has(key)) fail(errors, at + '：期号或场次重复 ' + key)
      keys.add(key)
    }
  })
}

export function summarize(game, snapshot, bytes) {
  const records = Array.isArray(snapshot.records) ? snapshot.records : []
  if (!records.length) {
    return {
      game: game.id,
      model: game.model,
      status: 'empty',
      recordCount: 0,
      earliestKey: null,
      latestKey: null,
      date: null,
      dataVersion: snapshot.version || 'empty',
      cutoff: null,
      bytes,
    }
  }
  const ordered = [...records].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1
    return String(recordKey(game, a)).localeCompare(String(recordKey(game, b)))
  })
  const first = ordered[0]
  const last = ordered[ordered.length - 1]
  const latestKey = game.model === 'sport-match' ? last.date : recordKey(game, last)
  const earliestKey = game.model === 'sport-match' ? first.date : recordKey(game, first)
  return {
    game: game.id,
    model: game.model,
    status: 'ready',
    recordCount: records.length,
    earliestKey,
    latestKey,
    date: last.date,
    dataVersion: snapshot.version,
    cutoff: last.date,
    bytes,
  }
}
