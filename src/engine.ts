export type PickSet = { red: number[]; blue: number[] }
export type Strategy = 'balanced' | 'spread' | 'random'
export type Filters = {
  minSum: number
  maxSum: number
  odd: number | null
  maxRun: number
  include: number[]
  exclude: number[]
}

const ascending = (a: number, b: number) => a - b
const zone = (n: number) => Math.floor((n - 1) / 11)

export function choose(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || k > n) return 0
  let value = 1
  for (let i = 1; i <= Math.min(k, n - k); i++) value = (value * (n - i + 1)) / i
  return value
}

function validate(numbers: number[], max: number) {
  const seen = new Set<number>()
  for (const n of numbers) {
    if (!Number.isInteger(n) || n < 1 || n > max) throw new Error(`号码须为 1～${max} 的整数`)
    if (seen.has(n)) throw new Error(`号码 ${n} 重复，请检查`)
    seen.add(n)
  }
}

function checkCount(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error('生成数量须为 1～100 的整数')
}

export function parseNumbers(text: string, max: number): number[] {
  if (!text.trim()) return []
  const parts = text
    .replace(/[０-９]/g, (ch) => String(ch.charCodeAt(0) - 0xff10))
    .split(/[\s,，、;；|｜+＋/／]+/)
    .filter(Boolean)
  if (!parts.length || parts.some((s) => !/^\d{1,2}$/.test(s))) {
    throw new Error('请输入一至两位数字，用空格或逗号分隔')
  }
  const numbers = parts.map(Number)
  validate(numbers, max)
  return numbers
}

// 只保存洗牌过程中发生交换的下标，无需构建完整的组合列表。
export function sampleIndices(total: number, count: number): number[] {
  const swap = new Map<number, number>()
  return Array.from({ length: Math.min(total, count) }, (_, i) => {
    const last = total - i - 1
    const index = Math.floor(Math.random() * (last + 1))
    const value = swap.get(index) ?? index
    swap.set(index, swap.get(last) ?? last)
    return value
  })
}

export function randomPool(redCount: number, blueCount: number): PickSet {
  function draw(count: number, max: number) {
    if (!Number.isInteger(count) || count < 0 || count > max) throw new Error(`选号数量须为 0～${max} 的整数`)
    return sampleIndices(max, count)
      .map((i) => i + 1)
      .sort(ascending)
  }
  return { red: draw(redCount, 33), blue: draw(blueCount, 16) }
}

export function stats(red: number[]) {
  const sorted = [...red].sort(ascending)
  const zones = [0, 0, 0]
  let sum = 0,
    odd = 0,
    run = 0,
    consecutive = 0
  sorted.forEach((n, i) => {
    sum += n
    odd += n % 2
    zones[zone(n)]++
    consecutive = n === sorted[i - 1] + 1 ? consecutive + 1 : 1
    run = Math.max(run, consecutive)
  })
  return { sum, odd, zones, run, span: sorted.length ? sorted[sorted.length - 1] - sorted[0] : 0 }
}

// 按字典序取第 rank 个组合，跳过不含目标的整段分支。
export function atRank(pool: number[], size: number, rank: number): number[] {
  const result: number[] = []
  for (let i = 0; i < pool.length && result.length < size; i++) {
    const block = choose(pool.length - i - 1, size - result.length - 1)
    if (rank < block) result.push(pool[i])
    else rank -= block
  }
  return result.sort(ascending)
}

function singles(red: number[]) {
  if (red.length === 6) return [red]
  if (red.length === 7) return red.map((_, i) => red.filter((_, j) => i !== j))
  throw new Error('每行须含 6 个或 7 个红球')
}

export function expand(rows: PickSet[]): PickSet[] {
  const result = new Map<string, PickSet>()
  for (const { red, blue } of rows) {
    validate(red, 33)
    validate(blue, 16)
    for (const group of singles([...red].sort(ascending))) {
      for (const b of blue) result.set(`${group}+${b}`, { red: group, blue: [b] })
    }
  }
  return [...result.values()]
}

// 从使用次数最少的号码中抽取。分区模式按各区的第一个、第二个……依次取号。
function rotate(pool: number[], size: number, uses: number[], spread: boolean) {
  const ordered = sampleIndices(pool.length, pool.length)
    .map((i) => pool[i])
    .sort((a, b) => uses[a] - uses[b])
  if (!spread) return ordered.slice(0, size).sort(ascending)
  const depths = [0, 0, 0]
  return ordered
    .map((n) => ({ n, depth: depths[zone(n)]++ }))
    .sort((a, b) => a.depth - b.depth)
    .slice(0, size)
    .map((x) => x.n)
    .sort(ascending)
}

// 去重后偶尔会打破均衡。高频号比低频号多出现至少两次时，
// 必有一注替换后不会重号，且每次替换都会缩小频次的平方和。
function rebalance(rows: PickSet[], pool: PickSet, uses: number[], seen: Set<string>[]) {
  const order = [...pool.red]
  while (rows.length) {
    order.sort((a, b) => uses[a] - uses[b])
    const low = order[0],
      high = order[order.length - 1]
    if (uses[high] - uses[low] < 2) return
    const changed = rows.some((row) => {
      if (!row.red.includes(high) || row.red.includes(low)) return false
      const keys = seen[pool.blue.indexOf(row.blue[0])]
      const replacement = row.red.map((n) => (n === high ? low : n)).sort(ascending)
      if (keys.has(replacement.join())) return false
      keys.delete(row.red.join())
      keys.add(replacement.join())
      row.red = replacement
      uses[low]++
      uses[high]--
      return true
    })
    if (!changed) return
  }
}

