# Procura AI

An MVP control center for a WhatsApp-first procurement assistant for Indian SMBs.

## Included in this first foundation

- Operations dashboard for today’s order queue, payments, and delivery health
- Customer conversation workspace that turns a request into a structured quote
- Human-in-the-loop quote approval and supplier allocation
- Reorder signals based on known purchase cadence
- A documented domain model and MVP workflow

## Run locally

This project has no build step. It includes a small local API that persists prototype data in `data/procura-state.json`. From this folder, run:

```bash
node server.mjs
```

Then open `http://localhost:4173`.

## Deploying (free)

The server reads configuration from environment variables (or a local `.env` file — copy `.env.example`). Everything is optional for local use; set the following for a public deployment:

| Variable | Purpose |
| --- | --- |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Persist state in [Upstash](https://upstash.com) Redis instead of the local filesystem. Required on hosts with an ephemeral disk (e.g. Render's free tier), since state written to `data/procura-state.json` there does not survive a restart. |
| `BASIC_AUTH_USER`, `BASIC_AUTH_PASS` | Require HTTP Basic Auth on every request. There is no other authentication in this MVP — set these before exposing the app publicly. |

Recommended free path: [Render](https://render.com) (free web service) + [Upstash](https://upstash.com) (free Redis) — neither requires a credit card.

1. Push this repo to GitHub.
2. Create a free Upstash Redis database, copy its REST URL and token.
3. On Render, create a new Web Service from the GitHub repo: build command none, start command `node server.mjs`.
4. Add the four environment variables above in Render's dashboard.
5. Deploy. Render provides HTTPS automatically.

## Product guardrails

The MVP is deliberately operations-led: the assistant can draft and recommend, but customer approval and supplier allocation remain human-supervised. The experience is designed for the schools/preschools beachhead and can expand using the same core model.
