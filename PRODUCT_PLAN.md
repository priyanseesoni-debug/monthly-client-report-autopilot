# ReportPilot adoption plan
E2M project 29 · Proposal for an internal pilot · AI Adoption Specialist

## 1. Product overview
ReportPilot converts monthly marketing exports into a traceable report for one client at a time. The operator can inspect evidence, add context, correct the draft and approve a specific version.

## 2. Executive summary
I recommend a shadow pilot with account managers and analysts. Keep existing delivery in place while measuring time, factual accuracy and reviewer confidence. Expand only after reviewers can reproduce the numbers and the security owner accepts the data flow.

## 3. Business problem
Repeated copying and inconsistent definitions can turn a reporting deadline into a reconciliation exercise. A tracking interruption is especially risky because a recorded decline can be presented to a client as lost demand. Actual E2M frequency and cost require discovery.

## 4. Hypothetical existing workflow
An analyst exports three files, aligns dates, updates a sheet and prepares slides. The account manager adds campaign context and reviews totals. A lead resolves discrepancies before delivery. Interview each role and observe one close cycle to confirm this hypothesis.

## 5. Proposed AI-assisted workflow
The operator selects the previous month. Code checks source scope, calculates and freezes values. A writer proposes copy, the checker tests claims, and the manager resolves exceptions before approval. The reviewer owns the final decision and distribution.

## 6. Stakeholder analysis
The adoption lead sponsors evaluation and decides whether to expand. Analytics owns metric definitions and incident evidence. Account management owns context and sign-off. Engineering owns availability and incident response. Security owns access and retention. Clients receive only approved output.

## 7. User personas
An analyst needs to trace a suspicious ratio to its denominator. An account manager needs a concise explanation of results and campaign context. A reviewer needs visible exceptions, disclosures and a stable approval record. A client needs implications and next steps without internal discussion.

## 8. Employee pain points
Interview users separately about repeated exports, approval delays, file naming, manual formula checks and fear of publishing plausible errors. Record minutes by task and distinguish active work from queue time.

## 9. AI adoption opportunities
Prioritize first-draft summaries, identification of material shifts and suggestions for follow-up questions. Keep calculations, eligibility and release decisions outside the model. Track which suggestions are retained, rejected or rewritten.

## 10. Functional requirements
Support account selection, independent source inspection, monthly runs, quality diagnosis, comparisons, evidence-linked copy, note visibility, review, correction, approval, version history and print export. Keep an actionable failure with each affected client.

## 11. Non-functional requirements
A repeated run must be safe, reproducible and isolated. Preserve the last approved version during retries. Require keyboard-operable controls, usable mobile views and legible print output. Define availability and response targets after measuring the pilot workload.

## 12. User stories
As an analyst I can trace CPA to spend and ad conversions. As a manager I can include a launch note without leaking an internal discussion. As a reviewer I can reject a wrong direction even if the value itself exists.

## 13. Acceptance criteria
Run the five-client fixture and reproduce the outcomes in ACCEPTANCE.md. A +200 mutation must block approval. Missing public notes must prevent release. Confirmed outages must suppress comparisons and remain disclosed. A revised version must never inherit approval.

## 14. Six mandatory engineering layers
The Next.js interface owns interactions. FastAPI is the future trust boundary. PostgreSQL preserves versions and evidence. Docker packages isolated services. Git and CI record and verify changes. Vercel and Railway separate web delivery from durable jobs.

## 15. Reporting pipeline architecture
Create a job per tenant, account, month and input revision. Fetch, validate, normalize, classify gaps, compute totals, freeze metrics, load public context, draft, verify and queue. In production persist each transition and resume from the last durable valid stage. Retry transient errors with bounded exponential backoff and jitter.

## 16. Data integration strategy
Begin with read-only delegated access to one property, Search Console site and Ads account per client. Confirm account ownership, timezone, attribution window and currency. Capture source version, request parameters, extraction time and content hash before normalization. Reconcile late conversions with a new import revision.

## 17. Source normalisation
Map source identifiers to client IDs on the server. Use ISO calendar periods in the client's reporting timezone. Preserve nulls, raw rows and immutable references. Keep campaign, query and page dimensions in uniqueness keys. Define signed adjustments separately before allowing refunds.

## 18. KPI formulas
Use the calculation table in README as the shared contract. Sum numerators and denominators before division. Compare current minus previous, then divide by previous for relative movement. Report rate differences in percentage points. Never sum users across days. Use source-specific conversion labels throughout.

## 19. Data quality checks
Validate required fields, dates, identities, numeric ranges, currency, duplicate keys and expected coverage. Quarantine malformed imports and show affected fields. Distinguish true zero spend from missing cost records. Escalate conflicting duplicates to an analyst before accepting a production import.

## 20. Tracking outage detection
Check date gaps and incident metadata first. A large drop with steady independent demand signals merits investigation. Only explicit evidence confirms the incident. Suppress affected changes in either period, retain recorded figures, keep unaffected channels available and require a reviewer acknowledgment.

## 21. AI narrative generation
The demo selects conditional text for growth, efficiency, mixed results and interrupted tracking. Production prompts accept an allowlist of eligible references and public notes. Require structured sections and verify the resolved output. Store template, prompt and model revisions alongside the draft.

## 22. Numerical fact-checking
Bind each slot to a metric, client, source, period, unit and expected display precision. Compare rendered tokens and direction against the independent snapshot. Unknown claims fail closed. Track false rejects separately from missed errors. Do not interpret a pass as proof of campaign causality.

## 23. Account manager notes
Ask the author to classify visibility before saving. Only approved public context may reach a writer or client document. Check required IDs and text after assembly. Reconcile numeric content with an analyst. Preserve prior context in old snapshots after any edit or deletion.

