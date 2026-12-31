import type { DataIndex, GameIndexEntry, GameSnapshot, GameId } from '../games/models.ts'
import { games } from '../games/registry.ts'

export const UNCOLLECTED = '未收录'

export function inclusionLabel(entry: GameIndexEntry | undefined): string {
  if (!entry || entry.status !== 'ready' || entry.recordCount < 1) return UNCOLLECTED
  return '已收录'
}

export function indexEntry(index: DataIndex, gameId: GameId): GameIndexEntry | undefined {
  return index.games.find((row) => row.game === gameId)
}

export function gameInclusion(
  index: DataIndex,
  snapshots: Partial<Record<GameId, GameSnapshot>>,
): Array<{
  id: GameId
  name: string
  model: GameIndexEntry['model']
  status: GameIndexEntry['status']
  label: string
  recordCount: number
  cutoff: string | null
  latestKey: string | null
}> {
  return games.map((game) => {
    const entry = indexEntry(index, game.id)
    const snapshot = snapshots[game.id]
    const empty =
      !entry ||
      entry.status === 'empty' ||
      entry.recordCount < 1 ||
      !snapshot ||
      snapshot.recordCount < 1 ||
      snapshot.records.length < 1
    return {
      id: game.id,
      name: game.name,
      model: game.model,
      status: empty ? 'empty' : 'ready',
      label: empty ? UNCOLLECTED : '已收录',
      recordCount: empty ? 0 : entry.recordCount,
      cutoff: empty ? null : entry.cutoff,
      latestKey: empty ? null : entry.latestKey,
    }
  })
}
