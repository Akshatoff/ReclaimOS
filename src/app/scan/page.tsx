"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FlaskConical,
  Leaf,
  Lightbulb,
  Loader2,
  RotateCcw,
  ScanLine,
  Sparkles,
  Upload,
  Wallet,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { SAMPLES } from "@/lib/materials";
import { MATERIALS } from "@/lib/types";
import type { Material, ScanResult } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { Card, GradeBadge, MaterialDot, MaterialName, PageTitle } from "@/components/ui";

type Phase = "idle" | "scanning" | "done" | "error";

interface LiveGuess {
  material: Material;
  confidence: number;
  box: { x: number; y: number; w: number; h: number };
}

// Kept as free functions (outside the component) so the randomness they use
// is never lexically inside render — they're only ever invoked from a timer
// callback kicked off by a user action (see startLiveOverlay below).
function randomStartConfidence(): number {
  return 28 + Math.random() * 10;
}

const STAGE_COUNT = 4;

function nextLiveGuess(prevConfidence: number): LiveGuess {
  const confidence = Math.min(97, prevConfidence + 6 + Math.random() * 10);
  const material = MATERIALS[Math.floor(Math.random() * MATERIALS.length)];
  const w = 34 + Math.random() * 24;
  const h = 26 + Math.random() * 22;
  const x = 6 + Math.random() * (92 - w - 6);
  const y = 6 + Math.random() * (86 - h - 6);
  return { material, confidence: Math.round(confidence), box: { x, y, w, h } };
}

/** Downscale to keep uploads fast on mobile data. */
function toResizedDataUrl(blob: Blob, max = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        return reject(new Error("Canvas unsupported"));
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    img.src = url;
  });
}

