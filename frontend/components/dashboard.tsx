import {
  Users,
  Files,
  Clock3,
  Timer,
  Play,
  ChevronRight,
  ArrowRight,
  SlidersHorizontal,
  Ellipsis,
  CalendarDays,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { Button as B } from "./ui/button";
import { Heading, Badge, Identity, type Context } from "./common";
import { Trend, Ring } from "./charts";
import { months, month, sources, snapshot } from "../services/data";
import { inspect } from "../services/report";
import { latest } from "../services/store";
import { nextRun } from "../lib/utils";
export function Dashboard({ db, data, go, popup, busy }: Context) {
  const [metric, set] = useState("Traffic"),
    [filter, setFilter] = useState("All statuses");
  const { clients, p } = db,
    n = clients.length;
  const rows = clients.map((c) => {
    const r = latest(db, c.id),
      a = r && inspect(r, db.notes),
      s = r?.s ?? snapshot(data, c, p);
    return { c, r, a, s, status: a?.status || "Not started" };
  });
  const count = rows.filter((x) => x.r).length,
    approved = rows.filter((x) => x.r?.approval).length,
    pending = rows.filter((x) => x.status === "Pending Approval").length,
    attention = count - approved - pending;
  const keys =
    metric === "Traffic"
      ? ["Sessions", "Organic clicks"]
      : ["Conversions", "Ad conversions"];
  const chart = months
    .slice(0, months.indexOf(p) + 1)
    .map((t) => ({
      p: t,
      ...Object.fromEntries(
        keys.map((k) => [
          k,
          rows.reduce(
            (sum, x) =>
              sum + Number(x.s.trend.find((y) => y.p === t)?.values[k]),
            0,
          ),
        ]),
      ),
    }));
  const stats = [
    {
      label: "Total clients",
      v: n,
      icon: Users,
      color: "blue",
      detail: clients.filter((c) => c.enabled).length + " on monthly schedule",
      path: "clients",
    },
    {
      label: "Reports generated",
      v: count,
      icon: Files,
      color: "violet",
      detail: Math.round((100 * count) / n) + "% of clients",
      path: "reports",
    },
    {
      label: "Pending approvals",
      v: pending,
      icon: Clock3,
      color: "orange",
      detail: approved + " reports approved",
      path: "approvals",
    },
    {
      label: "Est. hours saved",
      v: +((count * (db.manual - db.assisted)) / 60).toFixed(1) + "h",
      icon: Timer,
      color: "green",
      detail: "Illustrative estimate",
      path: "settings",
    },
  ];
  return (
    <>
      <Heading
        title="Reporting dashboard"
        sub="Monitor monthly reports, data quality, and approvals."
      >
        <B
          variant="default"
          disabled={busy}
          onClick={() => popup("Run Monthly Job")}
        >
          <Play size={16} fill="currentColor" />
          Run Monthly Job
        </B>
      </Heading>
      <div className="stats">
        {stats.map((x) => (
          <button
            key={x.label}
            className="card stat"
            onClick={() => go(x.path)}
          >
            <div className="row">
              <i className={x.color}>
                <x.icon size={19} />
              </i>
              {x.label}
            </div>
            <h1>{x.v}</h1>
            <p>{x.detail}</p>
          </button>
        ))}
      </div>
      <div className="panels">
        <section>
          <div className="between">
            <h2>Performance overview</h2>
            <select
              aria-label="Performance metric"
              value={metric}
              onChange={(e) => set(e.target.value)}
            >
              <option>Traffic</option>
              <option>Conversions</option>
            </select>
          </div>
          <Trend
            rows={chart}
            keys={keys}
            warning={rows.some((x) => x.s.q[0].outage) ? p : undefined}
          />
        </section>
        <section className="reportState">
          <div className="between">
            <h2>Report status</h2>
            <B
              variant="ghost"
              onClick={() => go("approvals")}
              aria-label="Open approval queue"
            >
              <ArrowRight size={18} />
            </B>
          </div>
          <Ring
            items={[
              "Approved",
              "Pending",
              "Needs attention",
              "Not started",
            ].map((name, i) => ({
              name,
              value: [approved, pending, attention, n - count][i],
            }))}
          />
          <div className="between progress">
            <span>Reports generated</span>
            <strong>
              {count} of {n}
            </strong>
          </div>
          <progress value={count} max={n} />
        </section>
      </div>
      <section className="tablecard">
        <div className="between pad">
          <h2>Client reporting status</h2>
          <div className="row">
            <SlidersHorizontal size={16} />
            <select
              aria-label="Filter reports"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {["All statuses", ...new Set(rows.map((x) => x.status))].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
          </div>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Client",
                  "Period",
                  "Data coverage",
                  "Verification",
                  "Report status",
                  "Actions",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows
                .filter((x) => filter === "All statuses" || filter === x.status)
                .map(({ c, r, a, s, status }) => {
                  const coverage = Math.round(
                    s.q.reduce((sum, q) => sum + q.coverage, 0) / 3,
                  );
                  const job = db.jobs.find(
                    (j) => j.client === c.id && j.period === p,
                  );
                  return (
                    <tr key={c.id}>
                      <td>
                        <button onClick={() => go("clients/" + c.id)}>
                          <Identity c={c} />
                        </button>
                      </td>
                      <td>
                        {month(p)}
                        {job && <small>{job.status}</small>}
                      </td>
                      <td>
                        <div className="row">
                          <progress
                            className={coverage < 100 ? "warn" : ""}
                            max={100}
                            value={coverage}
                          />
                          {coverage}%
                        </div>
                      </td>
                      <td>
                        <Badge
                          text={
                            !r?.checked
                              ? "Unchecked"
                              : a?.errors.length
                                ? "Failed"
                                : a?.warnings
                                  ? "Warning"
                                  : "Verified"
                          }
                        />
                      </td>
                      <td>
                        <Badge text={status} />
                      </td>
                      <td>
                        <div className="row">
                          <B
                            onClick={() =>
                              r
                                ? go("reports/" + r.id)
                                : popup("Run Monthly Job", c)
                            }
                          >
                            {r ? (r.approval ? "View" : "Review") : "Generate"}
                            <ChevronRight size={14} />
                          </B>
                          <B
                            variant="ghost"
                            aria-label={c.name + " actions"}
                            onClick={() => popup("Actions", c)}
                          >
                            <Ellipsis size={17} />
                          </B>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="panels">
        <section>
          <h2>Data source health</h2>
          {sources.map((name, i) => (
            <div className="between item" key={name}>
              {name}
              <span>
                {rows.filter((x) => !x.s.q[i].warning).length}/{n} healthy
              </span>
            </div>
          ))}
          <p>
            Recorded totals include partial periods. Missing sources contribute
            no records.
          </p>
        </section>
        <section>
          <h2>Needs attention</h2>
          <p className="row">
            <ShieldCheck size={17} />
            {rows.filter((x) => x.a?.errors.length).length} verification
            failures
          </p>
          <p className="row">
            <TriangleAlert size={17} />
            {rows.filter((x) => x.a?.warnings).length} data warnings
          </p>
          {rows
            .filter((x) => (x.a && !x.a.ok && !x.r?.approval) || x.a?.warnings)
            .map((x) => (
              <B key={x.c.id} onClick={() => go("reports/" + x.r?.id)}>
                {x.c.name}
              </B>
            ))}
        </section>
      </div>
      <section>
        <h2>Recent activity</h2>
        {db.events.slice(0, 4).map((x, i) => (
          <p key={i}>{x}</p>
        ))}
        <hr />
        <div className="row">
          <CalendarDays size={17} />
          Next simulated run ·{" "}
          {db.enabled ? nextRun(db.day, db.hour) : "Disabled"}
        </div>
      </section>
    </>
  );
}
