# Conversational Guide development stage

Implementation and validation notes for the November 24, 2026 increment.
This branch is preparation only; no public activation or fact approval is implied.

## Knowledge preparation

`knowledge/rutgers-public.draft.v2.json` has 18 facts: the original eight ISE
proposals, plus university/New Brunswick, engineering, CoRE and tour context.
`knowledge/professor-projects.draft.v1.json` is the exact original 41-fact intake,
including all six archive SHA-256 references and slide/page locations. Its file
digest is `adc8899d94c34d3b282281abe9ce634f8c287c760a6b9629d6d3a5bc389b9849`.
All sources, topics and facts remain draft with null approval. Neither file is
loaded by the development server or browser. No original media, full professor
documents, private contact list or legacy Wi-Fi code was imported.

The five corpus sections and exact public URLs, sections and November 24 retrieval
dates are in `knowledge/guide-source-review.v1.json`. These include [Rutgers](https://www.rutgers.edu/about-rutgers),
[New Brunswick](https://newbrunswick.rutgers.edu/about), [Engineering](https://soe.rutgers.edu/about),
the four sources in the original shortlist and [Rutgers classroom services](https://webapps.rutgers.edu/dcs/classrooms/computing-research-education-building-core-room-101).
Source inspection establishes proposed factual support, not faculty approval.
Original professor documents were unavailable in the intake folder; only their
existing extraction and references could be preserved, not independently verified.
Seventeen video observations remain outside the knowledge corpus; tentative
associations, sampled frames and untranscribed audio cannot establish exhibit identity.

`knowledge/guide-script-coverage.review.v1.json` inventories every text node in
the 15 dialogue files at inspected main `d08a502`, with node IDs, opening text and
text hashes. Seven files differ from this development worktree. New main includes
P2/Max's laboratory/project discussion and P3/Elsayed's folding discussion, plus
the printing-room portrait/dialogue redesign. The AI should eventually explain
prototyping, CAD-to-print workflows, materials, support removal, ergonomics,
laboratory help, sheet folding and the distinction between historical concepts
and current equipment. The inventory deliberately assigns no approved fact IDs:
scripts alone do not establish permission, exact equipment capabilities, safe
operating procedures, personal biographies, awards or historical exhibit mappings.
Main was fetched and inspected without merging or changing any scene/script file.

The 52-question real-source evaluation target covers these sections, historical
limitations, contextual follow-ups, topic changes, unsupported requests,
ambiguity, conflicts, injection and opt-in fresh search. Tests check real source
bindings and critical limitations, plus the actual publication gate on every
question. Human semantic review remains pending: fake-provider and draft-gate
success does not demonstrate real model accuracy or verify the original archives.

PowerShell checks:

```powershell
node --test test/guide-real-knowledge.test.js
node --test tests/room116-boundary.test.js tests/room116-exclusions.test.js tests/room116-entry.test.js
npm.cmd run build
```

## Opt-in conversational answers

The default remains `canonical`. Set the server-only `GUIDE_ANSWER_MODE=grounded`
for the existing local OpenAI runtime to enable plain-language generation followed
by a separate Responses grounding check. Both calls share the same finite limits;
there is no retry. The verifier sees only the original question, proposed answer
and selected approved evidence. It must accept every claim and return exactly the
same fact IDs. Sources and routes are always constructed by the server. Routes
keep canonical wording. Unsafe text, invalid IDs, rejection, timeout, provider
failure or an exhausted verification allowance return canonical evidence.

This mode removes simple presentation filler during retrieval and handles explicit
explanation follow-ups using bounded topic IDs. New explicit questions override
the previous topic. It does not retain transcripts, use embeddings, guess arbitrary
pronouns or bypass ambiguous/conflicting evidence. Engineering explanations must
be supported by the corpus; a model's general knowledge is not a source.

**Review boundary:** schema and ID checks cannot prove a paraphrase is true. The
second model call is an additional semantic check, not a deterministic guarantee.
Both models can make the same mistake. This mode is separately tested with fake
transports and remains opt-in, pending human source-based evaluation on a real
model. It is not approved for public activation by these tests.

After a separately authorized credential setup/paid test, the local command is:

```powershell
$env:GUIDE_ANSWER_MODE = 'grounded'
node dev/guide-local-server.js --provider openai
```

Existing `GUIDE_ENABLE_OPENAI`, masked key setup and `GUIDE_OPENAI_MODEL` are still
required as documented in GUIDE_RUNTIME.md. Current local knowledge is still the
fictional fixture. To roll back, use `$env:GUIDE_ANSWER_MODE = 'canonical'` and restart.

## Optional live public search preview

The server-only `GUIDE_ENABLE_WEB_SEARCH=1` enables a separate `/guide-search`
route only in the explicitly selected local OpenAI server. It is absent by default
and absent from the production Worker. The visitor must separately check a consent
box for each submitted search in `dev/guide-search.html`. Search does not silently
replace the existing Guide answer path or publish local drafts.

The server computes local approved retrieval itself. It searches only for missing
or freshness-dependent public Rutgers information; it does not use search to
resolve local ambiguity/conflicts, invent an exhibit mapping, authorize equipment
use or handle secrets. Fresh questions may use search even when a local topic
matches. The request contains only the public question, no professor pack or
conversation transcript. Responses uses `web_search` with `rutgers.edu` domain
filtering, low search context, one built-in tool call, 500 output tokens and no
automatic retry. Search shares the local runtime's lifetime/minute/concurrency
allowances with generation and verification. Low search context is not an exact
input-token or dollar cap; production search spending requires a separate design.

An answer must contain a completed search trace and valid URL citations actually
present in that trace. Missing results, unreturned citations, lookalike domains,
non-HTTPS links, refusal, invalid markup/instruction output and provider failure
return a fixed unavailable message. The DOM renderer uses textContent and vetted
clickable links with noopener/noreferrer. Live information is visibly distinguished
from approved local facts. Search has no knowledge-writing or approval capability.

Official domains can still contain misleading or injected text. Prompt instructions,
domain/source validation, bounded data and the absence of privileged tools reduce
risk; they do not prove every web claim true or defeat every indirect injection.
Human tests for citation relevance, actual event dates and malicious pages are
still required before any public search activation.

After separately authorized credential setup and paid testing, enable the preview:

```powershell
$env:GUIDE_ENABLE_WEB_SEARCH = '1'
$env:GUIDE_REQUEST_TIMEOUT_MS = '12000'
node dev/guide-local-server.js --provider openai
```

In a second PowerShell window:

```powershell
npm.cmd run dev -- --host 127.0.0.1 --port 4179
```

Open `http://127.0.0.1:4179/dev/guide-search.html`. To disable search, remove
`GUIDE_ENABLE_WEB_SEARCH` and restart the local server. No paid calls or browser
searches through this preview were performed in this increment. Fake transports
test its request format, citation handling and real loopback HTTP route.

API details were checked against [OpenAI web search](https://developers.openai.com/api/docs/guides/tools-web-search)
and the [Responses request reference](https://developers.openai.com/api/reference/resources/responses/methods/create)
on November 24. A selected model still needs an authorized compatibility/accuracy
test; no model is hardcoded or upgraded. Production preparation, spending
reservations and release blockers are in `GUIDE_HOSTING_PREPARATION.md`.
