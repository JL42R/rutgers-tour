# Minimum hallway Guide integration proposal

**Implementation update:** the subsequent user handoff authorized this work.
The minimal hookup is now implemented on our own latest-main integration branch,
with the hosted switch disabled. See [the actual diff and validation report](GUIDE_FINAL_INTEGRATION.md).
The proposal below is retained as the earlier design record; its no-edits-yet
status is superseded only for that isolated worktree.

**Proposal only — no shared file edited or patch applied.** Reviewed against
fetched main `4b9ffab0c10e64b024be8e491f98ecc541e9126b` on November 28, 2026.
Main was fetched without merge/rebase/cherry-pick. Recheck the head before applying
this proposal in the separately authorized team integration stage.

The existing `src/guide-hosted-client.js` already handles requests, release
validation, ID-only local context, bounded public follow-ups, cancellation and
stale suppression. Reuse it. Only `src/main.js` and `src/dialogue.js` need shared
code edits; no `index.html`, zone data, scripts, portraits, navigation, collision
or geometry changes are proposed. The small provider adapter described below can
live in an AI-owned module in the later integration change; it is not new runtime
infrastructure and has not been implemented in this preparation.

## 1. main.js — register only the existing hallway guide

At the current development-provider block (near line 82), add production
registration outside `import.meta.env.DEV`, guarded by trusted
`HOSTED_GUIDE_CONFIG.enabled === true`. Supply its fixed approved HTTPS
`/guide-assist` endpoint and the matching generated browser release. Do not allow
query flags, visitor inputs or browser environment values to select an endpoint,
enable a provider, approve knowledge or select a model.

Proposed shape; the named adapter is part of the future integration change:

```js
import { HOSTED_GUIDE_CONFIG } from './guide-hosted-config.js';
import { createHostedHallwayQuestionProvider } from './guide-hallway-hosted.js';

if (HOSTED_GUIDE_CONFIG.enabled === true) {
  const provider = createHostedHallwayQuestionProvider(HOSTED_GUIDE_CONFIG);
  dialogue.registerQuestionProvider('hallway-guide', provider);
}
```

Keep the current mock-preview block for development, with an explicit conflict
guard so mock and hosted providers cannot silently replace one another. Keep
`startInitialWelcome()` and its `allowQuestionProvider: false` unchanged. The
automatic welcome remains scripted; on a subsequent ordinary interaction, the
hallway script still runs to its terminal node before offering AI questions.
Do not register against any printing-room or Room 116 NPC.

## 2. dialogue.js — three narrow optional additions

Use optional provider capabilities so existing local providers and Johnny's
unregistered AI TEST echo keep their behavior.

| Current method | Proposed minimum change |
| --- | --- |
| `showNode()` terminal choice, near line 209 | Use `provider.questionButtonLabel ?? 'Ask a development question'` with existing numeric prefix. Hosted label: `Ask the CORE Guide`. Preserve terminal/completion rules and Close. |
| `showAIQuestionForm()` / `submitAIQuestion()`, near lines 236–311 | For a hosted provider only, append an unchecked, labeled search checkbox. Capture/reset it for each submission; call `provider.ask(question, { webConsent })`. Legacy providers can ignore the optional second argument. Never persist consent or auto-retry with consent. |
| `showQuestionProviderResponse()`, near line 340 | Add optional structured `outcome` data; after existing `acceptsResult()` and stale checks, render the vetted result with the provider's safe DOM renderer. Preserve text-only pending/error fallback, buttons, focus, narration and request-version guards. Never use provider HTML or raw Markdown as HTML. |

Consent wording: “Allow live Rutgers web search for this question. Your question
will be sent to the AI provider.” The API key stays server-side. If current or
missing information needs search but consent is absent, show the returned prompt
and offer another question with consent; do not send an automatic second request.

Proposed submission delta inside the existing method:

```js
const webConsent = searchConsent?.checked === true;
if (searchConsent) searchConsent.checked = false;
const outcome = await provider.ask(question, { webConsent });
if (!acceptsResult() || outcome?.stale) return;
this.showQuestionProviderResponse(outcome.response, false, outcome);
```

`searchConsent` is an optional argument from that form, not a global DOM lookup.
The adapter returns `stale: true` for cancelled client results and a fixed safe
response for errors. Do not remove the existing `npcId`, provider identity and
request-version checks. `reset()` on close/return/zone change must still cancel
the active request and clear local/public context.

## 3. AI-owned adapter contract for the later patch

The adapter wraps `createHostedGuideClient(config)` with `npcId: 'hallway-guide'`,
`ask`, `reset`, form labels, `supportsWebSearch: true` and `questionButtonLabel`.
`ask` maps the validated client envelope to the existing `response` string plus
structured data. Its renderer uses the existing functions:

- `approved_local`: `renderApprovedGuideResult(container, result.response, config.release)`;
- answered `live_web`: `renderGuideWebResult(container, result)`;
- consent-required/disabled/unavailable: fixed response text and no links;
- cancelled: stale result, no render.

Response/narration text must include the distinction between approved local
knowledge and live information. Add a short search-available hint for unsupported
local answers where `webSearchAvailable` is true. Keep links as safe DOM anchors
with `noopener noreferrer`, and preserve source catalog/version checks. Do not
copy the full knowledge corpus or any secret into this adapter.

## Acceptance before merging the future patch

1. Run the scripted initial welcome to completion with the feature on and off.
   On a later hallway visit, ask a local question, a context follow-up and the
   Spring 2027 calendar question with consent off/on. Verify labels and source links.
2. Reject late responses after Cancel, Escape, return-to-script, close, another
   NPC, zone change or a newer question. Verify no automatic paid retry.
3. Keep the hallway's current completion policy: provider responses never grant
   completion; existing scripted terminal/echo rules do. No new tracker events.
4. Test all printing-room conversations and six Room 116 guides unchanged,
   directional targeting, touch joystick/camera/Talk, D1/D3, focus restoration and
   pointer lock. Keep all approved transforms/boundaries/assets byte-identical.
5. Keyboard-test checkbox, input, buttons and links with focus containment. Run
   actual NVDA/Chrome announcements; the old unresolved #33 failure is not fixed
   by safe DOM rendering or a test harness. Test live API/CORS in staging only
   after explicit authorization and the real release approval.

This proposal is the reviewable dependency. It does not authorize modifying those
shared files, merge main, publishing the Worker or enabling paid use.
