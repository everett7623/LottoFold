import type { GameId, GameModel } from './models.ts'

export type { GameId, GameModel }

export interface GameDefinition {
  id: GameId
  name: string
  model: GameModel
  key: 'period' | 'matchId'
  keyLabel: string
  lookupFilters: readonly string[]
  resultFields: readonly string[]
  resultShape: string
}
