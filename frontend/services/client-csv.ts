import Papa from "papaparse";
import { fields, validate } from "./data";
import type { Client, Data, Row } from "../types";

export function template(c: Client, p: string, s: number) {
  const days = new Date(+p.slice(0, 4), +p.slice(5), 0).getDate();
  return Papa.unparse(
    Array.from({ length: days }, (_, i) => ({
      client_id: c.id,
      date: p + "-" + String(i + 1).padStart(2, "0"),
      ...Object.fromEntries(fields[s].map((k) => [k, ""])),
      ...[
        { currency: c.currency, tracking_status: "ok" },
        { landing_page: "/", query_group: "all" },
        { currency: c.currency, campaign_id: "all" },
      ][s],
    })),
  );
}

export function readClientCsv(csv: string, c: Client, p: string, s: number) {
  const { data, errors } = Papa.parse<string[]>(csv.trim(), {
    skipEmptyLines: "greedy",
    delimiter: ",",
  });
  const header = data.shift()?.map((v) => v.trim().toLowerCase()) ?? [];
  if (
    errors.length ||
    !data.length ||
    new Set(header).size !== header.length ||
    data.some((row) => row.length !== header.length)
  )
    throw Error("Check the CSV header and column counts.");
  const keys = template(c, p, s).split("\r")[0].split(",");
  const missing = keys.filter((k) => k !== "client_id" && !header.includes(k));
  if (missing.length) throw Error("Missing columns: " + missing.join(", "));
  if (header.some((k) => !keys.includes(k)))
    throw Error("Unexpected columns. Use the template for this source.");
  const rows = data.map((cells, i) => {
    const row: Row = Object.fromEntries(
      keys.map((k) => [k, cells[header.indexOf(k)]?.trim() ?? c.id]),
    );
    if (row.client_id.toLowerCase() !== c.id)
      throw Error(
        "Row " + (i + 2) + " belongs to another client. Check client_id.",
      );
    if (!row.date.replaceAll("/", "-").startsWith(p + "-"))
      throw Error("Row " + (i + 2) + " must be in " + p + ".");
    if (fields[s].some((k) => +row[k] > Number.MAX_SAFE_INTEGER))
      throw Error("Number too large on row " + (i + 2));
    return row;
  });
  const { quality: q, valid } = validate(rows, s, c, p);
  if (q.invalid)
    throw Error(
      q.invalid +
        " invalid row(s). Check dates, required values, non-negative numbers and " +
        c.currency +
        " currency.",
    );
  if (q.duplicates)
    throw Error("Remove " + q.duplicates + " duplicate row(s).");
  if (q.blocked)
    throw Error(q.missing + " missing day(s). Include every day of " + p + ".");
  return valid.map((row) => ({ ...row, origin: "Client CSV" }));
}

export function replaceMonth(data: Data, c: Client, p: string, uploads: Data) {
  return data.map((rows, s) =>
    uploads[s]?.length
      ? [
          ...rows.filter(
            (r) =>
              r.client_id.trim().toLowerCase() !== c.id ||
              !r.date
                .trim()
                .replaceAll("/", "-")
                .startsWith(p + "-"),
          ),
          ...uploads[s],
        ]
      : rows,
  );
}
