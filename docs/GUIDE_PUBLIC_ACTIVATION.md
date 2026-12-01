# Public CORE Guide activation — one-day expo proposal

**November 30 update:** professor demonstration is December 1, 2026 at 2 PM Eastern; expo December 2. Published frontend and real public Siteverify now work; production remains verification-only. Use the guarded **$9/$9/80** [professor runbook](GUIDE_PROFESSOR_DEMO.md) for the small funded window and exact commands. The original $90/$90/600 expo proposal below is preserved. Do not run its $9.06778 acceptance on the professor balance.

Updated 2026-11-29. Readiness target: December 2, 2026; the expo itself is one day.
The actual expo date has not been specified. This supersedes the earlier two-day
$1/day, $2-lifetime development pilot. See [the detailed review](GUIDE_EXPO_REVIEW.md)
and [source-aware technical research](GUIDE_SOURCE_AWARE_RESEARCH.md).

**Review only: no push, deployment, activation, secret change, ledger reset or
spending increase has occurred.** All checked-in deployment settings and the
frontend request switch remain unchanged. Expo values exist only in an inactive,
explicitly selected policy and generated local proposal files.

## Recommendation

- Fund the owner's API organization with $100 prepaid credit; visitors need no
  OpenAI/Cloudflare account, login or payment. They complete a public Turnstile check.
- Propose $90 cumulative reservations, leaving a $10 intended safety buffer.
  Since the current schema requires a daily field, set it to the same $90.
  Daily reservations cannot exceed cumulative reservations, so this adds no tighter
  daily spending ceiling. Lifetime history and all acceptance calls remain counted.
- Propose 600 lifetime provider attempts: an ordinary answer may use generation
  and verification separately. This covers 150–200 visitor turns plus testing;
  150 attempts would cover only 75 two-call questions before any searches/testing.
- Provisional quality-first profile: `gpt-5.4-2026-03-05` for approved local
  generation and grounding verification, `gpt-5.4-mini-2026-03-17` for one-call
  official Rutgers and reviewed engineering lookups. Full-model technical evidence
  verification is separate. Keep local evidence first, opt-in search, approved
  source references, web citations and canonical specialist directions.
- Keep conservative search reservations: $0.612700 per search. Full-model local
  requests reserve $0.096040 each, up to $0.192080 for two-call answers.
  Example: 160 local questions + 40 searches = at most $55.2408 / 360 attempts.
  If all 40 searches are technical, added checks raise this to $59.0824 /
  400 attempts; each technical turn reserves $0.708740. These are reservations,
  not predicted invoices. Actual token costs should be
  measured during acceptance. All-official-lookup traffic allows 146 searches;
  all-technical traffic allows at most 126 turns before prior usage/testing;
  no finite budget guarantees arbitrary traffic or unlimited follow-ups.

The model choice is conditional on real account access, payload acceptance, latency
and human answer-quality review. Offline compatibility tests are not real-model
quality evidence. The proposed model pair is not selected in current production.

## Current inspected state

- `origin/main` and the integration base: `af18e6b2d11043028ac3060a18f06382ae017b19`;
  its Pages deployment succeeded. The owner reports all five public tour checks passed.
- Frontend: `chatEnabled:true`, `enabled:false`.
- Worker: `rutgers-core-guide`, account `e098ee5f6ce13cd7dc6ad6630c286a82`, host
  `rutgers-core-guide.hhe7.workers.dev`; routing on, previews off, both paid flags 0.
- Current disabled version: `e1127eff-aba0-4428-8cb5-17883a0c4176` (100% traffic).
- All 116 approved facts and three secret names remain present. Production budget
  namespace `160d2698e5404b4fbefc0c125ed5295f`, stable object `guide-budget-v1`.
  Staging namespace `729cba6777304894bc65bb6b73f26db0` is never used for production.
- Turnstile public key `0x4AAAAAAGXS6jAv0DS_GRS-`: account metadata confirms exactly
  `jl42r.github.io`, managed mode, no pre-clearance. Real widget/server pairing is
  still a public acceptance gate. Secrets were not printed or copied.
- Actual OpenAI project/model/rate/spend limits and remaining durable balances are
  **unverified**. There is no connected OpenAI admin session/key and the existing
  Worker exposes no ledger reader. Never assume zero prior reservations.

## Ordered release procedure — later explicit authorization required

Use PowerShell in this worktree. Stop on any nonzero native-command exit; do not
paste an entire deployment sequence without reviewing each result. These are
future commands, not actions performed during preparation.

