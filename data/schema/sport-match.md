# 竞彩场次模型 `sport-match`

适用游戏：`jczq`（竞彩足球）、`jclq`（竞彩篮球）。

竞彩按场次记录，不套用数字彩的「期号 + 一组开奖号码」。

## 单条记录

`{ matchId, date, league?, result }`

- `matchId`：官方场次编号原文，同一游戏内不重复。
- `date`：比赛日，`YYYY-MM-DD`。查阅主路径是日期，其次是场次编号、主队或客队。
- `league`：可选。

## 结果形状

| 游戏 | 结果 | 规则 |
| --- | --- | --- |
| 竞彩足球 | `{ home, away, homeScore, awayScore, spf }` | `spf` 为 `'胜'`、`'平'`、`'负'` 或 `null` |
| 竞彩篮球 | `{ home, away, homeScore, awayScore, winner }` | `winner` 为 `'主胜'`、`'主负'` 或 `null` |

比分可以同时为空。若比分和胜负同时有值，二者不能互相矛盾。篮球比分不能打平。

尚无可靠快照时，`records` 必须为空，不得用示例场次填补。
