"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  ClipboardCopy,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  Star,
  Trophy,
  TrendingUp,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { BUYERS } from "@/lib/seed";
import { GRADES, MATERIALS } from "@/lib/types";
import type { Buyer, Grade, InventoryItem, Material } from "@/lib/types";
import { GRADE_FACTOR, MATERIAL_INFO, USD_RATE } from "@/lib/materials";
import { materialLabel, useLang } from "@/lib/i18n";
import { Card, GradeBadge, MaterialDot, MaterialName, PageTitle, Skeleton, fmtKg } from "@/components/ui";

interface Offer {
  buyer: Buyer;
  pricePerKg: number;
  total: number;
  meetsMin: boolean;
  shortfall: number;
  isBest: boolean;
}

interface Lot {
  material: Material;
  items: InventoryItem[];
  weight: number;
  loggedValue: number;
  quality: number;
  grade: Grade;
  co2: number;
  offers: Offer[];
  best: Offer | null;
}

function buildLots(items: InventoryItem[]): Lot[] {
  const lots: Lot[] = [];
  for (const material of MATERIALS) {
    const rows = items.filter((i) => i.status === "In Stock" && i.material === material);
    if (!rows.length) continue;
    const weight = rows.reduce((s, i) => s + i.weightKg, 0);
    const loggedValue = rows.reduce((s, i) => s + i.weightKg * i.rateInr, 0);
    const quality = rows.reduce((s, i) => s + i.weightKg * GRADE_FACTOR[i.grade], 0) / weight;
    const byGrade = GRADES.map((g) => ({ g, w: rows.filter((i) => i.grade === g).reduce((s, i) => s + i.weightKg, 0) }));
    const grade = byGrade.sort((a, b) => b.w - a.w)[0].g;
    const co2 = rows.reduce((s, i) => s + i.weightKg * i.co2PerKg, 0);

    const offers: Offer[] = BUYERS.filter((b) => b.prices[material] !== undefined).map((buyer) => {
      const pricePerKg = Math.round((buyer.prices[material] as number) * quality * 10) / 10;
      return {
        buyer,
        pricePerKg,
        total: pricePerKg * weight,
        meetsMin: weight >= buyer.minLotKg,
        shortfall: Math.max(0, buyer.minLotKg - weight),
        isBest: false,
      };
    });
    const eligible = offers.filter((o) => o.meetsMin).sort((a, b) => b.total - a.total || a.buyer.distanceKm - b.buyer.distanceKm);
    const best = eligible[0] ?? null;
    if (best) best.isBest = true;
    offers.sort((a, b) => Number(b.meetsMin) - Number(a.meetsMin) || b.total - a.total);
    lots.push({ material, items: rows, weight, loggedValue, quality, grade, co2, offers, best });
  }
  return lots;
}

function buildQuote(lot: Lot, offer: Offer, ref: string, date: string): string {
  const usd = (offer.total / USD_RATE).toFixed(2);
  return [
    `♻️ *RECLAIMOS DEAL QUOTE*`,
    `Ref: ${ref} | ${date}`,
    ``,
    `To: *${offer.buyer.name}*`,
    `${offer.buyer.area} (${offer.buyer.distanceKm} km)`,
    ``,
    `📦 Material: *${lot.material}*`,
    `⭐ Grade: ${lot.grade}${lot.items.some((i) => i.grade !== lot.grade) ? " (blended lot)" : ""}`,
    `⚖️ Lot weight: *${lot.weight.toLocaleString("en-IN", { maximumFractionDigits: 1 })} kg* (${lot.items.length} batch${lot.items.length > 1 ? "es" : ""})`,
    `💰 Asking rate: ₹${offer.pricePerKg}/kg`,
    ``,
    `✅ *TOTAL ASKING PRICE: ₹${Math.round(offer.total).toLocaleString("en-IN")}* (≈ $${usd})`,
    ``,
    `🌍 CO₂ offset on sale: ${Math.round(lot.co2)} kg`,
    `Pickup within 24 hrs · Weighbridge check on delivery · Payment on receipt`,
    ``,
    `Please confirm to proceed. — Sent via ReclaimOS`,
  ].join("\n");
}

