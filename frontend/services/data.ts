import Papa from "papaparse";
import type { Client, Row, Data, Value } from "../types";
export const months = Array.from({ length: 6 }, (_, i) => "2025-0" + (i + 1));
export const month = (p: string) =>
  new Date(p + "-01T12:00").toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
export const sources = ["Google Analytics 4", "Search Console", "Google Ads"];
export const files = ["analytics", "search_console", "google_ads"];
export const fields = [
  "users sessions engaged_sessions converting_sessions key_events revenue",
  "clicks impressions average_position",
  "impressions clicks spend conversions conversion_value",
].map((s) => s.split(" "));
export function parse(text: string) {
  const res = Papa.parse<Row>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  if (res.errors.length) throw Error("Malformed CSV. Check column counts.");
  return res.data;
}
export async function retrieve() {
  async function connector(file: string) {
    const r = await fetch("/" + file + ".csv");
    if (!r.ok) throw Error(file + " unavailable");
    return parse(await r.text());
  }
  return Promise.all(files.map(connector));
}
export function validate(
  raw: Row[],
  s: number,
  c: Client,
  p: string,
  mode = "",
) {
  const keys = ["tracking_status", "landing_page query_group", "campaign_id"][
    s
  ].split(" ");
  const required = [
    "client_id",
    "date",
    ...fields[s],
    ...keys,
    ...(s === 1 ? [] : ["currency"]),
  ];
  const expected = new Date(+p.slice(0, 4), +p.slice(5), 0).getDate();
  let invalid = 0,
    duplicates = 0,
    outage = false;
  const seen = new Set<string>(),
    dates = new Set<string>(),
    valid: Row[] = [];
  for (const original of raw) {
    const row: Row = Object.fromEntries(
      Object.entries(original).map(([k, v]) => [k, String(v ?? "").trim()]),
    );
    row.date = row.date?.replaceAll("/", "-");
    row.client_id = row.client_id?.toLowerCase();
    if (row.currency) row.currency = row.currency.toUpperCase();
    if (
      required.some((k) => !row[k]) ||
      row.client_id !== c.id ||
      !row.date.startsWith(p + "-") ||
      !/^\d{4}-\d\d-\d\d$/.test(row.date) ||
      +row.date.slice(8) < 1 ||
      +row.date.slice(8) > expected ||
      (s !== 1 && row.currency !== c.currency) ||
      fields[s].some(
        (k) => !/^\d+(\.\d+)?$/.test(row[k]) || !Number.isFinite(+row[k]),
      ) ||
      (s === 0 &&
        (!["ok", "outage"].includes(row.tracking_status) ||
          +row.converting_sessions > +row.sessions ||
          +row.engaged_sessions > +row.sessions))
    ) {
      invalid++;
      continue;
    }
    const key = JSON.stringify([
      row.date,
      ...(s ? keys.map((k) => row[k]) : []),
    ]);
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    dates.add(row.date);
    valid.push(row);
    if (!s && row.tracking_status === "outage") outage = true;
  }
  const missing = expected - dates.size;
  const warning = outage
    ? "Confirmed tracking outage"
    : mode === "Source timeout" && s === 0
      ? "Source timeout"
      : invalid
        ? "Invalid source records"
        : missing
          ? "Missing tracking dates"
          : duplicates
            ? "Duplicate records removed"
            : "";
  return {
    valid,
    quality: {
      imported: valid.some(row => row.origin === "Client CSV"),
      expected,
      missing,
      duplicates,
      invalid,
      count: valid.length,
      outage,
      warning,
      coverage: Math.round((dates.size / expected) * 100),
      blocked: Boolean(invalid || (missing && !outage) || !valid.length),
    },
  };
}
export function subset(data: Data, c: Client, p: string, mode = "") {
  return data.map((rows, s) => {
    const r = rows.filter(
      (x) =>
        x.client_id?.trim().toLowerCase() === c.id &&
        x.date?.trim().replaceAll("/", "-").startsWith(p),
    );
    if (
      (s === 0 && mode === "Source timeout") ||
      (s === 2 && mode === "Missing advertising")
    )
      return [];
    if (s === 0 && mode === "Tracking outage")
      return r.slice(0, 10).map((x) => ({ ...x, tracking_status: "outage" }));
    if (s === 1 && mode === "Malformed data" && r.length)
      return [{ ...r[0], clicks: "bad" }, ...r.slice(1)];
    return r;
  });
}
export function ratio(a: Value, b: Value, n = 1) {
  return a == null || !b ? null : (a / b) * n;
}
export function aggregate(data: Data, c: Client, p: string, mode = "") {
  const parts = subset(data, c, p, mode).map((rows, s) =>
    validate(rows, s, c, p, mode),
  );
  const values: Record<string, Value> = {};
  const specs: Record<
    string,
    {
      name: string;
      source: number;
      unit: string;
      formula: string;
      lower: boolean;
    }
  > = {};
  function add(
    source: number,
    name: string,
    value: Value,
    unit = "",
    formula = "Sum of daily records",
    lower = false,
  ) {
    values[name] = value != null && Number.isFinite(value) ? value : null;
    specs[name] = { source, name, unit, formula, lower };
  }
  function sum(s: number, k: string) {
    const rows = parts[s].valid;
    return rows.length ? rows.reduce((n, r) => n + Number(r[k]), 0) : null;
  }
  const sessions = sum(0, "sessions"),
    conv = sum(0, "converting_sessions"),
    imp = sum(1, "impressions"),
    click = sum(1, "clicks"),
    cost = sum(2, "spend"),
    paid = sum(2, "clicks"),
    sales = sum(2, "conversions"),
    value = sum(2, "conversion_value");
  add(0, "Sessions", sessions);
  add(0, "Conversions", conv);
  add(0, "Revenue", sum(0, "revenue"), "₹");
  add(
    0,
    "Conversion rate",
    ratio(conv, sessions, 100),
    "%",
    "Converting sessions / sessions × 100",
  );
  add(
    0,
    "Engagement rate",
    ratio(sum(0, "engaged_sessions"), sessions, 100),
    "%",
    "Engaged sessions / sessions × 100",
  );
  add(1, "Organic clicks", click);
  add(1, "Search impressions", imp);
  add(
    1,
    "Organic CTR",
    ratio(click, imp, 100),
    "%",
    "Clicks / impressions × 100",
  );
  add(
    1,
    "Average position",
    ratio(
      parts[1].valid.reduce(
        (n, r) => n + Number(r.impressions) * Number(r.average_position),
        0,
      ),
      imp,
    ),
    "#",
    "Σ(position × impressions) / Σ impressions",
    true,
  );
  add(2, "Ad spend", cost, "₹");
  add(2, "Ad conversions", sales);
  add(2, "Conversion value", value, "₹");
  add(2, "Ad clicks", paid);
  add(2, "Ad impressions", sum(2, "impressions"));
  add(
    2,
    "Ad CTR",
    ratio(paid, sum(2, "impressions"), 100),
    "%",
    "Clicks / impressions × 100",
  );
  add(2, "CPC", ratio(cost, paid), "₹", "Spend / ad clicks", true);
  add(2, "CPA", ratio(cost, sales), "₹", "Spend / ad conversions", true);
  add(2, "ROAS", ratio(value, cost), "x", "Conversion value / spend");
  return { values, specs, q: parts.map((x) => x.quality), p };
}
export function compare(a: Value, b: Value) {
  const delta = a == null || b == null ? null : a - b;
  return {
    delta,
    change: ratio(delta, b, 100),
    improvement: delta === null ? null : -delta,
  };
}
export function snapshot(data: Data, c: Client, p: string, mode = "") {
  const trend = months
    .slice(0, months.indexOf(p) + 1)
    .map((t) => aggregate(data, c, t, t === p ? mode : ""));
  const now = trend.at(-1)!,
    prev = trend.at(-2),
    stamp = new Date().toISOString();
  if (
    prev &&
    !now.q[0].warning &&
    Number(now.values.Sessions) < Number(prev.values.Sessions) * 0.5 &&
    Number(now.values["Organic clicks"]) >=
      Number(prev.values["Organic clicks"]) * 0.9
  )
    now.q[0].warning = "Suspected analytics inconsistency";
  const metrics = Object.values(now.specs).map((spec) => {
    const { source: s, name, unit } = spec,
      a = now.values[name],
      b = prev?.values[name] ?? null,
      q = now.q[s],
      old = prev?.q[s];
    const affected = (item: typeof q | undefined) =>
      item &&
      (item.outage || item.blocked || item.warning.startsWith("Suspected"));
    const eligible = !affected(q) && a != null;
    const status =
      !eligible || affected(old)
        ? q.outage || old?.outage
          ? "Tracking affected"
          : "Insufficient data"
        : !prev
          ? "No previous period"
          : b == null
            ? "Insufficient data"
            : !b
              ? a
                ? "New activity"
                : "Not comparable"
              : "Available";
    return {
      ...spec,
      id: files[s] + "." + name.toLowerCase().replaceAll(" ", "_"),
      client: c.id,
      p,
      reference: files[s] + ".csv / " + c.id + " / " + p,
      currency: unit === "₹" ? c.currency : "",
      precision: unit ? 2 : 0,
      coverage: q.coverage,
      stamp,
      a,
      b,
      eligible,
      status,
      ...compare(eligible && !affected(old) ? a : null, b),
    };
  });
  return {
    metrics,
    q: now.q,
    trend: trend.map(({ values, q, p }) => ({ values, q, p })),
    stamp,
  };
}
export type Snapshot = ReturnType<typeof snapshot>;
export type Metric = Snapshot["metrics"][number];
export function fmt(v: Value, unit = "") {
  if (v == null || !Number.isFinite(v)) return "—";
  return (
    (["₹", "#"].includes(unit) ? unit : "") +
    v.toLocaleString("en-IN", { maximumFractionDigits: 2 }) +
    (["₹", "#"].includes(unit) ? "" : unit)
  );
}
