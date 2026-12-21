# ReportPilot
**Verified Marketing Reports. Automated Every Month.**

Project 29 · Monthly Client Report Autopilot · AI adoption proof of concept

Account managers often reconcile three exports, calculate monthly changes and manually check client copy. ReportPilot gives analysts a repeatable calculation trail and reviewers an explicit approval step before client delivery. All clients, people, events and results here are fictional.

**Live URL** — No public deployment was made. The Next.js app runs independently. No credentials are necessary.

![Running dashboard](docs/dashboard.png)

[Sample client PDF](docs/FitSphere.pdf) · [Report review](docs/report.png) · [Tampering demonstration](docs/verification.png) · [Mobile dashboard](docs/mobile.png) · [Acceptance record](ACCEPTANCE.md) · [Product plan](PRODUCT_PLAN.md)

## Start locally

Use Node 24 with npm and Python 3.12. Start in the repository root. The frontend alone covers the entire demonstration.

```sh
cd frontend
npm ci
npm run dev
# Open http://localhost:3000
```

For a production run stop dev, then run `npm run build && npm start` in frontend. A fresh origin opens June 2025 with five sample versions, including two illustrative approvals. Use Demo Controls → Reset Demo Data to clear local history and restore the initial scenario.

Optional API, from the repository root in a second terminal

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r backend/requirements.txt
cd backend
uvicorn app.main:app --reload --port 8000
# GET http://localhost:8000/health
```

## Docker

From the root, use `docker compose up --build`. Open port 3000 for Next.js and 8000 for FastAPI. PostgreSQL stays on the private Compose network with trust authentication for local demonstration only. Use an isolated machine. The API migrates and inserts five client records on startup. Daily exports are loaded by the browser separately. The scheduler proposes one database event per month. The renderer exposes readiness only. Neither runs the interactive browser workflow. Use `docker compose down` to stop while retaining the database volume.

## Six engineering layers

|Layer|Current implementation|Production responsibility|
|---|---|---|
|Frontend|Next.js App Router, React, TypeScript, Tailwind, local shadcn-style Radix button, Lucide, Motion, Recharts, React Hook Form, Zod, Papa Parse and localStorage|Authenticated operator workspace|
|Backend|FastAPI health route, Pydantic contracts, Python service protocols|Connectors, authoritative computations, model calls and permissions|
|Database|SQLAlchemy tables, initial Alembic migration, PostgreSQL demo clients|Versioned evidence, tenancy and auditing|
|Containers|Frontend, API, database, monthly trigger and renderer scaffold|Isolated deployment and background processing|
|Git and GitHub|Local commits and Actions checks|Protected main, reviewed pull requests|
|Deployment|Standalone frontend ready for Vercel|Vercel web plus Railway services|

```mermaid
flowchart LR
  CSV[Seed files] --> Next[Next.js browser]
  Next <--> Storage[(Local storage)]
  Next --> Print[Browser print]
  Next -. future .-> API[FastAPI]
  Scheduler --> DB[(PostgreSQL)]
  API --> DB
  API -. future .-> Renderer[PDF worker]
```

## Source data and processing

Run `python seed/load.py` from the root to recreate both the seed directory and its frontend/public mirror. Reset the browser after changing fixtures. Only the generator should be edited. Five clients × January through June 2025 × three sources gives 90 source periods. Daily values are allocated as differences between successive rounded cumulative totals. The last month includes an explicitly flagged Analytics interruption for UrbanBite and strong Ads results for FitSphere.

Analytics supplies sessions, engaged and converting sessions and revenue. Search Console supplies query-group clicks, impressions and position. Google Ads supplies campaign costs and attributed outcomes. Daily users are never summed into monthly unique users. INR is the only configured currency. The Data Sources page inspects the original CSV rows. Failure injections affect an individual run. Raw previews remain unchanged.

```mermaid
flowchart LR
  Trigger --> Select --> Retrieve --> Validate --> Normalize --> Coverage
  Coverage --> KPIs --> Snapshot --> Notes --> Narrative --> Verify
  Verify -->|failure| Correct --> Verify
  Verify -->|pass| Review --> Approve --> Print --> History
