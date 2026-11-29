"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { USD_RATE } from "./materials";
import { buildSeedInventory } from "./seed";
import type { Currency, InventoryItem } from "./types";

const INV_KEY = "reclaimos.inventory.v1";
const CUR_KEY = "reclaimos.currency.v1";

type ToastKind = "success" | "error" | "info";
interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface StoreValue {
  ready: boolean;
  items: InventoryItem[];
  currency: Currency;
  setCurrency: (c: Currency) => void;
  money: (inr: number, opts?: { compact?: boolean }) => string;
  addItem: (item: Omit<InventoryItem, "id" | "date" | "status"> & { date?: string; status?: InventoryItem["status"] }) => InventoryItem;
  markSold: (ids: string[]) => void;
  deleteItem: (id: string) => void;
  resetDemo: () => void;
  toast: (message: string, kind?: ToastKind) => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function formatMoney(inr: number, currency: Currency, compact = false): string {
  if (currency === "INR") {
    if (compact && Math.abs(inr) >= 100000) {
      return `₹${(inr / 100000).toFixed(2)}L`;
    }
    return `₹${Math.round(inr).toLocaleString("en-IN")}`;
  }
  const usd = inr / USD_RATE;
  if (compact && Math.abs(usd) >= 10000) return `$${(usd / 1000).toFixed(1)}k`;
  return `$${usd.toLocaleString("en-US", {
    minimumFractionDigits: Math.abs(usd) < 100 ? 2 : 0,
    maximumFractionDigits: Math.abs(usd) < 100 ? 2 : 0,
  })}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [currency, setCurrencyState] = useState<Currency>("INR");
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    let loaded: InventoryItem[] | null = null;
    try {
      const raw = localStorage.getItem(INV_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) loaded = parsed;
      }
      const cur = localStorage.getItem(CUR_KEY);
      if (cur === "INR" || cur === "USD") setCurrencyState(cur);
    } catch {
      /* ignore corrupt storage */
    }
    setItems(loaded ?? buildSeedInventory());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(INV_KEY, JSON.stringify(items));
    } catch {
      /* storage full / unavailable */
    }
  }, [items, ready]);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(CUR_KEY, c);
    } catch {
      /* ignore */
    }
  }, []);

  const toast = useCallback((message: string, kind: ToastKind = "success") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, kind, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  const money = useCallback(
    (inr: number, opts?: { compact?: boolean }) => formatMoney(inr, currency, opts?.compact),
    [currency],
  );

  const addItem: StoreValue["addItem"] = useCallback((input) => {
    const item: InventoryItem = {
      ...input,
      id: `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      date: input.date ?? new Date().toISOString(),
      status: input.status ?? "In Stock",
    };
    setItems((prev) => [item, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
    return item;
  }, []);

  const markSold = useCallback((ids: string[]) => {
    const set = new Set(ids);
    const now = new Date().toISOString();
    setItems((prev) =>
      prev.map((i) => (set.has(i.id) ? { ...i, status: "Sold", soldAt: now } : i)),
    );
  }, []);

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const resetDemo = useCallback(() => {
    setItems(buildSeedInventory());
  }, []);

  const value = useMemo<StoreValue>(
    () => ({ ready, items, currency, setCurrency, money, addItem, markSold, deleteItem, resetDemo, toast }),
    [ready, items, currency, setCurrency, money, addItem, markSold, deleteItem, resetDemo, toast],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3 md:bottom-6 md:top-auto md:items-end md:pr-6"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white shadow-2xl"
          >
            {t.kind === "success" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            ) : t.kind === "error" ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            ) : (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
            )}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              aria-label="Dismiss"
              onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used within StoreProvider");
  return v;
}
