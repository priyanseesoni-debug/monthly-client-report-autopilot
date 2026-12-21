import { test, expect } from "vitest";
import { growth, sampleCsv, sampleRows } from "../services/ga-sample";

test("BigQuery snapshot preserves source figures and monthly comparisons",()=>{
  const rows=sampleRows(sampleCsv);
  expect(rows[1].values).toEqual([104315,131836,477520,2434,160555]);
  expect(growth(rows[2].values[4],rows[1].values[4])).toBeCloseTo(-64.28,2);
  expect(growth(1,0)).toBeNull();
});
test("incomplete or duplicate exports are rejected",()=>{
  expect(()=>sampleRows(sampleCsv.replace("2054",""))).toThrow();
  expect(()=>sampleRows(sampleCsv.replace("2021-01","2020-12"))).toThrow();
});
