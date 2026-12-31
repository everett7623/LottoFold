import { atRank, choose, sampleIndices } from './engine.ts'

export interface Zone {
  label: string
  options: string[]
  need: number
}

export function randomZones(zones: Zone[]) {
  return zones.map(({ options, need }) =>
    sampleIndices(options.length, need + (options.length > 20 ? 3 : 1)).map((i) => options[i]),
  )
}

export function combinations(zones: Zone[], selected: string[][]) {
  const counts = zones.map(({ need }, i) => choose(selected[i].length, need))
  const total = counts.reduce((a, b) => a * b, 1)
  const separator = zones.length === 2 ? ' + ' : ' '
  return {
    total,
    generate(amount: number) {
      // 每个分区独立计数，用混合进制将总序号拆成各区的组合序号。
      const indices = selected.map((pool) => pool.map((_, i) => i))
      return sampleIndices(total, amount).map((index) => {
        const parts = zones.map(({ need }, i) => {
          const rank = index % counts[i]
          index = Math.floor(index / counts[i])
          return atRank(indices[i], need, rank)
            .map((j) => selected[i][j])
            .sort()
            .join(' ')
        })
        return parts.join(separator)
      })
    },
  }
}
