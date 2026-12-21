import { SampleTable } from "./sample-table";
import { useState } from "react";
import { Button as B } from "./ui/button";
import { answer } from "../services/questions";
import { fmt, month, type Snapshot } from "../services/data";

export function Questions({ snapshot, period, client }: {
  snapshot: Snapshot; period: string; client: string;
}) {
  const [prompt, setPrompt] = useState("");
  const [chat, setChat] = useState<{question:string; reply:string}[]>([]);
  function ask(question:string) {
    if (!question.trim()) return;
    const reply = answer(question, snapshot, period);
    setChat(previous => [{question,reply}, ...previous].slice(0,10));
    setPrompt("");
  }
  return <details className="admin">
    <summary>Ask about this report</summary>
    <p>{client} · {month(period)} · Local answers from this version’s metrics only. No external AI or private notes.</p>
    <div className="row wrap">
      {["How did sessions change?", "CPA and ROAS", "Any tracking issues?"].map(q =>
        <B key={q} onClick={()=>ask(q)}>{q}</B>)}
    </div>
    <form onSubmit={e=>{e.preventDefault();ask(prompt)}} className="my-3">
      <input aria-label="Report question" placeholder="Ask about a metric or coverage" maxLength={240}
        value={prompt} onChange={e=>setPrompt(e.target.value)}/>
      <B variant="default" disabled={!prompt.trim()}>Ask</B>
    </form>
    <div aria-live="polite" className="max-h-72 overflow-auto">
      {chat.map((turn,i)=><div className="item break-words" key={i}>
        <strong>{turn.question}</strong><p className="whitespace-pre-line">{turn.reply}</p>
      </div>)}
    </div>
    {!!chat.length&&<B onClick={()=>setChat([])}>Clear questions</B>}
  </details>
}

export function AnalyticsDemo({period, client, snapshot}:{
  period:string;client:string;snapshot:Snapshot;
}) {
  const [values,setValues]=useState<Record<string,string>>({});
  return <section>
    <SampleTable />
    <details>
      <summary>Google Analytics demo account · Manual comparison</summary>
      <p>Open the <a className="underline text-blue-700" href="https://support.google.com/analytics/answer/6367342?hl=en" target="_blank" rel="noopener noreferrer">official Google demo account page ↗</a>. Select Google Merchandise Store, sign in with Google there, and choose {month(period)} in Traffic acquisition.</p>
      <p>Google restricts automated access to the demo property. Enter the report totals below if available. These comparison values stay in this view and never change {client}’s report.</p>
      <div className="scroll"><table>
        <thead><tr><th>Metric</th><th>{client} · Synthetic</th><th>Google demo · Manual</th></tr></thead>
        <tbody>{["Sessions","Engagement rate"].map(name=>{
          const m=snapshot.metrics.find(x=>x.name===name)!;
          const input=values[name]??"";
          const rate=m.unit==="%";
          const valid=Number.isFinite(Number(input))&&Number(input)>=0&&(rate?Number(input)<=100:Number.isSafeInteger(Number(input)));
          return <tr key={name}><td>{name}{rate?" (%)":""}</td>
            <td>{m.eligible?fmt(m.a,m.unit):"Unavailable"}</td>
            <td><input aria-label={"Demo "+name} type="number" min="0" step={rate?"any":1} max={rate?100:undefined}
              value={input} onChange={e=>setValues({...values,[name]:e.target.value})}/>
              {input&&!valid&&<small role="alert">{rate?"Enter 0–100%.":"Enter a nonnegative whole number."}</small>}</td>
          </tr>;
        })}</tbody>
      </table></div>
      <B onClick={()=>setValues({})}>Clear demo values</B>
    </details>
  </section>
}
