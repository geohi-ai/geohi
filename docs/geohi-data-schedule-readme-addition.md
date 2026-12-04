# Frontend schedule integration note

The GeoHi frontend uses the existing scheduled brand collection API without requiring a worker or schema change.

## Frontend behavior

- The frontend sends one schedule per concrete customer brand to `POST /v1/brands/:brandId/collection-schedules`. The `brandId` is the authoritative target. A schedule never applies to every brand in a account.
- The GeoHi frontend proxy accepts `targetUserId` from its super-admin management form, verifies that the selected user belongs to the selected brand's account, and removes this frontend-only field before forwarding the request to geohi-data. geohi-data continues to receive the existing schedule payload and does not need to identify the administrator.
- GeoHi's super administrator selects the customer account first, then the customer's specific brand. The frontend keeps that selected `brandId` on every schedule request, so the administrator can configure different schedules for different brands owned by the same customer.
- The frontend resolves the schedule frequency from the brand plan before sending the request. The current mapping is `free` to `monthly`, `starter` to `weekly`, and `growth`, `scale`, and `enterprise` to `daily`.
- The frontend sends `memberId: ""`. The scheduled collection therefore uses the existing all-account-member notification behavior.
- After a customer confirms the first tracked prompts, the frontend starts one immediate collection through the existing brand collection endpoint. The recurring schedule handles later collections.
- The frontend administrator can configure the schedule time, IANA timezone, provider IDs, prompt scope, and enabled state for any customer brand. Super-admin access is checked by GeoHi before the request is proxied. The geohi-data service only needs to validate that the `brandId` exists and is active.

## Customer brand targeting

The management path is `super administrator -> customer account -> customer brand -> collection schedule`. The service must persist `brand_id` on every schedule and use it when preparing due collections. It must not infer the target from the requesting administrator or from a account-wide default.

The frontend sends an empty `memberId` for these schedules. This field is unrelated to brand targeting. It controls result-notification routing only. An empty value keeps the existing behavior of notifying all members of the target brand's account.

## Schedule lifecycle

The frontend reads schedules with `GET`, pauses or resumes them with `PATCH /:scheduleId` and `{ "enabled": true | false }`, and removes them with `DELETE /:scheduleId`.

The current service contract only allows the `PATCH` endpoint to change `enabled`. When an administrator changes schedule fields such as time, timezone, providers, or prompt scope, the frontend creates the replacement schedule and then deletes the previous schedule. A future geohi-data enhancement could add a field-update `PATCH` operation to make that replacement atomic.

## Compatibility requirements

The service should continue to return `nextRun`, `lastRun`, and `lastStatus` from `GET` and schedule mutation responses. `nextRun` and `lastRun` should remain ISO timestamps or `null`, and `lastStatus` should remain `pending`, `success`, or `failed`.

No geohi-data code or migration change is required for the current frontend integration. The normal schedule migration and worker startup documented in this README remain required for scheduled jobs to execute. GeoHi must allow its super administrator to proxy requests for a customer brand even when that administrator is not a member of the customer's account.
