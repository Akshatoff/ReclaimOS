"use client";

import { useRef, useState } from "react";
import { Check, Loader2, Mic, RotateCcw, Send, Info } from "lucide-react";
import { useStore } from "@/lib/store";
import { SAMPLES, MATERIAL_INFO, rateFor } from "@/lib/materials";
import type { Grade, Material, ScanResult } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { Card, GradeBadge, MaterialName, PageTitle } from "@/components/ui";

type Tab = "whatsapp" | "voice";

// ---------------------------------------------------------------- WhatsApp sim
interface ChatMsg {
  id: number;
  role: "bot" | "user";
  kind: "text" | "image" | "typing" | "result" | "confirm";
  text?: string;
  imgSrc?: string;
  result?: ScanResult;
  sampleWeight?: number;
}

function WhatsAppSim() {
  const { t, lang } = useLang();
  const { addItem, toast, money } = useStore();
  const idRef = useRef(0);
  const nextId = () => ++idRef.current;
  const [messages, setMessages] = useState<ChatMsg[]>([{ id: 0, role: "bot", kind: "text", text: t("wa_chat_greeting") }]);
  const [busy, setBusy] = useState(false);

  async function sendSample(sample: (typeof SAMPLES)[number]) {
    if (busy) return;
    setBusy(true);
    setMessages((m) => [
      ...m,
      { id: nextId(), role: "user", kind: "image", imgSrc: sample.src },
      { id: nextId(), role: "bot", kind: "typing" },
    ]);
    try {
      const res = await fetch("/api/analyze-scrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sampleId: sample.id }),
      });
      const data: ScanResult = await res.json();
      setMessages((m) => [
        ...m.filter((x) => x.kind !== "typing"),
        { id: nextId(), role: "bot", kind: "result", result: data, sampleWeight: sample.weight },
      ]);
    } catch {
      setMessages((m) => [
        ...m.filter((x) => x.kind !== "typing"),
        { id: nextId(), role: "bot", kind: "text", text: "Couldn't reach the AI scanner — try again." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function logBatch(msg: ChatMsg) {
    if (!msg.result || !msg.sampleWeight) return;
    addItem({
      material: msg.result.material_category,
      grade: msg.result.quality_grade,
      weightKg: msg.sampleWeight,
      rateInr: msg.result.estimated_rate_per_kg.inr,
      co2PerKg: msg.result.co2_saved_per_kg,
      source: "AI Scan",
      confidence: msg.result.confidence_score,
      note: "Logged via WhatsApp intake (prototype)",
    });
    toast(t("scan_logged"));
    setMessages((m) => [...m, { id: nextId(), role: "bot", kind: "confirm", text: t("wa_logged_confirm") }]);
  }

  return (
    <Card className="overflow-hidden !p-0">
      <div className="flex items-center gap-2 bg-emerald-600 px-4 py-3 text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold">RO</span>
        <div>
          <p className="text-sm font-bold leading-tight">ReclaimOS Bot</p>
          <p className="text-[11px] text-emerald-100">+91 90000 00000</p>
        </div>
      </div>
      <div className="flex flex-col gap-2 bg-[#e5ddd5] p-3" style={{ minHeight: 360 }}>
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm shadow ${
                m.role === "user" ? "bg-emerald-100" : "bg-white"
              }`}
            >
              {m.kind === "text" && <p>{m.text}</p>}
              {m.kind === "confirm" && (
                <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
                  <Check className="h-4 w-4" /> {m.text}
                </p>
              )}
              {m.kind === "typing" && (
                <p className="flex items-center gap-1.5 text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> …
                </p>
              )}
              {m.kind === "image" && m.imgSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.imgSrc} alt="Sent scrap photo" className="h-28 w-28 rounded-lg object-cover" />
              )}
              {m.kind === "result" && m.result && (
                <div className="w-56 space-y-1.5">
                  <p className="font-bold">
                    <MaterialName material={m.result.material_category} /> · {m.result.confidence_score}%
                  </p>
                  <GradeBadge grade={m.result.quality_grade} />
                  <p className="text-xs text-slate-600">{m.result.contamination_notes}</p>
                  <p className="text-sm font-extrabold text-emerald-700">
                    ₹{m.result.estimated_rate_per_kg.inr}/kg · {money(m.result.estimated_rate_per_kg.inr * (m.sampleWeight ?? 0))}
                  </p>
                  <button
                    onClick={() => logBatch(m)}
                    className="mt-1 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 text-xs font-bold text-white"
                  >
                    <Send className="h-3.5 w-3.5" /> {t("wa_log_batch")}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-slate-200 bg-white p-3">
        <span className="w-full text-xs font-semibold text-slate-500">{t("wa_send_sample")}:</span>
        {SAMPLES.map((s) => (
          <button
            key={s.id}
            disabled={busy}
            onClick={() => sendSample(s)}
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-1.5 pr-3 text-xs font-semibold disabled:opacity-40"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt="" className="h-6 w-6 rounded-full object-cover" />
            <MaterialName material={s.material} />
          </button>
        ))}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- Voice log
interface SpeechResultLike {
  0: { transcript: string };
}
interface SpeechEventLike {
  results: { 0: SpeechResultLike[0] }[];
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const MATERIAL_KEYWORDS: [RegExp, Material][] = [
  [/copper|तांबे|तांबा/, "Copper Wire"],
  [/\bpet\b|plastic|bottle|प्लास्टिक|बोतल/, "PET Plastic"],
  [/aluminu?m|can\b|एल्युमिनियम|एल्यूमिनियम/, "Aluminum"],
  [/cardboard|carton|box|गत्ता|डिब्बा/, "Cardboard"],
  [/e-?waste|electronic|circuit|ई-?कचरा|इलेक्ट्रॉनिक/, "E-Waste"],
  [/iron|steel|ferrous|लोहा|इस्पात/, "Ferrous Metal"],
];

const GRADE_KEYWORDS: [RegExp, Grade][] = [
  [/grade\s*a|clean|साफ|ए\b/, "Grade A - Clean"],
  [/grade\s*c|contaminat|dirty|दूषित|सी\b/, "Grade C - Contaminated"],
  [/grade\s*b|mixed|मिश्रित|बी\b/, "Grade B - Mixed"],
];

function parseTranscript(text: string): { material: Material; grade: Grade; weightKg: number } | null {
  const lower = text.toLowerCase();
  const material = MATERIAL_KEYWORDS.find(([re]) => re.test(lower))?.[1];
  const weightMatch = lower.match(/(\d+(\.\d+)?)/);
  if (!material || !weightMatch) return null;
  const grade = GRADE_KEYWORDS.find(([re]) => re.test(lower))?.[1] ?? "Grade B - Mixed";
  return { material, grade, weightKg: parseFloat(weightMatch[1]) };
}

function VoiceLog() {
  const { t, lang } = useLang();
  const { addItem, toast, money } = useStore();
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [transcript, setTranscript] = useState("");
  const [parsed, setParsed] = useState<ReturnType<typeof parseTranscript>>(null);
  const [failed, setFailed] = useState(false);

  function startListening() {
    const ctor = (window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor })
      .SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionCtor }).webkitSpeechRecognition;
    if (!ctor) {
      setSupported(false);
      return;
    }
    setTranscript("");
    setParsed(null);
    setFailed(false);
    const recognition = new ctor();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setTranscript(text);
      const result = parseTranscript(text);
      setParsed(result);
      setFailed(!result);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
    setListening(true);
  }

  function confirmLog() {
    if (!parsed) return;
    const rate = rateFor(parsed.material, parsed.grade);
    addItem({
      material: parsed.material,
      grade: parsed.grade,
      weightKg: parsed.weightKg,
      rateInr: rate,
      co2PerKg: MATERIAL_INFO[parsed.material].co2,
      source: "Manual",
      note: `Logged by voice: "${transcript}"`,
    });
    toast(t("scan_logged"));
    setParsed(null);
    setTranscript("");
  }

  const rate = parsed ? rateFor(parsed.material, parsed.grade) : 0;

  return (
    <Card>
      <p className="text-sm text-slate-600">{t("wa_voice_prompt")}</p>

      <div className="mt-4 flex flex-col items-center gap-3">
        <button
          onClick={startListening}
          disabled={listening}
          className={`flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition ${
            listening ? "animate-pulse bg-rose-500" : "bg-emerald-600 hover:bg-emerald-700"
          }`}
        >
          <Mic className="h-8 w-8" />
        </button>
        <p className="text-sm font-semibold text-slate-600">{listening ? t("wa_voice_listening") : t("wa_voice_start")}</p>
      </div>

      {!supported && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 ring-1 ring-amber-200">
          <Info className="h-4 w-4 shrink-0" /> {t("wa_voice_not_supported")}
        </p>
      )}

      {transcript && (
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
          <p className="text-xs font-semibold text-slate-500">{t("wa_voice_heard")}</p>
          <p className="italic text-slate-700">“{transcript}”</p>
        </div>
      )}

      {parsed && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <div>
            <p className="text-xs font-semibold text-emerald-700">{t("wa_voice_parsed")}</p>
            <p className="text-sm font-bold">
              <MaterialName material={parsed.material} /> · {parsed.weightKg} kg
            </p>
            <GradeBadge grade={parsed.grade} />
          </div>
          <p className="text-sm font-extrabold text-emerald-700">{money(rate * parsed.weightKg)}</p>
        </div>
      )}

      {failed && <p className="mt-3 text-sm text-rose-600">{t("wa_voice_need_material")}</p>}

      {(parsed || failed) && (
        <div className="mt-4 flex gap-2">
          {parsed && (
            <button
              onClick={confirmLog}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-bold text-white"
            >
              <Check className="h-4 w-4" /> {t("wa_voice_confirm")}
            </button>
          )}
          <button
            onClick={startListening}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-700"
          >
            <RotateCcw className="h-4 w-4" /> {t("wa_voice_retry")}
          </button>
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- page
export default function WhatsAppPage() {
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>("whatsapp");

  return (
    <div className="fade-up space-y-5">
      <PageTitle title={t("wa_title")} subtitle={t("wa_subtitle")} />

      <p className="flex items-start gap-2 rounded-xl bg-sky-50 p-3 text-xs text-sky-900 ring-1 ring-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" /> {t("wa_prototype_banner")}
      </p>

      <div className="flex rounded-xl bg-slate-100 p-1 text-sm font-semibold ring-1 ring-slate-200 sm:w-fit">
        {(["whatsapp", "voice"] as const).map((tb) => (
          <button
            key={tb}
            onClick={() => setTab(tb)}
            className={`min-h-10 flex-1 rounded-lg px-4 transition sm:flex-none ${
              tab === tb ? "bg-slate-900 text-white shadow" : "text-slate-600"
            }`}
          >
            {tb === "whatsapp" ? t("wa_tab_whatsapp") : t("wa_tab_voice")}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-md">{tab === "whatsapp" ? <WhatsAppSim /> : <VoiceLog />}</div>
    </div>
  );
}
