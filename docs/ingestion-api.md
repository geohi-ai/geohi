# GeoHi ingestion API

The collection service sends analyzed observations to `POST /api/ingest/brand`.
The endpoint does not crawl websites or call model providers. It validates the
brand and stores normalized observations for the dashboard.

For service-to-service calls, set `GEOHI_SERVICE_TOKEN` in GeoHi and send:

```http
X-Api-Key: <token>
Content-Type: application/json
```

The request body can contain any combination of the following arrays:

```json
{
  "brandId": "brand-id",
  "collectionId": "stable-collection-id",
  "snapshots": [{
    "score": 68,
    "mentionRate": 42,
    "citationCount": 12,
    "promptCount": 30,
    "capturedAt": "2026-09-21T08:00:00Z"
  }],
  "runs": [{
    "id": "stable-run-id",
    "promptId": "existing-prompt-id",
    "provider": "perplexity",
    "model": "sonar-pro",
    "answer": "...",
    "mentioned": true,
    "position": 2,
    "ranAt": "2026-09-21T08:00:00Z",
    "context": { "locale": "en-US", "region": "US", "searchEnabled": true },
    "claims": [{
      "claim": "GeoHi is an AI visibility platform",
      "claimType": "positioning",
      "sentiment": "positive",
      "supported": true,
      "confidence": 92
    }],
    "citations": [{ "url": "https://example.com/review", "title": "Review", "domain": "example.com" }]
  }],
  "facts": [{ "factType": "category", "value": "AI visibility platform", "confidence": 90 }],
  "competitors": [{ "name": "Example competitor", "domain": "competitor.com", "mentionCount": 14, "averagePosition": 1 }],
  "sources": [{ "domain": "example.com", "sourceType": "media", "citationCount": 8, "modelCoverage": 3, "authority": 78 }]
}
```

Each item is idempotent when the producer supplies stable IDs. Send the same
`collectionId` when retrying the same capture; if omitted, GeoHi generates one.
That ID groups the capture's runs, visibility snapshots, and competitor
observations so the dashboard can compare results from that exact collection.
The latest competitor profile and source profile are also upserted by
`(brandId, name)` and `(brandId, domain)`. The response includes the
`collectionId` and per-array counts.

GeoHi only counts a run as a brand mention when its `mentioned` flag is true and
at least one citation URL belongs to the brand's registered domain. The root
domain and its subdomains match, while a different top-level domain does not
(for example, `codeproxy.app` does not match `codeproxy.dev`). When runs and
snapshots are ingested together, GeoHi recalculates the snapshot mention rate
and score from those domain-qualified runs.

The authenticated insight endpoint is `GET /api/brands/:id/insights`. It
returns perception metrics, answer claims, entity facts, latest competitor
profiles, source profiles, and recent runs for the selected brand.

## Triggering a collection run

The dashboard can actively start an asynchronous collection through the
authenticated Nuxt endpoint `POST /api/brands/:id/collect`. The server checks
the signed-in user's brand access and runs the configured providers internally.
A typical request body is:

```json
{ "promptIds": ["prompt-id"], "providers": ["chatgpt", "perplexity"], "mode": "full" }
```

Only prompts currently in the brand's tracking queue can be collected. If
`promptIds` is omitted, the application sends every tracked prompt. The
dashboard sends only the prompts checked for that run.

`providers` is required and should contain only the channels selected by the
user. The dashboard lists channel IDs from `GET /api/providers`; an empty or
invalid selection is rejected. The server returns a queued job identifier and
writes analyzed observations to the existing database. Successful ingestion
creates a notification for brand owners.
The dashboard
notification bell refreshes its list periodically. Its detail page links to the
exact model runs and visibility snapshots included in that ingestion, after
checking the viewer's notification and brand access. The dashboard shows the
latest answers on Overview and the recent run list under Model results, including
provider, model, prompt, answer, and the stored mention flag. Collections started
from the dashboard are polled until completion, then brand data is reloaded.

For live collection, set `MOCK_PROVIDERS=false` in the Nuxt server environment
and configure the provider credentials listed in `.env.example`. DeepSeek and
Doubao use separate credentials for search and model calls.

## Prompt suggestions

`GET /api/brands/:id/prompt-suggestions` analyzes the active brand's website
and stored context. `POST /api/brands/:id/prompt-suggestions/supplement` also
uses up to 500 existing prompts to find gaps in SEO and GEO coverage and
filters duplicate suggestions. Review the suggestions and save selected
prompts using `POST /api/prompts/bulk`.

Both endpoints require brand access and a server-side ChatGPT-compatible
provider with web search enabled. Set `MOCK_PROVIDERS=false` and configure
`CHATGPT_ENDPOINT`, `CHATGPT_MODEL`, and `CHATGPT_API_KEY` in GeoHi.

## Content optimization drafts

`POST /api/brands/:id/content-optimization` validates brand access and generates
and saves a draft using the same ChatGPT-compatible provider. Set
`CONTENT_OPTIMIZATION_TIMEOUT_MS` to control the timeout for each model call.

In `prompt` mode, send a brand `promptId` with GEO results whose latest runs
are all unmentioned. Article `content` is optional in this mode. In `general`
mode, send the article `content`. Both modes accept up to 100,000 characters
and support selecting an article `locale` in the editor.

`GET /api/brands/:id/content-optimization` returns drafts using `page`,
`pageSize`, and an optional `locale` filter. Use
`PATCH /api/brands/:id/content-optimization/:draftId` with `{ "content": "..." }`
to save edits. Use `DELETE` on the same path to delete the draft.

## Scheduled collection

Manage schedules at `/api/brands/:id/collection-schedules`. `GET` lists
schedules, `POST` creates a schedule, and `PATCH /:scheduleId` sets
`{ "enabled": true }` or `{ "enabled": false }`. Use `DELETE /:scheduleId` to
remove a schedule. The server derives its frequency from the brand owner's plan.
Schedules use IANA time zones and can collect tracked prompts or all prompts.

The GeoHi Node server checks for due schedules and pending jobs about every
15 seconds while idle. After downtime it queues one collection per overdue
schedule and advances each schedule to its next future run. Manual and
scheduled collections share the same PostgreSQL queue.
