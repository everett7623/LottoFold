/** 三种记录模型的结果形状。查阅、核对、统计都读这些类型，不各自保存一份历史。 */

export type GameModel = 'lotto-period' | 'sport-issue' | 'sport-match'

export type GameId = 'ssq' | 'dlt' | 'kl8' | 'fc3d' | 'pl3' | 'pl5' | 'jczq' | 'jclq' | 'sfc14'

export interface SsqResult {
  red: number[]
  blue: number[]
}

export interface DltResult {
  front: number[]
  back: number[]
}

export interface Kl8Result {
  numbers: number[]
}

export interface DigitsResult {
  digits: number[]
}

export type LottoResult = SsqResult | DltResult | Kl8Result | DigitsResult

export interface LottoPeriodRecord {
  period: string
  date: string
  result: LottoResult
  luckyRule?: boolean
}

export type SfcOutcome = '3' | '1' | '0' | null

export interface SfcMatch {
  index: number
  home: string
  away: string
  result: SfcOutcome
}

export interface SportIssueRecord {
  period: string
  date: string
  result: { matches: SfcMatch[] }
}

export type JczqSpf = '胜' | '平' | '负' | null
export type JclqWinner = '主胜' | '主负' | null

export interface JczqResult {
  home: string
  away: string
  homeScore: number | null
  awayScore: number | null
  spf: JczqSpf
}

export interface JclqResult {
  home: string
  away: string
  homeScore: number | null
  awayScore: number | null
  winner: JclqWinner
}

export interface SportMatchRecord {
  matchId: string
  date: string
  league?: string
  result: JczqResult | JclqResult
}

export type GameRecord = LottoPeriodRecord | SportIssueRecord | SportMatchRecord

export interface GameSnapshot {
  gameId: GameId
  model: GameModel
  version: string
  updatedAt: string | null
  sourceNote: string
  recordCount: number
  records: GameRecord[]
}

export type IndexStatus = 'ready' | 'empty'

export interface GameIndexEntry {
  game: GameId
  model: GameModel
  status: IndexStatus
  recordCount: number
  earliestKey: string | null
  latestKey: string | null
  date: string | null
  dataVersion: string
  cutoff: string | null
  bytes: number
}

export interface DataIndex {
  version: string
  games: GameIndexEntry[]
}
