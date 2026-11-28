# Cloudflare staging setup and account handoff

Prepared November 28, 2026. Local code/configuration checks only; no account login,
resource creation, secret upload, route binding or deployment was performed.
Commands that mutate Cloudflare below are instructions for a later explicitly
authorized staging step. Use the existing Worker and pinned Wrangler 4.169.0.

## Resources and decisions

| Resource/control | Verified locally | Account owner must supply or verify |
| --- | --- | --- |
| Worker | `rutgers-core-guide-staging`; ESM entry `worker/src/production-guide.js` | Cloudflare account ID, membership/Workers edit rights, selected plan |
| Durable Object | Binding `GUIDE_BUDGET` to exported class `GuideBudget`; migration `guide-budget-v1` with `new_sqlite_classes` | Namespace created by first approved deployment; subsequent versions retain it |
| Ledger identity | One object named `guide-budget-v1` for the entire staging Worker | Keep Worker/class/binding/migration/object identity stable across upgrades; no per-visitor namespace |
| Storage | Transactional SQLite-backed storage; restart persistence verified in local workerd | Real account persistence, quotas and billing; inspect ledger behavior in staging |
| Hostname | No route, workers.dev URL or preview URL enabled | Exact approved HTTPS hostname and account-owned zone, or separately reviewed workers.dev activation |
| OpenAI secret | Runtime expects `OPENAI_API_KEY`; no secret in config/frontend | Dedicated key/project permissions for the selected model and web search; provider billing/usage controls |
| Client hash secret | Runtime expects `GUIDE_CLIENT_HASH_SECRET`, minimum 32 characters | Generate strong random secret, store as a Worker secret; preserve across ordinary redeploys |
| Origin | Exactly `https://jl42r.github.io`; `Vary: Origin`, no-store; strict POST/content-type preflight | Confirm Pages origin; `/rutgers-tour/` is a path, not part of the origin |
| Knowledge | 116 approved facts plus reviewed retrieval profile; exact version `core-production-2026-11-28-v1`; mismatches fail closed | Release/browser hashes and deployed version must match |
| Activation | Both Guide and search disabled | Separate activation authorization after acceptance; frontend config remains disabled meanwhile |
| Edge protection | App controls below are present | Plan-supported rate limiting/WAF, monitoring and Cloudflare billing review |

No R2, KV, D1, Vectorize or separate database is required by this implementation.
Cloudflare currently offers SQLite Durable Objects on both Workers Free and Paid;
the account owner must check applicable quotas and plan suitability rather than
assume a paid upgrade is mandatory. [Durable Object pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/).

CORS is a browser restriction, not authentication. Any site under the same
`jl42r.github.io` origin shares it, and non-browser callers can supply Origin.
`CF-Connecting-IP` must come from direct Cloudflare ingress; do not place an
unreviewed proxy in front of the Worker. HMAC hashes, not raw IPs, enter the
budget ledger. No questions, transcripts, source text or credentials are stored
there. Turning off application observability does not itself configure all
account/platform logging; the account owner must review those settings.

## Limits already enforced by the application

| Control | Limit |
| --- | --- |
| Per-client admitted requests | 8 per UTC minute |
| Global admissions | 500 per UTC day |
| Per-client provider calls | 4 per UTC minute |
| Global provider calls | 100 per UTC day, 1,000 lifetime |
| Provider concurrency | 2 shared leases, expiring after 35 seconds after a crash |
| Staging monetary reservations | $1 per UTC day, $2 lifetime; no refund after failed attempts |
| Search reservation | $0.6127 at checked prices; exact model/price floor required |
| Answer reservation | Full 32,768-byte request allowance plus protocol allowance and 600 output tokens |
| Provider transport | Standard service tier; no redirects; 32,768 request / 65,536 response bytes |
| Inbound body / provider operation | 4,096 bytes / 10 seconds |

The transactional shared ledger survives runtime/isolate restart. Daily rollover
does not reset lifetime spending. Wrong/missing pricing, storage errors, invalid
release/version, disabled flags and missing credentials stop provider calls.
App reservations limit OpenAI attempts/spend assumptions, not total Worker/DO or
edge billing. Ask the account owner to configure a plan-supported edge rule for
POST `/guide` and `/guide-assist` (target 8/minute per IP, if supported), and review
global flood controls, quotas and alerts. Availability and exact WAF UI/API depend
on the selected account/zone plan; these account controls are not configured here.

