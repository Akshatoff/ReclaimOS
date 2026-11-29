"use client";

import { ArrowDownRight, ArrowUpRight, Minus, PauseCircle, TrendingDown, TrendingUp } from "lucide-react";
import { MATERIAL_INFO } from "@/lib/materials";
import { MATERIALS } from "@/lib/types";
import { adviceFor, buildAllTrends, type MaterialTrend } from "@/lib/trends";
import { useLang } from "@/lib/i18n";
import { Card, MaterialName, PageTitle } from "@/components/ui";

const SPARK_W = 220;
const SPARK_H = 56;

function Sparkline({ trend }: { trend: MaterialTrend }) {
  const rates = trend.points.map((p) => p.rate);
  const min = Math.min(...rates);
  const max = Math.max(...rates);
  const span = Math.max(max - min, 0.01);
  const stepX = SPARK_W / (rates.length - 1);
  const color = trend.direction === "rising" ? "#059669" : trend.direction === "falling" ? "#e11d48" : "#64748b";
  const pts = rates
    .map((r, i) => {
      const x = i * stepX;
      const y = SPARK_H - ((r - min) / span) * (SPARK_H - 8) - 4;
      return `${x},${y}`;
    })
    .join(" ");
  const lastX = (rates.length - 1) * stepX;
  const lastY = SPARK_H - ((rates[rates.length - 1] - min) / span) * (SPARK_H - 8) - 4;
  return (
    <svg width={SPARK_W} height={SPARK_H} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} className="w-full">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastX} cy={lastY} r={3.5} fill={color} />
    </svg>
  );
}

function DirectionBadge({ trend }: { trend: MaterialTrend }) {
  const { t } = useLang();
  const map = {
    rising: { Icon: ArrowUpRight, cls: "bg-emerald-100 text-emerald-800 ring-emerald-200", label: t("trends_rising") },
    falling: { Icon: ArrowDownRight, cls: "bg-rose-100 text-rose-800 ring-rose-200", label: t("trends_falling") },
    stable: { Icon: Minus, cls: "bg-slate-100 text-slate-700 ring-slate-200", label: t("trends_stable") },
  } as const;
  const { Icon, cls, label } = map[trend.direction];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${cls}`}>
      <Icon className="h-3.5 w-3.5" />
      {label} {trend.pctChange > 0 ? "+" : ""}
      {trend.pctChange}%
    </span>
  );
}

function AdviceChip({ trend }: { trend: MaterialTrend }) {
  const { t } = useLang();
  const advice = adviceFor(trend);
  const map = {
    hold: { Icon: PauseCircle, cls: "text-emerald-700", label: t("trends_hold") },
    sell: { Icon: TrendingDown, cls: "text-rose-700", label: t("trends_sell") },
    watch: { Icon: TrendingUp, cls: "text-slate-600", label: t("trends_watch") },
  } as const;
  const { Icon, cls, label } = map[advice];
  return (
    <p className={`flex items-center gap-1.5 text-sm font-semibold ${cls}`}>
      <Icon className="h-4 w-4" /> {label}
    </p>
  );
}

export default function TrendsPage() {
  const { t } = useLang();
  const trends = buildAllTrends(MATERIALS);

  return (
    <div className="fade-up space-y-6">
      <PageTitle title={t("trends_title")} subtitle={t("trends_subtitle")} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {trends.map((trend) => (
          <Card key={trend.material}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: MATERIAL_INFO[trend.material].color }}
                />
                <h3 className="text-base font-bold">
                  <MaterialName material={trend.material} />
                </h3>
              </div>
              <DirectionBadge trend={trend} />
            </div>

            <div className="mt-3">
              <Sparkline trend={trend} />
            </div>

            <div className="mt-2 flex items-end justify-between">
              <div>
                <p className="text-xs text-slate-500">{t("trends_current")}</p>
                <p className="text-xl font-extrabold">₹{trend.currentRate}/kg</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">{t("trends_7d")}</p>
                <p className={`text-sm font-bold ${trend.pctChange >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                  {trend.pctChange > 0 ? "+" : ""}
                  {trend.pctChange}%
                </p>
              </div>
            </div>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <AdviceChip trend={trend} />
            </div>
          </Card>
        ))}
      </div>

      <p className="text-xs text-slate-400">{t("trends_disclaimer")}</p>
    </div>
  );
}
