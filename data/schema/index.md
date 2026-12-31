# 共享索引 `data/index.json`

索引是各游戏快照的短目录，供总览和以后的查阅、核对、统计读取。

每条游戏摘要包含：

- `game`：游戏 id
- `model`：`lotto-period`、`sport-issue` 或 `sport-match`
- `status`：`ready` 或 `empty`
- `recordCount`
- `earliestKey`、`latestKey`
- `date`：最新一条的日期
- `dataVersion`
- `cutoff`：该游戏数据截止日期
- `bytes`：对应快照文件字节数

注册表中的每个游戏都必须有一行。没有快照或快照没有记录时，`status` 为 `empty`，界面显示「未收录」。

用 `node scripts/build-index` 由各快照刷新本文件，再用 `node scripts/validate-data` 核对。
