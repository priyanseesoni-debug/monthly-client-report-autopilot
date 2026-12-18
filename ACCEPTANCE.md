# Acceptance record

The following results cover the synthetic POC only. Each row states the evidence and scope. The main rehearsal is reproducible with tests/walkthrough.py. Additional browser probes exercised source tables, approved edits, comparison and retries.

|Check|Evidence|
|---|---|
|Application opens correctly.|Chromium production run|
|Dashboard displays calculated statistics.|Rendered dashboard and source inspection|
|All sidebar navigation works.|Visited all eight sections|
|Five fictional clients exist.|Fixture and browser checks|
|Six months of data exist.|Fixture coverage test|
|Three separate source datasets exist.|CSV parsing tests|
|Source data can be inspected.|Daily source table and formula dialog|
|Data normalisation works.|Row normalization and duplicate tests|
|KPI calculations are correct.|FitSphere, CPC and weighted CTR tests|
|Month-over-month comparisons work.|Change and baseline tests|
|Zero denominators are handled.|Null and zero tests|
|Missing data is handled.|Missing Ads and incident tests|
|Run Monthly Job works.|Chromium monthly run|
|All five client jobs execute.|Five completions|
|Client-level progress is visible.|Progress counter, client status and logs|
|Individual job failures are isolated.|Injected failure with concurrent successful jobs|
|Reports contain contextual narratives.|Five fixture reports and browser review|
|Numerical verification uses real comparison logic.|Extraction and binding tests|
|Deliberate numerical tampering is detected.|420 → 620 blocked approval|
|Incorrect metric associations are detected.|Wrong metric and direction tests|
|Invalid reports cannot be approved.|Disabled approval plus service rejection|
|Tracking outage is detected.|Explicit June incident|
|Misleading outage comparisons are suppressed.|Current and previous outage tests|
|Significant improvement scenario works.|FitSphere regression tests|
|Account manager notes can be added.|Public and private note creation|
|Required notes appear in reports.|Client preview and rendered PDF|
|Internal notes are excluded from client reports.|Private test string absent|
|Approval queue works.|Queue navigation and approval|
|Material edits invalidate approvals.|Approved recommendation edit required fresh approval|
|Report version history works.|Version comparison and preserved approval|
|Client-facing preview works.|Chromium client view|
|PDF export works.|Print callback observed and Chromium PDF rendered separately|
|Historical reports remain unchanged.|Isolation test and prior version inspection|
|Data persists after refresh.|Reload retained approved state|
|Reset Demo Data works.|Returned to five versions|
|Mobile layout works.|390px dashboard and mobile menu|
|Production frontend build succeeds.|Next.js webpack build|
|FastAPI health endpoint works.|FastAPI TestClient locally and in Docker|
|Docker configuration is valid.|Compose config validated for five services|
|CI workflow is configured.|Workflow file inspected|
|Mandatory E2M repository structure is preserved.|Repository tree checked|
|README.md is complete.|README reviewed with explicit unpublished URL status|
|DECISIONS.md contains exactly nine sections.|Nine exact headings counted|
|PRODUCT_PLAN.md is complete.|42 numbered topics and rollout estimate|
|No secrets are committed.|Placeholder review and common credential pattern scan|
|Simulated capabilities are clearly disclosed.|Demo badge, UI copy and documentation|

## Executed checks

- Vitest passed 30 tests. TypeScript, ESLint and the Next.js production build passed.
- Pytest passed four tests both locally and in the backend image. Starlette emitted a TestClient dependency deprecation warning.
- The initial Alembic migration ran against a disposable SQLite database. Docker Compose configuration passed validation. The cloud proxy required its CA bundle as a temporary build secret.
- Chromium completed the rehearsal on desktop and a mobile viewport. The PDF in docs was generated with the browser print API. The print callback was intercepted so the test could continue without a native dialog.

## Unverified or limited

- Full Compose startup failed during PostgreSQL image extraction because this environment's VFS storage ran out of space. PostgreSQL seeding, scheduled database insertion, renderer container and final frontend image startup remain unverified together.
- No public deployment, GitHub push or remote Actions run was authorized. No live URL is claimed.
- OS print-dialog save, other browsers, physical mobile devices, stress tests and a live mentor session remain unverified.
- Source faults are injected into local data. The application does not use Google OAuth, a paid LLM, production authentication, scheduled client delivery or real customer data.
- The credential check was a targeted inspection, not a security audit. Never enter private data into the browser demo.
