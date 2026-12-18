## 1. What I built (2–3 lines)
ReportPilot turns three fictional agency exports into evidence-linked monthly reports, with controlled narrative editing, numerical checks, human approval and browser PDF printing.
The POC runs in one browser. A future service would own real ingestion, access control, durable scheduling and delivery.

## 2. Why this approach
A standalone Next.js client makes the mentor demo reproducible without a vendor login. A bounded job pool limits concurrent work, typed calculations centralize business rules and ordered references let the checker reject a correct figure attached to the wrong metric. A static dashboard would miss these workflow risks. A live model and connectors would add network and credential dependencies before the team knows whether the review flow works.

## 3. Data model
A user manages clients. Each client owns sources, imports, monthly metrics, period notes and reports. One report groups many versions. A version carries the narrative, frozen metrics, notes, checks and approval context. Export events reference that version. Jobs and logs explain processing. The browser embeds related data for portability. The proposed relational model separates imports and metric snapshots so a corrected file need not rewrite old evidence.

## 4. Where AI is used and how
Deterministic templates simulate interpretation and drafting. They select a narrative for mixed performance, a large improvement, declining efficiency or an incident. Code totals inputs, calculates ratios and changes, renders slots, extracts claims and verifies number, context, direction and unit. A human supplies context, reviews suggestions and approves. Template checks cannot evaluate unrestricted prose. Versioned prompt contracts describe a future LLM behind the same validation boundary.

## 5. How I handled messy input
CSV structural errors stop loading. Per-row validation rejects bad dates, wrong clients or currencies, negative counts and missing fields. Source-specific keys remove duplicates. Missing days remain gaps. Missing periods and zero denominators produce unavailable comparisons. Explicit outage metadata preserves recorded values with a disclosure. Suspected anomalies cannot establish demand changes. Simulated timeout and missing files withhold affected claims. Retry normally after a fault. Unsupported narrative numbers and required-note discrepancies block approval.

## 6. Architecture and deployment
Next.js serves the demo from frontend on Vercel or locally. The browser reads packaged data. Docker Compose adds FastAPI, PostgreSQL, a proposed-run recorder and a renderer health service. Client records are seeded after Alembic. The production plan moves API, persistent jobs, PostgreSQL and PDF workers to Railway. Only the browser print flow renders a report today.

## 7. Cost and limits
The demo makes no paid API calls. Hosting and machine costs depend on the operator. For production, total each attempt's input and output tokens at the provider's current unit rates, add integration fees, worker compute, storage and egress, then divide by approved reports. Include reviewer time separately. Obtain actual provider quotas before sizing concurrency. Browser quota and synchronous localStorage writes will limit history first. At scale, rate-limited connectors and PDF worker memory are likely constraints.

## 8. What I skipped and what I'd add next
Start with tenant isolation, real OAuth ingestion and parity tests for server calculations. Add model evaluation, authorization, durable scheduling, authenticated document generation and delivery auditing. Defer portal, report-specific chat and additional integrations until core evidence and review quality are established.

## 9. Demo steps and what happened in each
Observed during the automated Chromium rehearsal. A live mentor presentation has not taken place.

|Step|Observed result|
|---|---|
|Run June for all five|Five finished with visible progress. Each obtained a new version.|
|Review BloomNest|The review displayed KPI cards, trend and narrative. The checker detected the conversion mutation from 420 to 620 and blocked approval.|
|Restore and recheck|The corrected version became eligible for review and approval.|
|Inspect UrbanBite|The acknowledgment box was required. Tests confirmed 4,800 recorded sessions versus 12,000 and no reliable relative change.|
|Review FitSphere|The generated cards showed ₹1,10,000 spend, 330 conversions, ₹333.33 CPA and 5x ROAS.|
|Add notes and regenerate|Public text appeared in client preview. The private test string was absent. The latest version accepted approval.|
|Export and refresh|The export action invoked print. Chromium generated a two-page PDF via its print API. Reload retained approval. Manual OS Save as PDF was not exercised.|
|Mobile and reset|The dashboard fit a 390px viewport. Reset restored five sample versions.|
