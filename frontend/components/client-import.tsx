import { useState } from "react";
import type { Client, Data } from "../types";
import { sources, files, month, subset } from "../services/data";
import { readClientCsv, replaceMonth, template } from "../services/client-csv";
import { time } from "../services/report";
import type { Context } from "./common";
import { Button as B } from "./ui/button";

export function ClientImport({
  c,
  db,
  data,
  start,
  update,
  busy,
}: Pick<Context, "db" | "data" | "start" | "update" | "busy"> & { c: Client }) {
  const p = db.p;
  const [pending, set] = useState<Data>([]);
  const [error, fail] = useState("");
  const [reading, read] = useState(false);
  const [version, reset] = useState(0);
  const existing: Data = subset(data, c, p);
  const staged = pending.some((r) => r?.length);
  async function choose(file: File | undefined, i: number) {
    fail("");
    read(true);
    let rows: Data[number] = [];
    try {
      if (!file) return;
      if (!/\.csv$/i.test(file.name) || file.size > 512000)
        throw Error("Choose a CSV under 500 KB.");
      rows = readClientCsv(await file.text(), c, p, i);
    } catch (e) {
      fail(
        sources[i] +
          ": " +
          (e instanceof Error ? e.message : "Cannot read file."),
      );
    } finally {
      set((old) => {
        const next = old.slice();
        next[i] = rows;
        return next;
      });
      read(false);
    }
  }
  function commit() {
    const next = replaceMonth(data, c, p, pending);
    try {
      localStorage.setItem("daily-v1", JSON.stringify(next));
    } catch {
      fail("Browser storage full. No rows changed.");
      return;
    }
    data.splice(0, data.length, ...next);
    db.sync = time();
    set([]);
    reset(version + 1);
    update(
      "Imported " +
        c.name +
        " · " +
        month(p) +
        ". Generate a new report to use these figures.",
    );
  }
  return (
    <section>
      <h2>Client CSVs · {c.name}</h2>
      <p>
        {month(p)} · {c.currency} · Download each template and fill in daily
        figures. Use zero for days with no activity. Upload the previous month
        separately for comparisons.
      </p>
      <small>
        Saved in this browser only. Import replaces the selected sources for
        this client and month. Existing reports stay unchanged.
      </small>
      <div key={version}>
        {sources.map((name, i) => (
          <div
            className="between"
            style={{ paddingBlock: 12, flexWrap: "wrap" }}
            key={name}
          >
            <div>
              <strong>{name}</strong>
              <small>
                {pending[i]?.length
                  ? pending[i].length + " rows ready"
                  : existing[i].length
                    ? existing[i].length +
                      " rows · " +
                      (existing[i][0].origin || "Demo")
                    : "No data"}
              </small>
            </div>
            <a
              className="underline text-blue-700"
              download={files[i] + "-" + p + ".csv"}
              href={
                "data:text/csv;charset=utf-8," +
                encodeURIComponent(template(c, p, i))
              }
            >
              Download template
            </a>
            <input
              style={{ width: 280, maxWidth: "100%" }}
              type="file"
              aria-label={name + " CSV"}
              accept=".csv,text/csv"
              disabled={busy || reading}
              onChange={(e) => choose(e.target.files?.[0], i)}
            />
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      <div className="row wrap">
        <B
          variant="default"
          disabled={busy || reading || !staged || !!error}
          onClick={commit}
        >
          Import CSVs
        </B>
        <B
          disabled={
            busy ||
            reading ||
            staged ||
            !!error ||
            existing.some((rows) => !rows.length)
          }
          onClick={() => start([c], "Normal", true)}
        >
          Generate report
        </B>
        {existing.some((rows) => !rows.length) && (
          <small>Import all three sources to generate a report.</small>
        )}
      </div>
    </section>
  );
}
