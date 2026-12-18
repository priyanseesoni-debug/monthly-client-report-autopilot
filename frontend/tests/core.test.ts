import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import clients from "../public/clients.json";
import {
  parse,
  files,
  months,
  validate,
  snapshot,
  compare,
  ratio,
  aggregate,
} from "../services/data";
import {
  create,
  approve,
  inspect,
  edit,
  tamper,
  extract,
} from "../services/report";
const data = files.map((f) =>
  parse(readFileSync("public/" + f + ".csv", "utf8")),
);
const p = months[5];
const reports = clients.map((c) =>
  create(c, p, snapshot(data, c, p), [], 1, "seed"),
);
test.each(reports)("clean $client.name", (r) =>
  expect(inspect(r, []).errors).toEqual([]),
);
const [bloom, urban, fit] = reports;
const metric = (name: string) => fit.s.metrics.find((x) => x.name === name)!;
test("six completed months and three files", () => {
  expect(data.length).toBe(3);
  for (const c of clients)
    for (const t of months)
      for (const q of aggregate(data, c, t).q)
        expect(q.count).toBeGreaterThan(0);
});
test("normalization and deduplication", () => {
  const row = {
    ...data[0][0],
    date: "2025/01/01",
    currency: " inr ",
    client_id: "BLOOMNEST",
  };
  const v = validate([row, row], 0, clients[0], months[0]);
  expect(v.quality.duplicates).toBe(1);
  expect(v.valid[0].currency).toBe("INR");
});
const invalidRows: Record<string, string>[] = [
  { date: "2025-01-32" },
  { currency: "USD" },
  { sessions: "-1" },
  { sessions: "" },
  { client_id: "other" },
  { date: "" },
];
test.each(invalidRows)("invalid row %j", (x) =>
  expect(
    validate([{ ...data[0][0], ...x }], 0, clients[0], months[0]).quality
      .invalid,
  ).toBe(1),
);
test("weighted CTR", () => {
  const rows = [
    { ...data[1][0], clicks: "2", impressions: "10" },
    { ...data[1][1], clicks: "4", impressions: "100" },
  ];
  expect(
    aggregate([[], rows, []], clients[0], months[0]).values["Organic CTR"],
  ).toBeCloseTo(600 / 110);
});
test("changes and zero", () => {
  expect(compare(6, 4)).toMatchObject({ delta: 2, change: 50 });
  expect(ratio(0, 0)).toBeNull();
  expect(compare(5, 0).change).toBeNull();
  expect(snapshot(data, clients[0], months[0]).metrics[0].status).toBe(
    "No previous period",
  );
});
test("CPC and FitSphere", () => {
  expect(metric("CPC").a).toBeCloseTo(110000 / Number(metric("Ad clicks").a));
  expect(metric("CPA").a).toBeCloseTo(333.333);
  expect(metric("CPA").b).toBe(500);
  expect(metric("CPA").change).toBeCloseTo(-33.333);
  expect(metric("ROAS")).toMatchObject({ a: 5, b: 3 });
  expect(metric("Ad spend").change).toBe(10);
  expect(metric("Ad conversions").change).toBe(65);
  expect(metric("Conversion value").change).toBeCloseTo(83.333);
});
test("outage requires acknowledgement", () => {
  expect(urban.s.metrics[0]).toMatchObject({
    a: 4800,
    b: 12000,
    change: null,
    eligible: false,
  });
  expect(() => approve(urban, [], false, "")).toThrow();
  expect(approve(urban, [], true, "").approval?.ack).toBe(true);
});
test("previous outage", () => {
  const d = structuredClone(data);
  d[0][0].tracking_status = "outage";
  expect(snapshot(d, clients[0], months[1]).metrics[0].change).toBeNull();
});
test("missing data", () =>
  expect(
    snapshot(data, clients[0], p, "Missing advertising").metrics.find(
      (m) => m.name === "CPA",
    )?.a,
  ).toBeNull());
test("extract supported tokens", () =>
  expect(extract("-4% 3 pp ₹1,00,000 $12,000 3.5x #4")).toHaveLength(6));
test.each([
  ["330", "200"],
  ["up", "down"],
  ["Ad conversions", "Sessions"],
  ["330", "330 plus 20"],
  ["₹", "$"],
  ["%", " pp"],
])("reject %s → %s", (from, to) => {
  const r = structuredClone(fit);
  r.lines.forEach((l) => (l.text = l.text.replace(from, to)));
  expect(inspect(r, []).errors.length).toBeGreaterThan(0);
  expect(() => approve(r, [], true, "")).toThrow();
});
test("version isolation and correction", () => {
  const original = approve(bloom, [], false, "");
  const next = edit(original, 2, tamper(original.lines), "test");
  expect(next.approval).toBeUndefined();
  expect(original.approval).toBeTruthy();
  expect(inspect(next, []).errors[0].diff).toBe(200);
  expect(inspect(original, []).errors).toEqual([]);
});
test("required, confidential and cross-account notes", () => {
  const note = {
    client: bloom.client.id,
    id: "n",
    period: p,
    content: "Public",
    author: "AM",
    created: "",
    updated: "",
    internal: false,
    required: true,
  };
  const notes = [
    note,
    { ...note, internal: true, content: "Private" },
    { ...note, client: "other", content: "Forbidden" },
  ];
  const r = create(bloom.client, p, bloom.s, notes, 1, "");
  expect(JSON.stringify(r.lines)).not.toMatch(/Private|Forbidden/);
  expect(inspect(r, notes).included.length).toBe(1);
  expect(inspect(r, []).stale).toBe(true);
  expect(
    inspect(
      create(bloom.client, p, bloom.s, notes, 1, "", "Missing notes"),
      notes,
    ).ok,
  ).toBe(false);
});
import { duplicate, jobKey, load, run, save, slot } from "../services/store";
import { vi } from "vitest";
test("cache, failure isolation, idempotence and storage round trip", async () => {
  const cache = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => cache.get(k),
    setItem: (k: string, x: string) => cache.set(k, x),
  });
  vi.stubGlobal("fetch", async (url: string) => ({
    ok: true,
    text: async () => readFileSync("public" + url, "utf8"),
    json: async () => clients,
  }));
  vi.useFakeTimers();
  try {
    const { db } = await load();
    const key = jobKey(clients[0], db, "Normal");
    const tasks = run(db, data, [clients[0], clients[1]], "Normal", () => {});
    expect(duplicate(db, key)).toBe(true);
    const bad = run(db, data, [clients[2]], "Narrative failure", () => {});
    await vi.runAllTimersAsync();
    expect(await tasks).toBe(2);
    expect(await bad).toBe(1);
    expect(db.jobs.map((j) => j.status)).toEqual([
      "Failed",
      "Completed with warnings",
      "Completed",
    ]);
    expect(await run(db, data, [clients[0]], "Normal", () => {})).toBe(0);
    save(db);
    expect(cache.get(slot)).toBeTruthy();
    expect((await load()).db.reports).toEqual(db.reports);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
test("international grouping, contextual period and numbered heading", () => {
  const r = structuredClone(fit);
  r.lines[0].text = "1. Executive summary — " + p + " — " + r.lines[0].text;
  r.lines.forEach((l) => (l.text = l.text.replace("₹1,10,000", "₹110,000")));
  expect(inspect(r, []).errors).toEqual([]);
});
