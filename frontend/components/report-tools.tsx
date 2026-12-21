import { useState } from "react";
import { Button as B } from "./ui/button";
import { answer } from "../services/questions";
import { month, type Snapshot } from "../services/data";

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
