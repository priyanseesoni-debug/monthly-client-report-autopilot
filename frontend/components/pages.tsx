import { ClientImport } from "./client-import";
import { SampleTable } from "./sample-table";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Plus, Play } from "lucide-react";
import { Badge, Identity, Heading, Dialog, type Context } from "./common";
import { Button as B } from "./ui/button";
import {
  sources,
  fields,
  subset,
  snapshot,
  month,
  fmt,
} from "../services/data";
import { author, inspect, relevant, time } from "../services/report";
import { latest, stages } from "../services/store";
import { nextRun, date } from "../lib/utils";
import type { Client, Note } from "../types";
function Selector({
  db,
  value,
  set,
  all = false,
}: {
  db: Context["db"];
  value: string;
  set: (s: string) => void;
  all?: boolean;
}) {
  return (
    <select
      aria-label="Client"
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {all && <option value="">All clients</option>}
      {db.clients.map((c) => (
        <option value={c.id} key={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
export function Notes({ db, c, update, busy }: Context & { c: Client }) {
  const [note, set] = useState<Note>(),
    [content, text] = useState(""),
    [internal, hide] = useState(false),
    [required, must] = useState(true);
  function edit(n?: Note) {
    set(n);
    text(n?.content || "");
    hide(n?.internal || false);
    must(n?.required ?? true);
  }
  function change(n: Note) {
    db.history.unshift(n);
    db.notes = [...db.notes.filter((x) => x.id !== n.id), n];
    update("Notes changed · " + c.name + " · regenerate current report");
    edit();
  }
  return (
    <>
      <h3>
        {c.name} · {month(db.p)}
      </h3>
      {relevant(db.notes, c.id, db.p).map((n) => (
        <div className="item" key={n.id}>
          <p>{n.content}</p>
          <small>
            {n.author} · {n.internal ? "Internal" : "Client-visible"}{" "}
            {n.required ? "· Required" : ""} · {date(n.updated)}
          </small>
          <B onClick={() => edit(n)}>Edit</B>{" "}
          <B
            disabled={busy}
            onClick={() =>
              confirm("Delete note?") &&
              change({ ...n, deleted: true, updated: time() })
            }
          >
            Delete
          </B>
        </div>
      ))}
      <textarea
        placeholder="Add account manager context"
        value={content}
        maxLength={500}
        onChange={(e) => text(e.target.value)}
      />
      <div className="row">
        <label>
          <input
            type="checkbox"
            checked={internal}
            onChange={(e) => hide(e.target.checked)}
          />{" "}
          Internal only
        </label>
        <label>
          <input
            type="checkbox"
            checked={required}
            onChange={(e) => must(e.target.checked)}
          />{" "}
          Required
        </label>
      </div>
      {internal ? (
        <small>
          Excluded from client output, including required internal notes.
        </small>
      ) : (
        /\d/.test(content) && (
          <p className="red">
            Numbers require reconciliation and will block verification.
          </p>
        )
      )}
      <B
        variant="default"
        disabled={busy || !content.trim()}
        onClick={() =>
          change({
            id: note?.id || crypto.randomUUID(),
            client: c.id,
            period: db.p,
            author,
            created: note?.created || time(),
            updated: time(),
            internal,
            required,
            content: content.trim(),
          })
        }
      >
        {note ? "Save changes" : "Add note"}
      </B>
      <details>
        <summary>Note history</summary>
        {db.history
          .filter((n) => n.client === c.id && n.period === db.p)
          .map((n, i) => (
            <p key={i}>
              {date(n.updated)} · {n.deleted ? "Deleted · " : ""}
              {n.content}
            </p>
          ))}
      </details>
    </>
  );
}
const schema = z.object({
  name: z.string().trim().min(1),
  manager: z.string().trim().min(1),
  industry: z.string().trim().min(1),
  website: z.string().trim().min(1),
  goal: z.string().trim().min(1),
});
export function Clients(ctx: Context & { id?: string }) {
  const { db, data, id, go, popup, update, busy } = ctx;
  const [q, search] = useState(""),
    [editing, edit] = useState(false);
  const current = db.clients.find((c) => c.id === id);
  const { register, handleSubmit } = useForm<Client>({
    defaultValues: current || { manager: author },
  });
  return (
    <>
      <Heading
        title={current?.name || "Clients"}
        sub="Synthetic accounts · Monthly reporting in INR"
      >
        <B disabled={busy} variant="default" onClick={() => edit(true)}>
          <Plus size={16} />
          {current ? "Edit details" : "Create client"}
        </B>
      </Heading>
      {!current && (
        <input
          placeholder="Search clients"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      )}
      <div className="grid2">
        {db.clients
          .filter((c) =>
            current
              ? c.id === id
              : c.name.toLowerCase().includes(q.toLowerCase()),
          )
          .map((c) => {
            const r = latest(db, c.id),
              last = db.reports.find((x) => x.client.id === c.id),
              s = snapshot(data, c, db.p);
            return (
              <section key={c.id}>
                <div className="between">
                  <Identity c={c} />
                  <Badge
                    text={r ? inspect(r, db.notes).status : "Not started"}
                  />
                </div>
                <p>{c.goal}</p>
                <p>
                  {c.website} · {c.manager} · {c.currency}
                </p>
                <p>
                  {s.q.filter((x) => x.count).length} sources · Last report{" "}
                  {last ? date(last.created) : "—"}
                </p>
                <p>{c.enabled ? nextRun(db.day, db.hour) : "Schedule off"}</p>
                <div className="row wrap">
                  {!current && (
                    <B onClick={() => go("clients/" + c.id)}>Details</B>
                  )}
                  <B onClick={() => popup("Notes", c)}>Notes</B>
                  <B onClick={() => go("data-sources/" + c.id)}>Sources</B>
                  <B onClick={() => go("history/" + c.id)}>History</B>
                  <B onClick={() => popup("Run Monthly Job", c)}>Generate</B>
                  {r && (
                    <B variant="default" onClick={() => go("reports/" + r.id)}>
                      View report
                    </B>
                  )}
                </div>
                {current && (
                  <>
                    <hr />
                    <h3>Recorded sessions</h3>
                    {s.trend.map((t) => (
                      <p key={t.p}>
                        {month(t.p)} · {fmt(t.values.Sessions)} {t.q[0].warning}
                      </p>
                    ))}
                  </>
                )}
              </section>
            );
          })}
        {current && (
          <section>
            <Notes {...ctx} c={current} />
          </section>
        )}
      </div>
      {editing && (
        <Dialog title="Client details" close={() => edit(false)}>
          <form
            onSubmit={handleSubmit((values) => {
              const result = schema.safeParse(values);
              if (!result.success) return alert("Complete all fields");
              const c = {
                id: current?.id || crypto.randomUUID(),
                currency: "INR",
                enabled: current?.enabled ?? true,
                ...result.data,
              };
              if (
                db.clients.some(
                  (x) =>
                    x.id !== c.id &&
                    x.name.toLowerCase() === c.name.toLowerCase(),
                )
              )
                return alert("Name in use");
              if (current)
                db.clients = db.clients.map((x) => (x.id === c.id ? c : x));
              else db.clients.push(c);
              update("Saved " + c.name);
              edit(false);
            })}
          >
            {(["name", "manager", "industry", "website", "goal"] as const).map(
              (k) => (
                <label key={k}>
                  {k}
                  <input required maxLength={100} {...register(k)} />
                </label>
              ),
            )}
            <p>After saving, open Sources to import monthly CSVs.</p>
            <B variant="default">Save client</B>
          </form>
        </Dialog>
      )}
    </>
  );
}
export function Sources({ db, data, id, update, start, busy }: Context & { id?: string }) {
  const [value, set] = useState(id || db.clients[0].id),
    c = db.clients.find((x) => x.id === value) || db.clients[0],
    rows = subset(data, c, db.p);
  return (
    <>
      <Heading
        title="Data Sources"
        sub={"Local sources · Last sync " + date(db.sync)}
      >
        <Selector db={db} value={value} set={set} />
        <B
          onClick={() => {
            db.sync = time();
            update("Rechecked local source files");
          }}
        >
          Simulate sync
        </B>
      </Heading>
      <ClientImport key={c.id+db.p} {...{c,db,data,update,start,busy}} />
      <section><SampleTable /></section>
      {snapshot(data, c, db.p).q.map((q, i) => (
        <section key={i}>
          <div className="between">
            <h2>{sources[i]}</h2>
            <Badge text={q.warning || "Healthy"} />
          </div>
          <p>
            {month(db.p)} · {q.coverage}% coverage · {q.count}/{q.expected}{" "}
            valid · {q.invalid} invalid · {q.missing} missing · {q.duplicates}{" "}
            duplicates
          </p>
          <small>
            {q.warning ? "Review affected metrics" : "Imported"} ·{" "}
            {fields[i].join(", ")}
          </small>
          <details>
            <summary>View Data</summary>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {Object.keys(rows[i][0] || {}).map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows[i].map((row, j) => (
                    <tr key={j}>
                      {Object.values(row).map((v, k) => (
                        <td key={k}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      ))}
    </>
  );
}
export function Records({
  db,
  go,
  history,
  id,
}: Context & { history: boolean; id?: string }) {
  const [client, set] = useState(id || ""),
    [period, select] = useState(history ? "" : db.p),
    [status, filter] = useState("");
  const list = db.reports.filter(
    (r) =>
      (!client || client === r.client.id) &&
      (!period || period === r.p) &&
      (history || (!r.approval && latest(db, r.client.id, r.p) === r)) &&
      (!status || inspect(r, db.notes).status === status),
  );
  return (
    <>
      <Heading
        title={history ? "Report History" : "Approval Queue"}
        sub={list.length + " report versions"}
      >
        <Selector db={db} value={client} set={set} all />
        <select
          aria-label="Period"
          value={period}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All periods</option>
          {Array.from(new Set(db.reports.map((r) => r.p))).map((p) => (
            <option value={p} key={p}>
              {month(p)}
            </option>
          ))}
        </select>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All statuses</option>
          {Array.from(
            new Set(db.reports.map((r) => inspect(r, db.notes).status)),
          ).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Heading>
      {!list.length && <section>No matching reports.</section>}
      {list.map((r) => {
        const a = inspect(r, db.notes),
          prev = db.reports.find(
            (x) =>
              x.client.id === r.client.id && x.p === r.p && x.v === r.v - 1,
          );
        return (
          <section key={r.id}>
            <div className="between">
              <Identity c={r.client} />
              <Badge text={a.status} />
              <B variant="default" onClick={() => go("reports/" + r.id)}>
                {history ? "View version" : "Review report"}
              </B>
            </div>
            <p>
              {month(r.p)} · v{r.v} · {date(r.created)} · {r.client.manager} ·{" "}
              {r.reason}
            </p>
            <p>
              {!r.checked
                ? "Unchecked"
                : a.errors.length
                  ? "Failed"
                  : "Verified"}{" "}
              · {a.warnings ? "Quality warning" : "Complete data"} ·{" "}
              {a.stale
                ? "Notes changed"
                : a.missing
                  ? "Missing notes"
                  : "Notes included"}
            </p>
            {r.approval && (
              <small>
                Approved by {r.approval.by} · {date(r.approval.at)} ·{" "}
                {r.comment}
              </small>
            )}
            {prev && (
              <details>
                <summary>Compare with v{prev.v}</summary>
                {r.lines.map((l) => {
                  const old = prev.lines.find((x) => x.title === l.title);
                  return old?.text === l.text ? null : (
                    <p key={l.title}>
                      {old?.text || "—"} → {l.text}
                    </p>
                  );
                })}
                <p>
                  Notes {prev.notes.length} → {r.notes.length} ·{" "}
                  {inspect(prev, db.notes).status} → {a.status}
                </p>
              </details>
            )}
          </section>
        );
      })}
    </>
  );
}
export function Jobs({
  db,
  data,
  automation,
  start,
  popup,
  busy,
  update,
  go,
}: Context & { automation: boolean }) {
  const latestJobs = db.clients
    .map((c) => db.jobs.find((j) => j.client === c.id && j.period === db.p))
    .filter((j) => !!j);
  const failed = db.clients.filter((c) =>
    latestJobs.some(
      (j) => j.client === c.id && ["Failed", "Cancelled"].includes(j.status),
    ),
  );
  const scheduled = db.clients.filter((c) => c.enabled);
  return (
    <>
      <Heading
        title={automation ? "Automation" : "Monthly Reports"}
        sub={month(db.p) + " · Simulated execution"}
      >
        <B
          disabled={busy || !failed.length}
          onClick={() => start(failed, "Normal", true)}
        >
          Retry failed clients ({failed.length})
        </B>
        <B
          disabled={busy}
          variant="default"
          onClick={() => popup("Run Monthly Job")}
        >
          <Play size={15} />
          Run Monthly Job
        </B>
      </Heading>
      {automation && (
        <section>
          <h2>Monthly schedule · Asia/Kolkata</h2>
          <p>
            Proposed for the previous completed month. Browser simulation only.
            Run Now uses the selected demo period. No background execution.
          </p>
          <div className="row wrap">
            <label>
              <input
                type="checkbox"
                checked={db.enabled}
                onChange={() => {
                  db.enabled = !db.enabled;
                  update();
                }}
              />{" "}
              Enabled
            </label>
            Day
            <select
              value={db.day}
              onChange={(e) => {
                db.day = +e.target.value;
                update();
              }}
            >
              {Array.from({ length: 28 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
            <input
              type="time"
              value={db.hour}
              onChange={(e) => {
                if (e.target.value) db.hour = e.target.value;
                update();
              }}
            />
            <B
              disabled={busy || !scheduled.length}
              onClick={() => start(scheduled)}
            >
              Run Now
            </B>
          </div>
          <p>
            Next · {db.enabled ? nextRun(db.day, db.hour) : "Disabled"} · Last
            job {db.jobs.length ? date(db.jobs[0].start) : "—"}
          </p>
          {db.clients.map((c) => (
            <label className="item block" key={c.id}>
              <input
                type="checkbox"
                checked={c.enabled}
                onChange={() => {
                  c.enabled = !c.enabled;
                  update();
                }}
              />{" "}
              {c.name} ·{" "}
              {snapshot(data, c, db.p).q.filter((q) => !q.warning).length}/3
              ready
            </label>
          ))}
        </section>
      )}
      <section>
        <h2>Pipeline progress</h2>
        <p>
          {latestJobs.filter((j) => j.end).length} of {latestJobs.length}{" "}
          finished · Up to three concurrent jobs
        </p>
        <progress
          max={latestJobs.length * 12 || 1}
          value={latestJobs.reduce((n, j) => n + (j.end ? 12 : j.stage), 0)}
        />
      </section>
      {db.jobs
        .filter((j) => automation || j.period === db.p)
        .map((j, i) => {
          const c = db.clients.find((x) => x.id === j.client)!,
            r = latest(db, c.id, j.period);
          return (
            <section key={i}>
              <div className="between">
                <Identity c={c} />
                <Badge text={j.status} />
                {r && (
                  <B onClick={() => go("reports/" + r.id)}>Latest report</B>
                )}
                <B disabled={busy} onClick={() => start([c], "Normal", true)}>
                  Regenerate
                </B>
              </div>
              <p>
                {j.period} ·{" "}
                {(((j.end || Date.now()) - j.start) / 1000).toFixed(1)}s · Retry{" "}
                {j.retry} · {j.end ? j.log.at(-1) : stages[j.stage]}
              </p>
              <progress max={12} value={j.log.length} />
              <details>
                <summary>Execution log</summary>
                {j.log.map((l) => (
                  <p key={l}>{l}</p>
                ))}
              </details>
            </section>
          );
        })}
      {!db.jobs.length && (
        <section>
          No runs yet. Run a monthly job to generate fresh versions for the
          sample clients.
        </section>
      )}
    </>
  );
}
export function SettingsPage({ db, update, popup }: Context) {
  const n = db.clients.length,
    rs = db.reports.filter((r) => r.p === db.p),
    a = rs.map((r) => inspect(r, db.notes)),
    jobs = db.jobs.filter((j) => j.end);
  return (
    <>
      <Heading title="Settings" sub="Local demo workspace">
        <B onClick={() => popup("Demo Controls")}>Demo Controls</B>
      </Heading>
      <section>
        <h2>Illustrative productivity assumptions</h2>
        <p>
          Minutes per client. These estimates do not measure agency performance.
        </p>
        {(["manual", "assisted"] as const).map((k) => (
          <label key={k}>
            {k}
            <input
              type="number"
              min={0}
              max={1440}
              value={db[k]}
              onChange={(e) => {
                db[k] = Math.max(0, Math.min(1440, +e.target.value));
                update();
              }}
            />
          </label>
        ))}
        <p>
          {n} clients · {db.manual * n} manual minutes · {db.assisted * n}{" "}
          assisted minutes · {fmt(((db.manual - db.assisted) * n) / 60)} hours
          saved ·{" "}
          {db.manual ? fmt(100 * (1 - db.assisted / db.manual), "%") : "—"}{" "}
          effort reduction
        </p>
      </section>
      <section>
        <h2>{month(db.p)} · All versions</h2>
        <p>
          {rs.length} generated ·{" "}
          {a.filter((x, i) => rs[i].checked && !x.errors.length).length}{" "}
          verified · {a.reduce((n, x) => n + x.errors.length, 0)} claim issues ·{" "}
          {a.filter((x) => x.errors.length).length} require correction ·{" "}
          {rs.length
            ? fmt((rs.filter((r) => r.approval).length / rs.length) * 100, "%")
            : "—"}{" "}
          approved · {a.filter((x) => x.warnings).length} quality warnings
        </p>
        <p>
          Average simulated job duration ·{" "}
          {jobs.length
            ? fmt(
                jobs.reduce((n, j) => n + j.end! - j.start, 0) /
                  jobs.length /
                  1000,
              ) + "s"
            : "—"}
        </p>
      </section>
    </>
  );
}
