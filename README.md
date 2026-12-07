# GeoHi

GeoHi is a lightweight, self-hostable platform for **Generative Engine Optimization (GEO)** and AI search visibility. It helps teams see how their brands appear in AI-generated answers, which sources those answers cite, and how competitors show up for the same questions.

GeoHi can be self-hosted. Application records are stored in the PostgreSQL database you configure, while collection requests are sent only to the AI providers and services that you enable.

[Website](https://geohi.ai) 

[English](README.md) ∙ [简体中文](README_zh.md)

## GeoHi images

<img width="3016" height="1510" alt="image" src="https://github.com/user-attachments/assets/b64da40f-1167-4f34-be67-bc3ccfcae7e6" />

<img width="3012" height="1220" alt="image" src="https://github.com/user-attachments/assets/8f4bb70a-3498-49b5-baa9-923bf5cacba9" />

<img width="2514" height="1528" alt="image" src="https://github.com/user-attachments/assets/ba376eed-3c7e-4623-9ede-0a3f31a90e1c" />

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

## Recommended Data Sources

| url | intro |
| --- | --- |
| [CodeProxy](https://codeproxy.dev/register?aff=KTYG4RK7) | CodeProxy provides stable, high-quota Codex/Claude Code subscriptions and an API gateway for OpenClaw/Hermes Agent power users, coding teams, and deep Codex/Claude Code workflows.Register using this link and complete your first order to receive a reward equal to 20% of the order amount; this reward will be credited as points, which can be used to redeem service plan credits. |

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

### 3. Initialize the database

Create an empty PostgreSQL database. Set `DATABASE_URL` in your shell to a connection string for that database using the `postgres` role, which owns the tables created by the schema dump.

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction -f migrations/geohi-opensource.sql
```

Import the schema only into an empty database. The dump contains `DROP TABLE` statements. If GeoHi connects as a separate role, grant that role access to the application tables.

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

### Deploy with Docker Compose

Install Docker with Compose v2. From the project root, copy the environment template.

```bash
cp .env.example .env
openssl rand -hex 32
openssl rand -hex 32
```

In `.env`, use one generated value for `POSTGRES_PASSWORD` and the other for `BETTER_AUTH_SECRET`. Set both `BETTER_AUTH_URL` and `NUXT_PUBLIC_SITE_URL` to `http://localhost:3004` for local use, or to your public HTTPS origin for production. Compose builds the connection string for its PostgreSQL service from `POSTGRES_PASSWORD`. Configure SMTP or Google OAuth for sign-in and set `MOCK_PROVIDERS=true` to try collection without provider keys.

```bash
docker compose up -d --build --wait
docker compose logs -f app
```

GeoHi listens on `http://localhost:3004` on the Docker host. For public access, point a reverse proxy on that host at `http://127.0.0.1:3004`.

PostgreSQL imports the schema when it first creates the database in the `postgres-data` volume. Use `docker compose down` to stop the stack and keep its data. Run `docker compose up -d --build --wait` again after updating the code or configuration. The initialization script runs only on a fresh volume.

### Deploy with PM2

From the project root, create a production environment file.

```bash
cp .env.example .env.production
```

Set `DATABASE_URL` to your initialized database, generate a `BETTER_AUTH_SECRET`, and set `BETTER_AUTH_URL` and `NUXT_PUBLIC_SITE_URL` to your public HTTPS origin. Configure your provider and sign-in credentials as needed. If a reverse proxy runs on the same host, add `NITRO_HOST=127.0.0.1` and `NITRO_PORT=3004` to `.env.production`, then proxy requests to `http://127.0.0.1:3004`.

```bash
npm install -g pm2
npm run build -- --dotenv .env.production
pm2 start .output/server/index.mjs --name geohi --node-args="--env-file=.env.production"
pm2 status geohi
pm2 logs geohi --lines 50 --nostream
```

On a supported system, run `pm2 startup` as the deployment user and follow the command PM2 prints. Run `pm2 save` as that same user so PM2 restores GeoHi after a reboot.

After updating the code or `.env.production`, rebuild and restart from the project root.

```bash
npm run build -- --dotenv .env.production && pm2 restart geohi
```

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

## contact methods

Support us on all other platforms :pray_tone3:
Give us a star and commit issue GitHub

Discord - https://discord.com/invite/qjkwWgy82V

Telegram chat group - https://t.me/+p75LFPrzFT41NTNl

Follow us on X - https://x.com/geohi_ai

Follow creator on X - https://x.com/PennyJoly

## License

AGPL-3.0 license.

---