export default function ScanPage() {
  const { addItem, toast, money } = useStore();
  const { t } = useLang();
  const stageTexts = [t("scan_stage_1"), t("scan_stage_2"), t("scan_stage_3"), t("scan_stage_4")];
  const [phase, setPhase] = useState<Phase>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [weight, setWeight] = useState("10");
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const [live, setLive] = useState<LiveGuess | null>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const tickRef = useRef(0);
  const confRef = useRef(30);
  const liveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Drives the "live" bounding box + cycling material guess overlay shown
  // during phase === "scanning". Pure visual flourish layered on top of the
  // real /api/analyze-scrap call below — it never affects the actual result.
  // Started/stopped explicitly from analyze()/reset() (see below) rather than
  // from an effect, so cleanup only ever runs on unmount.
  useEffect(() => {
    return () => {
      if (liveIntervalRef.current) clearInterval(liveIntervalRef.current);
    };
  }, []);

  function startLiveOverlay() {
    tickRef.current = 0;
    confRef.current = randomStartConfidence();
    setStageIdx(0);
    setLive(null);
    if (liveIntervalRef.current) clearInterval(liveIntervalRef.current);
    liveIntervalRef.current = setInterval(() => {
      tickRef.current += 1;
      const guess = nextLiveGuess(confRef.current);
      confRef.current = guess.confidence;
      setLive(guess);
      setStageIdx((tickRef.current - 1) % STAGE_COUNT);
    }, 420);
  }

  function stopLiveOverlay() {
    if (liveIntervalRef.current) {
      clearInterval(liveIntervalRef.current);
      liveIntervalRef.current = null;
    }
    setLive(null);
  }

  function reset() {
    runId.current++;
    stopLiveOverlay();
    setPhase("idle");
    setPreview(null);
    setResult(null);
    setError("");
    setAdded(false);
    setWeight("10");
  }

  async function analyze(blob: Blob, sampleId?: string, defaultWeight = 10) {
    const id = ++runId.current;
    setResult(null);
    setError("");
    setAdded(false);
    setWeight(String(defaultWeight));
    setPhase("scanning");
    startLiveOverlay();
    try {
      const dataUrl = await toResizedDataUrl(blob);
      if (id !== runId.current) return;
      setPreview(dataUrl);
      const [, base64] = dataUrl.split(",");
      const [res] = await Promise.all([
        fetch("/api/analyze-scrap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64, mimeType: "image/jpeg", sampleId }),
        }),
        new Promise((r) => setTimeout(r, 1800)), // let the scan animation breathe
      ]);
      if (id !== runId.current) return;
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Analysis failed");
      const data: ScanResult = await res.json();
      stopLiveOverlay();
      setResult(data);
      setPhase("done");
    } catch (e) {
      if (id !== runId.current) return;
      stopLiveOverlay();
      setError(e instanceof Error ? e.message : "Something went wrong");
      setPhase("error");
    }
  }

  function onFile(file?: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Please choose an image file.", "error");
      return;
    }
    analyze(file);
  }

  async function onSample(id: string) {
    const s = SAMPLES.find((x) => x.id === id);
    if (!s) return;
    try {
      const blob = await (await fetch(s.src)).blob();
      await analyze(blob, s.id, s.weight);
    } catch {
      setError("Could not load the sample photo.");
      setPhase("error");
    }
  }

  const w = parseFloat(weight);
  const validWeight = isFinite(w) && w > 0;
  const total = result && validWeight ? w * result.estimated_rate_per_kg.inr : 0;
  const co2 = result && validWeight ? w * result.co2_saved_per_kg : 0;

  function addToInventory() {
    if (!result || !validWeight || added) return;
    addItem({
      material: result.material_category,
      grade: result.quality_grade,
      weightKg: Math.round(w * 100) / 100,
      rateInr: result.estimated_rate_per_kg.inr,
      co2PerKg: result.co2_saved_per_kg,
      source: "AI Scan",
      confidence: result.confidence_score,
    });
    setAdded(true);
    toast(`Logged ${w} kg ${result.material_category} · ${money(total)} added to ledger`);
  }

  const busy = phase === "scanning";

  return (
    <div className="fade-up">
      <PageTitle title={t("scan_title")} subtitle={t("scan_subtitle")} />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: capture */}
        <div className="space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-slate-900 ring-1 ring-slate-800">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Scrap preview" className="h-full w-full object-cover" />
            ) : (
              <div className="grid-bg flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-slate-300">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                  <ScanLine className="h-8 w-8" />
                </span>
                <p className="text-base font-semibold text-white">Point at your scrap pile</p>
                <p className="max-w-xs text-sm text-slate-400">
                  Take a clear, well-lit photo of one material type for the most accurate grade.
                </p>
              </div>
            )}
            {busy && preview && (
              <>
                <div className="absolute inset-0 bg-emerald-950/30" />
                <div className="scan-line" />
                {live && (
                  <div
                    className="absolute rounded-lg border-2 border-emerald-400/90 transition-all duration-300 ease-out"
                    style={{
                      left: `${live.box.x}%`,
                      top: `${live.box.y}%`,
                      width: `${live.box.w}%`,
                      height: `${live.box.h}%`,
                    }}
                  >
                    <span
                      key={`${live.material}-${stageIdx}`}
                      className="chip-in absolute -top-8 left-0 flex items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-900/90 px-2 py-1 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/50"
                    >
                      <MaterialDot material={live.material} /> <MaterialName material={live.material} /> · {live.confidence}%
                    </span>
                    <span className="reticle-corner absolute -left-0.5 -top-0.5 h-3.5 w-3.5 border-l-2 border-t-2 border-emerald-300" />
                    <span className="reticle-corner absolute -right-0.5 -top-0.5 h-3.5 w-3.5 border-r-2 border-t-2 border-emerald-300" />
                    <span className="reticle-corner absolute -bottom-0.5 -left-0.5 h-3.5 w-3.5 border-b-2 border-l-2 border-emerald-300" />
                    <span className="reticle-corner absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 border-b-2 border-r-2 border-emerald-300" />
                  </div>
                )}
              </>
            )}
            {busy && (
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-slate-900/85 py-3 text-sm font-semibold text-emerald-300">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span key={stageIdx} className="chip-in">
                  {stageTexts[stageIdx]}
                </span>
              </div>
            )}
          </div>

          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <input
            ref={uploadRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          <div className="grid grid-cols-2 gap-3">
            <button
              disabled={busy}
              onClick={() => cameraRef.current?.click()}
              className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-500 font-bold text-slate-900 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50"
            >
              <Camera className="h-5 w-5" /> {t("scan_take_photo")}
            </button>
            <button
              disabled={busy}
              onClick={() => uploadRef.current?.click()}
              className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-slate-900 font-bold text-white transition hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50"
            >
              <Upload className="h-5 w-5" /> {t("scan_upload")}
            </button>
          </div>

          <Card>
            <p className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
              <FlaskConical className="h-4 w-4 text-emerald-600" /> {t("scan_try_sample")}
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {SAMPLES.map((s) => (
                <button
                  key={s.id}
                  disabled={busy}
                  onClick={() => onSample(s.id)}
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:border-emerald-400 hover:shadow-md active:scale-[0.97] disabled:opacity-50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.src} alt={s.label} className="aspect-square w-full object-cover transition group-hover:scale-105" />
                  <span className="block px-2 py-2 text-center text-xs font-bold leading-tight text-slate-800">
                    {s.label}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: results */}
        <div className="space-y-4">
          {phase === "idle" && (
            <Card className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
              <Sparkles className="h-9 w-9 text-emerald-500" />
              <h2 className="text-lg font-bold">{t("scan_idle_title")}</h2>
              <ul className="space-y-1 text-sm text-slate-500">
                <li>• Material category &amp; quality grade</li>
                <li>• Live ₹/$ rate per kg and confidence</li>
                <li>• Sorting tip to raise resale value</li>
                <li>• Payout &amp; CO₂ impact for your weight</li>
              </ul>
            </Card>
          )}

          {busy && (
            <Card className="space-y-3">
              {[60, 90, 75, 40].map((wd, i) => (
                <div key={i} className="h-6 animate-pulse rounded-lg bg-slate-200" style={{ width: `${wd}%` }} />
              ))}
              <p className="pt-2 text-sm text-slate-500">Grading your scrap with computer vision…</p>
            </Card>
          )}

          {phase === "error" && (
            <Card className="border-rose-200 bg-rose-50">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-rose-600" />
                <div className="flex-1">
                  <p className="font-bold text-rose-900">{t("scan_error_title")}</p>
                  <p className="mt-1 text-sm text-rose-800">{error || "Please try again with a clearer image."}</p>
                  <button
                    onClick={reset}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white"
                  >
                    <RotateCcw className="h-4 w-4" /> {t("scan_try_again")}
                  </button>
                </div>
              </div>
            </Card>
          )}

          {phase === "done" && result && (
            <div className="fade-up space-y-4">
              {result.mode === "demo" && (
                <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-900 ring-1 ring-amber-200">
                  <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{result.mode_note ?? "Demo mode — realistic sample estimate."}</span>
                </div>
              )}

              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("scan_detected_material")}</p>
                    <h2 className="mt-1 flex items-center gap-2 text-2xl font-extrabold">
                      <MaterialDot material={result.material_category} />
                      <MaterialName material={result.material_category} />
                    </h2>
                    <div className="mt-2">
                      <GradeBadge grade={result.quality_grade} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("scan_confidence")}</p>
                    <p className="text-3xl font-extrabold text-emerald-600">{result.confidence_score}%</p>
                  </div>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${result.confidence_score}%` }} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-900 p-3 text-white">
                    <p className="text-xs text-slate-400">{t("scan_rate")}</p>
                    <p className="text-xl font-extrabold">₹{result.estimated_rate_per_kg.inr}</p>
                    <p className="text-sm font-semibold text-emerald-400">${result.estimated_rate_per_kg.usd.toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
                    <p className="text-xs text-emerald-800">{t("scan_co2_kg")}</p>
                    <p className="text-xl font-extrabold text-emerald-700">{result.co2_saved_per_kg} kg</p>
                    <p className="text-sm font-semibold text-emerald-700/80">offset</p>
                  </div>
                </div>

                <div className="mt-4 flex gap-3 rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-800">{t("scan_sorting_tip")}</p>
                    <p className="mt-0.5 text-sm text-amber-950">{result.contamination_notes}</p>
                  </div>
                </div>
              </Card>

              <Card>
                <label htmlFor="weight" className="text-sm font-bold text-slate-700">
                  {t("scan_weight_label")}
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    aria-label="Decrease weight"
                    onClick={() => setWeight(String(Math.max(0, Math.round(((validWeight ? w : 0) - 1) * 10) / 10)))}
                    className="h-14 w-14 rounded-xl bg-slate-100 text-2xl font-bold text-slate-700 active:bg-slate-200"
                  >
                    −
                  </button>
                  <input
                    id="weight"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    value={weight}
                    onChange={(e) => {
                      setWeight(e.target.value);
                      setAdded(false);
                    }}
                    className="h-14 min-w-0 flex-1 rounded-xl border-2 border-slate-200 bg-white px-4 text-center text-2xl font-extrabold outline-none focus:border-emerald-500"
                  />
                  <button
                    aria-label="Increase weight"
                    onClick={() => setWeight(String(Math.round(((validWeight ? w : 0) + 1) * 10) / 10))}
                    className="h-14 w-14 rounded-xl bg-slate-100 text-2xl font-bold text-slate-700 active:bg-slate-200"
                  >
                    +
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-900 p-3 text-white">
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Wallet className="h-3.5 w-3.5" /> {t("scan_payout")}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">{money(total)}</p>
                    <p className="text-xs text-slate-400">
                      {validWeight ? `₹${Math.round(total).toLocaleString("en-IN")} · $${(total / 83.5).toFixed(2)}` : "Enter weight"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-500 p-3 text-slate-900">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-950/70">
                      <Leaf className="h-3.5 w-3.5" /> {t("scan_co2_diverted")}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">{co2.toFixed(1)} kg</p>
                    <p className="text-xs text-emerald-950/70">from landfill &amp; virgin production</p>
                  </div>
                </div>

                {!added ? (
                  <button
                    disabled={!validWeight}
                    onClick={addToInventory}
                    className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-base font-bold text-slate-900 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-5 w-5" /> {t("scan_add_to_inventory")}
                  </button>
                ) : (
                  <div className="mt-4 space-y-2">
                    <div className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-100 font-bold text-emerald-800">
                      <CheckCircle2 className="h-5 w-5" /> {t("scan_logged")}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={reset}
                        className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-bold text-white"
                      >
                        <ScanLine className="h-4 w-4" /> {t("scan_scan_another")}
                      </button>
                      <Link
                        href="/inventory"
                        className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-bold text-slate-800"
                      >
                        {t("scan_view_ledger")} <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                )}
              </Card>

              {!added && (
                <button
                  onClick={reset}
                  className="flex min-h-11 w-full items-center justify-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800"
                >
                  <RotateCcw className="h-4 w-4" /> {t("scan_discard")}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
