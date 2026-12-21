import { useState, useEffect } from "react";
import { growth, sampleCsv, sampleRows } from "../services/ga-sample";
import { month } from "../services/data";

export function SampleTable() {
  const [rows, setRows] = useState(() => sampleRows(sampleCsv));
  const [error, setError] = useState("");
  const [imported, setImported] = useState("");
  const [busy, setBusy] = useState(true);
  const [attempt, retry] = useState(0);
  const [checked, setChecked] = useState("");
  const [status, notice] = useState("");
  useEffect(() => {
    const ctrl = new AbortController();
    async function sync() {
      try {
        if (!attempt) {
          const saved = localStorage.getItem("reportpilot-bq");
          if (saved) {
            const { csv, name } = JSON.parse(saved);
            setRows(sampleRows(csv));
            setImported(name);
            return;
          }
        }
        const response = await fetch("/api/analytics-sample", {
          signal: ctrl.signal,
        });
        const data = await response.json();
        if (ctrl.signal.aborted) return;
        if (!response.ok) {
          notice(data.error || "Sync unavailable.");
          return;
        }
        const result = sampleRows(data.csv);
        setRows(result);
        setChecked(new Date(data.checkedAt).toLocaleString());
        localStorage.removeItem("reportpilot-bq");
        setImported("");
        notice("");
        setError("");
      } catch {
        if (!ctrl.signal.aborted)
          notice("Unable to retrieve the sample. Previous table retained.");
      } finally {
        if (!ctrl.signal.aborted) setBusy(false);
      }
    }
    sync();
    return () => ctrl.abort();
  }, [attempt]);
  return (
    <>
      <h2>Google Analytics 4 · BigQuery sample</h2>
      <p>
        {imported
          ? "Imported CSV · " + imported
          : checked
            ? "BigQuery · Checked " + checked
            : "Saved query results"}{" "}
        · Nov 2020 – Jan 2021 · USD
      </p>
      <small>
        Historical, obfuscated Google Merchandise Store data. Independent of the
        selected client and month. Query results are reused for the UTC day.
      </small>
      <div className="row wrap">
        <button
          className="outlineBtn"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            notice("");
            retry((n) => n + 1);
          }}
        >
          {busy ? "Checking BigQuery…" : "Sync BigQuery"}
        </button>
        <small role="status">{status}</small>
      </div>
      <div className="scroll">
        <table>
          <caption className="text-left py-2">
            Monthly totals and change from the previous month
          </caption>
          <thead>
            <tr>
              {[
                "Month",
                "Users",
                "Session starts",
                "Page views",
                "Purchases",
                "Revenue (USD)",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ period, values }, i) => (
              <tr key={period}>
                <td>{month(period)}</td>
                {values.map((v, j) => {
                  const pct = growth(v, rows[i - 1]?.values[j]);
                  return (
                    <td key={j}>
                      {j === 4
                        ? v.toLocaleString("en-US", {
                            style: "currency",
                            currency: "USD",
                          })
                        : v.toLocaleString("en-US")}
                      <small>
                        {pct === null
                          ? "—"
                          : (pct > 0 ? "+" : "") + pct.toFixed(2) + "%"}
                      </small>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>Import BigQuery results</summary>
        <p>
          In BigQuery use Save results → CSV (local file). Choose the
          three-month export here. Saved in this browser until the next
          successful sync or demo reset.{" "}
          <a
            className="underline"
            download="bigquery-sample.csv"
            href={
              "data:text/csv;charset=utf-8," + encodeURIComponent(sampleCsv)
            }
          >
            Download sample CSV
          </a>
        </p>
        <input
          aria-label="BigQuery results CSV"
          key={attempt}
          disabled={busy}
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            try {
              if (file.size > 16384)
                throw Error("Select the small three-row CSV export.");
              const csv = await file.text();
              const result = sampleRows(csv);
              localStorage.setItem(
                "reportpilot-bq",
                JSON.stringify({ csv, name: file.name }),
              );
              setRows(result);
              setImported(file.name);
              notice("");
              setError("");
            } catch (err) {
              setError(
                err instanceof Error ? err.message : "Unable to read file.",
              );
            } finally {
              setBusy(false);
            }
          }}
        />
        {imported && (
          <p role="status">
            Loaded 3 months from {imported}. See the table above.
          </p>
        )}
        {error && (
          <p role="alert" className="bad">
            {error} Previous table retained.
          </p>
        )}
      </details>
    </>
  );
}
