import Papa from "papaparse";

// Aggregate rows from the user's BigQuery result, independent of client data.
export const sampleCsv = `reporting_month,total_users,sessions,page_views,purchases,revenue_usd
2020-11,79421,106585,453904,2054,144260.0
2020-12,104315,131836,477520,2434,160555.0
2021-01,94790,116549,419004,1204,57350.0`;

export function sampleRows(csv: string) {
  const { data, errors } = Papa.parse<string[]>(csv.trim(), { skipEmptyLines: "greedy" });
  if (errors.length || data.length !== 4 || data[0].join(",") !== sampleCsv.split("\n")[0])
    throw Error("Use the three-row BigQuery CSV with the original column headers.");
  const rows = data.slice(1).sort((a,b) => a[0].localeCompare(b[0]));
  return rows.map(([period, ...cells], i) => {
    if (period !== ["2020-11","2020-12","2021-01"][i] || cells.length !== 5 ||
        cells.some((v,j) => !/^\d+(\.\d+)?$/.test(v) || !Number.isFinite(Number(v)) ||
          Number(v) > Number.MAX_SAFE_INTEGER || (j < 4 && !Number.isSafeInteger(Number(v)))))
      throw Error("Check months and numeric values. Expected November 2020 through January 2021.");
    return {period, values: cells.map(Number)};
  });
}

export function growth(value:number, previous?:number) {
  return previous ? (value - previous) / previous * 100 : null;
}
