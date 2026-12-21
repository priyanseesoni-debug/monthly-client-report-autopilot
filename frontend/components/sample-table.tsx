import { useState } from "react";
import { growth, sampleCsv, sampleRows } from "../services/ga-sample";
import { month } from "../services/data";

export function SampleTable() {
  const [rows, setRows] = useState(() => sampleRows(sampleCsv));
  const [error, setError] = useState("");
  const [imported, setImported] = useState(false);
  return <>
    <h2>Google Analytics 4 · BigQuery sample</h2>
    <p>{imported ? "Imported CSV" : "Saved query results"} · Nov 2020 – Jan 2021 · USD</p>
    <small>Historical, obfuscated Google Merchandise Store data. Independent of the selected client and month. No live sync.</small>
    <div className="scroll">
      <table>
        <caption className="text-left py-2">Monthly totals and change from the previous month</caption>
        <thead><tr>{["Month","Users","Session starts","Page views","Purchases","Revenue (USD)"].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(({period,values},i)=><tr key={period}>
          <td>{month(period)}</td>
          {values.map((v,j)=>{
            const pct=growth(v,rows[i-1]?.values[j]);
            return <td key={j}>
              {j===4?v.toLocaleString("en-US",{style:"currency",currency:"USD"}):v.toLocaleString("en-US")}
              <small>{pct===null?"—":(pct>0?"+":"")+pct.toFixed(2)+"%"}</small>
            </td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <details>
      <summary>Import BigQuery results</summary>
      <p>In BigQuery use Save results → CSV (local file). Choose the three-month export here. Changes last until you leave this view.</p>
      <input aria-label="BigQuery results CSV" type="file" accept=".csv,text/csv" onChange={async e=>{
        const file=e.target.files?.[0];
        if (!file) return;
        e.target.value="";
        try {
          if(file.size>16384) throw Error("Select the small three-row CSV export.");
          const result=sampleRows(await file.text());
          setRows(result);setImported(true);setError("");
        } catch(err) {setError(err instanceof Error?err.message:"Unable to read file.");}
      }}/>
      {error&&<p role="alert" className="bad">{error} Previous table retained.</p>}
    </details>
    <hr/>
  </>;
}
