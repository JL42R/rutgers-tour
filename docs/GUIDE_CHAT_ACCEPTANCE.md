# CORE Guide chat fix and manual acceptance - November 29, 2026

## Universal Guide frontend follow-up

The shared hosted client offers **Ask the CORE Guide** at each configured NPC.
The automatic welcome remains scripted. The dialogue heading changes to **CORE
Guide** while asking questions, with a separate label for the NPC and room.
Closing Guide chat restores the exact scripted node. Closing the NPC dialogue
restores navigation. The welcome uses the active input mode for both its
displayed text and optional device narration.

The hosted client retains the current disclosed automatic research flow and
the keyboard-accessible **Privacy & AI information** control. Clients using
the explicit-consent flow still ask for a separate choice per question.

Stop labels stay in the browser. The request contract's `temporaryContext`
remains reserved for validated follow-up IDs from previous answers. Automatic
ranking by the current NPC or room needs a separately reviewed contract and
retrieval change with the Worker owner.

The hallway NPC uses the confirmed display name **Randy A. Reagan** and the
approved supplied portrait for the dialogue and scene marker. The third-person
script identifies it as a virtual representation. The proposed first-person
introduction remains out pending approval.

The sections below record the earlier hallway-only, paid-off release.

## Confirmed cause

The paid-request release flag (`HOSTED_GUIDE_CONFIG.enabled=false`) also guarded
provider registration in main. No provider was registered for `hallway-guide`, so
Dialogue could only show its existing scripted Continue chain. With a provider,
the only Ask button was previously at the terminal node. This was a frontend
registration/entry-point problem, not an Access, CORS, OpenAI or Turnstile failure.

The previous combined-browser test injected an enabled provider and opened the
form directly, bypassing the missing real registration. That verification gap is
now covered by tests evaluating the actual main registration and Chrome tests
entering through the real NPCManager interaction handler before opening chat.

## Behavior now

- `chatEnabled=true` registers the hallway interface independently of `enabled=false`.
  Hosted requests remain disabled. URL flags cannot enable the hosted backend.
- The automatic welcome remains fully scripted and still leads to the room chooser.
  On a normal interaction with the CORE Guide, **Ask the CORE Guide** is available
  immediately next to Continue, and remains available through the intro. No JSON
  script was changed. Other NPCs retain their existing behavior.
- Questions use the existing text form, safe answer/source renderer and conversation
  context. Answers offer Ask another question, Return to normal dialogue and a
  visible Close chat action. Escape and the existing mobile close button also work.
- Disabled mode opens a usable form, does not mount Turnstile, sends no question
  and explains that live AI is intentionally disabled. HTTP 503 `guide_disabled`
  also maps to that safe explicit state if a future enabled client reaches an
  intentionally disabled Worker. Raw error details are never displayed.
- If a public-enabled configuration is opened on localhost, the UI explains the
  `jl42r.github.io` visitor-check restriction and sends no hosted request.

## Exact safe local manual test

Stop your previous Vite development server with Ctrl+C so you do not test an old
build or another checkout. In PowerShell:

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
git branch --show-current
# Must print codex/ai-guide-launch-integration
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Keep that terminal running. Open:

**http://127.0.0.1:5173/?guideOffline=1**

1. Finish the initial welcome and choose Explore. Approach and face the CORE Guide,
   then press E. In Chrome device emulation, approach/face it and tap Talk instead.
2. Choose **Ask the CORE Guide** immediately; there is no need to finish another
   Continue sequence. Confirm the form says **LOCAL OFFLINE PREVIEW**.
3. Type **What is the folding machine?** and press Enter or tap Ask. Expect the
   approved flat-sheet/repeating-fold explanation, Room 116 directions and a source.
4. Choose Ask another question and type **Tell me more**. Confirm the response
   stays on continuous sheet folding. This reuses the existing follow-up context.
5. Ask **What is industrial and systems engineering?**. Expect the approved
   explanation and the clickable Rutgers ISE Undergraduate Admissions source.
6. Choose **Close chat**, press Escape, or use the mobile close button. Confirm
   movement resumes. Recheck the printing room, Room 116 and their scripted NPCs.

`localhost` also works as a loopback hostname. This mode is for `npm run dev`,
**not** `npm run preview` or the built production site. Duplicate/mixed local/live
flags and non-loopback hosts are rejected. No local AI bridge is required.