1. Review [model, spending, dashboard and security findings](GUIDE_EXPO_REVIEW.md).
   The owner checks the actual funded organization/project, enables the two exact
   models, inspects RPM/TPM and monthly limits, and approves the proposed profile.
   Acceptance and expo share the existing $90 cumulative envelope; no ledger reset.
   Review the developer-tool advisories and outstanding NVDA issue as well.

2. Refresh main, inspect current paid-off production, run all checks listed in the
   detailed review, and prepare reproducible local proposal/bundle files:

   ```powershell
   Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
   git status --short --branch
   git fetch origin main
   git merge-base --is-ancestor origin/main HEAD
   node dev/prepare-guide-activation.js --inspect-off
   node dev/inspect-guide-widget.js
   node dev/prepare-guide-expo.js --prepare-proposal
   $guideReviewOut = Join-Path (Get-Location) 'tmp/guide-expo-worker'
   node worker/node_modules/wrangler/bin/wrangler.js deploy --dry-run --config worker/tmp/guide-expo-verification.jsonc --outdir $guideReviewOut
   node dev/prepare-guide-expo.js --seal-bundle
   ```

   Generated `off`, `verification` and `live` profiles keep the same script,
   account, class, namespace lineage, migrations, release and secrets. `live`
   contains the proposed $90/$90/600 settings and two pinned models. `verification`
   keeps the current development budgets and both paid flags 0. The manifest is a
   local review seal, not approval. If source changes, regenerate and dry-run again.
   The seal includes shared Guide policy/citation source, excluding only the
   separately reviewed frontend activation-config edit. Use an absolute output
   path: Wrangler's relative `outdir` resolution depends on the generated config.

3. After authorization to publish the frontend request UI, leave the Worker disabled:

   ```powershell
   node dev/prepare-guide-expo.js --frontend-expo-on
   git diff -- src/guide-hosted-config.js
   npm.cmd run build
   git add -- src/guide-hosted-config.js
   git commit -m "feat: prepare public expo Guide request UI"
   git fetch origin main
   git merge-base --is-ancestor origin/main HEAD
   git push origin HEAD:main
   ```

   Wait for Pages success for that exact SHA. Hard reload
   `https://jl42r.github.io/rutgers-tour/`. Open the normal CORE Guide and personally
   complete the real widget. Ask must be disabled before completion; expiry/error
   must disable it again. Verify keyboard focus, the disclosure, search opt-in and
   touch layout. Submission still returns `guide_disabled` at this stage.
   No force push, PR, teammate branch operation, or whole-tour rollback is needed.

4. After authorization for a **paid-off verification deployment**, test real security
   before enabling any provider traffic:

   ```powershell
   node worker/node_modules/wrangler/bin/wrangler.js deploy --config worker/tmp/guide-expo-verification.jsonc --name rutgers-core-guide
   node dev/prepare-guide-expo.js --inspect-verification
   ```

   In this mode a successfully server-verified proof returns HTTP 503
   `guide_verification_only` after durable consumption. It cannot read the OpenAI
   key or dispatch a provider request. Test missing, invalid, expired, replayed,
   and simultaneous reuse through the prepared security workflow below. Rejected
   real proofs must yield 403 `challenge_required`; a 429 means rate limiting and
   does not establish proof rejection. Native tests additionally cover signed
   hostname/action mismatches without changing the real widget configuration.
   Confirm zero provider usage, original namespace, exact source seal and 116 facts.

5. Only after those gates and explicit approval of $90/$90/600 and the model pair,
   activate an attended real-acceptance window:

   ```powershell
   node dev/prepare-guide-expo.js --inspect-verification
   node worker/node_modules/wrangler/bin/wrangler.js deploy --config worker/tmp/guide-expo-live.jsonc --name rutgers-core-guide
   node dev/prepare-guide-expo.js --inspect-live
   ```

   Live inspection requires one current/latest version at 100%, exact reviewed
   bundle, flags, model/rates, caps, namespace, secret names and fact release. The
   proposed settings are applied only by this later authorized deployment.
   Public visitors may immediately consume allowance: Turnstile is not owner identity.

6. Ask the controlled real questions listed in the detailed review, normally one
   attempt each, through the actual website. Review factual support, opened source
   links, naturalness, follow-ups, provider outcomes, actual billed tokens, reserved
   dollars and measured browser latency. An approved fallback answer alone does
   not prove a live model succeeded. Stop on a critical error or unexpected usage.
   Include folding/alignment, PLA/PETG, Gaussian splatting and additive manufacturing
   with opened citations and mixed follow-ups. Confirm calendar lookups stay
   Rutgers-only. Source/semantic failure must show unavailable rather than guessed
   unit features. Test a six-question burst and shared-campus-IP behavior before
   leaving it live.
   Recheck all five tour acceptance checks, a real phone and NVDA announcements.

