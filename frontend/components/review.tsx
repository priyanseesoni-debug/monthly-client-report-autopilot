import { Questions } from "./report-tools";
import { useState } from "react";
import { Printer, ShieldCheck, ChartNoAxesCombined } from "lucide-react";
import { Badge, Dialog, Heading, type Context } from "./common";
import { Button as B } from "./ui/button";
import { Trend } from "./charts";
import { fmt, month, sources, type Metric } from "../services/data";
import {
  inspect,
  approve,
  edit,
  tamper,
  type Report,
} from "../services/report";
import { latest } from "../services/store";
import { date } from "../lib/utils";
export function Review({
  db,
  go,
  update,
  popup,
  busy,
  start,
  r,
  action,
}: Context & { r: Report; action?: string }) {
  const [preview, view] = useState(action === "export"),
    [editing, setEdit] = useState(action === "edit"),
    [lines, set] = useState(r.lines),
    [ack, accept] = useState(false),
    [comment, text] = useState(""),
    [metric, select] = useState(
      r.client.id === "fitsphere" ? "ROAS" : "Sessions",
    ),
    [limit, range] = useState(6),
    [detail, show] = useState<Metric>();
  const { s, client: c } = r,
    head = latest(db, c.id, r.p)!,
    current = head === r,
    dirty = lines !== r.lines,
    a = inspect({ ...r, lines }, db.notes),
    visible = preview ? r.lines : lines;
  const m = s.metrics.find((x) => x.name === metric)!,
    trend = s.trend.slice(-limit),
    gap = trend.find((t) => t.q[m.source].warning);
  const canPrint = r.approval && !dirty && !a.errors.length;
  function persist(v: Report, msg: string) {
    if (v.id === r.id) db.reports = db.reports.map((x) => (x === r ? v : x));
    else db.reports.unshift(v);
    update(msg);
    set(v.lines);
    setEdit(false);
    go("reports/" + v.id);
  }
  function verify() {
    const v = dirty
      ? edit(r, head.v + 1, lines, "Narrative revision")
      : { ...r };
    v.checked = true;
    v.requested = false;
    persist(
      v,
      a.errors.length ? "Verification failed" : "Verification complete",
    );
  }
  function exportPDF() {
    if (!canPrint) return;
    view(true);
    setTimeout(() => {
      window.print();
      r.exports.push(new Date().toISOString());
      update("Print dialog requested");
    }, 500);
  }
  const conflict = r.notes.filter((n) => !n.internal && /\d/.test(n.content));
  const change = (i: number, value: string) =>
    set(lines.map((l, j) => (j === i ? { ...l, text: value } : l)));
  return (
    <>
      <div className="admin">
        <Heading
          title={preview ? "Client preview" : "Report review"}
          sub={c.name + " · " + month(r.p) + " · v" + r.v}
        >
          <B disabled={dirty} onClick={() => view(!preview)}>
            {preview ? "Internal review" : "Client preview"}
          </B>
          <B variant="default" disabled={!canPrint} onClick={exportPDF}>
            <Printer size={16} />
            Export PDF
          </B>
        </Heading>
        {!preview && (
          <section>
            <div className="between">
              <Badge text={dirty ? "Unverified edits" : a.status} />
              <span>
                {r.reason} · {date(r.created)} · {r.by}
              </span>
              <B onClick={() => go("history/" + c.id)}>Version history</B>
            </div>
            <div className="row wrap">
              <B
                onClick={() => {
                  if (db.p !== r.p) {
                    db.p = r.p;
                    update();
                  }
                  popup("Notes", c);
                }}
              >
                Manager notes
              </B>
              <B
                disabled={busy}
                onClick={() => {
                  db.p = r.p;
                  start(
                    [db.clients.find((x) => x.id === c.id)!],
                    "Normal",
                    true,
                  );
                }}
              >
                Regenerate report
              </B>
              <B onClick={() => setEdit(!editing)}>Edit Narrative</B>
              <B
                onClick={() => {
                  set(tamper(lines));
                  setEdit(true);
                }}
              >
                Introduce Numerical Error
              </B>
              <B
                onClick={() =>
                  set(lines.map((l) => ({ ...l, text: l.original })))
                }
              >
                Restore Verified Value
              </B>
              <B
                disabled={
                  busy || (!!r.approval && !dirty) || (!current && !dirty)
                }
                variant="default"
                onClick={verify}
              >
                Run Verification Again
              </B>
            </div>
            <small>
              Demo controls · Simulated AI · Keep claim wording fixed.
              Recommendations allow non-numeric edits. Edits are saved as a
              fresh version on verification. Final export requires approval.
            </small>
            {(dirty || a.errors.length > 0) && (
              <div className="red alert">
                <h3>
                  {dirty
                    ? "Unverified edits · Run verification to save"
                    : "VERIFICATION FAILED"}
                </h3>
                {a.errors.map((e) => (
                  <div key={e.id}>
                    <strong>{e.metric || e.section}</strong> · {e.reason}
                    <div className="row wrap">
                      <span>Expected {e.want || "—"}</span>
                      <strong>Detected {e.got || "—"}</strong>Difference{" "}
                      {e.diff !== null && e.diff > 0 ? "+" : ""}
                      {e.diff ?? "—"} · {e.source}
                    </div>
                    <p>{e.fix}</p>
                  </div>
                ))}
              </div>
            )}
            {a.stale && (
              <p className="orange alert">
                Notes changed. Regenerate this report to include current
                updates.
              </p>
            )}
            {a.missing && (
              <p className="red alert">
                Required update missing. Regenerate normally.
              </p>
            )}
            {a.blocked && (
              <p className="red alert">
                Incomplete sources. Retry with complete data before approval.
              </p>
            )}
          </section>
        )}
      </div>
      {preview && <Questions key={r.id} client={c.name} period={r.p} snapshot={s} />}
      <section className={"paper " + (!r.approval || dirty ? "draft" : "")}>
        <div className="between brand">
          <strong className="row">
            <ChartNoAxesCombined />
            {db.agency}
          </strong>
          Monthly performance · v{r.v}
        </div>
        <h1>{c.name}</h1>
        <p>
          {month(r.p)} · {s.q.some(q=>q.imported) ? "Includes client CSV data" : "Synthetic data"} {r.approval ? "" : "· UNAPPROVED DRAFT"}
        </p>
        {s.q.map(
          (q, i) =>
            q.warning && (
              <div className="orange alert" key={i}>
                {sources[i]} · {q.warning} · {q.coverage}% coverage ·{" "}
                {q.missing} days missing. Affected figures are recorded values
                only.
              </div>
            ),
        )}
        <div className="stats">
          {(c.id === "fitsphere"
            ? ["Ad spend", "Ad conversions", "CPA", "ROAS"]
            : ["Sessions", "Organic clicks", "Conversions", "ROAS"]
          ).map((k) => {
            const x = s.metrics.find((t) => t.name === k)!;
            return (
              <button
                key={k}
                className="card stat"
                onClick={() => {
                  select(k);
                  if (!preview) show(x);
                }}
              >
                {k}
                <h2>{fmt(x.a, x.unit)}</h2>
                <small
                  className={
                    x.change === null
                      ? ""
                      : x.change > 0 !== x.lower
                        ? "good"
                        : "bad"
                  }
                >
                  {x.change === null
                    ? x.status
                    : (x.change > 0 ? "+" : "") + fmt(x.change, "%") + " MoM"}
                </small>
              </button>
            );
          })}
        </div>
        <div className="between">
          <h2>Performance trend · {metric}</h2>
          <div className="row admin">
            <select value={metric} onChange={(e) => select(e.target.value)}>
              {s.metrics.map((x) => (
                <option key={x.id}>{x.name}</option>
              ))}
            </select>
            <select value={limit} onChange={(e) => range(+e.target.value)}>
              <option value={6}>6 months</option>
              <option value={3}>3 months</option>
              <option value={2}>2 months</option>
            </select>
          </div>
        </div>
        <Trend
          rows={trend.map((t) => ({
            p: t.p,
            [metric]: t.q[m.source].warning ? null : t.values[metric],
          }))}
          keys={[metric]}
          unit={m.unit}
          warning={gap?.p}
        />
        {gap && (
          <p>
            {month(gap.p)} · {gap.q[m.source].warning} · point withheld
          </p>
        )}
        {!preview && (
          <B className="admin" onClick={() => show(m)}>
            How was this calculated?
          </B>
        )}
        {visible.map((l, i) => (
          <div className="paragraph" key={l.title}>
            <h3>{l.title}</h3>
            {!preview && editing ? (
              <div className="admin">
                <textarea
                  aria-label={l.title}
                  maxLength={1300}
                  value={l.text}
                  onChange={(e) => change(i, e.target.value)}
                />
                <B onClick={() => change(i, l.original)}>Regenerate Section</B>
              </div>
            ) : (
              <p>{l.text}</p>
            )}
          </div>
        ))}
        <h2>Month-over-month comparison</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Metric",
                  "Current",
                  "Previous",
                  "Difference",
                  "MoM",
                  "Source",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.metrics.map((x) => (
                <tr key={x.id}>
                  <td>
                    <button disabled={preview} onClick={() => show(x)}>
                      {x.name}
                    </button>
                  </td>
                  <td>{fmt(x.a, x.unit)}</td>
                  <td>{fmt(x.b, x.unit)}</td>
                  <td>{fmt(x.delta, x.unit === "%" ? " pp" : x.unit)}</td>
                  <td>{x.change === null ? x.status : fmt(x.change, "%")}</td>
                  <td>{sources[x.source]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <hr />
        <small>
          {db.agency} · {c.name} · {month(r.p)} · {s.q.some(q=>q.imported) ? "Includes client CSV data" : "Synthetic data"} · v
          {r.v}
        </small>
      </section>
      {!preview && (
        <div className="admin stack">
          <section>
            <h2>Numerical verification</h2>
            <small>
              Checks apply to {c.name} · {month(r.p)}. Current (a), previous
              (b), change (%) and difference (delta).
            </small>
            <p>
              {a.checks.length} claims · {a.checks.length - a.errors.length}{" "}
              verified · {a.errors.length} corrections ·{" "}
              {
                a.errors.filter((e) => e.reason.startsWith("Unsupported"))
                  .length
              }{" "}
              unsupported ·{" "}
              {a.checks.length
                ? fmt(100 * (1 - a.errors.length / a.checks.length), "%")
                : "—"}
            </p>
            {a.checks.map((e) => (
              <details key={e.id}>
                <summary className={e.reason ? "bad" : ""}>
                  {e.id} · {e.section} · {e.metric || "Unsupported"} · {e.got} ·{" "}
                  {e.reason || "Verified"}
                </summary>
                <p>{e.sentence}</p>
                <p>
                  {e.source} · {e.period} · {e.field} · Expected {e.want} ·
                  Difference {e.diff}
                </p>
              </details>
            ))}
          </section>
          <section>
            <h2>
              Note inclusion · {a.included.length}/{a.required.length} required
              · {conflict.length} to reconcile
            </h2>
            {r.notes.map((n) => (
              <p key={n.id}>
                {n.internal
                  ? "Internal"
                  : /\d/.test(n.content)
                    ? "Reconcile numbers"
                    : a.included.includes(n)
                      ? "Included"
                      : n.required
                        ? "Missing"
                        : "Optional"}{" "}
                · {n.content}
              </p>
            ))}
          </section>
          <section>
            <h2>Human approval · v{r.v}</h2>
            {r.approval ? (
              <p>
                {r.approval.by} · {date(r.approval.at)} · {r.comment} ·{" "}
                {r.approval.ack ? "Warnings acknowledged" : "Verified"} ·{" "}
                {r.exports.length} print requests
              </p>
            ) : !current ? (
              <p>Superseded by v{head.v}</p>
            ) : (
              <>
                <p>{r.comment}</p>
                <textarea
                  placeholder="Reviewer comments"
                  value={comment}
                  onChange={(e) => text(e.target.value)}
                />
                {a.warnings && (
                  <label>
                    <input
                      type="checkbox"
                      checked={ack}
                      onChange={(e) => accept(e.target.checked)}
                    />{" "}
                    I acknowledge the data limitations disclosed above
                  </label>
                )}
                <div className="row wrap">
                  <B
                    disabled={!comment.trim() || dirty}
                    onClick={() =>
                      persist(
                        { ...r, requested: true, comment },
                        "Changes requested",
                      )
                    }
                  >
                    Request changes
                  </B>
                  <B
                    variant="default"
                    disabled={busy || dirty || !a.ok || (a.warnings && !ack)}
                    onClick={() =>
                      persist(
                        approve(r, db.notes, ack, comment),
                        "Report approved",
                      )
                    }
                  >
                    <ShieldCheck size={16} />
                    Approve report
                  </B>
                </div>
                <p>
                  Approval requires a verified current version, complete notes,
                  resolved data issues and acknowledged warnings.
                </p>
              </>
            )}
          </section>
        </div>
      )}
      {detail && (
        <Dialog title={detail.name} close={() => show(undefined)}>
          <p>{detail.reference}</p>
          <h3>{detail.formula}</h3>
          <p>
            {fmt(detail.a, detail.unit)} vs {fmt(detail.b, detail.unit)} · Δ{" "}
            {fmt(detail.delta, detail.unit === "%" ? " pp" : detail.unit)}
          </p>
          <p>
            {detail.status} · {detail.coverage}% coverage ·{" "}
            {detail.eligible ? "Eligible" : "Excluded"} ·{" "}
            {detail.lower ? "Lower is better" : "Review in context"}
          </p>
          <B
            onClick={() => {
              db.p = r.p;
              update();
              go("data-sources/" + c.id);
            }}
          >
            Inspect source data
          </B>
        </Dialog>
      )}
    </>
  );
}
