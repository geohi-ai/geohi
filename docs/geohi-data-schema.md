# geohi-data 数据结构同步包

本目录供 Fastify 服务 `geohi-data` 对接 GeoHi 的 PostgreSQL 数据库。
`schema.ts` 是 `geohi-front/server/db/schema.ts` 的完整副本，不依赖 Nuxt，
包含字段、默认值、外键、索引和唯一约束。账户表和品牌表用于隔离用户数据，
不代表采集服务应该修改认证或账户资料。

## 同步方式

`geohi-front/server/db/schema.ts` 是结构定义的唯一来源。
在 `geohi-front` 修改结构及对应 SQL 迁移后运行：

```sh
npm run schema:export
```

将生成的整个 `integrations/geohi-data/` 目录交给 `geohi-data`，例如放到
其 `src/db/geohi/`。不要直接修改导出的副本；下一次导出会覆盖它。
`manifest.json` 记录依赖版本及每个导出文件的 SHA-256，可用于核对两边
是否拿到同一份结构。导出不会连接数据库，也不会执行迁移。

建议两个服务连接同一数据库：前端保存用户录入的数据，采集服务读取任务
并写入观测结果，前端直接读取结果。仅复制 schema 到另一个数据库不会
同步实际数据；若采用独立数据库，还需要额外的数据传输机制。

## Fastify 品牌使用

本次导出的依赖版本见 `manifest.json`，建议与前端保持一致。
当前前端使用 `drizzle-orm@1.0.0-rc.4` 和 `pg@^8.23.0`。
Fastify 不需要安装 Nuxt 或 Better Auth 即可导入这个 schema。

```ts
import { brand, prompt, promptRun } from './db/geohi/schema'

export type Brand = typeof brand.$inferSelect
export type Prompt = typeof prompt.$inferSelect
export type NewPromptRun = typeof promptRun.$inferInsert
```

使用你自己的 PostgreSQL/Drizzle 连接层，将导出的表传给查询、插入和更新
操作即可。schema 不是 Fastify 的请求 JSON Schema，不能直接作为路由的
`schema.body`；HTTP 输入仍需单独校验。

## 两个服务的职责

| 表（TypeScript 导出名） | geohi-data 的用途 |
| --- | --- |
| `account`、`brand`、`prompt` | 只读任务配置；读取启用的品牌和提示词 |
| `collectionCapture` | 每次采集的分组和采集时间 |
| `promptRun` | 写入模型调用结果、答案、提及情况、排名和原始响应 |
| `observationContext` | 写入调用环境，关联 `promptRun` |
| `answerClaim` | 写入答案中的声明及分析结果，关联 `promptRun` |
| `citation` | 写入引用来源，关联品牌及可选的运行记录 |
| `visibilitySnapshot` | 写入品牌可见度聚合快照 |
| `entityFact` | 写入实体事实及置信度 |
| `competitor` | 更新品牌级最新竞争者画像 |
| `competitorObservation` | 按采集批次写入竞争者观测结果 |
| `sourceProfile` | 写入来源画像和引用统计 |
| `actionItem` | 前端管理的行动项，默认不由采集服务修改 |
| 认证、RBAC、通知相关表 | 前端管理，采集服务不应读写认证凭据或修改权限 |

上表是服务职责约定，不是数据库权限配置；生产环境应为采集服务配置
最小权限的独立数据库账号。

## 写入约定

- TypeScript 属性使用 camelCase，数据库列使用 snake_case；用 Drizzle
  写入时直接使用 `brandId`、`promptId` 等属性名。
- 所有 ID 为文本，主键没有自动生成默认值；采集服务必须提供 ID。
  建议为每条观测生成可重复使用的稳定 ID，并显式设置冲突处理策略。
- 时间列为 `timestamp without time zone`；统一使用 UTC。
  Drizzle 写入时传 `Date`，不要混用本地时区时间字符串。
- 必须显式提供没有默认值的必填时间字段，例如 `ranAt`、`capturedAt`、
  `observedAt`、`createdAt`、`updatedAt`，以各表定义及 `$inferInsert` 为准。
- `promptRun` 通过 `promptId` 关联品牌，不含 `brandId`；写入前应确认
  提示词属于目标品牌。一个运行及其上下文、声明和引用建议在同一事务写入。
- 每次采集应创建一条 `collectionCapture`，并将其 ID 写入同批次的
  `promptRun.collectionId`、`visibilitySnapshot.collectionId` 和
  `competitorObservation.collectionId`，以便按同一批次比较竞品。
- `competitor` 按 `(brandId, name)` 唯一，`sourceProfile` 按
  `(brandId, domain)` 唯一，可用这些键 upsert。批次竞品观测按
  `(collectionId, name)` 唯一。
- 其他观测表没有内容级去重约束；稳定 ID 本身不等于自动幂等，需用
  `onConflictDoNothing` 或 `onConflictDoUpdate`。不要假定一条运行只能有
  一条上下文记录，当前 `observationContext.promptRunId` 不是唯一键。
- 品牌删除会级联删除相关观测数据；不要复用已删除品牌或提示词的 ID。
- 分数、数量、排名和置信度使用整数列。字段名称不代表数据库已施加
  范围约束，采集端需要自行校验合理范围。

## 数据库迁移

复制 TypeScript schema 不会自动建表或修改数据库。
由一个服务或部署流水线统一负责迁移，不要让两个服务同时执行迁移。
本包包含前端已有的 SQL 文件，按文件名顺序只应用尚未执行的迁移。已执行
`0008_competitor_comparison.sql` 的数据库，应用下面的迁移。此迁移将品牌直接
关联到账户所有者、重命名品牌数据表及字段，并删除组织和邀请表：

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/0009_brands_without_workspaces.sql
```

数据库本身需要预先创建。已有共享数据库若已执行这些迁移，则不需要
因为复制了结构包再次执行。后续结构变更必须提供新增迁移；不能仅修改
`schema.ts` 或依赖 `CREATE TABLE IF NOT EXISTS` 更新已有表。

## 不直接写数据库的替代方式

`geohi-data` 也可以调用前端已有的 `POST /api/ingest/brand` 上报结果。
请求格式及认证方式见同目录 `ingestion-api.md`。
此时数据库连接和写入由前端负责，采集服务无需数据库写权限。
该接口的 JSON 请求结构与数据库行结构不同，不要直接发送 `$inferInsert`。
