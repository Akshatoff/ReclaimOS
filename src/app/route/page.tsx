"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Milestone,
  Navigation,
  Recycle,
  RotateCcw,
  Trophy,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { BUYERS } from "@/lib/seed";
import { MATERIALS } from "@/lib/types";
import type { Buyer, Material } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { Card, PageTitle, Skeleton } from "@/components/ui";

const YARD = { x: 0, y: 0 };
/** Assumed average city pickup speed, for a rough ETA — not a routing-grade estimate. */
const AVG_SPEED_KMH = 24;

interface RouteStop {
  buyer: Buyer;
  legKm: number;
  cumulativeKm: number;
}

/** Greedy nearest-neighbour tour starting and ending at the yard. Good enough
 * for a handful of daily pickups — not a true TSP solver, but it reliably beats
 * visiting buyers in an arbitrary order. */
function planRoute(selected: Buyer[]): { stops: RouteStop[]; returnLegKm: number; totalKm: number } {
  const remaining = [...selected];
  const stops: RouteStop[] = [];
  let cur = YARD;
  let cumulative = 0;
  while (remaining.length) {
    let bestIdx = 0;
    let bestDist = Infinity;
    remaining.forEach((b, i) => {
      const d = Math.hypot(b.x - cur.x, b.y - cur.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    const [next] = remaining.splice(bestIdx, 1);
    const legKm = Math.round(bestDist * 10) / 10;
    cumulative += legKm;
    stops.push({ buyer: next, legKm, cumulativeKm: Math.round(cumulative * 10) / 10 });
    cur = { x: next.x, y: next.y };
  }
  const returnLegKm = Math.round(Math.hypot(cur.x - YARD.x, cur.y - YARD.y) * 10) / 10;
  return { stops, returnLegKm, totalKm: Math.round((cumulative + returnLegKm) * 10) / 10 };
}

function buildRouteText(stops: RouteStop[], returnLegKm: number, totalKm: number, date: string): string {
  return [
    `🚚 *RECLAIMOS PICKUP ROUTE*`,
    `${date} · ${stops.length} stop${stops.length === 1 ? "" : "s"} · ${totalKm} km round trip`,
    ``,
    ...stops.map(
      (s, i) =>
        `${i + 1}. *${s.buyer.name}* — ${s.buyer.area}\n   +${s.legKm} km (${s.cumulativeKm} km so far) · ${s.buyer.phone}`,
    ),
    ``,
    `↩️ Return to yard: +${returnLegKm} km`,
    `Total distance: *${totalKm} km* · Est. drive time ≈ ${Math.max(1, Math.round((totalKm / AVG_SPEED_KMH) * 60))} min`,
    ``,
    `— Sent via ReclaimOS Route Planner`,
  ].join("\n");
}

export default function RoutePage() {
  const { ready, items } = useStore();
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);

  const stockByMaterial = useMemo(() => {
    const map: Partial<Record<Material, number>> = {};
    for (const m of MATERIALS) {
      map[m] = items
        .filter((i) => i.status === "In Stock" && i.material === m)
        .reduce((s, i) => s + i.weightKg, 0);
    }
    return map;
  }, [items]);

  const readyIds = useMemo(() => {
    const set = new Set<string>();
    for (const b of BUYERS) {
      const ready = (Object.keys(b.prices) as Material[]).some((m) => (stockByMaterial[m] ?? 0) >= b.minLotKg);
      if (ready) set.add(b.id);
    }
    return set;
  }, [stockByMaterial]);

  // Default the checklist to exactly the buyers whose minimum lot is already met.
  const active = selectedIds ?? readyIds;

  function toggle(id: string) {
    const next = new Set(active);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
    setCopied(false);
  }

  function resetToReady() {
    setSelectedIds(new Set(readyIds));
    setCopied(false);
  }

  const selectedBuyers = useMemo(() => BUYERS.filter((b) => active.has(b.id)), [active]);
  const { stops, returnLegKm, totalKm } = useMemo(() => planRoute(selectedBuyers), [selectedBuyers]);
  const etaMin = Math.max(1, Math.round((totalKm / AVG_SPEED_KMH) * 60));

  const maxAbs = Math.max(6, ...BUYERS.map((b) => Math.max(Math.abs(b.x), Math.abs(b.y))));
  const SIZE = 320;
  const PAD = 34;
  const scale = (SIZE / 2 - PAD) / maxAbs;
  const toSvg = (x: number, y: number) => ({ sx: SIZE / 2 + x * scale, sy: SIZE / 2 - y * scale });

  const routePoints = [YARD, ...stops.map((s) => ({ x: s.buyer.x, y: s.buyer.y })), YARD];

  async function copyRoute() {
    const text = buildRouteText(
      stops,
      returnLegKm,
      totalKm,
      new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    );
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  if (!ready) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="fade-up space-y-6">
      <PageTitle title={t("route_title")} subtitle={t("route_subtitle")} />

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Buyer checklist */}
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-bold">{t("route_who_visiting")}</h3>
            <button
              onClick={resetToReady}
              className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {t("route_reset_ready")}
            </button>
          </div>
          <ul className="space-y-2">
            {[...BUYERS]
              .sort((a, b) => Number(readyIds.has(b.id)) - Number(readyIds.has(a.id)) || a.distanceKm - b.distanceKm)
              .map((b) => {
                const checked = active.has(b.id);
                const isReady = readyIds.has(b.id);
                return (
                  <li key={b.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        checked ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(b.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-emerald-500"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-bold">{b.name}</span>
                          {isReady && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-slate-900">
                              <Trophy className="h-2.5 w-2.5" /> {t("route_ready_badge")}
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {b.area} · {b.distanceKm} km · min {b.minLotKg} kg
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
          </ul>
        </Card>

        {/* Map + route */}
        <div className="space-y-4 lg:col-span-3">
          <Card>
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <div className="grid-bg shrink-0 overflow-hidden rounded-2xl bg-slate-900 ring-1 ring-slate-800">
                <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="Pickup route map">
                  {/* route path */}
                  <polyline
                    points={routePoints
                      .map(({ x, y }) => {
                        const { sx, sy } = toSvg(x, y);
                        return `${sx},${sy}`;
                      })
                      .join(" ")}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth={2}
                    strokeDasharray="6 5"
                    strokeLinecap="round"
                  />
                  {/* all buyers, muted */}
                  {BUYERS.filter((b) => !active.has(b.id)).map((b) => {
                    const { sx, sy } = toSvg(b.x, b.y);
                    return <circle key={b.id} cx={sx} cy={sy} r={4} fill="#475569" />;
                  })}
                  {/* yard */}
                  {(() => {
                    const { sx, sy } = toSvg(0, 0);
                    return (
                      <g>
                        <circle cx={sx} cy={sy} r={11} fill="#10b981" />
                        <circle cx={sx} cy={sy} r={11} fill="none" stroke="#6ee7b7" strokeWidth={2} />
                      </g>
                    );
                  })()}
                  {/* selected stops, numbered in route order */}
                  {stops.map((s, i) => {
                    const { sx, sy } = toSvg(s.buyer.x, s.buyer.y);
                    return (
                      <g key={s.buyer.id}>
                        <circle cx={sx} cy={sy} r={10} fill="#0f172a" stroke="#34d399" strokeWidth={2} />
                        <text x={sx} y={sy + 3.5} textAnchor="middle" fontSize={10} fontWeight={800} fill="#34d399">
                          {i + 1}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="flex flex-1 flex-col gap-3 self-stretch">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                  <Recycle className="h-4 w-4 text-emerald-600" /> {t("route_yard")}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-900 p-3 text-white">
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Milestone className="h-3.5 w-3.5" /> {t("route_roundtrip")}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">{totalKm} km</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
                    <p className="flex items-center gap-1.5 text-xs text-emerald-800">
                      <Clock className="h-3.5 w-3.5" /> {t("route_eta")}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-700">{etaMin} min</p>
                  </div>
                </div>
                <button
                  disabled={stops.length === 0}
                  onClick={copyRoute}
                  className="mt-auto flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <ClipboardCopy className="h-4 w-4" />}
                  {copied ? t("route_copied") : t("route_copy")}
                </button>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="mb-3 flex items-center gap-2 text-lg font-bold">
              <Navigation className="h-5 w-5 text-emerald-600" /> {t("route_stop_order")}
            </h3>
            {stops.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">{t("route_select_prompt")}</p>
            ) : (
              <ol className="space-y-2.5">
                {stops.map((s, i) => (
                  <li
                    key={s.buyer.id}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-extrabold text-emerald-400">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{s.buyer.name}</p>
                      <p className="text-xs text-slate-500">{s.buyer.area}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-extrabold">+{s.legKm} km</p>
                      <p className="text-xs text-slate-500">{s.cumulativeKm} km so far</p>
                    </div>
                  </li>
                ))}
                <li className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-slate-500">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{t("route_return_yard")}</p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold">+{returnLegKm} km</p>
                </li>
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
