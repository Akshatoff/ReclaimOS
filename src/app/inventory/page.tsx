"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, Check, Leaf, Plus, RotateCcw, Search, Trash2, Wallet, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { GRADES, MATERIALS } from "@/lib/types";
import type { Grade, InventoryItem, Material } from "@/lib/types";
import { MATERIAL_INFO, rateFor } from "@/lib/materials";
import { gradeLabel, materialLabel, useLang } from "@/lib/i18n";
import { Card, GradeBadge, MaterialDot, MaterialName, PageTitle, Skeleton, fmtDate, fmtKg } from "@/components/ui";

function AddEntryModal({ onClose }: { onClose: () => void }) {
  const { addItem, toast, money } = useStore();
  const { t, lang } = useLang();
  const [material, setMaterial] = useState<Material>("Aluminum");
  const [grade, setGrade] = useState<Grade>("Grade A - Clean");
  const [weight, setWeight] = useState("");
  const [rate, setRate] = useState(String(rateFor("Aluminum", "Grade A - Clean")));
  const [rateTouched, setRateTouched] = useState(false);
  const [note, setNote] = useState("");

  const w = parseFloat(weight);
  const r = parseFloat(rate);
  const valid = isFinite(w) && w > 0 && isFinite(r) && r > 0;

  function pick(m: Material, g: Grade) {
    setMaterial(m);
    setGrade(g);
    if (!rateTouched) setRate(String(rateFor(m, g)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    addItem({
      material,
      grade,
      weightKg: Math.round(w * 100) / 100,
      rateInr: r,
      co2PerKg: MATERIAL_INFO[material].co2,
      source: "Manual",
      note: note.trim() || undefined,
    });
    toast(`Added ${w} kg ${material} · ${money(w * r)}`);
    onClose();
  }

  const field =
    "mt-1.5 h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-base outline-none focus:border-emerald-500";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 md:items-center md:p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="fade-up max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl md:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{t("modal_add_title")}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-full p-2 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4">
          <label className="block text-sm font-bold text-slate-700">
            {t("modal_material")}
            <select value={material} onChange={(e) => pick(e.target.value as Material, grade)} className={field}>
              {MATERIALS.map((m) => (
                <option key={m} value={m}>
                  {materialLabel(m, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-bold text-slate-700">
            {t("modal_grade")}
            <select value={grade} onChange={(e) => pick(material, e.target.value as Grade)} className={field}>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {gradeLabel(g, lang)}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-bold text-slate-700">
              {t("modal_weight")}
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0.0"
                className={field}
                autoFocus
              />
            </label>
            <label className="block text-sm font-bold text-slate-700">
              {t("modal_rate")}
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                value={rate}
                onChange={(e) => {
                  setRate(e.target.value);
                  setRateTouched(true);
                }}
                className={field}
              />
            </label>
          </div>
          <label className="block text-sm font-bold text-slate-700">
            {t("modal_note")}
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. From Sharma Traders" className={field} />
          </label>
          <div className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-white">
            <span className="text-sm text-slate-300">{t("modal_total_value")}</span>
            <span className="text-xl font-extrabold">{valid ? money(w * r) : "—"}</span>
          </div>
          <button
            type="submit"
            disabled={!valid}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 font-bold text-slate-900 disabled:opacity-40"
          >
            <Plus className="h-5 w-5" /> {t("modal_add_button")}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function InventoryPage() {
  const { ready, items, money, markSold, deleteItem, toast, resetDemo } = useStore();
  const { t, lang } = useLang();
  const [q, setQ] = useState("");
  const [material, setMaterial] = useState<"All" | Material>("All");
  const [status, setStatus] = useState<"All" | "In Stock" | "Sold">("All");
  const [grade, setGrade] = useState<"All" | Grade>("All");
  const [showAdd, setShowAdd] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter(
      (i) =>
        (material === "All" || i.material === material) &&
        (status === "All" || i.status === status) &&
        (grade === "All" || i.grade === grade) &&
        (!s ||
          i.material.toLowerCase().includes(s) ||
          i.grade.toLowerCase().includes(s) ||
          (i.note ?? "").toLowerCase().includes(s) ||
          i.source.toLowerCase().includes(s)),
    );
  }, [items, q, material, status, grade]);

  const totals = useMemo(() => {
    const value = items.reduce((s, i) => s + i.weightKg * i.rateInr, 0);
    const sold = items.filter((i) => i.status === "Sold").reduce((s, i) => s + i.weightKg * i.rateInr, 0);
    const weight = items.reduce((s, i) => s + i.weightKg, 0);
    const co2 = items.reduce((s, i) => s + i.weightKg * i.co2PerKg, 0);
    return { value, sold, weight, co2 };
  }, [items]);

  function sell(i: InventoryItem) {
    markSold([i.id]);
    toast(`${fmtKg(i.weightKg)} ${i.material} marked as sold · ${money(i.weightKg * i.rateInr)}`);
  }

  function remove(i: InventoryItem) {
    deleteItem(i.id);
    setConfirmId(null);
    toast(`Deleted ${i.material} entry`, "info");
  }

  if (!ready) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const selectCls =
    "h-12 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-emerald-500";

  const Actions = ({ i }: { i: InventoryItem }) =>
    confirmId === i.id ? (
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => remove(i)}
          className="min-h-10 rounded-lg bg-rose-600 px-3 text-xs font-bold text-white"
        >
          {t("inv_confirm_delete")}
        </button>
        <button onClick={() => setConfirmId(null)} className="min-h-10 rounded-lg bg-slate-100 px-3 text-xs font-bold">
          {t("inv_cancel")}
        </button>
      </div>
    ) : (
      <div className="flex items-center gap-1.5">
        {i.status === "In Stock" && (
          <button
            onClick={() => sell(i)}
            className="flex min-h-10 items-center gap-1 rounded-lg bg-emerald-500 px-3 text-xs font-bold text-slate-900 hover:bg-emerald-400"
          >
            <Check className="h-4 w-4" /> {t("inv_mark_sold")}
          </button>
        )}
        <button
          aria-label={`Delete ${i.material} entry`}
          onClick={() => setConfirmId(i.id)}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-rose-100 hover:text-rose-700"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    );

  const StatusPill = ({ s }: { s: InventoryItem["status"] }) => (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
        s === "In Stock" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
      }`}
    >
      {s === "Sold" ? t("inv_status_sold") : t("inv_status_in_stock")}
    </span>
  );

  return (
    <div className="fade-up">
      <PageTitle
        title={t("inv_title")}
        subtitle={t("inv_subtitle")}
        action={
          <button
            onClick={() => setShowAdd(true)}
            className="flex min-h-12 items-center gap-2 rounded-xl bg-emerald-500 px-5 font-bold text-slate-900 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
          >
            <Plus className="h-5 w-5" /> {t("inv_add_entry")}
          </button>
        }
      />

      {/* Summary bar */}
      <div className="mb-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-900 p-4 text-white md:grid-cols-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <Wallet className="h-3.5 w-3.5" /> {t("inv_total_recovered")}
          </p>
          <p className="text-xl font-extrabold md:text-2xl">{money(totals.value)}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <BadgeCheck className="h-3.5 w-3.5" /> {t("inv_sold_so_far")}
          </p>
          <p className="text-xl font-extrabold md:text-2xl">{money(totals.sold)}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <Leaf className="h-3.5 w-3.5" /> {t("inv_waste_diverted")}
          </p>
          <p className="text-xl font-extrabold text-emerald-400 md:text-2xl">{fmtKg(totals.weight)}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <Leaf className="h-3.5 w-3.5" /> {t("inv_co2_offset")}
          </p>
          <p className="text-xl font-extrabold text-emerald-400 md:text-2xl">{Math.round(totals.co2).toLocaleString("en-IN")} kg</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("inv_search_placeholder")}
            className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-3 text-base outline-none focus:border-emerald-500"
          />
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <select aria-label="Filter by material" value={material} onChange={(e) => setMaterial(e.target.value as "All" | Material)} className={selectCls}>
            <option value="All">{t("inv_filter_all_materials")}</option>
            {MATERIALS.map((m) => (
              <option key={m} value={m}>
                {materialLabel(m, lang)}
              </option>
            ))}
          </select>
          <select aria-label="Filter by grade" value={grade} onChange={(e) => setGrade(e.target.value as "All" | Grade)} className={selectCls}>
            <option value="All">{t("inv_filter_all_grades")}</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {gradeLabel(g, lang)}
              </option>
            ))}
          </select>
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as "All" | "In Stock" | "Sold")} className={selectCls}>
            <option value="All">{t("inv_filter_all_statuses")}</option>
            <option value="In Stock">{t("inv_status_in_stock")}</option>
            <option value="Sold">{t("inv_status_sold")}</option>
          </select>
        </div>
      </div>

      <p className="mb-2 text-xs font-semibold text-slate-500">
        Showing {filtered.length} of {items.length} batches
      </p>

      {filtered.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="font-bold">{t("inv_no_match_title")}</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing the search or add a new entry.</p>
          <button
            onClick={() => {
              setQ("");
              setMaterial("All");
              setGrade("All");
              setStatus("All");
            }}
            className="mt-4 min-h-11 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white"
          >
            {t("inv_clear_filters")}
          </button>
        </Card>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">{t("inv_col_date")}</th>
                  <th className="px-4 py-3">{t("inv_col_material")}</th>
                  <th className="px-4 py-3">{t("inv_col_grade")}</th>
                  <th className="px-4 py-3 text-right">{t("inv_col_weight")}</th>
                  <th className="px-4 py-3 text-right">{t("inv_col_rate")}</th>
                  <th className="px-4 py-3 text-right">{t("inv_col_total")}</th>
                  <th className="px-4 py-3">{t("inv_col_status")}</th>
                  <th className="px-4 py-3 text-right">{t("inv_col_actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((i) => (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{fmtDate(i.date)}</td>
                    <td className="px-4 py-3 font-semibold">
                      <span className="flex items-center gap-2">
                        <MaterialDot material={i.material} /> <MaterialName material={i.material} />
                      </span>
                      <span className="ml-5 text-xs font-normal text-slate-400">
                        {i.source}
                        {i.note ? ` · ${i.note}` : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <GradeBadge grade={i.grade} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{fmtKg(i.weightKg)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600">{money(i.rateInr)}/kg</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-bold">{money(i.weightKg * i.rateInr)}</td>
                    <td className="px-4 py-3">
                      <StatusPill s={i.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <Actions i={i} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {filtered.map((i) => (
              <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-base font-bold">
                      <MaterialDot material={i.material} /> <MaterialName material={i.material} />
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {fmtDate(i.date)} · {i.source}
                      {i.note ? ` · ${i.note}` : ""}
                    </p>
                  </div>
                  <StatusPill s={i.status} />
                </div>
                <div className="mt-2">
                  <GradeBadge grade={i.grade} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-[11px] text-slate-500">Weight</p>
                    <p className="text-sm font-bold">{fmtKg(i.weightKg)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Rate</p>
                    <p className="text-sm font-bold">{money(i.rateInr)}/kg</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Total</p>
                    <p className="text-sm font-extrabold text-emerald-700">{money(i.weightKg * i.rateInr)}</p>
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <Actions i={i} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-6 flex justify-center">
        <button
          onClick={() => {
            resetDemo();
            toast("Demo data restored", "info");
          }}
          className="flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800"
        >
          <RotateCcw className="h-4 w-4" /> {t("inv_reset_demo")}
        </button>
      </div>

      {showAdd && <AddEntryModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}