To test the intentionally disabled state, open a second tab without the query:

**http://127.0.0.1:5173/**

The same NPC must offer chat. Submit a question and expect **Live AI responses are
intentionally disabled**. No OpenAI/Cloudflare request or real visitor token is
needed. This is different from an interface that does not open.

## Offline preview security and limits

The development-only module loads all 116 approved facts and the paired retrieval
profile. It injects a deterministic fact selector into the existing context-aware
handler. Generated prose is always rejected, so displayed wording comes from the
approved evidence-bound fallback. Existing client validation, safe citations and
ID-based follow-ups are reused. Unknown questions can remain unsupported; this is
not a real model quality test. Live internet retrieval is deliberately unavailable
in this preview and is never simulated as a real search result.

All requests are handled in memory. There is no provider HTTP transport, credential
accessor, real Turnstile token or local backend. The local request facade supplies
server-only Origin metadata that native browser Request guards can strip; it never
sends that metadata over a network or changes the production validation rules.
The offline module and query switch are excluded from the published Vite bundle.
The original explicit legacy localhost mock/live bridge remains separate; it is
not invoked by `guideOffline=1` and cannot override an activated hosted provider.

Production Worker code/configuration, both secrets and durable namespaces/ledgers
are unchanged. All 116 facts, OpenAI/search adapters, Turnstile server validation
and replay prevention, CORS, safe errors, rate limits and spending controls remain.
No Worker deployment, paid call, push, merge or teammate-branch modification occurs
as part of these commands.

## Changed files

| File | Change |
| --- | --- |
| `src/guide-hosted-config.js` | Separate chat availability from the paid-request switch. |
| `src/main.js` | Register paid-off chat and add the strictly guarded offline dev opt-in. |
| `src/dialogue.js` | Immediate optional Ask entry during scripts and visible Close chat. |
| `src/guide-hallway-hosted.js` | Explicit disabled/hostname states; mount visitor check only for a valid activated hosted client. |
| `src/guide-hosted-client.js` | Safe explicit handling of the disabled configuration and Worker 503 code. |
| `src/guide-hallway-offline.js` | Deterministic approved-fact preview with no network or credential access. |
| `test/dialogue-local.integration.test.js` | Actual main registration, immediate keyboard entry, disabled submission, close and offline follow-ups. |
| `test/guide-hosted-client.test.js` | Disabled Worker response never exposes raw server details. |
| `test/guide-knowledge-release.test.js` | Chat available while hosted activation stays false. |
| `test/guide-hallway-offline.test.js` | Strict localhost/dev guard, actual main opt-in, zero transport and hostname restriction. |
| `dev/check-guide-public-browser.js` | Actual NPC entry plus native Chrome typing/Enter, touch submission, approved sources, follow-up and navigation-resume checks. |
| `dev/audit-guide-integration.js` | Explicitly record reviewed AI client/adapter/test differences while retaining exact Worker/knowledge and teammate preservation checks. |
| `docs/GUIDE_FINAL_INTEGRATION.md` | Update the current interface state and inventory; retain guarded future push procedure. |
| `docs/GUIDE_CHAT_ACCEPTANCE.md` | This cause, procedure and acceptance report. |
| `CHANGELOG.md` | Record the fix and verification. |

## Verification and remaining acceptance

The full suite contains 1,063 passing tests, including six new regression cases.
Production build, release/draft evaluations (52/52 and 64/64), disabled Worker
checks and actual Chrome browser modes are run locally; safe evidence stays under
ignored `tmp/`. The offline desktop/touch modes use native text insertion and
Enter or touch submission. Approach is positioned programmatically, then uses the
actual E/Talk handlers; this is not a human physical walking test. Movement freeze,
closure and resumption are checked. Combined-tour mode also checks all three
captured zones and all 176 scripted nodes across 12 NPCs.

The user's manual pass for three-zone visuals, portraits, scripts, keyboard and
Chrome touch emulation is retained. Repeat the checklist above against this new
commit before authorizing a main push. Actual physical-phone/NVDA acceptance and a
separately authorized real hosted Turnstile/AI exchange remain distinct checks.
Public AI and search must stay off until explicitly approved. A future main push
automatically publishes Pages; the previous commit is superseded by this chat fix.
