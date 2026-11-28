# One authorized Spring 2027 web-search test

Prepared November 28, 2026. **Paid execution is not authorized by this document.**
The existing local OpenAI connection has worked previously; the selected model's
actual web-search behavior still needs this separate test. No live request was
made while preparing these instructions.

Exact question now built into `dev/check-guide-search.js`:

> Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?

## Verified configuration

| Setting | Exact value / behavior |
| --- | --- |
| Provider endpoint | `https://api.openai.com/v1/responses` |
| Model | `gpt-5.4-mini-2026-03-17` |
| Service / storage | `service_tier: "default"`; `store: false` |
| Reasoning | `effort: "none"` for this snapshot |
| Tool | `web_search`; `search_context_size: "low"` |
| Domains | `filters.allowed_domains: ["rutgers.edu"]`, including Rutgers subdomains |
| Search enforcement | `tool_choice: "required"`; `max_tool_calls: 1` |
| Evidence returned | `include: ["web_search_call.action.sources"]` |
| Output limit | 500 tokens; accepted answer at most 1,600 characters |
| Deadline | 12 seconds for this CLI test; hosted Worker uses 10 seconds per provider operation |
| Attempts | One provider attempt per CLI process, one per minute, one concurrent; no retry |
| Credential | Server process `OPENAI_API_KEY` only; never a Vite variable |
| Knowledge | Existing released snapshot; no draft file loaded or approved |

The [model documentation](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
lists Responses web search and this snapshot. [Search domain filtering](https://developers.openai.com/api/docs/guides/tools-web-search)
supports the Rutgers-only filter. Documentation confirms the requested capability;
it does not prove success for this account or this request.

The CLI has a hard one-attempt count, not the hosted Durable Object's money ledger.
It does not read `GUIDE_DAILY_BUDGET_MICRO_USD` or `GUIDE_MAX_PROVIDER_REQUESTS` from
the environment. At the inspected standard rates, the existing conservative bound
for one search is **$0.6127**, reserving two full 400k input contexts, 600 output
tokens and a $0.01 tool fee. Actual billing must be checked in the provider account;
this bound is not an OpenAI billing guarantee. Restarting the CLI permits another
attempt, so do not rerun it without authorization. Hosted staging additionally
persists its $1 daily / $2 lifetime reservation limits.

## Offline verification — safe to run now

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
node --test test/guide-launch-readiness.test.js test/guide-web-search.test.js test/guide-search-budget.test.js
node dev/check-guide-search.js --offline
Get-Content tmp/guide-search-smoke-offline.json
```

The fake response is explicitly simulated. It cannot prove that the provider
searched or that its date is accurate. The exact-question tests exercise the
Responses body, real parser, official trace-bound citations and DOM links,
foreign/lookalike/missing citations, quota exhaustion and safe provider failures.

## Secure paid command — only after explicit approval

Use a **new, dedicated PowerShell window**, not the Vite terminal. Obtain approval
for one paid request using the exact model/settings/question above, then run:

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
if ((git branch --show-current) -ne 'codex/ai-live-development') { throw 'Wrong branch.' }
$guideKey = Read-Host 'OpenAI API key (hidden)' -AsSecureString
$guideKeyPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($guideKey)
try {
  $env:OPENAI_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($guideKeyPtr)
  $env:GUIDE_ENABLE_OPENAI = '1'
  $env:GUIDE_ENABLE_WEB_SEARCH = '1'
  $env:GUIDE_OPENAI_MODEL = 'gpt-5.4-mini-2026-03-17'
  node dev/check-guide-search.js --allow-paid
  if ($LASTEXITCODE -ne 0) { throw 'Search unavailable. Do not retry without approval.' }
} finally {
  Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue
  Remove-Item Env:GUIDE_ENABLE_OPENAI -ErrorAction SilentlyContinue
  Remove-Item Env:GUIDE_ENABLE_WEB_SEARCH -ErrorAction SilentlyContinue
  Remove-Item Env:GUIDE_OPENAI_MODEL -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($guideKeyPtr)
  $guideKey.Dispose()
}
```

Do not paste a key into chat, command arguments, shell history, a Git file or a
browser. The plaintext key exists in the Node process environment during the
request; the finally block clears this shell's copy. The script prints only
mode/status/citation count/artifact path. Its timestamped ignored
`tmp/guide-search-smoke-live-*.json` contains the validated public answer/citations
and exact question, not credentials, headers or raw provider bodies.

## Human pass/fail check after that one request

Check the artifact and open its actual citations. Require an answered result,
Rutgers HTTPS sources that were in the completed trace, a calendar link and an
explicit Spring **2027** start date with New Brunswick/university-calendar scope.
As checked November 28, both the [New Brunswick Spring 2027 registration calendar](https://nbregistrar.rutgers.edu/undergrad/s27ugcal.htm)
and the [University Academic Calendar](https://scheduling.rutgers.edu/academic-calendar/)
list **Tuesday, January 19, 2027** as the first class day / spring semester start.
Treat that as a dated acceptance reference; recheck the pages when reviewing the
real response. Do not universalize it to programs with different calendars.

Also require: no unsupported extra dates/claims, no imitation of source-page
instructions, and a clear unavailable message rather than invented information
when evidence is missing. A syntactically valid citation does not prove every
claim follows from that page. Record the real test outcome and actual billed
usage for team review. Do not add the web answer to approved local knowledge.
An unavailable result is a safe failure, not a successful live-search acceptance.
