import type { GameDefinition, GameId, GameModel } from './types.ts'

export type { GameDefinition, GameId, GameModel }

export const games: readonly GameDefinition[] = [
  {
    id: 'ssq',
    name: '双色球',
    model: 'lotto-period',
    key: 'period',
    keyLabel: '期号',
    lookupFilters: ['period', 'year', 'adjacent'],
    resultFields: ['red', 'blue'],
    resultShape: '{ red: number[6], blue: number[1] }',
  },
  {
    id: 'dlt',
    name: '大乐透',
    model: 'lotto-period',
    key: 'period',
    keyLabel: '期号',
    lookupFilters: ['period', 'year', 'adjacent'],
    resultFields: ['front', 'back'],
    resultShape: '{ front: number[5], back: number[2] }',
  },
  {
    id: 'kl8',
    name: '快乐8',
    model: 'lotto-period',
    key: 'period',
    keyLabel: '期号',
    lookupFilters: ['period', 'year', 'adjacent'],
    resultFields: ['numbers'],
    resultShape: '{ numbers: number[20] }',
  },
  {
    id: 'fc3d',
    name: '福彩3D',
    model: 'lotto-period',
    key: 'period',
    keyLabel: '期号',
    lookupFilters: ['period', 'year', 'adjacent'],
    resultFields: ['digits'],
    resultShape: '{ digits: [d, d, d] }',
  },
  {
    id: 'pl3',
    name: '排列3',
    model: 'lotto-period',
    key: 'period',
    keyLabel: '期号',
    lookupFilters: ['period', 'year', 'adjacent'],
    resultFields: ['digits'],
    resultShape: '{ digits: [d, d, d] }',
  },
  {
    id: 'pl5',
    name: '排列5',
    model: 'lotto-period',
    key: 'period',
    keyLabel: '期号',
    lookupFilters: ['period', 'year', 'adjacent'],
    resultFields: ['digits'],
    resultShape: '{ digits: [d, d, d, d, d] }',
  },
  {
    id: 'jczq',
    name: '竞彩足球',
    model: 'sport-match',
    key: 'matchId',
    keyLabel: '场次',
    lookupFilters: ['date', 'matchId', 'team'],
    resultFields: ['home', 'away', 'homeScore', 'awayScore', 'spf'],
    resultShape: "{ home, away, homeScore, awayScore, spf: '胜' | '平' | '负' | null }",
  },
  {
    id: 'jclq',
    name: '竞彩篮球',
    model: 'sport-match',
    key: 'matchId',
    keyLabel: '场次',
    lookupFilters: ['date', 'matchId', 'team'],
    resultFields: ['home', 'away', 'homeScore', 'awayScore', 'winner'],
    resultShape: "{ home, away, homeScore, awayScore, winner: '主胜' | '主负' | null }",
  },
  {
    id: 'sfc14',
    name: '传统足彩14场',
    model: 'sport-issue',
    key: 'period',
    keyLabel: '期号',
    lookupFilters: ['period', 'year', 'adjacent'],
    resultFields: ['matches'],
    resultShape: "{ matches: Match[14] }",
  },
]

export const gameIds = games.map((game) => game.id)

export function gameById(id: string): GameDefinition | undefined {
  return games.find((game) => game.id === id)
}

export function gameByName(name: string): GameDefinition | undefined {
  return games.find((game) => game.name === name)
}

export function isGameId(id: string): id is GameId {
  return gameIds.includes(id as GameId)
}
