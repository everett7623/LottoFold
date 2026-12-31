import indexJson from '../../data/index.json'
import ssq from '../../data/games/ssq.json'
import dlt from '../../data/games/dlt.json'
import kl8 from '../../data/games/kl8.json'
import fc3d from '../../data/games/fc3d.json'
import pl3 from '../../data/games/pl3.json'
import pl5 from '../../data/games/pl5.json'
import jczq from '../../data/games/jczq.json'
import jclq from '../../data/games/jclq.json'
import sfc14 from '../../data/games/sfc14.json'
import type { DataIndex, GameId, GameSnapshot } from '../games/models'
import { gameInclusion } from './load'

export const index = indexJson as DataIndex

export const snapshots: Record<GameId, GameSnapshot> = {
  ssq: ssq as GameSnapshot,
  dlt: dlt as GameSnapshot,
  kl8: kl8 as GameSnapshot,
  fc3d: fc3d as GameSnapshot,
  pl3: pl3 as GameSnapshot,
  pl5: pl5 as GameSnapshot,
  jczq: jczq as GameSnapshot,
  jclq: jclq as GameSnapshot,
  sfc14: sfc14 as GameSnapshot,
}

export const catalog = gameInclusion(index, snapshots)
