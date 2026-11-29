import type { ReactNode } from "react";
import { MATERIAL_INFO } from "@/lib/materials";
import { gradeLabel, materialLabel, useLang } from "@/lib/i18n";
import type { Grade, Material } from "@/lib/types";

export function GradeBadge({ grade }: { grade: Grade }) {
  const { lang } = useLang();
  const styles: Record<Grade, string> = {
    "Grade A - Clean": "bg-emerald-100 text-emerald-800 ring-emerald-200",
    "Grade B - Mixed": "bg-amber-100 text-amber-800 ring-amber-200",
    "Grade C - Contaminated": "bg-rose-100 text-rose-800 ring-rose-200",
  };
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${styles[grade]}`}>
      {gradeLabel(grade, lang)}
    </span>
  );
}

export function MaterialDot({ material }: { material: Material }) {
  return (
    <span
      className="inline-block h-3 w-3 shrink-0 rounded-full"
      style={{ backgroundColor: MATERIAL_INFO[material].color }}
    />
  );
}

/** Translated material name — use in place of raw `{material}` text anywhere
 * it's shown to the dealer (the underlying Material string stays the data key). */
export function MaterialName({ material }: { material: Material }) {
  const { lang } = useLang();
  return <>{materialLabel(material, lang)}</>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5 ${className}`}>
      {children}
    </section>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-slate-200 ${className}`} />;
}

export function fmtKg(n: number): string {
  return `${n.toLocaleString("en-IN", { maximumFractionDigits: 1 })} kg`;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function isToday(iso: string): boolean {
  return new Date(iso).toDateString() === new Date().toDateString();
}
