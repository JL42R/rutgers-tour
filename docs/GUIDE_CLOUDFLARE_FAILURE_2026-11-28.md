# First hosted search failure — evidence and diagnosis

**Root cause: the server-side OpenAI adapters used `redirect: 'error'`, which
Cloudflare Workers rejects synchronously before sending a request.** Local native
workerd reproduction with all outbound traffic redirected to a mock service
recorded zero mock-provider calls and the same unavailable search result. Changing
only the redirect mode to `manual` produced one mocked provider call and a cited
answer. The old injected-fetch tests accepted the unsupported option, masking the
runtime incompatibility. [Cloudflare Request API](https://developers.cloudflare.com/workers/runtime-apis/request/)
documents this exact restriction.

The investigation made no paid request, staging test invocation, secret change,
configuration change or deployment. It used local safe artifacts, administrative
GETs and read-only Cloudflare GraphQL queries. Staging is disabled, both secret
names remain installed, previews are off and all 116 approved facts remain in
the deployed script. The original local attempt marker is preserved.

## Timeline (UTC, November 28, 2026)

| Time | Safe evidence |
| --- | --- |
| 14:54:54 | Earlier private-cookie Access probe reached the Worker's 503 `guide_disabled` response. |
| 14:57:21.466 | Temporary test configuration written. |
| 14:57:34.972 | Test version `9fd828d2-7c1d-45d6-a09b-bcd63887cb9d` deployed at 100%. |
| 14:59:13.037 | Local attempt marker created, after deployment/profile/secret/fact checks. |
| 14:59:13 | Cloudflare records one staging Worker invocation: runtime status `success`, zero uncaught errors, three counted subrequests. Runtime success does not mean HTTP success or a valid answer. |
| 14:59:14 | Durable Object metrics record three HTTP invocations, runtime status `success`, zero uncaught errors and 97 total response-body bytes, on the same test version. |
| 14:59:18.703 | Disabled rollback version `6dd97a09-97c3-4505-8f2d-ed95fd439f9f` deployed at 100%. |
| 15:07:21.465 | The test profile's configured expiry, confirmed by reading the failed version's metadata. |

The local marker was created with **488,428 ms (8 minutes 8 seconds)** remaining.
The actual failed version had both flags `1`, max lifetime attempts `1`, daily and
lifetime reservations `612700`, the reviewed model, and both secret bindings.
Current remote inspection confirms the rollback has both flags `0`, both secrets
present, workers.dev on and previews off.

Evidence files, all under ignored `tmp/`:

- `guide-cloudflare-access-probe.json`: earlier successful authenticated probe.
- `guide-cloudflare-search-attempt.lock`: local reservation, not a provider receipt.
- `guide-cloudflare-current.json`: refreshed disabled remote state, secret names only.
- `guide-failed-attempt-admin-evidence.json`: deployment history and failed-minute Worker aggregates.
- `guide-failed-attempt-do-metrics.json`: failed-minute Durable Object aggregates.
- `guide-failed-version-review.json`: non-secret settings of the actual test version.

No successful search JSON/HTML or failed HTTP-response artifact was written by
the old client. No historical cookie, API key, header or raw provider body was read
or exposed during this investigation.

## Where the failure occurred

The correlated Worker and Durable Object records strongly support that the test
passed Cloudflare Access and reached the budget/provider-dispatch path. Expiry is
not consistent with the observed request time. The relevant class's success
responses have fixed JSON sizes:

| Internal budget operation | Success envelope size |
| --- | ---: |
| `/admit` | 16 bytes |
| `/reserve` (UUID lease) | 65 bytes |
| `/release` | 16 bytes |
| **Total** | **97 bytes** |

This exact total and three invocations strongly corroborate a successful global
reservation and release. The reservation transaction increments `lifetimeAttempts`
and `lifetimeSpent` **before** provider dispatch and never refunds failures.
**Treat the one-request allowance and its $0.6127 reservation as consumed.**

This is an inference from aggregate metrics plus the matching deployed code,
not a direct read of the ledger's KV record. The administrative object list
returned no objects; that result is not proof the ledger is empty. The deployed
application exposes no counter-read endpoint. Cloudflare Data Studio currently
supports SQL data, not this class's KV `ledger` record.
[Data Studio limitations](https://developers.cloudflare.com/durable-objects/observability/data-studio/).

The adapter invokes the fetch function after reservation, but native Workers
rejects the unsupported redirect option while constructing the outbound Request.
It does not send an OpenAI HTTP request. The finally block still releases the
concurrency lease without refunding the allowance. This explains exactly three
internal subrequests and the fast rollback. **The provider dispatch path was
attempted; the external provider request was blocked before transmission.**
No OpenAI usage was recorded locally. Expected OpenAI usage for this failing path
is zero; aggregate Cloudflare metrics are not an independent billing receipt.
The $0.6127 reserved amount is not actual spend. A project Usage dashboard check
can independently confirm billing without another request.
[Workers metric semantics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/).

| Possible cause | Finding |
| --- | --- |
| Local deployment/preflight refusal | Not consistent with the marker being created after those checks. |
| Bad cookie format / Access denial | Earlier authenticated probe passed; correlated backend budget traffic strongly supports successful Access for this run. The old marker alone would not prove this. |
| Expired temporary configuration | Not consistent with eight minutes remaining and the observed server timestamps. |
| Ingress or durable budget rejection | Not consistent with the three matching successful budget envelopes; direct counter confirmation is unavailable. |
| Native Cloudflare request construction | Confirmed unsupported redirect option; reproduced before any outbound mock-provider call. |
| OpenAI authentication, permission, quota, 400 or 5xx error | Not reached on the reproduced failing path. Real key/project/model access remains untested. |
| Network/transport or response-body error | The adapter mislabeled the local native TypeError as a transport failure. |
| Configured 10/25-second timeout | No timeout needed to explain the immediate native failure. Limits stay unchanged. |
| Incomplete web trace, missing/invalid citation or unsafe output | No provider response reached these validators. Mock coverage passes; real retrieval remains untested. |
| Local response parsing/validation or artifact write error | Old client suppressed the Worker unavailable result and wrote no failed artifact; no secondary defect is required to explain the run. |

## Confirmed implementation defect and local fix

Both OpenAI server adapters now use `redirect: 'manual'` and retain their existing
non-200 rejection. Redirects are never followed; credentials cannot be forwarded
to redirect targets. No browser transport was changed to follow redirects.

The failure was also hidden by **diagnostic suppression at three layers**:

1. The hosted client threw one generic error for Access redirects, HTTP failures,
   non-JSON bodies, Worker unavailable results and invalid citations. Redirect
   mode `error` also hid the redirect status.
2. The CLI wrote artifacts only on success and discarded the exception category
   in its catch-all. It created the local marker before validating cookie format.
3. The shared Responses client did not forward search/verifier failures through
   the existing safe diagnostic callback. Web trace/citation failures were also
   flattened, and durable reservation failures looked like transport errors.

The local fix now keeps manual redirects without following them, distinguishes
fixed client phases/statuses, validates cookie format before a new marker, and
writes `tmp/guide-cloudflare-attempt-<time>-<uuid>.json` on failure as well as
success. Records use strict enums, integer HTTP statuses, safe expiry/flag
booleans and optional provider diagnostic metadata. They never include exception
messages/stacks, cookies, headers, arbitrary remote fields, answer bodies on
failure or sensitive provider responses.

The Responses adapter now reports safe categories for upstream statuses, missing
credentials, network errors, timeout, invalid JSON and incomplete responses.
Search validation separately reports trace, output or citation rejection. The
Worker exposes this fixed metadata only in the existing protected one-shot
test mode; ordinary public response shapes stay generic. Durable limits and
expired dispatch gates receive distinct categories. The fix adds no retries,
loosens no citation/domain rules, changes no timeout or cost limit, resets no
ledger and modifies no Access application.

Mock regression tests cover upstream 400/401/403/429/500, network/timeout, invalid
JSON, incomplete trace, missing citations, unsafe output, Access redirect/HTML
denial, Worker rate rejection, failed artifact metadata and redaction. Existing
budget tests retain the one-attempt/no-refund invariants. These fixes are **local
only**, not active on Cloudflare. The native workerd regression additionally
exercises the actual un-injected fetch parser against a local outbound mock,
covering a cited answer, a 302 that is never followed, an upstream 401, and the
one-shot cap after success or failure. It uses fake credentials and no Internet.
Run `node dev/check-guide-native-workerd.js` to repeat it.

Validation after the fix: **966/966 tests**, 52/52 approved-release evaluations,
64/64 draft-publication gates, production build, three Worker dry-runs (default,
disabled staging and the preserved expired test profile), native mocked outbound
checks and released/one-shot SQLite restart checks pass. Dry-running the expired
profile checks compilation only; it does not extend expiry or authorize use.
The existing Vite bundle-size warning remains. No provider calls were used.

## Exact next safe steps

1. Keep the current disabled staging version and both secrets. Do not run the
   paid client or the old enable/test block. Preserve the marker and temporary
   profile as evidence; the generator should continue refusing another attempt.
2. Recheck state without a test invocation if desired:

   ```powershell
   Set-Location C:\dev\rutgers-tour-ai-live
   node dev/check-guide-cloudflare-staging.js --inspect
   Test-Path tmp/guide-cloudflare-search-attempt.lock
   ```

3. In the appropriate OpenAI project's [Usage dashboard](https://platform.openai.com/usage),
   inspect November 28, **14:58–15:01 UTC**, for the reviewed model and key/project.
   Record only aggregate request/token/cost information. Do not send keys, session
   cookies or sensitive logs. No usage API was queried with a provider credential
   in this investigation. Zero provider usage is expected from the confirmed
   pre-transmission failure; dashboard evidence independently checks billing.
4. Review the local redirect/diagnostic fix and tests. Do not deploy it under the current
   instruction. A later approved deployment can retain both paid flags `0`, but
   leaves the old one-shot allowance consumed and does not authorize a retry.
5. Only after a new explicit approval should another paid attempt be designed.
   Account for the existing reservation in a reviewed **cumulative** durable cap;
   the present max-one profile intentionally cannot be reused. Do not delete the
   namespace/ledger, reset counters, remove the marker or raise limits casually.
   A subsequent attempt must preserve the new safe failure journal and server
   categories. There is no approved retry or activation command in this report.