```

The browser processes three clients concurrently. Log stages include simulated timing. The calculation service builds quality and metric results together during validation. A run key covers client configuration, month, sync revision, notes and scenario. Repeated normal runs skip completed keys. Regenerate deliberately creates another version. Refresh interrupts active jobs. Retry them from Monthly Reports.

### Calculation reference

|Output|Rule|
|---|---|
|Absolute and revenue change|current − previous|
|Relative change|100 × difference / previous|
|Percentage points|current rate in percent − previous rate in percent|
|Search or ad CTR|100 × source clicks / source impressions|
|Conversion rate|100 × converting sessions / sessions|
|Engagement rate|100 × engaged sessions / sessions|
|CPC and CPA|spend / paid clicks and spend / attributed conversions respectively|
|ROAS|attributed value / spend|
|Position|sum of position × impressions / total impressions. Improvement equals previous minus current.|

Ratios use monthly sums, retain floating-point precision and round at display. Missing values remain null. Zero denominators produce unavailable ratios. Rates and absolute changes are distinct. Lower CPA, CPC and rank are preferable. Analytics and Ads conversions are never added together.

### Verification boundary

Simulated AI selects sections from local templates. Each numeric slot binds to an ordered metric and field within one client-month snapshot. The checker extracts rendered amounts with currency, signs, %, pp, rank or x, compares formatted values, and checks the surrounding sentence against the original. Indian, international and plain grouping are accepted at approved precision. Controlled heading prefixes can carry the section number and ISO month. Unknown claims, including numbers in public notes, require correction. Keep template wording fixed when editing claims. Recommendations accept nonnumeric wording changes subject to human review. This is not a general language or causal truth detector.

Missing dates, invalid input and currency conflicts block affected claims. Confirmed partial tracking preserves recorded figures, suppresses comparisons, and requires acknowledgment. An unusual decline only triggers suspicion when search activity stays relatively stable. The browser never fills gaps. Review warnings alongside the aggregate dashboard, which shows recorded totals including partial periods.

## Data model

```mermaid
erDiagram
  users ||--o{ clients : manages
  clients ||--o{ data_sources : owns
  data_sources ||--o{ source_imports : tracks
  source_imports ||--o{ monthly_metrics : supplies
  clients ||--o{ notes : has
  clients ||--o{ reports : receives
  clients ||--o{ metric_snapshots : scopes
  reports ||--o{ report_versions : contains
  metric_snapshots ||--o{ report_versions : freezes
  report_versions ||--o{ claim_references : binds
  report_versions ||--o{ verification_results : validates
  report_versions ||--o{ approvals : requires
  report_versions ||--o{ export_history : tracks
  clients ||--o{ reporting_jobs : schedules
  reporting_jobs ||--o{ execution_logs : records
  users ||--o{ audit_logs : produces
```

The SQL definition is in backend/app/models/schema.py. Reports are unique by client and period. Versions are unique within reports. Browser records embed copies of metrics, notes, checks and approval. Client preview excludes internal notes and comments. Browser storage offers no confidentiality against a device user.

## Repository

```text
frontend/{app,components,services,lib,types,hooks,public,tests,Dockerfile}
backend/{app/{api,services,models,prompts,main.py},migrations,tests,Dockerfile}
seed/{analytics.csv,search_console.csv,google_ads.csv,clients.json,load.py}
docs/  tests/  .github/workflows/ci.yml  .env.example  docker-compose.yml
README.md  DECISIONS.md  PRODUCT_PLAN.md  ACCEPTANCE.md
```

## Tests and contributions

```sh
(cd frontend && npm ci && npm run lint && npm run typecheck && npm test && npm run build)
(cd backend && python -m pytest -q)
docker compose config -q
# Optional, with a running app and the Python environment active
pip install playwright
python -m playwright install chromium
python tests/walkthrough.py
```

The walkthrough uses a fresh Chromium context, refreshes docs screenshots and writes reportpilot.pdf in the system temp directory. Set APP_URL to test another origin. Branch from main, include a fixture or regression test, describe risk and screenshots in the pull request, and require CI plus review before merge. Never commit credentials, real exports or customer screenshots.

## Environment variable names

No configuration is required by the standalone demo. Reserved names and local service configuration

```text
NEXT_PUBLIC_DEMO_MODE
NEXT_PUBLIC_API_BASE_URL
DATABASE_URL
LLM_PROVIDER
LLM_API_KEY
GOOGLE_ANALYTICS_CREDENTIALS
GOOGLE_ADS_CREDENTIALS
SEARCH_CONSOLE_CREDENTIALS
REPORTING_TIMEZONE
ENVIRONMENT
ALLOWED_ORIGINS
```

## Vercel and Railway

Dashboard deployment — after repository publication is authorized, import the repository into Vercel, set Root Directory to frontend, select Next.js and Node 24, retain automatic output detection, use npm ci and npm run build, and deploy. No variables are needed. Check /dashboard and refresh /reports, run all clients, then use the same browser to revisit a version.

CLI alternative, from the repository root with an authorized account

```sh
cd frontend
npx vercel login
npx vercel
# Select the current directory and Next.js. Review the preview before promotion.
npx vercel --prod
```

For production, provision Railway PostgreSQL privately, run versioned migrations as a release job and deploy API, scheduler and renderer separately. Replace local adapters with authenticated tenant-scoped requests. Add a durable queue, encrypted Google OAuth tokens, provider timeouts, model validation, immutable approvals, signed PDF storage, backups, alerts and retention jobs. Only expose the web API origin to the frontend.

## Ten-minute walkthrough

|Minutes|Action|
|---|---|
|0–2|Reset, select June 2025, run all five and inspect execution logs.|
|2–3|Open BloomNest from Approval Queue. Inspect Sessions, daily source rows and the comparison table.|
|3–5|Introduce Numerical Error. Run Verification Again. Show 420 versus 620, disabled approval, restore and verify.|
|5–6|Open UrbanBite. Show 12 of 30 tracked days and continued Search Console coverage. Acknowledge the warning.|
|6–7|Open FitSphere. Compare 200 to 330 ad conversions, ₹500 to ₹333.33 CPA and 3x to 5x ROAS.|
|7–10|Add public and internal notes, regenerate, review inclusion, approve, switch to Client preview, Export PDF → Save as PDF, inspect history.|

## Limits

Synthetic Google files, rule-based narrative and manual schedule simulation only. The first browser fetch requires all packaged files. Once loaded, demo faults can be injected separately. New clients have no live data. No upload endpoint, real model, client delivery, authentication or central persistence. Local storage is quota-limited and shared by tabs on one origin. Run one tab at a time. Print requests cannot confirm a saved file. Always use sample information.

## Optional GA4 public sample sync

Data Sources checks /api/analytics-sample on opening. A production Vercel function uses the deployment OIDC identity, Google Security Token Service and IAM Credentials to request short-lived BigQuery access. Configure the five GCP variables listed in .env.example for Production and redeploy. Use the actual provider ID and service account email. Never supply private keys or browser-visible tokens.

Restrict the Google provider to the team issuer, allowed audience, exact Vercel project ID and production environment. Map the project ID and grant that principal set Workload Identity User on the service account. Grant that account BigQuery Job User on the query project. Enable the BigQuery, STS and IAM Credentials APIs. Keep preview identities excluded.

The endpoint only serves three historical monthly aggregates from Google's public obfuscated ecommerce dataset (November 2020 to January 2021). It accepts no SQL or client data. A fixed job ID per UTC day avoids repeated scans, with a 2 GiB maximum billed per job. API calls consume quota. Successful responses can be cached for 15 minutes. Sync rechecks the day's result. The date shown is the server check time. This is separate from live GA4 property access, client reporting, and scheduled jobs.

After production deployment open Data Sources and check for “BigQuery · Checked” and three rows. For December 2020 the original query returned 131,836 session starts. Confirm the job in BigQuery job history under the service account. If configuration, authorization or validation fails the UI preserves the current table and shows a diagnostic. Local and preview builds use the saved results or a CSV import.

### Import monthly client data

Open Clients → Sources on the client card and select a month from January through June 2025. Download each source template, fill in daily metrics with plain nonnegative numbers and keep the date and INR fields. A missing client_id column defaults to the selected client. When supplied, the ID must match. Use one analytics row per date, unique page and query group pairs per date for Search Console and unique campaign IDs per date for Ads. Include every day unless GA4 has a documented outage. Keep tracking_status as ok or mark outage for confirmed tracking disruptions. These are normalized templates, not arbitrary Google exports.

Select up to three files (500 KB each), click Import CSVs and then Generate report. Import the preceding month first for comparisons. Each import replaces only the selected source, month and client. Approved reports retain their snapshots. Use sample data only. Records stay in browser storage and demo reset clears imports. The separate BigQuery panel accepts the three historical monthly aggregates in its sample format and retains a manual import until successful sync or reset.
