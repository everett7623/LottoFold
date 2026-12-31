# 传统足彩期号模型 `sport-issue`

适用游戏：`sfc14`（传统足彩14场）。

## 单条记录

`{ period, date, result }`

- `period`：官方期号原文，同一游戏内不重复。
- `date`：开奖日或销售截止对应的公布日，`YYYY-MM-DD`。
- `result.matches`：恰好 14 场。

## 单场

`{ index, home, away, result }`

- `index`：1–14。
- `home`、`away`：主队、客队名称。
- `result`：`'3'` 胜、`'1'` 平、`'0'` 负。尚未公布时为 `null`。该期可以查阅，但不能做完整核对。

尚无可靠快照时，`records` 必须为空，不得用示例赛果填补。
