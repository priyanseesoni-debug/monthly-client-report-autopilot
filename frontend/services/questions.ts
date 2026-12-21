import { fmt, month, sources, type Snapshot } from "../services/data";

const synonyms: Record<string,string> = {
  "Ad spend":"ad spend|advertising spend|advertising expenditure|spend",
  "Ad conversions":"ad conversions?|ads conversions?|advertising conversions?|paid conversions?",
  "Conversion rate":"conversion rate|session conversion rate",
  "Conversions":"conversions?|converting sessions",
  "Sessions":"sessions?|traffic",
  "ROAS":"roas|return on ad spend",
  "CPA":"cpa|cost per acquisition",
  "CPC":"cpc|cost per click",
  "Average position":"rankings?|average position|rank",
  "Organic clicks":"organic clicks?|search clicks?",
};

export function answer(question:string, s:Snapshot, period:string) {
  let q=question.toLowerCase().replace(/\s+/g," ").trim();
  if(/\b(ad|ads|advertising) conversions?\b/.test(q)) q=q.replace(/\b(ad|ads|advertising) conversions?\b/g,"ad conversions");
  const warning=s.q.flatMap((x,i)=>x.warning?[sources[i]+" — "+x.warning+" ("+x.coverage+"% coverage)."]:[]).join(" ");
  if(/\b(outage|tracking|missing|quality|coverage)\b/.test(q))
    return warning?warning+" Affected figures cannot establish changes in demand.":"No source warnings recorded for "+month(period)+".";
  const matches=s.metrics.slice().sort((a,b)=>b.name.length-a.name.length).filter(m=>{
    const pattern=new RegExp("\\b(?:"+ (synonyms[m.name]??m.name.toLowerCase()) +")\\b","g");
    if(!pattern.test(q))return false;
    q=q.replace(pattern," ");
    return true;
  });
  if(!matches.length)return "Ask about a metric in the comparison table, such as sessions, ad conversions, CPA or ROAS, or ask about tracking coverage.";
  const rows=matches.map(m=>{
    const label=m.name+" · "+sources[m.source]+" · "+month(period);
    if(!m.eligible)return label+" — "+(s.q[m.source].warning||m.status)+". No reliable comparison.";
    const now=label+" — "+fmt(m.a,m.unit)+".";
    if(m.status!=="Available"||m.change===null)return now+" "+m.status+".";
    return now+" Previous month "+fmt(m.b,m.unit)+". Change "+(m.change>0?"+":"")+fmt(m.change,"%")+".";
  });
  if(/\b(why|cause|reason|forecast|predict)\b/.test(q))rows.push("The figures alone cannot explain causes or predict future results.");
  return rows.join("\n");
}
