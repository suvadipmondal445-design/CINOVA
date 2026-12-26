import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FinancialPoint } from "../../../types/research";
import { formatIndianNumber } from "../../../lib/pdf/pdf-kit";

interface FinancialChartsProps {
  series: FinancialPoint[];
}

interface ChartGroup {
  metric: "revenue" | "profit";
  label: string;
  unit: string;
  color: string;
  points: FinancialPoint[];
}

function buildGroups(series: FinancialPoint[]): ChartGroup[] {
  const groups: ChartGroup[] = [];
  const metrics: Array<{ metric: "revenue" | "profit"; label: string; color: string }> = [
    { metric: "revenue", label: "Revenue — reported figures", color: "#ffd400" },
    { metric: "profit", label: "Profit — reported figures", color: "#1a5cff" },
  ];
  for (const { metric, label, color } of metrics) {
    const metricPoints = series.filter((point) => point.metric === metric);
    if (metricPoints.length === 0) continue;
    const crorePoints = metricPoints.filter((point) => /crore/i.test(point.unit));
    const pool = crorePoints.length > 0 ? crorePoints : metricPoints;
    const unit = pool[0].unit;
    const seen = new Set<string>();
    const points = pool
      .filter((point) => point.unit === unit)
      .filter((point) => {
        const dedupeKey = `${point.period}|${point.basis}`;
        if (seen.has(dedupeKey)) return false;
        seen.add(dedupeKey);
        return true;
      });
    if (points.length > 0) groups.push({ metric, label, unit, color, points });
  }
  return groups;
}

function compactNumber(value: number): string {
  try {
    return new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value);
  } catch {
    return String(value);
  }
}

/** Charts are rendered only when actual numeric figures were retrieved. */
export function FinancialCharts({ series }: FinancialChartsProps) {
  const groups = buildGroups(series);
  if (groups.length === 0) return null;

  const reduceMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div className="space-y-5">
      {groups.map((group) => {
        const data = group.points.map((point) => ({
          period: point.period,
          value: point.value,
          basis: point.basis,
        }));
        return (
          <div key={group.metric} className="border-3 border-ink bg-background shadow-panel">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-3 border-ink bg-card px-3 py-2">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-4 w-4 border-2 border-ink"
                  style={{ backgroundColor: group.color }}
                  aria-hidden="true"
                />
                <h3 className="font-display text-xl uppercase tracking-wide">{group.label}</h3>
              </div>
              <span className="font-body text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Unit: {group.unit}
              </span>
            </div>
            <div className="h-64 w-full px-2 pb-2 pt-4 sm:px-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 16, right: 12, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(13,13,13,0.18)" vertical={false} />
                  <XAxis
                    dataKey="period"
                    tick={{ fontSize: 11, fill: "currentColor", fontWeight: 600 }}
                    tickLine={false}
                    axisLine={{ stroke: "#0d0d0d", strokeWidth: 1.5 }}
                    interval={0}
                    angle={data.length > 5 ? -20 : 0}
                    textAnchor={data.length > 5 ? "end" : "middle"}
                    height={data.length > 5 ? 52 : 30}
                  />
                  <YAxis
                    tickFormatter={compactNumber}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                    tickLine={false}
                    axisLine={{ stroke: "#0d0d0d", strokeWidth: 1.5 }}
                    width={54}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(13,13,13,0.06)" }}
                    contentStyle={{
                      border: "3px solid #0d0d0d",
                      borderRadius: 0,
                      boxShadow: "4px 4px 0 #0d0d0d",
                      fontFamily: "Outfit, sans-serif",
                      fontSize: 12,
                    }}
                    formatter={(value) => [`${formatIndianNumber(Number(value))} ${group.unit}`, "Reported"]}
                    labelFormatter={(label, payload) => {
                      const basis = payload?.[0]?.payload?.basis as string | undefined;
                      return `${label}${basis ? ` · basis: ${basis}` : ""}`;
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill={group.color}
                    stroke="#0d0d0d"
                    strokeWidth={2}
                    maxBarSize={56}
                    isAnimationActive={!reduceMotion}
                    animationDuration={900}
                    animationEasing="ease-out"
                    radius={[0, 0, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="border-t-2 border-dashed border-ink px-3 py-2 font-body text-[11px] text-muted-foreground">
              Only figures reported in the cited sources are plotted. Basis:{" "}
              {Array.from(new Set(group.points.map((point) => `${point.period} — ${point.basis}`))).join("; ")}.
            </p>
          </div>
        );
      })}
    </div>
  );
}
