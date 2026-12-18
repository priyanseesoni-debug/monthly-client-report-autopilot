import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { month, fmt } from "../services/data";
import type { Value } from "../types";
export function Trend({
  rows,
  keys,
  unit = "",
  warning,
}: {
  rows: Record<string, string | Value>[];
  keys: string[];
  unit?: string;
  warning?: string;
}) {
  const colors = ["#326bf6", "#10b7a2"];
  return (
    <>
      <div className="row legend">
        {keys.map((k, i) => (
          <span key={k}>
            <b style={{ background: colors[i] }} />
            {k}
          </span>
        ))}
      </div>
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={rows}
            margin={{ top: 9, right: 17, bottom: 0, left: -12 }}
          >
            <defs>
              {colors.map((c, i) => (
                <linearGradient
                  key={c}
                  id={"shade" + i}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={c} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={c} stopOpacity={0.015} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              stroke="#dee5ef"
            />
            <XAxis
              dataKey="p"
              tickFormatter={(p) => month(p).slice(0, 3)}
              axisLine={false}
              tickLine={false}
              dy={9}
              padding={{ left: 6, right: 4 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => (Math.abs(v) >= 1000 ? v / 1000 + "k" : v)}
              width={57}
            />
            <Tooltip
              labelFormatter={(p) => month(String(p))}
              formatter={(v) => fmt(Number(v), unit)}
              contentStyle={{ borderRadius: 10 }}
            />
            {warning && (
              <ReferenceLine
                x={warning}
                stroke="orange"
                strokeDasharray="4 4"
              />
            )}
            {keys.map((k, i) => (
              <Area
                key={k}
                type="monotone"
                dataKey={k}
                isAnimationActive={false}
                strokeWidth={2.7}
                stroke={colors[i]}
                fill={"url(#shade" + i + ")"}
                dot={{ r: 3.6, fill: "white", strokeWidth: 2 }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
export function Ring({ items }: { items: { name: string; value: number }[] }) {
  const colors = ["#10b7a2", "#3674fa", "#ffad37", "#dbe3ef"];
  return (
    <div className="ringrow">
      <div className="ring">
        <PieChart width={164} height={164}>
          <Pie
            data={items.filter((v) => v.value)}
            dataKey="value"
            startAngle={90}
            endAngle={-270}
            innerRadius={58}
            outerRadius={77}
            paddingAngle={2}
            cornerRadius={3}
            isAnimationActive={false}
          >
            {items.map((v, i) =>
              v.value ? <Cell key={v.name} fill={colors[i]} /> : null,
            )}
          </Pie>
        </PieChart>
        <div>
          <h1>{items.slice(0, 3).reduce((n, x) => n + x.value, 0)}</h1>
          <p>Reports</p>
        </div>
      </div>
      <div className="list">
        {items.map((v, i) => (
          <div className="between" key={v.name}>
            <span>
              <b style={{ background: colors[i] }} />
              {v.name}
            </span>
            <strong>{v.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
