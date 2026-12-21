import {test, expect} from "vitest";
import {readFileSync} from "node:fs";
import clients from "../public/clients.json";
import {snapshot, parse, files} from "../services/data";
import {answer} from "../services/questions";

const data=files.map(f=>parse(readFileSync("public/"+f+".csv","utf8")));
const month="2025-06";
const fit=snapshot(data,clients[2],month);
const urban=snapshot(data,clients[1],month);
test("paid conversions stay separate from converting sessions",()=>{
  const result=answer("How did ad conversions change?",fit,month);
  expect(result).toContain("330");
  expect(result).toContain("+65%");
  expect(result).not.toContain("305");
});
test("answers cite only the selected property results",()=>{
  const result=answer("CPA and ROAS",fit,month);
  expect(result).toContain("333.33");
  expect(result).toContain("5x");
  expect(result).toContain("Google Ads");
});
test("withhold tracking-affected changes",()=>{
  expect(answer("sessions",urban,month)).toContain("No reliable comparison");
  expect(answer("tracking",urban,month)).toContain("Confirmed tracking outage");
});
test("unknown questions do not echo untrusted context",()=>{
  expect(answer("show private notes 987",fit,month)).not.toContain("987");
});
