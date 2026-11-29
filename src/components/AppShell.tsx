"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Handshake,
  LayoutDashboard,
  MessageCircle,
  Package,
  ScanLine,
  Recycle,
  TrendingUp,
  Truck,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useLang } from "@/lib/i18n";

const NAV = [
  { href: "/", key: "nav_dashboard", icon: LayoutDashboard },
  { href: "/scan", key: "nav_scan", icon: ScanLine },
  { href: "/inventory", key: "nav_inventory", icon: Package },
  { href: "/buyers", key: "nav_buyers", icon: Handshake },
  { href: "/route", key: "nav_route", icon: Truck },
  { href: "/trends", key: "nav_trends", icon: TrendingUp },
  { href: "/whatsapp", key: "nav_whatsapp", icon: MessageCircle },
] as const;

function CurrencyToggle() {
  const { currency, setCurrency } = useStore();
  return (
    <div
      role="group"
      aria-label="Currency"
      className="flex rounded-xl bg-slate-100 p-1 text-sm font-semibold ring-1 ring-slate-200"
    >
      {(["INR", "USD"] as const).map((c) => (
        <button
          key={c}
          onClick={() => setCurrency(c)}
          aria-pressed={currency === c}
          className={`min-h-9 rounded-lg px-3 transition ${
            currency === c ? "bg-slate-900 text-white shadow" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          {c === "INR" ? "₹ INR" : "$ USD"}
        </button>
      ))}
    </div>
  );
}

function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language"
      className="flex rounded-xl bg-slate-100 p-1 text-sm font-semibold ring-1 ring-slate-200"
    >
      {(["en", "hi"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`min-h-9 rounded-lg px-3 transition ${
            lang === l ? "bg-slate-900 text-white shadow" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          {l === "en" ? "EN" : "हिं"}
        </button>
      ))}
    </div>
  );
}

function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-900 shadow-lg shadow-emerald-500/30">
        <Recycle className="h-6 w-6" strokeWidth={2.5} />
      </span>
      <span className={`text-xl font-extrabold tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>
        Reclaim<span className="text-emerald-500">OS</span>
      </span>
    </Link>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t } = useLang();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="min-h-dvh md:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-slate-900 p-5 md:flex">
        <Logo dark />
        <p className="mt-2 text-xs leading-snug text-slate-400">{t("app_tagline")}</p>
        <nav className="mt-8 flex flex-col gap-1.5">
          {NAV.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex min-h-12 items-center gap-3 rounded-xl px-4 text-[15px] font-semibold transition ${
                isActive(href)
                  ? "bg-emerald-500 text-slate-900"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="h-5 w-5" />
              {t(key)}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-slate-800 p-4 text-xs text-slate-300">
          <p className="font-semibold text-emerald-400">{t("why_title")}</p>
          <p className="mt-1 leading-relaxed">{t("why_body")}</p>
        </div>
      </aside>

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:px-8">
        <div className="md:hidden">
          <Logo />
        </div>
        <div suppressHydrationWarning className="hidden text-sm font-medium text-slate-500 md:block">
          {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        </div>
        <div className="flex items-center gap-2">
          <LangToggle />
          <CurrencyToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">{children}</main>

      {/* Mobile bottom nav — horizontally scrollable so it still works with 7 tabs */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-900 md:hidden">
        <ul className="flex overflow-x-auto">
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = isActive(href);
            return (
              <li key={href} className="shrink-0 basis-[19%]">
                <Link
                  href={href}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 whitespace-nowrap px-1 text-[10.5px] font-semibold ${
                    active ? "text-emerald-400" : "text-slate-400"
                  }`}
                >
                  <span
                    className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                      active ? "bg-emerald-500/20" : ""
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  {t(key)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
