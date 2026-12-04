# GeoHi

GeoHi is a lightweight, self-hostable platform for **Generative Engine Optimization (GEO)** and AI search visibility. It helps teams see how their brands appear in AI-generated answers, which sources those answers cite, and how competitors show up for the same questions.

GeoHi can be self-hosted. Application records are stored in the PostgreSQL database you configure, while collection requests are sent only to the AI providers and services that you enable.

[Website](https://geohi.ai) · [简体中文](#中文说明)

## What GeoHi does

- Track brand mentions across customer questions and selected AI providers
- Measure visibility, mention rate, answer position, citation coverage, and prompt coverage
- Review model answers, claims, citations, source profiles, and competitor observations
- Generate GEO prompt suggestions from a brand website and stored context
- Compare collection snapshots over time
- Create content optimization drafts for unmentioned prompts or general articles
- Run website GEO checks and generate an editable `llms.txt` draft
- Run collections manually or on a schedule
- Keep application data in infrastructure you control with a private deployment
- Expose an ingestion API for an external collection worker when needed

## Supported AI channels

GeoHi includes adapters for the following channels.

- ChatGPT-compatible providers
- Claude
- Gemini
- Grok
- Perplexity
- Google AI Overviews
- DeepSeek
- ByteDance Doubao

Provider availability, model names, and search behavior depend on your deployment. For GeoHi's mention metric, an answer qualifies when it identifies the brand and cites its registered domain or a subdomain.

## Architecture

GeoHi is a Nuxt 3 application with a PostgreSQL database.

```text
Browser
  -> Nuxt 3 application and API
      -> PostgreSQL (accounts, brands, prompts, runs, citations, snapshots)
      -> Configured AI providers for collection and analysis
```

The Nuxt server processes manual and scheduled collections from a shared PostgreSQL queue. External collectors can submit observations through the ingestion API. [Ingestion API](docs/ingestion-api.md) · [Schema integration](docs/geohi-data-schema.md)

## Quick start

### Requirements

- Node.js 22.12 or newer
- npm or pnpm
- A PostgreSQL database and the `psql` client
- Provider credentials for live collection

### 1. Install dependencies

```bash
git clone https://github.com/geohi-ai/geohi.git
cd geohi
npm install
```

### 2. Configure the environment

```bash
cp .env.example .env.dev
```

Set the database connection and local URLs in `.env.dev`.

```dotenv
DATABASE_URL=postgresql://user:password@localhost:5432/geohi-opensource
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:3004
NUXT_PUBLIC_SITE_URL=http://localhost:3004
```

Set `MOCK_PROVIDERS=true` to try collection with mock answers. For live collection, set `MOCK_PROVIDERS=false` and provide credentials for the channels you want to use. Prompt suggestions and content drafts require a live ChatGPT-compatible provider with web search enabled. To create an account, configure SMTP for email verification or configure Google OAuth. [Environment reference](.env.example)

### 3. Apply database migrations

Create an empty PostgreSQL database first. Set `DATABASE_URL` in your shell to the same connection string as in `.env.dev`, then apply the migrations in filename order.

```bash
for migration in migrations/[0-9]*.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$migration" || break
done
```

For an existing database, apply only pending migrations. [Migration notes](migrations/README.md)

### 4. Start the development server

```bash
npm run dev -- --port 3004
```

Open `http://localhost:3004`, sign in, and add a brand and its website. Add customer questions to the prompt library, move them into the tracking queue, and start a collection for the channels you select.

## Production

Provide your deployment environment variables when building and starting the server. Set `BETTER_AUTH_URL` and `NUXT_PUBLIC_SITE_URL` to your public HTTPS origin.

```bash
npm run build
node .output/server/index.mjs
```

Keep the Node server running to process pending jobs and scheduled collections.

## Configuration

See the environment template for the full list. [Environment reference](.env.example)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Authentication signing secret |
| `BETTER_AUTH_URL` | Public authentication URL |
| `NUXT_PUBLIC_SITE_URL` | Public site URL used by the app and its metadata |
| `MOCK_PROVIDERS` | Use deterministic mock responses when `true` |
| `GEOHI_ENABLED_CHANNELS` | Comma-separated provider IDs available to users |
| `GEOHI_SERVICE_TOKEN` | Token for trusted clients of `POST /api/ingest/brand` |
| `GEOHI_ALLOW_SIGNUP` | Enable or disable public account registration |
| `CHATGPT_*`, `CLAUDE_*`, `GEMINI_*`, `GROK_*` | Chat model endpoints, keys, and models |
| `PERPLEXITY_*`, `DEEPSEEK_*`, `DOUBAO_*` | Provider-specific collection settings |
| `GOOGLE_AI_OVERVIEWS_*` | Google AI Overviews service settings |
| `SMTP_*` | Verification codes for email and password registration |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth credentials |

Keep provider credentials and service tokens in the server environment.

## Ingestion API

An external trusted collector can send normalized observations to `POST /api/ingest/brand` with the `X-Api-Key` header set to `GEOHI_SERVICE_TOKEN`.

```bash
curl -X POST "$NUXT_PUBLIC_SITE_URL/api/ingest/brand" \\
  -H "X-Api-Key: $GEOHI_SERVICE_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "brandId": "brand-id",
    "collectionId": "stable-collection-id",
    "snapshots": [{
      "score": 68,
      "mentionRate": 42,
      "citationCount": 12,
      "promptCount": 30,
      "capturedAt": "2026-09-21T08:00:00Z"
    }]
  }'
```

Use stable IDs and reuse `collectionId` when retrying a capture. The endpoint validates and stores normalized observations supplied by the collector. [API payload and retry rules](docs/ingestion-api.md)

## Development

```bash
npm run dev          # Nuxt development server
npm run build        # Production build
npm run preview      # Preview the production build
npm run schema:export # Export the Drizzle schema for integrations
```

The application uses Nuxt 3, Vue 3, TypeScript, Tailwind CSS, Drizzle ORM, PostgreSQL, and Better Auth. English is the default locale and Simplified Chinese is available at `/zh`.

## Data and privacy

Self-hosted application records are stored in your PostgreSQL database. Live collection sends selected prompts and relevant context to the configured providers and services, where their data policies apply. [Privacy policy](https://geohi.ai/privacy)

## Contributing

Issues and pull requests are welcome. Keep changes focused, update migrations for database changes, and document new environment variables in `.env.example` and this README. Run `npm run build` before opening a pull request.

## License

This checkout currently has no license file.

---

## 中文说明

GeoHi 是一个轻量、可自托管的**生成式引擎优化（GEO）**与 AI 搜索可见度平台。你可以查看 AI 回答是否提到你的品牌、引用了哪些来源，以及竞品在相同问题下的表现。

[官网](https://geohi.ai) · [English](#geohi)

GeoHi 支持自托管。应用记录保存在你配置的 PostgreSQL 数据库中，采集请求只会发送到你启用的 AI 服务商和相关服务。

### 主要能力

- 按客户问题和指定 AI 服务商追踪品牌提及
- 统计可见度、提及率、回答位置、引用覆盖率和提示词覆盖率
- 查看模型回答、答案声明、引用来源、来源画像和竞品观测
- 根据品牌网站和已有上下文生成 GEO 提示词建议
- 按采集批次比较历史结果
- 针对未提及的提示词或普通文章生成内容优化草稿
- 检查网站的 GEO 表现，并生成可编辑的 `llms.txt` 草稿
- 手动或按计划执行采集
- 将应用数据保存在自有基础设施中
- 在需要时通过采集 API 接入外部采集服务

### 支持的 AI 渠道

当前适配器包括 ChatGPT 兼容服务、Claude、Gemini、Grok、Perplexity、Google AI Overviews、DeepSeek 和字节豆包。可用渠道、模型和搜索行为取决于部署配置。GeoHi 将同时提到品牌并引用其登记域名或子域名的回答计入品牌提及。

### 架构

GeoHi 由 Nuxt 3 应用和 PostgreSQL 数据库组成。Nuxt 服务通过同一个 PostgreSQL 队列处理手动采集与定时采集，也可通过采集 API 接收外部采集器的观测结果。

### 快速开始

准备 Node.js 22.12 或更高版本、npm 或 pnpm、PostgreSQL 数据库和 `psql` 客户端。真实采集还需要相应渠道的凭据。

```bash
git clone https://github.com/geohi-ai/geohi.git
cd geohi
npm install
cp .env.example .env.dev
```

在 `.env.dev` 中配置数据库连接和本地访问地址。

```dotenv
DATABASE_URL=postgresql://user:password@localhost:5432/geohi-opensource
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:3004
NUXT_PUBLIC_SITE_URL=http://localhost:3004
```

设置 `MOCK_PROVIDERS=true` 可用模拟回答试跑采集。真实采集时，将其设为 `false`，并配置所选渠道的凭据。提示词建议和内容草稿需要支持联网搜索的 ChatGPT 兼容服务。注册账号需要为邮箱验证码配置 SMTP，或配置 Google OAuth。 [环境变量模板](.env.example)

先创建一个空的 PostgreSQL 数据库，在终端中将 `DATABASE_URL` 设为与 `.env.dev` 相同的连接字符串，然后按文件名顺序执行迁移。

```bash
for migration in migrations/[0-9]*.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$migration" || break
done
```

升级已有数据库时，只执行尚未应用的迁移。 [数据库迁移说明](migrations/README.md)

启动开发服务。

```bash
npm run dev -- --port 3004
```

打开 `http://localhost:3004`，登录后添加品牌和网站。将客户问题保存到提示词库并加入追踪队列，选择渠道后开始采集。

### 生产部署

构建和启动时提供部署环境变量，把 `BETTER_AUTH_URL` 和 `NUXT_PUBLIC_SITE_URL` 设为对外使用的 HTTPS 站点地址。保持 Node 服务运行，以便处理队列中的采集任务和定时任务。

```bash
npm run build
node .output/server/index.mjs
```

### 外部采集服务

受信任的外部采集器可以使用 `GEOHI_SERVICE_TOKEN` 通过 `POST /api/ingest/brand` 上报标准化观测结果。请求格式、稳定 ID、重试和幂等规则见 [`docs/ingestion-api.md`](docs/ingestion-api.md)。数据库结构同步说明见 [`docs/geohi-data-schema.md`](docs/geohi-data-schema.md)。

### 开发命令

```bash
npm run dev
npm run build
npm run preview
npm run schema:export
```

项目使用 Nuxt 3、Vue 3、TypeScript、Tailwind CSS、Drizzle ORM、PostgreSQL 和 Better Auth。英文是默认语言，简体中文路径为 `/zh`。

### 数据与隐私

自托管应用的记录保存在运营方配置的 PostgreSQL 数据库中。执行采集时，选中的品牌信息和提示词会发送到配置的采集服务和 AI 服务商。各服务商会按照自己的条款和隐私政策处理这些请求。正式部署前请查看 [`pages/privacy.vue`](pages/privacy.vue) 以及所使用服务商的协议。

### 许可证

当前仓库尚无许可证文件。
