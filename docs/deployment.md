# Deployment

## Live environment

- App: https://procura-ai-b1hd.onrender.com
- Hosting: [Render](https://render.com) free web service, connected to `github.com/viditworks1/procura-ai` — auto-deploys on every push to `main`.
- Persistence: [Upstash](https://upstash.com) Redis, free tier, Tokyo region (`procura-ai-state`). The server falls back to the local `data/procura-state.json` file when Upstash env vars are absent (local development only — see `server.mjs`).
- Auth: HTTP Basic Auth, enforced only when `BASIC_AUTH_USER` / `BASIC_AUTH_PASS` are set.

All four environment variables (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `BASIC_AUTH_USER`, `BASIC_AUTH_PASS`) live in Render's dashboard under the service's **Environment** tab — never in this repository, which is public.

## Rotating credentials

Update the variable in Render's Environment tab and save; Render redeploys automatically. Do this immediately if a credential is ever exposed (e.g. pasted somewhere public).

## Redeploying

Push to `main` and Render picks it up automatically. For a redeploy with no code change, use **Manual Deploy** in the Render dashboard.

## Known limitations

- Free Render instance spins down after ~15 minutes idle; the first request after that takes 30–50s to wake up.
- No WhatsApp integration yet — this is an internal ops dashboard, not a customer-facing bot. See `docs/next-increment.md` for the roadmap.
- Single global quote/order model (prototype scope, not multi-tenant).
