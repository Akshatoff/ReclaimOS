import type { Grade, Material, ScanResult } from "./types";

export const USD_RATE = 83.5; // INR per USD

/** Reference Grade-A mandi rates (INR/kg) and CO2 offset (kg CO2e per kg recycled). */
export const MATERIAL_INFO: Record<
  Material,
  { rate: number; co2: number; color: string; tip: Record<Grade, string> }
> = {
  "Copper Wire": {
    rate: 640,
    co2: 3.1,
    color: "#f97316",
    tip: {
      "Grade A - Clean":
        "Bright, stripped copper. Keep it dry and separate from any insulated wire to hold premium rate.",
      "Grade B - Mixed":
        "Strip the remaining PVC insulation and pull out tinned or alloy strands — bare bright copper pays up to 25% more.",
      "Grade C - Contaminated":
        "Burnt or oxidized strands detected. Remove steel/aluminium cores and soak off oil; avoid burning insulation.",
    },
  },
  "PET Plastic": {
    rate: 28,
    co2: 1.5,
    color: "#0ea5e9",
    tip: {
      "Grade A - Clean":
        "Clear, label-free bottles. Crush and bale to save storage and fetch the best mill rate.",
      "Grade B - Mixed":
        "Remove caps and peel labels, then split clear from coloured bottles — clear PET sells ~30% higher.",
      "Grade C - Contaminated":
        "Rinse out residue and remove non-PET items (HDPE caps, bags). Dirty PET is often rejected at the mill.",
    },
  },
  Aluminum: {
    rate: 150,
    co2: 9.0,
    color: "#64748b",
    tip: {
      "Grade A - Clean":
        "Clean cans/extrusions. Keep separate from cast aluminium to keep top rate.",
      "Grade B - Mixed":
        "Separate cast aluminium from sheet/cans and remove steel screws using a magnet.",
      "Grade C - Contaminated":
        "Remove paint, food residue and attached steel/plastic parts. Dross and paint reduce yield and price.",
    },
  },
  Cardboard: {
    rate: 13,
    co2: 0.9,
    color: "#a16207",
    tip: {
      "Grade A - Clean":
        "Dry corrugated boxes. Flatten and bundle with twine to maximise load weight.",
      "Grade B - Mixed":
        "Remove tape, staples and mixed paper. Keep brown corrugated separate from white board.",
      "Grade C - Contaminated":
        "Wet or oily cardboard loses value. Store under cover and discard greasy pizza-box pieces.",
    },
  },
  "E-Waste": {
    rate: 95,
    co2: 2.6,
    color: "#8b5cf6",
    tip: {
      "Grade A - Clean":
        "Sorted PCBs and components. Bundle boards separately from casings for the best rate.",
      "Grade B - Mixed":
        "Pull circuit boards, wires and batteries out of plastic casings — boards carry most of the value.",
      "Grade C - Contaminated":
        "Remove batteries and leaking components safely. Do not burn or acid-wash — it cuts value and is hazardous.",
    },
  },
  "Ferrous Metal": {
    rate: 34,
    co2: 1.5,
    color: "#475569",
    tip: {
      "Grade A - Clean":
        "Heavy clean steel/iron. Cut oversized pieces to mill size for the top rate.",
      "Grade B - Mixed":
        "Separate stainless and non-magnetic metals with a magnet and remove rubber/wood attachments.",
      "Grade C - Contaminated":
        "Heavily rusted or coated steel. Remove non-metal attachments and keep dry to prevent weight loss.",
    },
  },
};

export const GRADE_FACTOR: Record<Grade, number> = {
  "Grade A - Clean": 1,
  "Grade B - Mixed": 0.85,
  "Grade C - Contaminated": 0.65,
};

export const GRADE_SHORT: Record<Grade, string> = {
  "Grade A - Clean": "A",
  "Grade B - Mixed": "B",
  "Grade C - Contaminated": "C",
};

export function rateFor(material: Material, grade: Grade): number {
  return Math.round(MATERIAL_INFO[material].rate * GRADE_FACTOR[grade]);
}

export function buildScanResult(
  material: Material,
  grade: Grade,
  confidence: number,
  note?: string,
  mode: "ai" | "demo" = "demo",
  mode_note?: string,
): ScanResult {
  const inr = rateFor(material, grade);
  return {
    material_category: material,
    quality_grade: grade,
    confidence_score: confidence,
    contamination_notes: note || MATERIAL_INFO[material].tip[grade],
    estimated_rate_per_kg: { inr, usd: Math.round((inr / USD_RATE) * 100) / 100 },
    co2_saved_per_kg: MATERIAL_INFO[material].co2,
    mode,
    mode_note,
  };
}

export const SAMPLES = [
  {
    id: "copper",
    label: "Copper Wire",
    src: "/samples/copper-wire.jpg",
    material: "Copper Wire" as Material,
    grade: "Grade B - Mixed" as Grade,
    confidence: 94,
    weight: 8.5,
  },
  {
    id: "pet",
    label: "PET Bottles",
    src: "/samples/pet-bottles.jpg",
    material: "PET Plastic" as Material,
    grade: "Grade A - Clean" as Grade,
    confidence: 97,
    weight: 22,
  },
  {
    id: "ewaste",
    label: "Mixed E-Waste",
    src: "/samples/mixed-ewaste.jpg",
    material: "E-Waste" as Material,
    grade: "Grade C - Contaminated" as Grade,
    confidence: 88,
    weight: 14,
  },
];
