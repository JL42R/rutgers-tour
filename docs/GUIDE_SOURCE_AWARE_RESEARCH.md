# Source-aware engineering research preparation

**Latest requirement:** [GUIDE_AUTOMATIC_RESEARCH.md](GUIDE_AUTOMATIC_RESEARCH.md)
replaces per-question checkbox consent with disclosed submission and adds full-model
planning/verification for automatic research. The vetted source registry and
approved-equipment/general-explanation separation below remain in force.

**November 30 update:** main includes this research and the frontend is published. Production remains verification-only, paid AI/search off. The same models, source policy and price bounds apply to the separate $9 professor and preserved $90 expo profiles. See [current gates and commands](GUIDE_PROFESSOR_DEMO.md).

2026-11-29. Local preparation only: no public activation, paid call, push, budget
change or knowledge approval. The 116 approved facts remain byte-for-byte intact.
Follow [the ordered activation procedure](GUIDE_PUBLIC_ACTIVATION.md).

## Source selection and equipment identity

- Approved knowledge is retrieved first. Matched local answers remain local unless
  a current official lookup or additional technical explanation is needed and the
  visitor opts into web research.
- Current Rutgers calendars, policies, faculty and university facts use
  `rutgers-official-v1`, restricted to `rutgers.edu` and subdomains. Explicit
  institutional questions override a previous technical conversation.
- General engineering uses `engineering-references-v1`: a reviewed registry of
  manufacturer documentation (including Bambu, Prusa, Ultimaker, Stratasys,
  Formlabs and CAD vendors), universities/research sites, government engineering
  resources and scholarly publishers. The exact registry lives in
  `src/guide-research-policy.js`, shared by server and browser. It is broader than
  Rutgers, rather than unrestricted whole-web search. Forums are excluded;
  inclusion of a publisher alone does not establish an article's quality.
- Room-specific answers combine a deterministic, schema-validated approved
  equipment anchor with a separately labeled general explanation. Folding uses
  only released location/process facts. No manufacturer/model is inferred.
  Printer follow-ups use approved printing-room identity, never a guessed Room 116
  printer. Unknown identity and ambiguous/conflicting exhibits do not become
  web-backed equipment claims.
- Approved topic context survives mixed follow-ups. Generic web follow-ups retain
  the public question; explicit calendar/Gaussian/CAD/additive topic changes do not
  silently inherit the previous equipment. External text never becomes approved
  knowledge or supplies new approved fact IDs.

Educational operating principles, material comparisons, folding mechanics, CAD,
additive manufacturing and Gaussian splatting are allowed. Blanket machinery/Room
116 exclusions are replaced by intent and evidence checks. Hazardous operating
steps, exact unit settings, bypasses, repairs, credentials, approval changes and
permission claims remain prohibited. Deterministic checks and the independent
model verifier are defenses, not proof against every paraphrase or prompt injection.

## Evidence and browser boundary

Each request has one low-context hosted search and at most three distinct cited
documents. Visitors cannot supply search filters. Every trace/citation URL must be
HTTPS on the selected registry, without credentials, nondefault ports, controls,
lookalike hosts or private IP targets. Citations must occur in the actual search
trace and have valid spans. Arbitrary HTML and unretrieved links fail closed.
Browser output uses text nodes and safe links with `noopener noreferrer`.

Technical citations are independently fetched as public GETs: no provider key,
Turnstile proof, cookies or incoming application headers are copied. Only an
`Accept` header is explicitly set; hosting/source network metadata still applies.
Redirects are never followed.
Up to three sources are fetched in parallel, each within five seconds and a 128 KiB
document prefix, extracting at most 2,000 UTF-8 bytes of plain text. Scripts and
active markup are discarded. PDF-only, redirected, unreadable and insufficient
evidence fails closed rather than falling back to model memory.

A separate tool-free full-model check in the proposed expo profile verifies every
claim against those excerpts and its attributed citation. It also checks relevance,
unsafe/injected instructions and equipment identity boundaries. Failure returns
unavailable with no external claims/citations and no refund. Official Rutgers
lookup behavior is preserved; the new extra evidence verifier applies to technical
research. This is model-assisted checking, not guaranteed truth or content approval.

The UI and narration distinguish approved local knowledge from externally
researched general engineering. External content cannot confirm the actual unit's
features, configuration or operating permission. Documents never enter the 116-fact
corpus. Existing scripted NPCs, the three zones and navigation remain unchanged.

## Cost, capacity and latency

No price bound, deployed setting, Turnstile or durable control was loosened. Under
the proposed full-local/mini-search pair:

| Successful turn | Conservative reservation | Provider attempts |
| --- | ---: | ---: |
| Approved local, generation plus verification | Up to $0.192080 | Up to 2 |
| Official Rutgers lookup | $0.612700 | 1 |
| Technical lookup plus verifier, optional approved anchor | $0.708740 | 2 |

The technical verifier uses the existing $0.096040 full-model dispatch bound even
though its strict output is only 200 tokens. Source GETs are unpaid OpenAI-wise,
but ordinary Cloudflare usage may apply. No refunds or reduced bounds are claimed.
Earlier local questions are charged separately.

160 local turns plus 40 technical turns reserve **$59.0824 / 400 attempts**;
40 official searches instead gives $55.2408 / 360 attempts. Before prior usage,
$90 admits at most 126 all-technical turns ($89.30124), 146 official lookups, or
300 worst-case two-call local turns before the 600-attempt cap. The proposed $90
daily field equals the lifetime cap and adds no tighter daily ceiling. The $10
buffer is intended for overhead/unrelated usage, not a guaranteed billing margin.
Production still has disabled development limits until authorized.

Illustrative 5k-50k mini-search input, 500 search output tokens, plus a full verifier
with 2k-5k input and 200 output tokens would cost about $0.024-$0.06525 per technical
turn at the reviewed prices. These are arithmetic scenarios, not measured costs.
Worst-case reservations remain enforced per dispatch.

Technical answers add document fetching and a second model round trip. Proposed
expo bounds allow up to 15s search + 5s parallel evidence + 15s verification, plus
up to 5s Siteverify and network overhead within a 45s browser timeout. No automatic
retry or queue was added. Six leases, 20 provider calls/IP/min and 120 global/min
remain unchanged; two-call technical turns consume twice the attempts of official
lookups. Shared-campus IPs and source failures remain acceptance risks. A timeout
can retain reservations even when no answer appears.

## Verification and remaining acceptance

Local tests use fabricated search responses and verifier outputs; they establish
routing, budgets and rejection behavior, not real answer quality. Expo comparison
now includes 72 questions per local model (144 offline cases). Native workerd tests
exercise SQLite durability with fake upstreams. Isolated Chromium technical mode
checks provenance labels, narration, clickable sources and mixed rendering.

The unpaid bounded public GET probe read NIST additive-manufacturing and Inria
Gaussian-splatting pages. The Prusa material-guide page was unreadable under this
transport. This is an availability risk, not permission to skip verification.
A readable prefix does not prove relevant claims fit in its excerpt. Cloudflare
egress, source anti-bot behavior, redirects, paywalls, PDFs and missing excerpts can
produce unavailable. Search should prefer readable primary HTML evidence.

Real widget/Siteverify pairing, project quotas, pinned-model acceptance, source
relevance, human quality, latency and invoice/reservation comparison remain unrun
release gates. Require grounded, useful explanations on the public site before
keeping AI enabled. Fake tests do not establish general engineering answer quality.
