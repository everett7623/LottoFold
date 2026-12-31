# 数字彩期号模型 `lotto-period`

适用游戏：`ssq`、`dlt`、`kl8`、`fc3d`、`pl3`、`pl5`。

## 快照文件头

`data/games/<id>.json` 包含：`gameId`、`model`、`version`、`updatedAt`、`sourceNote`、`recordCount`、`records`。

尚无可靠快照时，`records` 必须是空数组，`recordCount` 为 0。不得放入演示号码。

## 单条记录

`{ period, date, result, luckyRule? }`

- `period`：官方期号原文，同一游戏内不重复。
- `date`：开奖日，`YYYY-MM-DD`。
- `luckyRule`：仅双色球可选，表示该期是否执行福运奖。

## 结果形状

| 游戏 | 结果 | 规则 |
| --- | --- | --- |
| 双色球 | `{ red, blue }` | 红球 6 个，1–33，不重复且升序；蓝球 1 个，1–16 |
| 大乐透 | `{ front, back }` | 前区 5 个，1–35；后区 2 个，1–12。区内不重复且升序 |
| 快乐8 | `{ numbers }` | 20 个号码，1–80，不重复且升序。选 1 至选 10 是投注形状，不是开奖形状 |
| 福彩3D | `{ digits }` | 3 位，每位 0–9，顺序为百、十、个，允许重复 |
| 排列3 | `{ digits }` | 3 位，每位 0–9，顺序固定，允许重复 |
| 排列5 | `{ digits }` | 5 位，每位 0–9，顺序为万、千、百、十、个，允许重复 |
