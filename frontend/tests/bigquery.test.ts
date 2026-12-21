import { afterEach, test, vi, expect } from "vitest";
import { GET } from "../app/api/analytics-sample/route";
import { sampleCsv, sampleRows } from "../services/ga-sample";
vi.mock("@vercel/oidc", () => ({ getVercelOidcToken: async () => "test-jwt" }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const result = {
  jobComplete: true,
  rows: sampleCsv
    .split("\n")
    .slice(1)
    .map((r) => ({ f: r.split(",").map((v) => ({ v })) })),
};
function setup(...responses: (number | object)[]) {
  for (const [key, value] of Object.entries({
    VERCEL_ENV: "production",
    GCP_PROJECT_ID: "test-project",
    GCP_PROJECT_NUMBER: "123",
    GCP_WORKLOAD_IDENTITY_POOL_ID: "test-pool",
    GCP_WORKLOAD_IDENTITY_PROVIDER_ID: "test-provider",
    GCP_SERVICE_ACCOUNT_EMAIL: "test@example.com",
  }))
    vi.stubEnv(key, value);
  const mock = vi.fn(async (_url: string, _init: RequestInit) => {
    const next = responses.shift();
    return typeof next === "number"
      ? new Response("private diagnostic", { status: next })
      : Response.json(next);
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}
const sts = { access_token: "federated-secret" },
  iam = { accessToken: "google-secret" };
test("preview makes no Google calls", async () => {
  const mock = setup();
  vi.stubEnv("VERCEL_ENV", "preview");
  expect((await GET()).status).toBe(503);
  expect(mock).not.toHaveBeenCalled();
});
test("exchange, impersonation and fixed query never expose credentials", async () => {
  const mock = setup(sts, iam, 404, {}, result);
  const response = await GET();
  const data = await response.json();
  expect(response.status).toBe(200);
  expect(sampleRows(data.csv)).toEqual(sampleRows(sampleCsv));
  expect(JSON.stringify(data)).not.toMatch(/secret|test-jwt/);
  const calls = mock.mock.calls;
  const params = new URLSearchParams(String(calls[0][1].body));
  expect(params.get("subject_token")).toBe("test-jwt");
  expect(params.get("grant_type")).toContain("token-exchange");
  expect(params.get("audience")).toContain(
    "/projects/123/locations/global/workloadIdentityPools/test-pool/providers/test-provider",
  );
  expect(calls[1][0]).toContain("generateAccessToken");
  const config = JSON.parse(String(calls[3][1].body)).configuration.query;
  expect(config.maximumBytesBilled).toBe("2147483648");
  expect(config.query).toContain("ga4_obfuscated_sample_ecommerce");
});
test("reuse existing daily job", async () => {
  const mock = setup(sts, iam, result);
  expect((await GET()).status).toBe(200);
  expect(mock).toHaveBeenCalledTimes(3);
});
test("handle simultaneous job creation", async () => {
  setup(sts, iam, 404, 409, result);
  expect((await GET()).status).toBe(200);
});
test("reject partial query results", async () => {
  setup(sts, iam, { jobComplete: false });
  expect((await GET()).status).toBe(503);
});
test("safe IAM failures", async () => {
  setup(sts, 403);
  const response = await GET();
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private diagnostic");
});

test("condition errors are actionable and never reflect the provider payload", async () => {
  const mock = setup();
  mock.mockResolvedValueOnce(
    Response.json(
      {
        error: "invalid_grant",
        error_description: "rejected by attribute condition private diagnostic",
      },
      { status: 400 },
    ),
  );
  const response = await GET();
  const message = await response.text();
  expect(message).toContain("attribute condition");
  expect(message).not.toContain("private diagnostic");
});
