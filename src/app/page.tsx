"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Boxes, CalendarCheck2, Camera, IndianRupee, Leaf, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { MATERIALS } from "@/lib/types";
import { MATERIAL_INFO } from "@/lib/materials";
import { useLang } from "@/lib/i18n";
import { Card, GradeBadge, MaterialDot, MaterialName, PageTitle, Skeleton, fmtDate, fmtKg, isToday } from "@/components/ui";

export default function DashboardPage() {
  const { ready, items, money } = useStore();
  const { t } = useLang();

  const stats = useMemo(() => {
    const stock = items.filter((i) => i.status === "In Stock");
    const stockWeight = stock.reduce((s, i) => s + i.weightKg, 0);
    const stockValue = stock.reduce((s, i) => s + i.weightKg * i.rateInr, 0);
    const today = items.filter((i) => isToday(i.date));
    const todayWeight = today.reduce((s, i) => s + i.weightKg, 0);
    const todayValue = today.reduce((s, i) => s + i.weightKg * i.rateInr, 0);
    const co2 = items.reduce((s, i) => s + i.weightKg * i.co2PerKg, 0);

    const byMaterial = MATERIALS.map((m) => {
      const rows = stock.filter((i) => i.material === m);
      return {
        material: m,
        weight: rows.reduce((s, i) => s + i.weightKg, 0),
        value: rows.reduce((s, i) => s + i.weightKg * i.rateInr, 0),
      };
    })
      .filter((r) => r.weight > 0)
      .sort((a, b) => b.weight - a.weight);

    const days = Array.from({ length: 7 }, (_, k) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - k));
      const key = d.toDateString();
      const kg = items.filter((i) => new Date(i.date).toDateString() === key).reduce((s, i) => s + i.weightKg, 0);
      return { label: d.toLocaleDateString("en-IN", { weekday: "short" }), kg, today: k === 6 };
    });

    return { stockWeight, stockValue, todayWeight, todayValue, co2, byMaterial, days, todayCount: today.length };
  }, [items]);

  if (!ready) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const maxWeight = Math.max(1, ...stats.byMaterial.map((m) => m.weight));
  const maxDay = Math.max(1, ...stats.days.map((d) => d.kg));
  const recent = items.slice(0, 5);

  const kpis = [
    {
      label: t("kpi_weight"),
      value: fmtKg(stats.stockWeight),
      sub: `${stats.byMaterial.length} material categories`,
      icon: Boxes,
      tone: "bg-slate-900 text-white",
      iconTone: "bg-emerald-500 text-slate-900",
      subTone: "text-slate-400",
    },
    {
      label: t("kpi_value"),
      value: money(stats.stockValue, { compact: true }),
      sub: "Unsold, at logged rates",
      icon: IndianRupee,
      tone: "bg-white",
      iconTone: "bg-emerald-100 text-emerald-700",
      subTone: "text-slate-500",
    },
    {
      label: t("kpi_today"),
      value: fmtKg(stats.todayWeight),
      sub: `${stats.todayCount} batches · ${money(stats.todayValue)}`,
      icon: CalendarCheck2,
      tone: "bg-white",
      iconTone: "bg-sky-100 text-sky-700",
      subTone: "text-slate-500",
    },
    {
      label: t("kpi_co2"),
      value: `${Math.round(stats.co2).toLocaleString("en-IN")} kg`,
      sub: `≈ ${Math.round(stats.co2 / 21).toLocaleString("en-IN")} tree-years absorbed`,
      icon: Leaf,
      tone: "bg-emerald-500 text-slate-900",
      iconTone: "bg-slate-900 text-emerald-400",
      subTone: "text-emerald-950/70",
    },
  ];

  return (
    <div className="fade-up space-y-5">
      <PageTitle title={t("dash_title")} subtitle={t("dash_subtitle")} />

      {/* Hero CTA */}
      <section className="grid-bg relative overflow-hidden rounded-3xl bg-slate-900 p-5 text-white md:p-8">
        <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/30">
            <Sparkles className="h-3.5 w-3.5" /> {t("dash_hero_badge")}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold leading-tight md:text-3xl">{t("dash_hero_title")}</h2>
          <p className="mt-2 text-sm text-slate-300">{t("dash_hero_body")}</p>
          <Link
            href="/scan"
            className="mt-5 inline-flex min-h-14 items-center gap-2 rounded-2xl bg-emerald-500 px-6 text-base font-bold text-slate-900 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 active:scale-[0.98]"
          >
            <Camera className="h-5 w-5" /> {t("dash_hero_cta")}
          </Link>
        </div>
      </section>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className={`rounded-2xl border border-slate-200 p-4 shadow-sm ${k.tone}`}>
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${k.iconTone}`}>
              <k.icon className="h-5 w-5" />
            </span>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide opacity-70">{k.label}</p>
            <p className="mt-0.5 text-2xl font-extrabold tracking-tight md:text-[1.7rem]">{k.value}</p>
            <p className={`mt-1 text-xs ${k.subTone}`}>{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Stock by category */}
        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-bold">{t("section_stock_by_material")}</h3>
            <Link href="/inventory" className="flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
              {t("link_inventory")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {stats.byMaterial.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">{t("empty_no_stock")}</p>
          ) : (
            <ul className="space-y-4">
              {stats.byMaterial.map((m) => (
                <li key={m.material}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 font-semibold">
                      <MaterialDot material={m.material} />
                      <MaterialName material={m.material} />
                    </span>
                    <span className="text-slate-500">
                      <b className="text-slate-900">{fmtKg(m.weight)}</b> · {money(m.value)}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.max(3, (m.weight / maxWeight) * 100)}%`,
                        backgroundColor: MATERIAL_INFO[m.material].color,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* 7-day intake */}
        <Card className="lg:col-span-2">
          <h3 className="text-lg font-bold">{t("section_last7days")}</h3>
          <div className="mt-4 flex h-44 items-end justify-between gap-2">
            {stats.days.map((d, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-[10px] font-semibold text-slate-500">{d.kg ? Math.round(d.kg) : ""}</span>
                <div
                  className={`w-full rounded-t-lg ${d.today ? "bg-emerald-500" : "bg-slate-300"}`}
                  style={{ height: `${Math.max(4, (d.kg / maxDay) * 100)}%`, minHeight: 4 }}
                />
                <span className={`text-[11px] ${d.today ? "font-bold text-emerald-700" : "text-slate-500"}`}>{d.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">{t("caption_weight_per_day")}</p>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-bold">{t("section_recent_activity")}</h3>
          <Link href="/buyers" className="flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
            {t("link_find_buyers")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <ul className="divide-y divide-slate-100">
          {recent.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-semibold">
                  <MaterialDot material={i.material} />
                  <span className="truncate">
                    <MaterialName material={i.material} />
                  </span>
                  <span className="text-sm font-normal text-slate-500">· {fmtKg(i.weightKg)}</span>
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  {fmtDate(i.date)} · <GradeBadge grade={i.grade} />
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold">{money(i.weightKg * i.rateInr)}</p>
                <p className={`text-xs font-semibold ${i.status === "Sold" ? "text-slate-400" : "text-emerald-600"}`}>
                  {i.status === "Sold" ? t("inv_status_sold") : t("inv_status_in_stock")}
                </p>
              </div>
            </li>
          ))}
          {recent.length === 0 && <li className="py-6 text-center text-sm text-slate-500">{t("empty_no_activity")}</li>}
        </ul>
      </Card>
    </div>
  );
}
