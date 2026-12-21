import { snapshot, months, retrieve } from "./data";
import {
  create,
  approve,
  author,
  time,
  inspect,
  relevant,
  type Report,
} from "./report";
import type { Client, Note, Job, Data } from "../types";
export type Store = {
  clients: Client[];
  notes: Note[];
  history: Note[];
  reports: Report[];
  jobs: Job[];
  events: string[];
  manual: number;
  assisted: number;
  day: number;
  hour: string;
  enabled: boolean;
  agency: string;
  p: string;
  sync: string;
};
export const slot = "reportpilot-v1";
export const latest = (db: Store, id: string, p = db.p) =>
  db.reports.find((r) => r.client.id === id && r.p === p);
export function save(db: Store) {
  localStorage.setItem(slot, JSON.stringify(db));
}
export async function load(reset = false) {
  if (reset) localStorage.removeItem("reportpilot-bq");
  const raw = !reset && localStorage.getItem(slot),
    cache = !reset && localStorage.getItem("daily-v1");
  if (raw && cache) {
    const db: Store = JSON.parse(raw);
    for (const j of db.jobs)
      if (!j.end) {
        j.status = "Cancelled";
        j.end = Date.now();
        j.log.push("Interrupted by refresh. Retry.");
      }
    return { db, data: JSON.parse(cache) as Data };
  }
  const data = await retrieve(),
    clients: Client[] = await (await fetch("/clients.json")).json(),
    p = months[5],
    sync = time();
  const notes = clients.map((c, i) => ({
    client: c.id,
    period: p,
    id: c.id,
    author,
    created: sync,
    updated: sync,
    required: true,
    internal: false,
    content: [
      "A new collection page is live.",
      "Tracking was temporarily unavailable.",
      "Membership sign-ups remain the priority.",
      "The sales team will review lead quality.",
      "A seasonal promotion continues next month.",
    ][i],
  }));
  const reports = clients.map((c, i) => {
    const r = create(c, p, snapshot(data, c, p), notes, 1, "sample");
    return [0, 3].includes(i) ? approve(r, notes, false, "Sample approval") : r;
  });
  const db: Store = {
    clients,
    notes,
    reports,
    history: [],
    events: ["Loaded synthetic reports · June 2025"],
    jobs: [],
    p,
    manual: 120,
    assisted: 30,
    day: 3,
    hour: "09:00",
    enabled: true,
    agency: "E2M Solutions",
    sync,
  };
  localStorage.setItem("daily-v1", JSON.stringify(data));
  save(db);
  return { db, data };
}
export const stages = [
  "Retrieve sources",
  "Validate schemas",
  "Normalise records",
  "Check quality",
  "Detect tracking issues",
  "Calculate KPIs",
  "Freeze metrics",
  "Load manager notes",
  "Generate narrative",
  "Verify claims",
  "Assemble report",
  "Queue for approval",
];
export const jobKey = (c: Client, db: Store, mode: string) =>
  JSON.stringify([c, db.p, db.sync, relevant(db.notes, c.id, db.p), mode]);
export function duplicate(db: Store, key: string) {
  return db.jobs.some(
    (j) => j.key === key && (!j.end || j.status.startsWith("Completed")),
  );
}
export async function run(
  db: Store,
  data: Data,
  clients: Client[],
  mode: string,
  refresh: () => void,
  force = false,
) {
  const p = db.p;
  const tasks = clients.flatMap((c) => {
    const key = jobKey(c, db, mode);
    if (!force && duplicate(db, key)) return [];
    const retry = db.jobs.filter(
      (j) =>
        j.client === c.id &&
        j.period === p &&
        ["Failed", "Cancelled"].includes(j.status),
    ).length;
    const job: Job = {
      client: c.id,
      period: p,
      stage: 0,
      status: retry ? "Retrying" : "Pending",
      retry,
      log: [],
      start: Date.now(),
      key,
    };
    db.jobs.unshift(job);
    return [{ job, c }];
  });
  async function worker() {
    while (tasks.length) {
      const { job, c } = tasks.shift()!;
      job.status = "Running";
      try {
        let s: ReturnType<typeof snapshot> | undefined, r: Report | undefined;
        for (const [i, label] of stages.entries()) {
          job.stage = i;
          refresh();
          await new Promise((res) => setTimeout(res, 220));
          let result = "Done";
          if (i === 0) result = data.length + " files";
          if (i === 1) {
            s = snapshot(data, c, p, mode);
            result = s.q.map((q) => q.invalid + " invalid").join(" / ");
          }
          if (i === 2) result = s!.q.map((q) => q.count + " valid").join(" / ");
          if (i === 3) result = s!.q.map((q) => q.coverage + "%").join(" / ");
          if (i === 4)
            result =
              s!.q
                .map((q) => q.warning)
                .filter(Boolean)
                .join(", ") || "No gaps";
          if (i === 5) result = s!.metrics.length + " metrics";
          if (i === 6) result = s!.stamp;
          if (i === 7) result = relevant(db.notes, c.id, p).length + " notes";
          if (i === 8) {
            r = create(
              c,
              p,
              s!,
              db.notes,
              (latest(db, c.id, p)?.v ?? 0) + 1,
              job.key,
              mode,
            );
            if (mode === "Narrative failure") {
              r.checked = false;
              r.reason = "Fallback draft";
              db.reports.unshift(r);
              throw Error(
                "Narrative failed. Metrics saved with fallback draft. Retry normally.",
              );
            }
          }
          if (i === 9) result = inspect(r!, db.notes).errors.length + " issues";
          if (i === 11) {
            db.reports.unshift(r!);
            result = inspect(r!, db.notes).status;
            job.status =
              result === "Pending Approval"
                ? "Completed"
                : "Completed with warnings";
          }
          job.log.push(label + " · " + result);
        }
      } catch (e) {
        job.status = "Failed";
        job.log.push(String(e));
      }
      job.end = Date.now();
      db.events.unshift(c.name + " · " + job.status + " · " + p);
      refresh();
    }
  }
  const count = tasks.length;
  await Promise.all([worker(), worker(), worker()]);
  return count;
}