function QuoteModal({
  lot,
  offer,
  onClose,
  onSold,
}: {
  lot: Lot;
  offer: Offer;
  onClose: () => void;
  onSold: () => void;
}) {
  const { toast } = useStore();
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const [meta] = useState(() => {
    const now = new Date();
    return {
      ref: `RQ-${now.getFullYear().toString().slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.floor(Math.random() * 9000 + 1000)}`,
      date: now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    };
  });
  const text = buildQuote(lot, offer, meta.ref, meta.date);
  const phone = offer.buyer.phone.replace(/\D/g, "");

  async function copy() {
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
    toast("Quote copied — paste it into WhatsApp");
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 md:items-center md:p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="fade-up flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl md:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold">Deal quote</h2>
            <p className="text-xs text-slate-500">WhatsApp-ready · {meta.ref}</p>
          </div>
          <button aria-label="Close" onClick={onClose} className="rounded-full p-2 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto bg-[#e7efe9] p-4">
          <div className="rounded-2xl rounded-tr-sm bg-[#d9fdd3] p-4 text-[13.5px] leading-relaxed text-slate-900 shadow-sm">
            <pre className="whitespace-pre-wrap font-sans">{text}</pre>
          </div>
        </div>
        <div className="space-y-2 border-t border-slate-100 p-4">
          <button
            onClick={copy}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 font-bold text-white active:scale-[0.99]"
          >
            {copied ? <Check className="h-5 w-5 text-emerald-400" /> : <ClipboardCopy className="h-5 w-5" />}
            {copied ? t("route_copied") : "Copy quote"}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-bold text-slate-900"
            >
              <MessageCircle className="h-4 w-4" /> Open WhatsApp
            </a>
            <button
              onClick={onSold}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-bold text-slate-800"
            >
              <PackageCheck className="h-4 w-4" /> Mark lot sold
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BuyersPage() {
  const { ready, items, money, markSold, toast } = useStore();
  const { t, lang } = useLang();
  const [quote, setQuote] = useState<{ lot: Lot; offer: Offer } | null>(null);
  const [dirFilter, setDirFilter] = useState<"All" | Material>("All");

  const lots = useMemo(() => buildLots(items), [items]);

  const topMatch = useMemo(() => {
    let top: { lot: Lot; offer: Offer; uplift: number } | null = null;
    for (const lot of lots) {
      if (!lot.best) continue;
      const uplift = lot.best.total - lot.loggedValue;
      if (!top || lot.best.total > top.offer.total) top = { lot, offer: lot.best, uplift };
    }
    return top;
  }, [lots]);

  const directory = useMemo(
    () =>
      BUYERS.filter((b) => dirFilter === "All" || b.prices[dirFilter] !== undefined).sort(
        (a, b) => a.distanceKm - b.distanceKm,
      ),
    [dirFilter],
  );

  if (!ready) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const readyLots = lots.filter((l) => l.best).length;

  function sellLot() {
    if (!quote) return;
    markSold(quote.lot.items.map((i) => i.id));
    toast(`${fmtKg(quote.lot.weight)} ${quote.lot.material} sold to ${quote.offer.buyer.name} · ${money(quote.offer.total)}`);
    setQuote(null);
  }

  return (
    <div className="fade-up space-y-6">
      <PageTitle title={t("buyers_title")} subtitle={t("buyers_subtitle")} />

      {/* Best match banner */}
      {topMatch ? (
        <section className="grid-bg relative overflow-hidden rounded-3xl bg-slate-900 p-5 text-white md:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-xs font-extrabold text-slate-900">
            <Trophy className="h-3.5 w-3.5" /> {t("buyers_best_match_badge")}
          </span>
          <h2 className="mt-3 text-xl font-extrabold md:text-2xl">
            Sell {fmtKg(topMatch.lot.weight)} {materialLabel(topMatch.lot.material, lang)} to {topMatch.offer.buyer.name}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            {money(topMatch.offer.pricePerKg)}/kg · {topMatch.offer.buyer.distanceKm} km away · {topMatch.offer.buyer.area}
          </p>
          <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
            <div>
              <p className="text-xs text-slate-400">Total asking price</p>
              <p className="text-3xl font-extrabold text-emerald-400">{money(topMatch.offer.total)}</p>
            </div>
            <p
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-bold ${
                topMatch.uplift >= 0 ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              {topMatch.uplift >= 0 ? "+" : "−"}
              {money(Math.abs(topMatch.uplift))} vs. logged value
            </p>
            <button
              onClick={() => setQuote({ lot: topMatch.lot, offer: topMatch.offer })}
              className="ml-auto flex min-h-12 items-center gap-2 rounded-xl bg-emerald-500 px-5 font-bold text-slate-900 hover:bg-emerald-400"
            >
              <MessageCircle className="h-5 w-5" /> {t("buyers_generate_quote")}
            </button>
          </div>
        </section>
      ) : (
        <Card className="py-10 text-center">
          <p className="font-bold">No lot meets a buyer&apos;s minimum yet</p>
          <p className="mt-1 text-sm text-slate-500">Log more stock from the scanner or inventory page to unlock matches.</p>
        </Card>
      )}

      {/* Lots */}
      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-extrabold">{t("buyers_ready_lots")}</h2>
          <span className="text-sm text-slate-500">
            {readyLots} of {lots.length} lots ready
          </span>
        </div>
        {lots.length === 0 ? (
          <Card className="py-10 text-center text-sm text-slate-500">
            No in-stock inventory to bundle. Everything has been sold! 🎉
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {lots.map((lot) => (
              <Card key={lot.material} className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-extrabold">
                      <MaterialDot material={lot.material} /> <MaterialName material={lot.material} />
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <GradeBadge grade={lot.grade} />
                      <span className="text-xs text-slate-500">{lot.items.length} batches</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold">{fmtKg(lot.weight)}</p>
                    <p className="text-xs text-slate-500">Logged: {money(lot.loggedValue)}</p>
                  </div>
                </div>

                <ul className="mt-4 space-y-2">
                  {lot.offers.map((o) => (
                    <li
                      key={o.buyer.id}
                      className={`rounded-xl p-3 ring-1 ${
                        o.isBest
                          ? "bg-emerald-50 ring-emerald-300"
                          : o.meetsMin
                            ? "bg-white ring-slate-200"
                            : "bg-slate-50 ring-slate-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
                            <span className="truncate">{o.buyer.name}</span>
                            {o.isBest && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-slate-900">
                                <Trophy className="h-3 w-3" /> {t("buyers_best_price")}
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {o.buyer.distanceKm} km · {money(o.pricePerKg)}/kg · min {o.buyer.minLotKg} kg
                          </p>
                        </div>
                        <p className={`whitespace-nowrap text-right font-extrabold ${o.meetsMin ? "" : "text-slate-400"}`}>
                          {money(o.total)}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        {o.meetsMin ? (
                          <span className="text-xs font-semibold text-emerald-700">✓ {t("buyers_meets_min")}</span>
                        ) : (
                          <span className="text-xs font-semibold text-amber-700">
                            Needs {fmtKg(Math.ceil(o.shortfall * 10) / 10)} more
                          </span>
                        )}
                        {o.meetsMin && !o.isBest && (
                          <button
                            onClick={() => setQuote({ lot, offer: o })}
                            className="min-h-9 rounded-lg bg-slate-100 px-3 text-xs font-bold text-slate-800 hover:bg-slate-200"
                          >
                            {t("buyers_quote_this_buyer")}
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 pt-1">
                  {lot.best ? (
                    <button
                      onClick={() => setQuote({ lot, offer: lot.best as Offer })}
                      className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 font-bold text-slate-900 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 active:scale-[0.99]"
                    >
                      <MessageCircle className="h-5 w-5" /> {t("buyers_generate_quote")}
                    </button>
                  ) : (
                    <div className="rounded-xl bg-amber-50 p-3 text-center text-sm font-semibold text-amber-900 ring-1 ring-amber-200">
                      Keep collecting — no buyer&apos;s minimum lot is met yet.
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Directory */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold">{t("buyers_directory_title")}</h2>
          <select
            aria-label="Filter buyers by material"
            value={dirFilter}
            onChange={(e) => setDirFilter(e.target.value as "All" | Material)}
            className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-emerald-500"
          >
            <option value="All">{t("inv_filter_all_materials")}</option>
            {MATERIALS.map((m) => (
              <option key={m} value={m}>
                {materialLabel(m, lang)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {directory.map((b) => (
            <Card key={b.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-1.5 font-bold">
                    <span className="truncate">{b.name}</span>
                    {b.verified && <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-500" aria-label="Verified" />}
                  </h3>
                  <p className="text-xs text-slate-500">{b.type}</p>
                </div>
                <span className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {b.rating}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5" /> {b.area} · {b.distanceKm} km away
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(Object.keys(b.prices) as Material[]).map((m) => (
                  <span
                    key={m}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold"
                    style={{ boxShadow: `inset 3px 0 0 ${MATERIAL_INFO[m].color}` }}
                  >
                    {materialLabel(m, lang)} · {money(b.prices[m] as number)}/kg
                  </span>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="text-slate-600">
                  {t("buyers_min_lot")}: <b className="text-slate-900">{b.minLotKg} kg</b>
                </span>
                <a
                  href={`tel:${b.phone.replace(/\s/g, "")}`}
                  className="flex min-h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white"
                >
                  <Phone className="h-3.5 w-3.5" /> {t("buyers_call")}
                </a>
              </div>
            </Card>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Listed prices are for Grade A material; offers on your lots are adjusted for your blended grade.
        </p>
      </div>

      {quote && <QuoteModal lot={quote.lot} offer={quote.offer} onClose={() => setQuote(null)} onSold={sellLot} />}
    </div>
  );
}
