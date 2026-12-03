import { NextResponse } from "next/server";
import {
  MATERIAL_INFO,
  SAMPLES,
  buildScanResult,
  rateFor,
  USD_RATE,
} from "@/lib/materials";
import { GRADES, MATERIALS } from "@/lib/types";
import type { Grade, Material, ScanResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const GRADE_HINT: Grade[] = [GRADES[0], GRADES[1], GRADES[1], GRADES[2]];

function demoResult(
  sampleId: string | undefined,
  image: string | undefined,
  note: string,
): ScanResult {
  const sample = SAMPLES.find((s) => s.id === sampleId);
  if (sample) {
    return buildScanResult(sample.material, sample.grade, sample.confidence, undefined, "demo", note);
  }
  // Deterministic pick from the image so repeated scans of one photo are stable.
  let h = 0;
  const src = image ?? "x";
  for (let i = 0; i < src.length; i += Math.max(1, Math.floor(src.length / 400))) {
    h = (h * 31 + src.charCodeAt(i)) >>> 0;
  }
  const material = MATERIALS[h % MATERIALS.length];
  const grade = GRADE_HINT[(h >> 3) % GRADE_HINT.length];
  const confidence = 82 + (h % 14);
  return buildScanResult(material, grade, confidence, undefined, "demo", note);
}

function buildPrompt() {
  const table = MATERIALS.map((m) => `- ${m}: Rs ${MATERIAL_INFO[m].rate}/kg (Grade A), CO2 offset ${MATERIAL_INFO[m].co2} kg per kg`).join("\n");
  return `You are an expert scrap-metal and recycling grader working with informal scrap dealers in India.
Analyze the photo of scrap material and respond ONLY with JSON matching the schema.

Allowed material_category values: ${MATERIALS.join(", ")}.
Allowed quality_grade values: ${GRADES.join(" | ")}.
 - Grade A - Clean: single material, little to no contamination
 - Grade B - Mixed: some mixed materials, insulation, labels or light dirt
 - Grade C - Contaminated: heavy dirt, rust, oil, moisture or mixed hazardous items

Reference Grade A market rates (INR per kg) and CO2 savings:
${table}
Grade B is ~85% and Grade C ~65% of the Grade A rate.

Fields:
- material_category: the dominant material (pick the closest allowed value)
- quality_grade: one of the allowed values
- confidence_score: integer 0-100
- contamination_notes: ONE short, actionable sorting tip (max 25 words) to raise resale value
- estimated_rate_per_kg_inr: number, realistic current INR per kg for this material and grade
- co2_saved_per_kg: number, kg CO2 saved per kg recycled`;
}

// OpenRouter model used for vision grading. Defaults to Qwen2.5-VL 72B's
// FREE tier (":free" suffix = $0 cost, no credit card needed) so the app
// works out of the box with a free OpenRouter API key. It's a strong vision
// model with good JSON-schema compliance. If it's rate-limited or pulled,
// swap via OPENROUTER_MODEL — "meta-llama/llama-3.2-11b-vision-instruct:free"
// is a solid free fallback, or use a paid model like "openai/gpt-4o-mini" for
// higher throughput/quality.
const DEFAULT_MODEL = "qwen/qwen2.5-vl-72b-instruct:free";

// Standard JSON Schema (not Gemini's dialect) — used with OpenRouter's
// response_format: json_schema, which this model supports in strict mode.
const SCHEMA = {
  type: "object",
  properties: {
    material_category: { type: "string", enum: [...MATERIALS] },
    quality_grade: { type: "string", enum: [...GRADES] },
    confidence_score: { type: "integer" },
    contamination_notes: { type: "string" },
    estimated_rate_per_kg_inr: { type: "number" },
    co2_saved_per_kg: { type: "number" },
  },
  required: [
    "material_category",
    "quality_grade",
    "confidence_score",
    "contamination_notes",
    "estimated_rate_per_kg_inr",
    "co2_saved_per_kg",
  ],
  additionalProperties: false,
};

async function callOpenRouter(apiKey: string, image: string, mimeType: string): Promise<ScanResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  const model = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        // Optional but recommended by OpenRouter for attribution/rate-limit fairness.
        "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "https://reclaimos.app",
        "X-Title": "ReclaimOS",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: "system", content: buildPrompt() },
          {
            role: "user",
            content: [
              { type: "text", text: "Grade the scrap material in this photo." },
              { type: "image_url", image_url: { url: `data:${mimeType};base64,${image}` } },
            ],
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "scrap_grade", strict: true, schema: SCHEMA },
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`OpenRouter responded ${res.status}: ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    const text: string | undefined = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error("Empty OpenRouter response");
    const parsed = JSON.parse(text);

    const material: Material = MATERIALS.includes(parsed.material_category)
      ? parsed.material_category
      : "Ferrous Metal";
    const grade: Grade = GRADES.includes(parsed.quality_grade) ? parsed.quality_grade : "Grade B - Mixed";
    const confidence = Math.max(0, Math.min(100, Math.round(Number(parsed.confidence_score) || 80)));
    let inr = Number(parsed.estimated_rate_per_kg_inr);
    const base = rateFor(material, grade);
    // Guard against unrealistic outputs: keep within +/-50% of reference rate.
    if (!isFinite(inr) || inr < base * 0.5 || inr > base * 1.5) inr = base;
    inr = Math.round(inr * 10) / 10;
    let co2 = Number(parsed.co2_saved_per_kg);
    if (!isFinite(co2) || co2 <= 0 || co2 > 20) co2 = MATERIAL_INFO[material].co2;

    return {
      material_category: material,
      quality_grade: grade,
      confidence_score: confidence,
      contamination_notes: String(parsed.contamination_notes || MATERIAL_INFO[material].tip[grade]),
      estimated_rate_per_kg: { inr, usd: Math.round((inr / USD_RATE) * 100) / 100 },
      co2_saved_per_kg: Math.round(co2 * 100) / 100,
      mode: "ai",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  let body: { image?: string; mimeType?: string; sampleId?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const { image, mimeType = "image/jpeg", sampleId } = body;
  if (!image && !sampleId) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || !image) {
    return NextResponse.json(
      demoResult(sampleId, image, "Demo mode — add OPENROUTER_API_KEY to enable live AI vision analysis."),
    );
  }

  try {
    return NextResponse.json(await callOpenRouter(apiKey, image, mimeType));
  } catch (err) {
    console.error("[analyze-scrap] OpenRouter failed, using demo fallback:", err);
    return NextResponse.json(
      demoResult(sampleId, image, "AI service unavailable — showing a realistic demo estimate."),
    );
  }
}
