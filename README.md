# 彩序 LottoFold

彩序是一份可离线打开的查阅工具，也是一套本地组合试算工具。

**在本地查阅各玩法已收录的开奖或赛果，并试算、核对自己的组合。**

页面只用于查阅与组合试算，不构成购彩建议。开奖和赛果以官方公告为准。本仓库目前没有接入任何官方历史来源。某个玩法还没有快照时，索引标记为 `empty`，界面显示「未收录」，不会用示例号码冒充历史。

## 目录职责

| 路径 | 角色 |
| --- | --- |
| `src/games/registry.ts` | 唯一游戏清单。当前覆盖双色球、大乐透、快乐8、福彩3D、排列3、排列5、竞彩足球、竞彩篮球、传统足彩14场 |
| `src/games/models.ts` | 三种记录模型：`lotto-period`、`sport-issue`、`sport-match` |
| `src/lookup/` | 共用查阅入口。完整查阅页尚未接入 |
| `src/check/` | 按模型核对的入口。完整核对页尚未接入 |
| `src/stats/` | 按模型统计的入口。完整统计页尚未接入 |
| `src/data/load.ts` | 读取索引和快照，判断是否未收录 |
| `src/data/bundled.ts` | 把构建时打进单文件的索引和快照交给界面 |
| `data/index.json` | 共享索引 |
| `data/games/<id>.json` | 单个游戏的快照。当前全部为空 |
| `data/schema/` | 各模型和索引的字段说明 |
| `scripts/validate-data` | 构建前校验期号或场次、结果字段、索引计数 |
| `scripts/build-index` | 由各快照刷新 `data/index.json` |
| `tests/` | 计算测试，以及注册表、空快照、未收录状态 |
| `dist/index.html` | 用户拿到的那一个 HTML |
| 其余 `src/` | 现有组合试算、条件筛选、号码形态和本机收藏 |

源码保持多文件。生产构建仍只产出一个 HTML，样式、脚本、索引和快照都内联。

## 如何新增一个游戏

1. 在 `src/games/registry.ts` 增加一项，写明 `id`、显示名、`model`、期号或场次键、结果字段和查阅筛选项。
2. 按该游戏的模型，在 `data/schema/` 补结果规则。竞彩足球和竞彩篮球是两个游戏，快照不要写进同一个文件。
3. 新增 `data/games/<id>.json`。还没有可靠历史时，保持 `records: []` 和 `recordCount: 0`。
4. 运行 `npm run build-index` 和 `npm run validate`。
5. 若结果展示需要新的字段，只补该模型的展示适配。查阅页骨架、索引检索和未收录状态以后按模型共用，不按彩种重写。

不要为了让页面“看起来有历史”而写入示例开奖或示例赛果。

## 校验与构建

```bash
npm install
npm test
npm run build-index
npm run validate
npm run build
```

`npm run build` 会先校验数据，再做类型检查并生成 `dist/index.html`。校验失败则停止构建。

空快照必须同时满足：

- 注册表里的每个游戏在索引中都有一行
- `gameId`、`model` 与注册表一致
- `recordCount`、最早键、最新键、截止日期与快照一致
- 空快照不得带演示记录

直接打开仓库里的 `index.html` 不会运行应用。请打开构建后的 `dist/index.html`。是否把构建产物提交进 git，等以后决定部署时再定。现在不要部署。

## 数据更新

有可靠、可追溯的来源之后，再按游戏补记录：只改对应的 `data/games/<id>.json`，刷新索引，校验，构建。来源确认前，不把任何网站写成已经接通，也不从网络拉取开奖。
