# Guide hosting preparation — disabled, not deployed

Prepared November 24, 2026. The frontend remains on GitHub Pages; no hosting
migration, push, public Worker, credential lookup or paid request was performed.
The only production browser origin allowed by the prepared Worker is
`https://jl42r.github.io`. `/rutgers-tour/` is a URL path, not part of an origin.
Other sites under that same GitHub Pages origin cannot be distinguished by CORS;
the durable anonymous controls remain necessary. CORS is not authentication.

## What is implemented

`worker/src/production-guide.js` composes the existing approved loader, handler
and Responses runtime. `worker/wrangler.jsonc` binds one SQLite Durable Object,
with no public route, `workers_dev: false`, `preview_urls: false`, and
`GUIDE_ENABLED: "0"`. The release manifest `worker/knowledge/approved.v1.json` is
intentionally empty. Turning on the flag alone still returns `knowledge_not_released`.
Synthetic knowledge, partially draft manifests and a mismatched release version
are rejected. No project corpus, original documents or media is bundled here.

The backend expects `OPENAI_API_KEY` and a minimum 32-character
`GUIDE_CLIENT_HASH_SECRET` as backend secret bindings. Nothing reads them in Vite
or exports them to the browser. It HMACs Cloudflare's connecting IP before sending
an identifier to the budget object. No raw IP, visitor transcript, source text,
credential or exception cause enters durable storage or application logs.
The code assumes a real Cloudflare ingress, not a user-supplied reverse proxy.

The single object named `guide-budget-v1` serializes reservations using storage
transactions. Both conversational calls reserve independently before provider
HTTP. Failed calls remain charged, and reservations are never refunded based on
untrusted usage reports. Isolate reconstruction does not reset durable allowances.

| Control | Prepared limit |
| --- | --- |
| Per-client ingress | 8 requests per UTC minute |
| Global ingress | 500 admitted requests per UTC day |
| Per-client provider calls | 4 per UTC minute |
| Global provider calls | 100 per UTC day; 1,000 lifetime |
| Concurrent provider reservations | 2; crash leases expire after 35 seconds |
| Daily monetary reservation | 500,000 micro-USD ($0.50), configurable up to $5 |
| Lifetime monetary reservation | 1,000,000 micro-USD ($1), configurable up to $10 |
| Retained client identifiers | At most 128 in the current minute |
| Provider request / response body | 32,768 / 65,536 bytes |
| Provider output / call deadline | 600 tokens (including reasoning) / 10 seconds |

Required reviewed model-pricing variables are
`GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION` and
`GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION`. Each call reserves
`ceil((34816 * inputRate + 600 * outputRate) / 1000000)` micro-USD: bounded request
bytes plus a conservative protocol allowance, undiscounted input price and the
full output ceiling. Prices must be checked for the selected model before release
and after price/model changes. Incorrect price configuration can invalidate the
monetary estimate; call/token limits still apply. This is an application budget,
not an OpenAI billing guarantee. Tool calls are disabled in the production path.
Optional overrides are `GUIDE_DAILY_BUDGET_MICRO_USD` and
`GUIDE_LIFETIME_BUDGET_MICRO_USD`; the bounded defaults above are active otherwise.
Daily rollover resets daily allowances; it never resets lifetime spending.

Storage/price/control failure closes the provider path. Responses expose fixed
errors and `no-store`. Missing/foreign origins, unsupported paths, query flags,
methods and preflight headers cannot select providers or activate search. CORS
only reflects the exact allowed origin. Chunked request bodies stop at 4 KiB.

## Remaining release decisions and checks

1. Review and explicitly approve a small real corpus through the existing intake
   workflow, with actual reviewer metadata, permissions and issue/PR references.
   Populate the release manifest only with approved records. Review public source
   wording; independently reopen professor originals before approving project
   facts, and confirm any current Room 116 exhibit mapping separately.
2. Select an OpenAI model, review its current prices and structured-output support,
   and authorize a tightly limited real test. No model or price is guessed here.
   Check factual accuracy, citation relevance and the semantic verifier with the
   52-question target. Fake transports establish control behavior, not accuracy.
3. Choose the Cloudflare account and exact public Worker hostname/route. Set
   backend secrets, pricing, model and release version in that environment. Keep
   the existing durable object name/namespace across releases; deleting or renaming
   it would reset lifetime accounting. Review persistence/billing/retention in the
   selected plan and test DO behavior in workerd/Cloudflare staging.
4. Add edge/WAF request limiting appropriate to the chosen hostname/account and
   confirm the trust of `CF-Connecting-IP`. The app limits provider spend, but
   rejected HTTP floods still invoke Workers and storage. Assess whether a
   challenge such as Turnstile is needed for the expected demo audience.
5. Add the hosted browser connector and released browser source catalog in a
   separate review. Preserve the existing hallway welcome, scripted choices,
   cancellation, stale-response suppression, keyboard and Tour Progress behavior.
   Reconcile the latest main dialogue/UI work before that hookup. The current
   production frontend still contains no Guide backend connector.
6. Pin/install a reviewed Wrangler version and perform a dry-run/staging test
   before requesting public deployment approval. Wrangler is absent here; the
   Worker is checked with Node fake bindings and an esbuild bundle, not claimed
   to have passed a real Workers runtime or account deployment.

## Feature flags and rollback

`GUIDE_ENABLED=0` is the backend kill switch. `GUIDE_ANSWER_MODE=canonical` disables
paraphrasing while preserving approved answers. Do not enable production search:
`/guide-search` is deliberately absent from this Worker, and query strings cannot
activate it. Release approval must include a reviewed browser hookup and actual
hostname before changing the public route/config. The GitHub Pages build currently
continues to provide the scripted tour while the backend is unavailable.

Rollback consists of turning off `GUIDE_ENABLED`, reverting the future browser
activation commit/rebuilding Pages, and if necessary restoring the prior Worker
version. Keep durable spending history; do not delete the namespace to reset a cap.
No rollback command or deployment command was executed in this stage.

## Offline checks (PowerShell)

```powershell
$guideTests = @(git ls-files -- 'test/*.test.js' 'tests/*.test.js')
node --test @guideTests
npm.cmd run build
node_modules\.bin\esbuild.cmd worker/src/production-guide.js --bundle --format=esm --platform=browser --outfile=tmp/guide-worker.bundle.js
git diff --check
```

Official references inspected November 24: [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/),
[Durable Object transactional storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/),
[Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/),
[Responses request controls](https://developers.openai.com/api/reference/resources/responses/methods/create).
