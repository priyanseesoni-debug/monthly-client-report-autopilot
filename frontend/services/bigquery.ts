import { getVercelOidcToken } from "@vercel/oidc";
import { sampleRows, sampleCsv } from "./ga-sample";

// No client identifiers or user-supplied SQL enter this query.
const query = `SELECT
 FORMAT_DATE('%Y-%m', PARSE_DATE('%Y%m%d', event_date)) AS reporting_month,
 COUNT(DISTINCT user_pseudo_id) AS total_users,
 COUNTIF(event_name='session_start') AS sessions,
 COUNTIF(event_name='page_view') AS page_views,
 COUNTIF(event_name='purchase') AS purchases,
 ROUND(SUM(ecommerce.purchase_revenue_in_usd),2) AS revenue_usd
 FROM \`bigquery-public-data.ga4_obfuscated_sample_ecommerce.events_*\`
 WHERE _TABLE_SUFFIX BETWEEN '20201101' AND '20210131'
 GROUP BY reporting_month ORDER BY reporting_month`;

const messages = {
  config: "Automatic sync requires the five production GCP settings.",
  missingToken:
    "Vercel did not supply a deployment token. Check project OIDC settings.",
  target:
    "Google could not resolve the workload provider. Check the project number, pool ID and provider ID.",
  condition:
    "Google rejected the provider attribute condition. Check the production environment and Vercel project ID.",
  audience:
    "The token audience does not match the Google provider’s allowed audiences.",
  issuer: "Google rejected the token issuer. Check the team issuer URL.",
  disabled: "Check that the Google Security Token Service API is enabled.",
  oidc: "Check Vercel OIDC and the Google provider’s issuer, audience and production condition.",
  iam: "Check the service account email, Workload Identity User binding and IAM Credentials API.",
  query: "Check BigQuery Job User, API availability and query quota.",
  result: "BigQuery did not return three valid months. Try again later.",
};
export class SyncError extends Error {
  constructor(stage: keyof typeof messages) {
    super(messages[stage]);
  }
}

async function retrieve() {
  const {
    GCP_PROJECT_ID: project,
    GCP_PROJECT_NUMBER: number,
    GCP_WORKLOAD_IDENTITY_POOL_ID: pool,
    GCP_WORKLOAD_IDENTITY_PROVIDER_ID: provider,
    GCP_SERVICE_ACCOUNT_EMAIL: email,
  } = process.env;
  if (
    process.env.VERCEL_ENV !== "production" ||
    !project ||
    !number ||
    !pool ||
    !provider ||
    !email
  )
    throw new SyncError("config");
  const audience =
    "//iam.googleapis.com/projects/" +
    number.trim() +
    "/locations/global/workloadIdentityPools/" +
    pool.trim() +
    "/providers/" +
    provider.trim();
  const scope = "https://www.googleapis.com/auth/cloud-platform";
  const signal = AbortSignal.timeout(24000);
  async function request(
    url: string,
    stage: keyof typeof messages,
    token?: string,
    body?: object,
    allowed: number[] = [],
  ) {
    try {
      const res = await fetch(url, {
        method: body ? "POST" : "GET",
        cache: "no-store",
        redirect: "error",
        signal,
        headers: {
          "Content-Type":
            body instanceof URLSearchParams
              ? "application/x-www-form-urlencoded"
              : "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body:
          body instanceof URLSearchParams
            ? body
            : body
              ? JSON.stringify(body)
              : undefined,
      });
      if (allowed.includes(res.status)) return null;
      if (!res.ok && stage === "oidc") {
        // Classify failures locally. Never expose Google's response or Vercel credentials.
        const failure = await res.json();
        const description = String(failure?.error_description ?? "");
        if (/attribute condition/i.test(description))
          throw new SyncError("condition");
        if (failure?.error === "invalid_target") throw new SyncError("target");
        if (/audience|\baud\b/i.test(description))
          throw new SyncError("audience");
        if (/issuer|\biss\b/i.test(description)) throw new SyncError("issuer");
        if (
          failure?.error?.details?.some(
            (x: { reason?: string }) => x.reason === "SERVICE_DISABLED",
          )
        )
          throw new SyncError("disabled");
      }
      if (!res.ok) throw new SyncError(stage);
      return await res.json();
    } catch (error) {
      if (error instanceof SyncError) throw error;
      throw new SyncError(stage);
    }
  }
  const jwt = await getVercelOidcToken().catch(() => {
    throw new SyncError("missingToken");
  });
  if (!jwt) throw new SyncError("missingToken");
  const exchange = await request(
    "https://sts.googleapis.com/v1/token",
    "oidc",
    undefined,
    new URLSearchParams({
      audience,
      scope,
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      requested_token_type: "urn:ietf:params:oauth:token-type:access_token",
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      subject_token: jwt,
    }),
  );
  if (!exchange?.access_token) throw new SyncError("oidc");
  const auth = await request(
    "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/" +
      encodeURIComponent(email.trim()) +
      ":generateAccessToken",
    "iam",
    exchange.access_token,
    { scope: ["https://www.googleapis.com/auth/bigquery"], lifetime: "600s" },
  );
  if (!auth?.accessToken) throw new SyncError("iam");
  const base =
    "https://bigquery.googleapis.com/bigquery/v2/projects/" +
    encodeURIComponent(project.trim());
  const jobId =
    "reportpilot_ga4_v1_" +
    new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const url = base + "/queries/" + jobId + "?location=US&timeoutMs=9000";
  // A stable job ID also deduplicates concurrent cold starts across regions.
  let result = await request(url, "query", auth.accessToken, undefined, [404]);
  if (!result) {
    await request(
      base + "/jobs",
      "query",
      auth.accessToken,
      {
        jobReference: { projectId: project, jobId, location: "US" },
        configuration: {
          query: {
            query,
            useLegacySql: false,
            useQueryCache: true,
            maximumBytesBilled: "2147483648",
          },
        },
      },
      [409],
    );
    result = await request(url, "query", auth.accessToken);
  }
  try {
    if (!result.jobComplete || result.rows?.length !== 3 || result.pageToken)
      throw Error();
    const csv = [
      sampleCsv.split("\n")[0],
      ...result.rows.map((row: { f: { v: string }[] }) => {
        if (
          row.f.length !== 6 ||
          row.f.some(
            (cell) => typeof cell.v !== "string" || /[,\r\n]/.test(cell.v),
          )
        )
          throw Error();
        return row.f.map((cell) => cell.v).join(",");
      }),
    ].join("\n");
    sampleRows(csv);
    return { csv, checkedAt: new Date().toISOString() };
  } catch {
    throw new SyncError("result");
  }
}

let pending: ReturnType<typeof retrieve> | undefined;
export function readSample() {
  pending ??= retrieve().finally(() => {
    pending = undefined;
  });
  return pending;
}
