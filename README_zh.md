# GeoHi

## 中文说明

GeoHi 是一个轻量、可自托管的**生成式引擎优化（GEO）**与 AI 搜索可见度平台。你可以查看 AI 回答是否提到你的品牌、引用了哪些来源，以及竞品在相同问题下的表现。

[官网](https://geohi.ai) 

[English](README.md) ∙ [简体中文](README_zh.md)

GeoHi 支持自托管。应用记录保存在你配置的 PostgreSQL 数据库中，采集请求只会发送到你启用的 AI 服务商和相关服务。

## GeoHi 示例图

<img width="3022" height="1480" alt="image" src="https://github.com/user-attachments/assets/e9a54be9-ab31-4d6e-be01-9e6788b065be" />

<img width="3020" height="1234" alt="image" src="https://github.com/user-attachments/assets/ce2ba347-4468-4618-addb-03c2a02aa7cd" />

<img width="2512" height="1510" alt="image" src="https://github.com/user-attachments/assets/0c9a9d0f-1367-446d-89f7-d5a9ce70d700" />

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

### 推荐数据源

| 站点 | 简介 |
| --- | --- |
| [CodeProxy](https://codeproxy.dev/register?aff=KTYG4RK7) | CodeProxy 为 OpenClaw/Hermes Agnet 重度用户、开发团队和深度 Codex /Claude Code 工作流提供稳定的大额度 Codex 订阅与 API 网关服务。使用该链接注册并完成首单后，你将获得订单金额 20% 的奖励，奖励会计入积分，可用于兑换套餐额度。 |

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

先创建一个空的 PostgreSQL 数据库，再在终端中将 `DATABASE_URL` 设为使用 `postgres` 角色连接该数据库的连接字符串。导入脚本会将创建的表归属给该角色。

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction -f migrations/geohi-opensource.sql
```

此脚本包含 `DROP TABLE` 语句，仅用于初始化空数据库。如果 GeoHi 使用单独的数据库角色连接，请授予该角色访问应用表的权限。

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

#### 使用 Docker Compose 部署

安装 Docker 和 Compose v2，然后在项目根目录复制环境变量模板。

```bash
cp .env.example .env
openssl rand -hex 32
openssl rand -hex 32
```

在 `.env` 中，将两次生成的随机值分别填入 `POSTGRES_PASSWORD` 和 `BETTER_AUTH_SECRET`。本机使用时，将 `BETTER_AUTH_URL` 和 `NUXT_PUBLIC_SITE_URL` 都设为 `http://localhost:3004`。正式部署时，将两者设为对外访问的 HTTPS 站点地址。Compose 会根据 `POSTGRES_PASSWORD` 生成连接自带 PostgreSQL 服务的连接串。按需配置 SMTP 或 Google OAuth 以便注册登录，也可设置 `MOCK_PROVIDERS=true`，无需服务商密钥即可试跑采集。

```bash
docker compose up -d --build --wait
docker compose logs -f app
```

启动后，在 Docker 宿主机访问 `http://localhost:3004`。对外提供服务时，可在宿主机上将 HTTPS 反向代理转发到 `http://127.0.0.1:3004`。

PostgreSQL 首次在 `postgres-data` 卷中创建数据库时会自动导入表结构。执行 `docker compose down` 可停止服务并保留数据。更新代码或配置后，再次运行 `docker compose up -d --build --wait`。初始化脚本只在首次创建数据库时执行。

#### 使用 PM2 部署

在项目根目录创建生产环境配置文件。

```bash
cp .env.example .env.production
```

将 `DATABASE_URL` 指向已初始化的数据库，生成 `BETTER_AUTH_SECRET`，并将 `BETTER_AUTH_URL` 和 `NUXT_PUBLIC_SITE_URL` 设为对外使用的 HTTPS 站点地址。按需配置采集服务和登录凭据。如果反向代理与 GeoHi 部署在同一台主机上，可在 `.env.production` 中添加 `NITRO_HOST=127.0.0.1` 和 `NITRO_PORT=3004`，再将请求转发到 `http://127.0.0.1:3004`。

```bash
npm install -g pm2
npm run build -- --dotenv .env.production
pm2 start .output/server/index.mjs --name geohi --node-args="--env-file=.env.production"
pm2 status geohi
pm2 logs geohi --lines 50 --nostream
```

在支持开机自启的系统上，以部署用户运行 `pm2 startup`，按 PM2 输出的提示执行命令，再以同一部署用户运行 `pm2 save`。服务器重启后，PM2 会恢复 GeoHi 进程。

更新代码或 `.env.production` 后，在项目根目录重新构建并重启。

```bash
npm run build -- --dotenv .env.production && pm2 restart geohi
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

### 联系方式

欢迎在其他平台上支持我们 :pray_tone3:
欢迎在 GitHub 上为我们点亮星标 (Star) 并提交问题 (Issue)

Discord - https://discord.com/invite/qjkwWgy82V

Telegram 对接群 - https://t.me/+p75LFPrzFT41NTNl

在 X 上关注我们 - https://x.com/geohi_ai

在 X 上关注创作者 - https://x.com/PennyJoly

### 许可证

AGPL-3.0 license。
