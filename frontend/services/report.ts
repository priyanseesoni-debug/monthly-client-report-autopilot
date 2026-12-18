import { fmt, sources, type Snapshot, type Metric } from "./data";
import type { Client, Note } from "../types";
export const author = "Aarav Shah";
export const time = () => new Date().toISOString();
export type Ref = { id: string; field: "a" | "b" | "change" | "delta" };
export type Line = {
  title: string;
  text: string;
  original: string;
  refs: Ref[];
  notes: string[];
};
export function expected(m: Metric, f: Ref["field"]) {
  return fmt(
    f === "change" && m.change !== null ? Math.abs(m.change) : m[f],
    f === "change" ? "%" : f === "delta" && m.unit === "%" ? " pp" : m.unit,
  );
}
export function narrative(c: Client, s: Snapshot, notes: Note[], mode = "") {
  const lines: Line[] = [];
  const metric = (name: string) => s.metrics.find((m) => m.name === name)!;
  function line(
    title: string,
    text: string,
    names: string[] = [],
    ids: string[] = [],
  ) {
    const refs: Ref[] = [];
    for (const name of names) {
      const m = metric(name);
      if (!m.eligible) continue;
      function val(field: Ref["field"]) {
        refs.push({ id: m.id, field });
        return expected(m, field);
      }
      text += " " + name + " reached " + val("a");
      if (m.change !== null) {
        text += " versus " + val("b") + " last month";
        if (m.change)
          text += ", " + (m.change > 0 ? "up " : "down ") + val("change");
        if (m.unit === "%") text += " (" + val("delta") + ")";
      }
      text += ".";
    }
    text = text.trim();
    if (text) lines.push({ title, text, original: text, refs, notes: ids });
  }
  const up = (key: string) => Number(metric(key).change) > 0,
    down = (key: string) => Number(metric(key).change) < 0;
  const win =
    Number(metric("Ad conversions").change) >= 40 && up("ROAS") && down("CPA");
  const mixed = up("Sessions") && down("Conversion rate"),
    loss = up("Ad spend") && down("ROAS");
  const focus = win
    ? "More ad conversions at a lower acquisition cost made this a standout month."
    : mixed
      ? "Traffic grew, but a smaller share of sessions converted."
      : loss
        ? "Higher ad spend returned less value per rupee."
        : !metric("Sessions").eligible
          ? "Incomplete tracking limits conclusions about customer demand."
          : up("Sessions") && up("Conversions")
            ? "Traffic and website conversions both grew."
            : "Use this period as a performance benchmark.";
  line(
    "Executive summary",
    focus,
    win ? ["Ad conversions", "ROAS"] : ["Conversions"],
  );
  line("Key highlights", "", ["Organic clicks", "Conversion value"]);
  line(
    "Website traffic",
    !metric("Sessions").eligible
      ? "Recorded traffic is incomplete. Do not infer changes in demand."
      : "",
    ["Sessions", "Engagement rate"],
  );
  line("Organic search", "", [
    "Search impressions",
    "Organic CTR",
    "Average position",
  ]);
  line(
    "Advertising performance",
    win
      ? "Returns improved alongside conversion volume."
      : loss
        ? "Review spend before increasing investment."
        : "",
    ["Ad spend", "Ad conversions", "CPA", "ROAS"],
  );
  line(
    "Conversion analysis",
    mixed ? "Review the path from visit to enquiry." : "",
    ["Conversion rate", "Revenue"],
  );
  line(
    "Areas requiring attention",
    mixed
      ? "Check lead quality by landing page."
      : loss
        ? "Identify campaigns with high acquisition costs."
        : win
          ? "Check whether returns hold across campaigns."
          : "Check measurement coverage before adjusting budgets.",
  );
  line(
    "Data quality",
    s.q
      .map((q, i) =>
        q.warning
          ? sources[i].replace(" 4", "") +
            " — " +
            q.warning +
            ". " +
            (q.outage
              ? "An interruption affected collection. Recorded activity cannot measure actual demand."
              : q.duplicates && !q.blocked
                ? "Duplicates excluded."
                : "Affected claims withheld.")
          : "",
      )
      .filter(Boolean)
      .join(" ") || "All expected daily records are available.",
  );
  const visible = notes.filter(
    (n) =>
      !n.internal && !n.deleted && !(mode === "Missing notes" && n.required),
  );
  line(
    "Account manager updates",
    visible.map((n) => n.content).join("\n") || "No public updates this month.",
    [],
    visible.map((n) => n.id),
  );
  line(
    "Recommendations",
    win
      ? "Review winning campaigns before testing a larger budget."
      : mixed
        ? "Test a shorter enquiry form."
        : loss
          ? "Compare acquisition costs by audience."
          : s.q[0].warning
            ? "Validate event collection before evaluating demand."
            : "Review high-impression pages for opportunities to improve organic clicks.",
  );
  line(
    "Next month’s priorities",
    c.industry.replace("B2B", "Enterprise") + " · " + c.goal,
  );
  return lines;
}
export const extract = (s: string) =>
  s.match(
    /[+-]?[₹$€£#]?[+-]?\d+(?:,\d+)*(?:\.\d+)?(?:%|x| pp| percentage points)?/gi,
  ) ?? [];
function number(v: string) {
  return Number(v.replace(/[^0-9.+-]/g, ""));
}
function equivalent(got: string, want: string) {
  // Accept international and ungrouped forms without weakening unit or precision checks.
  const plain = want.replaceAll(",", "");
  const international = plain.replace(/\d+/, (digits) =>
    Number(digits).toLocaleString("en-US"),
  );
  return got === plain || got === international;
}
export function verify(lines: Line[], snapshot: Snapshot) {
  return lines.flatMap((l, i) => {
    // Only generated period labels and section numbers are contextual.
    const body = l.text.replace(
      new RegExp(
        "^" +
          (i + 1) +
          "[.] " +
          l.title +
          " — " +
          snapshot.metrics[0].p +
          " — ",
      ),
      "",
    );
    const found = extract(body);
    const changed =
      l.title !== "Recommendations" &&
      body.replaceAll(
        /[+-]?[₹$€£#]?[+-]?\d+(?:,\d+)*(?:\.\d+)?(?:%|x| pp| percentage points)?/gi,
        "@",
      ) !==
        l.original.replaceAll(
          /[+-]?[₹$€£#]?[+-]?\d+(?:,\d+)*(?:\.\d+)?(?:%|x| pp| percentage points)?/gi,
          "@",
        );
    return Array.from(
      { length: Math.max(found.length, l.refs.length, changed ? 1 : 0) },
      (_, j) => {
        const ref = l.refs[j],
          m = snapshot.metrics.find((x) => x.id === ref?.id),
          want = m ? expected(m, ref.field) : "",
          got = found[j] || "";
        const reason =
          !m || !m.eligible || want === "—"
            ? "Unsupported claim or wording"
            : changed
              ? "Metric, direction or context changed"
              : !got
                ? "Missing claim"
                : got !== want && !equivalent(got, want)
                  ? "Numerical mismatch or incorrect unit"
                  : "";
        return {
          id: i + "-" + j,
          section: l.title,
          sentence: l.text,
          metric: m?.name,
          source: m ? sources[m.source] : "Untrusted text",
          period: m?.p,
          field: ref?.field,
          want,
          got,
          reason,
          diff:
            got && want
              ? Number((number(got) - number(want)).toFixed(2))
              : null,
          fix: l.original,
        };
      },
    );
  });
}
export type Approval = {
  by: string;
  at: string;
  ack: boolean;
  comment: string;
  version: number;
  verified: boolean;
};
export type Report = {
  id: string;
  client: Client;
  p: string;
  v: number;
  s: Snapshot;
  notes: Note[];
  lines: Line[];
  created: string;
  reason: string;
  by: string;
  mode: string;
  checked: boolean;
  requested: boolean;
  comment: string;
  approval?: Approval;
  exports: string[];
  key: string;
  results?: ReturnType<typeof verify>;
};
export const relevant = (notes: Note[], id: string, p: string) =>
  notes.filter((n) => n.client === id && n.period === p && !n.deleted);
export function create(
  c: Client,
  p: string,
  s: Snapshot,
  all: Note[],
  v: number,
  key: string,
  mode = "",
): Report {
  const notes = relevant(all, c.id, p);
  const lines = narrative(c, s, notes, mode);
  return structuredClone({
    client: c,
    p,
    v,
    id: c.id + "-" + p + "-" + v,
    s,
    notes,
    lines,
    results: verify(lines, s),
    created: time(),
    by: author,
    reason: v === 1 ? "Initial generation" : "Regeneration",
    mode,
    checked: true,
    requested: false,
    comment: "",
    exports: [],
    key,
  });
}
export function inspect(r: Report, notes: Note[]) {
  const checks = verify(r.lines, r.s),
    errors = checks.filter((x) => x.reason);
  const required = r.notes.filter((n) => !n.internal && n.required),
    included = required.filter((n) =>
      r.lines.some((l) => l.notes.includes(n.id) && l.text.includes(n.content)),
    );
  const stale =
    !r.approval &&
    JSON.stringify(relevant(notes, r.client.id, r.p)) !==
      JSON.stringify(r.notes);
  const missing =
    included.length !== required.length || r.mode === "Missing notes";
  const warnings = r.s.q.some((q) => q.warning),
    blocked = r.s.q.some((q) => q.blocked);
  const status = r.approval
    ? r.exports.length
      ? "Exported"
      : "Approved"
    : stale
      ? "Needs Attention"
      : r.requested
        ? "Changes Requested"
        : !r.checked
          ? "Draft"
          : errors.length
            ? "Verification Failed"
            : missing || blocked || warnings
              ? "Needs Attention"
              : "Pending Approval";
  return {
    checks,
    errors,
    required,
    included,
    missing,
    stale,
    blocked,
    warnings,
    status,
    ok:
      r.checked &&
      !errors.length &&
      !missing &&
      !blocked &&
      !stale &&
      !r.requested &&
      !r.approval,
  };
}
export function approve(
  r: Report,
  notes: Note[],
  ack: boolean,
  comment: string,
) {
  const a = inspect(r, notes);
  if (!a.ok || (a.warnings && !ack))
    throw Error("Resolve review requirements first");
  return {
    ...r,
    comment,
    approval: {
      by: author,
      at: time(),
      version: r.v,
      ack,
      comment,
      verified: true,
    },
  };
}
export function edit(
  r: Report,
  v: number,
  lines: Line[],
  reason: string,
): Report {
  return {
    ...structuredClone(r),
    lines,
    results: verify(lines, r.s),
    id: r.client.id + "-" + r.p + "-" + v,
    v,
    reason,
    created: time(),
    by: author,
    checked: false,
    approval: undefined,
    requested: false,
    comment: "",
    exports: [],
  };
}
export function tamper(lines: Line[]) {
  const i = lines.findIndex((l) => l.refs.length);
  return lines.map((l, j) =>
    j === i
      ? {
          ...l,
          text: l.original.replace(/[\d,]+/, (v) => String(number(v) + 200)),
        }
      : l,
  );
}