7. **Keep AI enabled for the one-day expo only after successful acceptance and
   owner's go decision.** Assign an operator to monitor remaining allowance, provider
   errors, latency and real usage. Recheck the private budget evidence before the
   expo; acceptance reservations count. Shut down outside the agreed expo window
   and at its end. No automatic expiry/schedule is claimed or installed here.

## Real proof checks without paid traffic

Perform these in verification-only mode on the actual public origin. Do not print,
store, share or export tokens/headers/HAR. Use the browser console for these public
constants; the private secret stays solely in Cloudflare. Native fake-upstream
checks separately cover wrong signed hostname/action and concurrency across restart.

```js
window.coreGuideProofReview = (() => {
  if (location.origin !== 'https://jl42r.github.io') throw Error('Wrong origin');
  let held;
  const send = async proof => {
    const r = await fetch('https://rutgers-core-guide.hhe7.workers.dev/guide-assist', {
      method: 'POST', credentials: 'omit', redirect: 'error',
      headers: { 'Content-Type': 'application/json', ...(proof ? { 'X-Guide-Turnstile': proof } : {}) },
      body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'owner-proof-review',
        question: 'What is the folding machine?', temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: false })
    });
    const value = await r.json(); return { http: r.status, code: value.error?.code };
  };
  return {
    async missingAndInvalid() { console.log(await send(null)); console.log(await send('invalid-owner-proof')); },
    async consumeAndReplay() {
      const token = turnstile.getResponse(); if (!token) throw Error('Complete a fresh widget first');
      console.log(await send(token)); console.log(await send(token));
    },
    async concurrentReuse() {
      const token = turnstile.getResponse(); if (!token) throw Error('Complete a fresh widget first');
      console.log(await Promise.all([send(token), send(token)]));
    },
    holdForExpiry() {
      held = { token: turnstile.getResponse(), time: Date.now() };
      if (!held.token) { held = null; throw Error('Complete a fresh widget first'); }
      console.log('Held in memory only. Wait more than 301 seconds; do not submit the form.');
    },
    async expired() {
      if (!held || Date.now() - held.time < 301000) throw Error('Wait more than 301 seconds');
      const token = held.token; held = null; console.log(await send(token));
    }
  };
})();
```

Call `await coreGuideProofReview.missingAndInvalid()` once (both 403). Complete a
fresh widget, then `await coreGuideProofReview.consumeAndReplay()` (503
`guide_verification_only`, then 403). Reopen the form for another fresh widget and
call `coreGuideProofReview.holdForExpiry()`, wait over 301 seconds, then
`await coreGuideProofReview.expired()` (403). After the minute window has reset,
reopen for a new widget and call `await coreGuideProofReview.concurrentReuse()`:
exactly one verification-only result and one rejection, zero paid requests.
The verification profile retains eight admissions/IP/minute; account for normal
form submissions too. Do not count a throttled request as a proof-validation pass.

## Immediate emergency disable — backend first

Use the exact known disabled version, never an unspecified previous version:

```powershell
$env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
node worker/node_modules/wrangler/bin/wrangler.js rollback e1127eff-aba0-4428-8cb5-17883a0c4176 --config worker/wrangler.jsonc --name rutgers-core-guide --message "Stop public Guide paid requests" --yes
node dev/prepare-guide-activation.js --inspect-off
node dev/prepare-guide-activation.js --probe-off
```

If version rollback is unavailable, use the locally prepared off profile:

```powershell
node worker/node_modules/wrangler/bin/wrangler.js deploy --config worker/tmp/guide-expo-off.jsonc --name rutgers-core-guide
node dev/prepare-guide-expo.js --inspect-off
node dev/prepare-guide-expo.js --probe-off
```

Both paths preserve secrets, namespaces, migrations and ledger data. Off-profile
numbers are development values but paid flags stop requests before budget/provider
work; they do not erase prior spending. Rollback changes the active version without
necessarily changing the newest upload; the inspectors handle the known rollback.
Propagation is not instantaneous and already dispatched requests may finish/bill.
If Cloudflare control-plane operations fail, the owner may need to disable the
provider project/key as a separately authorized emergency backstop.

Then disable frontend requests while keeping chat and scripted tour guides:

```powershell
node dev/prepare-guide-activation.js --frontend-off
npm.cmd run build
git add -- src/guide-hosted-config.js
git commit -m "fix: disable public Guide requests"
git fetch origin main
git merge-base --is-ancestor origin/main HEAD
git push origin HEAD:main
```

Wait for Pages and verify the disabled message plus tour controls. A frontend-only
rollback cannot stop older tabs or direct requests. Never reset main, revert the
whole tour, delete a Worker/namespace, rotate secrets unnecessarily, or reset funds.