export function generate(pool: PickSet, count: number, strategy: Strategy, size: 6 | 7 = 6): PickSet[] {
  checkCount(count)
  validate(pool.red, 33)
  validate(pool.blue, 16)
  const combinations = choose(pool.red.length, size)
  const limit = Math.min(count, combinations * pool.blue.length)
  const uses = Array<number>(34).fill(0)
  const seen = pool.blue.map(() => new Set<string>())
  const covered = pool.blue.map(() => new Set<string>())
  const rows: PickSet[] = []
  const random = strategy === 'random'
  const spread = strategy === 'spread'

  for (let i = 0; i < limit; i++) {
    const available = pool.blue.map((_, j) => j).filter((j) => seen[j].size < combinations)
    const b = random ? available[Math.floor(Math.random() * available.length)] : i % pool.blue.length
    let best: number[] = []
    let bestScore = Infinity
    function consider(red: number[]) {
      if (seen[b].has(red.join())) return
      const overlap = size === 7 ? singles(red).filter((group) => covered[b].has(group.join())).length : 0
      const zones = spread ? stats(red).zones : [0]
      const difference = Math.max(...zones) - Math.min(...zones)
      const frequency = random ? 0 : red.reduce((sum, n) => sum + uses[n], 0)
      // 单行累计频次小于 700，分区差不超过 7。优先避免重注，再考虑分区、频次。
      const score = overlap * 10000 + difference * 1000 + frequency
      if (score < bestScore) {
        best = red
        bestScore = score
      }
    }
    if (!random) {
      for (let t = 0; t < 16; t++) consider(rotate(pool.red, size, uses, spread))
    }
    if (!best.length || bestScore >= 10000) {
      // 抽取的不同序号多于已用组合数，即使仅剩一行也一定能选到。
      for (const rank of sampleIndices(combinations, seen[b].size + 24)) {
        consider(atRank(pool.red, size, rank))
        if (bestScore === 0) break
      }
    }
    seen[b].add(best.join())
    if (size === 7) singles(best).forEach((group) => covered[b].add(group.join()))
    best.forEach((n) => uses[n]++)
    rows.push({ red: best, blue: [pool.blue[b]] })
  }
  if (strategy === 'balanced' && size === 6) rebalance(rows, pool, uses, seen)
  return rows
}

// 用剩余位置、待选个数、当前和值、奇数个数和连续长度记录子问题。
// 先计数再按随机序号取值，让很窄的条件也能找到全部可用结果。
export function filtered(filters: Filters, count: number): PickSet[] {
  checkCount(count)
  const { minSum, maxSum, odd, maxRun, include, exclude } = filters
  validate(include, 33)
  validate(exclude, 33)
  if (include.length > 6) throw new Error('必选红球不能超过 6 个')
  if (include.some((n) => exclude.includes(n))) throw new Error('必选与排除号码不能重复')
  if (!Number.isInteger(minSum) || !Number.isInteger(maxSum) || minSum > maxSum) {
    throw new Error('和值范围须为整数，且下限不能大于上限')
  }
  if (odd !== null && (!Number.isInteger(odd) || odd < 0 || odd > 6)) throw new Error('奇数个数须为 0～6')
  if (!Number.isInteger(maxRun) || maxRun < 1 || maxRun > 6) throw new Error('最长连号须为 1～6')

  type State = { n: number; left: number; sum: number; odds: number; run: number }
  const initial: State = { n: 1, left: 6, sum: 0, odds: 0, run: 0 }
  const lastRequired = Math.max(0, ...include)
  const memo = new Map<string, number>()
  function take(p: State): State | null {
    if (exclude.includes(p.n) || p.run >= maxRun) return null
    return {
      n: p.n + 1,
      left: p.left - 1,
      sum: p.sum + p.n,
      odds: odd === null ? 0 : p.odds + (p.n % 2),
      run: maxRun === 6 ? 0 : p.run + 1,
    }
  }
  function skip(p: State): State {
    return { ...p, n: p.n + 1, run: 0 }
  }
  function ways(p: State | null): number {
    if (!p) return 0
    const { n, left, sum, odds, run } = p
    if (left > 34 - n || sum > maxSum) return 0
    if (odd !== null && (odds > odd || odds + left < odd)) return 0
    if (left === 0) return n > lastRequired && sum >= minSum ? 1 : 0
    if (sum + (left * (2 * n + left - 1)) / 2 > maxSum || sum + (left * (67 - left)) / 2 < minSum) return 0
    const key = [n, left, sum, odds, run].join()
    const cached = memo.get(key)
    if (cached !== undefined) return cached
    const total = ways(take(p)) + (include.includes(n) ? 0 : ways(skip(p)))
    memo.set(key, total)
    return total
  }
  return sampleIndices(ways(initial) * 16, count).map((index) => {
    const red: number[] = []
    let rank = Math.floor(index / 16)
    let p = initial
    while (p.left > 0) {
      const next = take(p)
      const block = ways(next)
      if (next && rank < block) {
        red.push(p.n)
        p = next
      } else {
        rank -= block
        p = skip(p)
      }
    }
    return { red, blue: [(index % 16) + 1] }
  })
}