## Local checks — no account or paid API needed

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
$env:WRANGLER_SEND_METRICS = 'false'
npm.cmd --prefix worker run check
worker/node_modules/.bin/wrangler.cmd deploy --config worker/wrangler.staging.jsonc --dry-run --outdir tmp/guide-staging-dry-run
node dev/check-guide-workerd.js
node dev/check-guide-workerd.js --released
```

## Account setup — manual/authorized stage only

1. The account owner signs in personally and confirms the intended account and
   permissions. OAuth through `wrangler login` is suitable for interactive setup;
   use an account-scoped least-privilege token for later automation. Do not paste
   a Cloudflare token here or commit it. Never run these steps against an
   unspecified/default account.

   ```powershell
   worker/node_modules/.bin/wrangler.cmd login
   worker/node_modules/.bin/wrangler.cmd whoami --json
   ```

2. In the existing staging config, review/add the actual `account_id` and approved
   hostname. For an account-owned Cloudflare zone, a custom-domain declaration is:

   ```json
   "account_id": "ACTUAL_ACCOUNT_ID",
   "routes": [{ "pattern": "ACTUAL_APPROVED_STAGING_HOSTNAME", "custom_domain": true }]
   ```

   Replace placeholders with reviewed real values; do not deploy the example.
   Keep `workers_dev: false`, `preview_urls: false`, `GUIDE_ENABLED: "0"` and
   `GUIDE_ENABLE_WEB_SEARCH: "0"`. The route declaration is an external DNS/routing
   mutation and requires explicit approval. If no suitable zone exists, decide
   the workers.dev alternative with the account owner before editing config.
   [Cloudflare custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

3. After explicit staging deployment approval, create the disabled Worker with
   its existing SQLite migration. This is the first external deployment command;
   it has not been run:

   ```powershell
   worker/node_modules/.bin/wrangler.cmd deploy --config worker/wrangler.staging.jsonc
   ```

4. With authorization to configure that staging Worker, upload backend secrets
   through the prompt/stdin, never literal command arguments or tracked files:

   ```powershell
   worker/node_modules/.bin/wrangler.cmd secret put OPENAI_API_KEY --config worker/wrangler.staging.jsonc
   node --input-type=module -e "import { randomBytes } from 'node:crypto'; process.stdout.write(randomBytes(32).toString('base64'))" | worker/node_modules/.bin/wrangler.cmd secret put GUIDE_CLIENT_HASH_SECRET --config worker/wrangler.staging.jsonc
   worker/node_modules/.bin/wrangler.cmd secret list --config worker/wrangler.staging.jsonc
   ```

   The pipeline sends the random HMAC secret directly to Wrangler stdin. Do not
   rerun it routinely: that would rotate the client identity salt. Verify names,
   not values, in the secret list. Secret writes create a new Worker deployment;
   they are external mutations covered by the separate staging authorization.
   [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).

5. Install the actually approved backend release through the separate release
   workflow; review its hash and set `GUIDE_RELEASE_KNOWLEDGE_VERSION` exactly.
   Keep the selected model and checked prices, with standard-tier calls. Review
   the proposed $1/$2 budgets and provider account limits. Set edge controls before
   enabling the provider. Do not use `--keep-vars` to preserve unknown dashboard
   changes: the reviewed config should be the source of known activation settings.

6. With explicit approval for staging activation and bounded paid acceptance,
   enable `GUIDE_ENABLED`, then separately enable search if included in that
   approval. Redeploy the reviewed config. Test actual CORS/preflight, wrong
   origins, empty/invalid bodies, cited answers, safe upstream failures and shared
   budget behavior. Do not exhaust a real monetary cap as an unapproved test;
   local workerd already tests exhaustion. Do not reset the namespace to get
   around a cap. Account resources/secrets and a successful dry-run alone do not
   establish a working real deployment.

7. Browser staging acceptance requires the separately reviewed hallway hookup
   from `GUIDE_NPC_INTEGRATION_PROPOSAL.md`, the actual endpoint and paired browser
   catalog. The existing client accepts the Pages origin, not an arbitrary
   localhost or Cloudflare preview origin. For staff-only HTTP checks, an account
   owner can supply the Pages Origin header manually; that is not browser CORS
   acceptance. Do not widen CORS merely to make a temporary preview work.

## Rollback

After authorization, set `GUIDE_ENABLED: "0"` and `GUIDE_ENABLE_WEB_SEARCH: "0"`
in the reviewed staging config and redeploy using the same command. Disable the
browser activation flag and restore reviewed Worker/Pages versions if needed.
Retain the durable namespace and spending history. `GUIDE_ANSWER_MODE=canonical`
is the narrower wording rollback. No rollback/deployment command was executed here.
