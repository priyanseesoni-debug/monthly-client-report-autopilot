import { test, expect } from "vitest";
import clients from "../public/clients.json";
import { files, parse, snapshot } from "../services/data";
import { readClientCsv, replaceMonth, template } from "../services/client-csv";
import { readFileSync } from "node:fs";
const c = { ...clients[0], id: "custom" };
const p = "2025-06";
const csvs = files.map((f, i) => {
  const raw = readFileSync("public/" + f + ".csv", "utf8")
    .trim()
    .split(/\r?\n/);
  expect(parse(template(c, p, i))).toHaveLength(30);
  return [
    raw[0],
    ...raw
      .filter((r) => r.startsWith("bloomnest," + p))
      .map((r) => r.replace("bloomnest", "custom")),
  ].join("\n");
});
test("daily uploads feed the report, preserve other records and replace on retry", () => {
  const rows = csvs.map((csv, i) => readClientCsv(csv, c, p, i));
  const seed = [
    [
      { client_id: "other", date: p + "-01" },
      { client_id: c.id, date: "2025-05-01" },
    ],
    [],
    [],
  ];
  const result = replaceMonth(seed, c, p, rows);
  expect(result[0].slice(0, 2)).toEqual(seed[0]);
  expect(replaceMonth(result, c, p, rows)).toEqual(result);
  const s = snapshot(result, c, p);
  expect(s.q.every((q) => q.imported && !q.blocked)).toBe(true);
  expect(s.metrics.find((m) => m.name === "Sessions")?.a).toBe(18500);
});
test("reject wrong client, month, bad values, duplicates, missing days and wrong source", () => {
  const csv = csvs[0],
    lines = csv.split("\n");
  for (const bad of [
    csv.replace("custom", "other"),
    csv.replace(p, "2025-05"),
    csv.replace("INR", "USD"),
    csv + "\n" + lines[1],
    lines.slice(0, -1).join("\n"),
    csvs[1],
  ])
    expect(() => readClientCsv(bad, c, p, 0)).toThrow();
});