## 24. Human approval
The reviewer checks provenance, context and recommendations. Require reasoned change requests and warning acknowledgment. In production authenticate the reviewer, prevent unauthorized self-approval according to agency policy, and commit the approval only against a matching version digest in a transaction.

## 25. Report versioning
Treat previous releases as immutable. Corrections fork a draft with parent reference, editor, timestamp and reason. Recheck it before approval. Log export requests separately from confirmed downloads and deliveries.

## 26. Database architecture
Use the README relationship diagram and initial migration as a baseline. Add tenant IDs, non-null invariants, row-level policies, immutable snapshot hashes, retention controls and indexes by tenant, period, status and next retry. Test point-in-time restoration before live use.

## 27. Scheduling
Propose 09:00 Asia/Kolkata on day three for the preceding calendar month. Recheck readiness and client enablement before dispatch. Use a unique schedule key, database lease, retry queue and missed-run reconciliation. The browser only previews schedules and executes explicit runs.

## 28. PDF generation
Browser printing demonstrates branding and audience separation. Production should render from the frozen public projection in a restricted worker with local fonts, disabled outbound access and a render timeout. Test page breaks, SVG charts, disclosures and absent confidential content before storing a signed artifact.

## 29. AI model selection
Benchmark a small structured-output model and a larger candidate on identical de-identified tasks. Require approved data terms, schema adherence, acceptable latency and few unsupported statements. Prefer the lowest cost model meeting safety and quality criteria. Keep deterministic fallback available.

## 30. AI cost estimation methodology
For each attempt multiply input and output token counts by their respective current provider prices per token. Sum retries, correction calls, infrastructure, storage and connector costs for the period. Divide by verified and approved reports separately. Record model and rate-card date. No paid inference occurs in this demo.

## 31. Security and governance
Use SSO, least-privilege roles, tenant-scoped queries, encrypted refresh tokens with rotation, restricted service accounts and audited access. Rate-limit per tenant and provider. Redact logs, isolate prompt data from instructions, restrict tools and require server validation. Agree on retention and deletion timelines with security. Alert on cross-scope attempts and approval inconsistencies.

## 32. Risks and mitigations
A silent connector change can distort every account. Pin contracts and compare against control exports. A model can invent explanations even with correct figures. Require evidence or remove the claim. Review fatigue can lead to automatic acceptance. Sample completed reports and monitor reversal rates. Keep manual reporting available during incidents.

## 33. AI evaluation strategy
Hold out account-month examples spanning growth, loss, missing data, zero denominators, note conflicts and misleading prompts. Mutate amounts, units, directions, attribution and periods. Measure unsupported claims accepted, valid claims rejected, disclosure recall and required-note inclusion. Blind reviewers score clarity, actionability and unsupported causality. Block rollout on confidential leakage or known numerical escapes.

## 34. ROI calculation methodology
Estimated hours saved = clients × (manual minutes − assisted minutes) / 60. Five clients at 120 and 30 minutes imply 7.5 hours or 75% less effort, entirely illustrative. Measure actual paired effort including corrections. Gross labor value = saved hours × loaded hourly cost. ROI = (gross value − incremental cost) / incremental cost when cost is positive. Report time released separately from cash savings.

## 35. Business success metrics
Measure median active review minutes, correction rate, verified and approved cost, reports per analyst-month, eligible staff using the tool, numerical errors per audited claim, reports delivered by deadline and post-delivery satisfaction. Compare matched accounts and record sample sizes and uncertainty.

## 36. Employee adoption strategy
Recruit a champion and a skeptical reviewer. Teach them the tampering and outage scenarios first. Provide a one-page exception guide, office hours and an anonymous feedback route. Review rejection reasons weekly and publish changes to calculation definitions.

## 37. Pilot rollout plan
Start with synthetic data. After security and API approval run a small read-only shadow cohort alongside the existing process for one close cycle. Compare outputs independently. Permit supervised delivery only after discrepancy resolution and lead sign-off. Roll back to manual delivery if isolation, release or calculation checks fail.

## 38. Product decision register
Use fixtures for reproducibility, deterministic math for auditability and controlled templates for bounded verification. Accept stricter wording and browser storage limits during discovery. Revisit broad editing after testing claim extraction and contextual accuracy with real reviewer language.

## 39. POC scope
Five fictional clients, six fixed months, three datasets, a batch runner, deterministic narrative, review tools, local history, print CSS and a service skeleton support a mentor walkthrough. Results demonstrate behavior under controlled inputs.

## 40. Production implementation scope
Build connector consent flows, tenant security, durable ingestion, API parity tests, model gateway, server verification, immutable approvals, background jobs and secure PDF delivery. Complete legal, security, observability and recovery reviews before client use.

## 41. Development roadmap
Initial six-to-seven-day estimate for a narrow production integration slice, subject to API access, scope, infrastructure and engineering capacity. This estimate excludes an assured live launch.

|Day|Deliverable and exit condition|
|---|---|
|1|Confirm accounts, roles, schema and metric dictionary. Obtain sandbox access.|
|2|Deploy private storage and read-only ingestion. Reconcile one source export.|
|3|Complete remaining adapters and run golden KPI and incident tests.|
|4|Add model gateway and validate structured claims against fixtures.|
|5|Enforce tenant access, versioned approval and idempotent scheduling.|
|6|Render restricted PDFs, test disclosure and restore paths and add monitoring.|
|7|Run shadow acceptance, triage discrepancies and decide whether to extend the pilot.|

## 42. Future enhancements
Prioritize multi-currency policy and late adjustment reconciliation based on pilot findings. Evaluate extra channels, accessible client portals and report-specific chat only after tenant isolation, citation quality and delivery auditing are proven.
