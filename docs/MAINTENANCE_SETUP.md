# Maintenance mode

One Redis key takes the whole app down: every page redirects to `/maintenance` and every API
refuses with a 503 until the key is turned off. It works like Noom's emergency flag, in the same
Upstash store, under its own key.

## Setup

1. In Upstash, open the Redis database you already use for Noom and copy its REST URL and a
   **read-only** REST token (the app never writes the flag).
2. Set these server-only variables locally in `.env.local` and in Vercel (Production and Preview):

   | Variable                   | Value                                        |
   | -------------------------- | -------------------------------------------- |
   | `UPSTASH_REDIS_REST_URL`   | `https://<your-db>.upstash.io`               |
   | `UPSTASH_REDIS_REST_TOKEN` | the read-only token                          |
   | `MAINTENANCE_REDIS_KEY`    | optional; defaults to `livedocs:maintenance` |

   With neither URL nor token set, maintenance mode doesn't exist and Redis is never called. A
   URL without a token (or a non-HTTPS URL) is treated as unset and logged once.

## Turning it on and off

In the Upstash console (or `redis-cli`):

```text
SET livedocs:maintenance true    # on
SET livedocs:maintenance false   # off (or DEL livedocs:maintenance)
```

Only `true`, `1` or `on` (any case) turn it on; anything else, or a missing key, is off. Noom's
`noom:maintenance` key is separate, so the two apps go down independently.

## What happens

- **Pages** (`GET`/`HEAD`): `src/proxy.ts` redirects to `/maintenance`, which needs no database
  or session. When the flag is off, `/maintenance` redirects back to `/`.
- **Everything else**: APIs, auth, the Liveblocks token route, form posts and server actions get
  `503` with `Retry-After: 60` and `{ code: "MAINTENANCE", message, error: { code, message } }`
  (both shapes, so our API clients and Better Auth's client each show the message).
- **Still answering**: `GET /api/maintenance` (`{ maintenance: true | false | null }`) and
  `GET /api/health` (`{ status: "ok" }`, for uptime checks; touches no service).
- **Open tabs**: `MaintenanceWatcher` (root layout) asks `/api/maintenance` every 20 seconds while
  the tab is visible, and again when it returns to the foreground or comes back online. When the
  tab is on the wrong side, it reloads and the proxy routes it. Expect a tab to move within about
  30 seconds (20 s poll plus the 10 s server cache).
- Live editing sessions: Liveblocks connections already open keep their room until the tab
  reloads into maintenance; no new room tokens are issued meanwhile, and nothing typed is lost.

## Reads, caching and failures

`src/server/maintenance.ts` reads the key with `@upstash/redis` (1.5 s timeout, no retries) through
`modules/maintenance/data/maintenance-flag.ts`: one read answers for 10 seconds per server instance
and concurrent requests share a read. If Redis fails, the instance keeps the last state it saw; with
none, the state is `unknown` and the app stays up (fails open), and the maintenance page is never
redirected away from, so an outage can't cause a redirect loop. Failures log one line a minute,
without details.

A polling watcher was chosen over Noom's server-sent events stream: on Vercel's serverless
functions a held-open stream keeps a function alive per open tab, while a cached status check is
cheap and resumes naturally when a tab wakes.

## Testing locally without Upstash

Point the two variables at a local stand-in that speaks Upstash's REST shape (a `POST` of a command
array, `{ result }` back, base64 results when the request carries `Upstash-Encoding: base64`).
`http://localhost` URLs are allowed for this. Unit tests cover the flag parsing, routing decisions,
caching and failure fallback (`tests/maintenance.test.ts`).
