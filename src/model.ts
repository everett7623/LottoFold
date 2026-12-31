import { expand, type PickSet } from './engine.ts'

export const original: PickSet = {
  red: [1, 3, 4, 6, 7, 9, 10, 12, 13, 15, 18, 19, 21, 22, 24, 26, 27, 29, 31, 33],
  blue: [2, 5, 8, 11, 15],
}

export const pad = (n: number) => String(n).padStart(2, '0')
export const format = (n: number) => n.toLocaleString('zh-CN')
export const line = (p: PickSet) => p.red.map(pad).join(' ') + ' + ' + p.blue.map(pad).join(' ')
export const asText = (rows: PickSet[]) => rows.map(line).join('\n')
export const clone = (p: PickSet) => ({ red: [...p.red], blue: [...p.blue] })
export const total = (rows: PickSet[]) => rows.reduce((sum, p) => sum + (p.red.length === 7 ? 7 : 1), 0)
export const costs = (rows: PickSet[]) => format(total(rows)) + ' 注 · ' + format(2 * total(rows)) + ' 元'
export function percent(part: number, all: number) {
  if (!all || !part) return '0%'
  if (part === all) return '100%'
  const n = (100 * part) / all
  if (n < 0.0001) return '<0.0001%'
  if (n > 99.9999 && n < 100) return '>99.9999%'
  return Number(n.toFixed(n < 1 || n > 99 ? 4 : 2)) + '%'
}

export interface Collection {
  id: string
  date: string
  name: string
  rows: PickSet[]
  pool?: boolean
}

export interface RecordEntry extends Collection {
  draw: PickSet
  lucky: boolean
}

export const awards = ['一等奖', '二等奖', '三等奖', '四等奖', '五等奖', '六等奖', '福运奖', '未中奖']
export function prize(red: number, blue: boolean, lucky: boolean) {
  if (red === 6) return blue ? 0 : 1
  if (red === 5) return blue ? 2 : 3
  if (red === 4) return blue ? 3 : 4
  if (red === 3 && blue) return 4
  if (blue) return 5
  return red === 3 && lucky ? 6 : 7
}

export function judge(rows: PickSet[], draw: PickSet, lucky: boolean) {
  // 复式按每张分别展开，不把不同票里重复支付的单式注合并。
  const bets = rows.flatMap((p) => (p.red.length === 7 ? expand([p]) : [p]))
  const details = bets.map((p) => {
    const red = p.red.filter((n) => draw.red.includes(n)).length
    const blue = p.blue[0] === draw.blue[0]
    const level = prize(red, blue, lucky)
    return { pick: p, red, blue, level }
  })
  const counts = awards.map((_, i) => details.filter((b) => b.level === i).length)
  const hits = bets.length - counts[7]
  const best = awards[counts.findIndex((n) => n > 0)]
  return { details, counts, hits, best, size: bets.length }
}

function validNumbers(arr: unknown, max: number) {
  return (
    Array.isArray(arr) &&
    arr.length > 0 &&
    arr.length <= max &&
    new Set(arr).size === arr.length &&
    arr.every((n) => Number.isInteger(n) && n > 0 && n <= max)
  )
}
function validPick(p: PickSet, pool = false) {
  return (
    !!p &&
    validNumbers(p.red, 33) &&
    validNumbers(p.blue, 16) &&
    p.red.length >= 6 &&
    (pool || (p.red.length <= 7 && p.blue.length === 1))
  )
}
export function isCollection(c: Collection) {
  return (
    !!c &&
    typeof c.id === 'string' &&
    typeof c.date === 'string' &&
    typeof c.name === 'string' &&
    Array.isArray(c.rows) &&
    c.rows.length > 0 &&
    c.rows.length <= 100 &&
    c.rows.every((p) => validPick(p, c.pool))
  )
}
export function isRecord(c: RecordEntry) {
  return (
    isCollection(c) && !c.pool && validPick(c.draw) && c.draw.red.length === 6 && typeof c.lucky === 'boolean'
  )
}
