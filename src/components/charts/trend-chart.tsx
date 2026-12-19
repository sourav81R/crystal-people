"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TrendPoint } from "@/lib/insights";
import { shortMonthLabel } from "@/lib/dates";

const SERIES = [
  { key: "output_quality", label: "Output quality", color: "var(--series-1)" },
  { key: "attendance", label: "Attendance", color: "var(--series-2)" },
  { key: "teamwork", label: "Teamwork", color: "var(--series-3)" },
] as const;

type TipProps = { active?: boolean; label?: string; payload?: Array<{ dataKey?: unknown; value?: unknown }> };

function Tip({ active, label, payload }: TipProps) {
  if (!active || !payload?.length || !label) return null;
  const point = payload[0] as unknown as { payload: TrendPoint };
  return (
    <div className="chart-tip">
      <strong>
        {shortMonthLabel(label)} · overall {point.payload.overall.toFixed(2)}
      </strong>
      {SERIES.map((s) => {
        const row = payload.find((p) => p.dataKey === s.key);
        return (
          <div key={s.key}>
            <span>
              <i style={{ background: s.color }} />
              {s.label}
            </span>
            <b>{Number(row?.value ?? 0).toFixed(2)}</b>
          </div>
        );
      })}
      {point.payload.count > 1 && <div style={{ marginTop: 4 }}>{point.payload.count} reviews averaged</div>}
    </div>
  );
}

export function TrendChart({ data, caption, height = 260 }: { data: TrendPoint[]; caption: string; height?: number }) {
  if (data.length < 2) {
    return <p className="muted" style={{ padding: "8px 24px 22px", margin: 0, fontSize: 14 }}>The trend appears after two monthly reviews.</p>;
  }
  return (
    <figure style={{ margin: 0 }}>
      <div className="legend" style={{ padding: "14px 24px 0" }}>
        {SERIES.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="chart-wrap" role="img" aria-label={caption}>
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={data} margin={{ top: 16, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#e8edf3" />
            <XAxis
              dataKey="month"
              tickFormatter={shortMonthLabel}
              tick={{ fontSize: 12, fill: "#5b6b80" }}
              axisLine={{ stroke: "#cfd8e3" }}
              tickLine={false}
              tickMargin={8}
            />
            <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} width={34} tick={{ fontSize: 12, fill: "#5b6b80" }} axisLine={false} tickLine={false} />
            <Tooltip content={<Tip />} cursor={{ stroke: "#94a3b8", strokeDasharray: "3 3" }} />
            {SERIES.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                dot={{ r: 4, strokeWidth: 2, stroke: "#fff", fill: s.color }}
                activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="table-toggle">
        <summary>View as table</summary>
        <table className="data-table">
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              {SERIES.map((s) => (
                <th key={s.key} scope="col">{s.label}</th>
              ))}
              <th scope="col">Overall</th>
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.month}>
                <th scope="row">{shortMonthLabel(point.month)}</th>
                {SERIES.map((s) => (
                  <td key={s.key}>{point[s.key].toFixed(2)}</td>
                ))}
                <td>{point.overall.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
