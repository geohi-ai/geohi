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

Authenticated users can call `GET /api/brands/:id/prompt-suggestions`. The
Nuxt server checks brand access and proxies to
`POST /v1/brands/:brandId/prompt-suggestions` on `geohi-data` using the
server-only `GEOHI_SERVICE_TOKEN` as an `x-api-key`. `geohi-data` analyzes the
active brand's domain and stored context, then returns site-specific prompt
suggestions. It requires `MOCK_PROVIDERS=false` and a configured ChatGPT-
compatible provider. Configure the path with
`GEOHI_DATA_PROMPT_SUGGESTIONS_PATH` if it differs from the default. Add
selected results with `POST /api/prompts/bulk`:

```json
{
  "brandId": "brand-id",
  "prompts": [
    { "text": "What are the best ...?", "category": "discovery", "intent": "category recommendation" }
  ]
}
```

The dashboard's **AI prompt suggestions** action uses the authenticated
`POST /api/brands/:id/prompt-suggestions/supplement` proxy. It calls the
configured geohi-data prompt-suggestions endpoint with `mode: "supplement"`,
`focus: ["seo", "geo"]`, and the brand's existing prompts so the service can
return additional site-specific opportunities. Set
`GEOHI_DATA_PROMPT_SUPPLEMENT_PATH` to a dedicated geohi-data endpoint if needed;
it defaults to `GEOHI_DATA_PROMPT_SUGGESTIONS_PATH`. Suggestions are shown for
review and selected prompts are saved to the library as untracked prompts.

## Content optimization drafts

The authenticated dashboard proxies content optimization to geohi-data using
`GEOHI_DATA_CONTENT_OPTIMIZATION_PATH` (default:
`/v1/brands/{brandId}/content-optimization`). The dashboard builds the
unmentioned-prompt list from GEO runs in the selected brand: a prompt is
eligible when its latest run or runs across providers are all unmentioned.
`POST` supports two modes. `prompt` uses a selected brand prompt and the
current article text; `general` optimizes pasted article text without a GEO
prompt. Both modes ask geohi-data to generate and persist a draft. The front end
only manages the editor state and displays progress; it does not call a model
provider or persist article content locally.

The article editor has an independent language selector, initially set to the UI
language. It supports Simplified Chinese (`zh`), Traditional Chinese (`zh-TW`),
English (`en`), Japanese (`ja`), Korean (`ko`), German (`de`), French (`fr`),
Spanish (`es`), Portuguese (`pt`), and Arabic (`ar`). The selected value is sent
as `locale` for generation and rewriting, regardless of the UI or prompt language.
geohi-data uses it in its research and writing instructions and saves it with the
draft. Opening a saved draft restores its supported language in the editor.

The prompt-mode request forwarded to geohi-data is:

```json
{
  "brandId": "brand-id",
  "mode": "prompt",
  "promptId": "existing-brand-prompt-id",
  "promptText": "How can teams ...?",
  "content": "Optional existing article text to improve",
  "locale": "zh"
}
```

For general optimization, `mode` is `general` and the request omits `promptId`
and `promptText`:

```json
{
  "brandId": "brand-id",
  "mode": "general",
  "content": "Article text to revise",
  "locale": "zh"
}
```

The proxy checks brand membership, verifies the prompt belongs to the brand
in `prompt` mode, requires article text in `general` mode, and limits article
input to 100,000 characters. `POST` returns a saved draft as
`{ "draft": { "id": "draft-id", "promptId": "...", "content": "...", "createdAt": "..." } }`
or the draft object itself. General-mode drafts may have a null or omitted
`promptId`; geohi-data should return a displayable `promptText` such as
`General content optimization`. `GET` returns `{ "drafts": [...] }`.

After users edit generated content, the dashboard calls
`PATCH /v1/brands/{brandId}/content-optimization/{draftId}` with
`{ "brandId": "brand-id", "content": "Revised article" }` to persist it.
After confirmation, deleting a saved draft calls
`DELETE /v1/brands/{brandId}/content-optimization/{draftId}` with no body.
The data service must support this endpoint and permanently delete the draft
within the specified brand. A successful response may be empty (204).
The front-end routes are `GET` and `POST /api/brands/:id/content-optimization`
and `PATCH` and `DELETE /api/brands/:id/content-optimization/:draftId`. All geohi-data
calls use the service `X-Api-Key`.

Generation POSTs use a dedicated Node HTTP request with a 21-minute absolute
deadline, allowing up to four 5-minute model calls plus persistence time without
Node fetch's response-header timeout. Override the deadline with
`NUXT_GEO_DATA_CONTENT_OPTIMIZATION_TIMEOUT_MS` (milliseconds) if the data service
uses different model timeouts. Generation requests are never automatically
retried, since the service may save a draft even if the response connection fails.
