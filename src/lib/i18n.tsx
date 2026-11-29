"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Grade, Material } from "./types";

export type Lang = "en" | "hi";
const LANG_KEY = "reclaimos.lang.v1";

/** Central string table. Keep keys flat and translate the high-visibility
 * surfaces (nav, titles, labels, primary buttons) rather than every line of
 * copy — enough for the UI to genuinely read in Hindi, not just a few words. */
const STRINGS = {
  nav_dashboard: { en: "Dashboard", hi: "डैशबोर्ड" },
  nav_scan: { en: "Scan", hi: "स्कैन" },
  nav_inventory: { en: "Inventory", hi: "इन्वेंटरी" },
  nav_buyers: { en: "Buyers", hi: "खरीदार" },
  nav_route: { en: "Route", hi: "रूट" },
  nav_trends: { en: "Trends", hi: "भाव" },
  nav_whatsapp: { en: "WhatsApp", hi: "व्हाट्सएप" },

  app_tagline: { en: "AI operating system for scrap & recycling dealers", hi: "कबाड़ व रीसाइक्लिंग डीलरों के लिए AI ऑपरेटिंग सिस्टम" },
  why_title: { en: "Why ReclaimOS?", hi: "ReclaimOS क्यों?" },
  why_body: {
    en: "Dealers lose 20–30% of income to guesswork grading and paper ledgers. Scan, grade, log and sell smarter.",
    hi: "अंदाज़े से ग्रेडिंग और कागज़ी बहीखाते से डीलर 20–30% कमाई गंवाते हैं। स्कैन करें, ग्रेड करें, दर्ज करें और समझदारी से बेचें।",
  },

  dash_title: { en: "Dashboard", hi: "डैशबोर्ड" },
  dash_subtitle: { en: "Your yard at a glance — stock, income and environmental impact.", hi: "आपका यार्ड एक नज़र में — स्टॉक, आय और पर्यावरण प्रभाव।" },
  dash_hero_badge: { en: "AI Grading · Gemini Vision", hi: "AI ग्रेडिंग · Gemini Vision" },
  dash_hero_title: { en: "Snap scrap. Get the grade, the price and the proof — in seconds.", hi: "स्क्रैप की फोटो लें। सेकंडों में ग्रेड, कीमत और सबूत पाएं।" },
  dash_hero_body: { en: "Stop guessing rates. Photograph a batch, weigh it, and log it to your ledger in one tap.", hi: "रेट का अंदाज़ा लगाना बंद करें। बैच की फोटो लें, वज़न करें, और एक टैप में बहीखाते में दर्ज करें।" },
  dash_hero_cta: { en: "Launch AI Scrap Scanner", hi: "AI स्क्रैप स्कैनर खोलें" },
  kpi_weight: { en: "Inventory Weight", hi: "इन्वेंटरी वज़न" },
  kpi_value: { en: "Est. Stock Value", hi: "अनुमानित स्टॉक मूल्य" },
  kpi_today: { en: "Today's Intake", hi: "आज की आमद" },
  kpi_co2: { en: "CO₂ Diverted", hi: "CO₂ बचाई गई" },
  section_stock_by_material: { en: "Current stock by material", hi: "सामग्री अनुसार मौजूदा स्टॉक" },
  link_inventory: { en: "Inventory", hi: "इन्वेंटरी" },
  section_last7days: { en: "Intake — last 7 days", hi: "आमद — पिछले 7 दिन" },
  caption_weight_per_day: { en: "Weight logged per day (kg)", hi: "प्रतिदिन दर्ज वज़न (किग्रा)" },
  empty_no_stock: { en: "No stock yet. Scan your first batch to see it here.", hi: "अभी कोई स्टॉक नहीं। अपना पहला बैच स्कैन करें।" },
  section_recent_activity: { en: "Recent ledger activity", hi: "हाल की बहीखाता गतिविधि" },
  link_find_buyers: { en: "Find buyers", hi: "खरीदार खोजें" },
  empty_no_activity: { en: "No activity yet.", hi: "अभी कोई गतिविधि नहीं।" },

  scan_title: { en: "AI Scrap Scanner", hi: "AI स्क्रैप स्कैनर" },
  scan_subtitle: { en: "Photograph a batch to auto-grade it and get an instant market price.", hi: "बैच की फोटो लें, तुरंत ग्रेड और बाज़ार भाव पाएं।" },
  scan_take_photo: { en: "Take Photo", hi: "फोटो लें" },
  scan_upload: { en: "Upload Image", hi: "इमेज अपलोड करें" },
  scan_try_sample: { en: "No scrap handy? Try a sample photo", hi: "स्क्रैप हाथ में नहीं? एक सैंपल फोटो आज़माएं" },
  scan_idle_title: { en: "Your AI appraisal appears here", hi: "आपका AI मूल्यांकन यहाँ दिखेगा" },
  scan_stage_1: { en: "Detecting material type…", hi: "सामग्री प्रकार पहचान रहे हैं…" },
  scan_stage_2: { en: "Estimating quality grade…", hi: "गुणवत्ता ग्रेड आंक रहे हैं…" },
  scan_stage_3: { en: "Checking contamination…", hi: "मिलावट जाँच रहे हैं…" },
  scan_stage_4: { en: "Pricing against market rate…", hi: "बाज़ार भाव से मिलान कर रहे हैं…" },
  scan_detected_material: { en: "Detected material", hi: "पहचानी गई सामग्री" },
  scan_confidence: { en: "Confidence", hi: "विश्वास स्तर" },
  scan_rate: { en: "Est. rate / kg", hi: "अनुमानित भाव / किग्रा" },
  scan_co2_kg: { en: "CO₂ saved / kg", hi: "CO₂ बचत / किग्रा" },
  scan_sorting_tip: { en: "Sorting tip to earn more", hi: "ज़्यादा कमाने के लिए छँटाई सुझाव" },
  scan_weight_label: { en: "Actual Weight (kg)", hi: "असली वज़न (किग्रा)" },
  scan_payout: { en: "Total Payout Value", hi: "कुल भुगतान मूल्य" },
  scan_co2_diverted: { en: "CO₂ Diverted", hi: "CO₂ बचाई गई" },
  scan_add_to_inventory: { en: "Add to Inventory & Ledger", hi: "इन्वेंटरी व बहीखाते में जोड़ें" },
  scan_logged: { en: "Logged to ledger", hi: "बहीखाते में दर्ज हुआ" },
  scan_scan_another: { en: "Scan another", hi: "एक और स्कैन करें" },
  scan_view_ledger: { en: "View ledger", hi: "बहीखाता देखें" },
  scan_discard: { en: "Discard & start over", hi: "हटाएं और फिर से शुरू करें" },
  scan_try_again: { en: "Try again", hi: "फिर से कोशिश करें" },
  scan_error_title: { en: "Couldn't analyze that photo", hi: "फोटो का विश्लेषण नहीं हो सका" },

  inv_title: { en: "Inventory & Ledger", hi: "इन्वेंटरी व बहीखाता" },
  inv_subtitle: { en: "Every batch you've logged, in one searchable daily ledger.", hi: "आपके हर दर्ज बैच का खोज योग्य दैनिक बहीखाता।" },
  inv_add_entry: { en: "Add entry", hi: "प्रविष्टि जोड़ें" },
  inv_search_placeholder: { en: "Search material, grade, note…", hi: "सामग्री, ग्रेड, नोट खोजें…" },
  inv_filter_all_materials: { en: "All materials", hi: "सभी सामग्री" },
  inv_filter_all_grades: { en: "All grades", hi: "सभी ग्रेड" },
  inv_filter_all_statuses: { en: "All statuses", hi: "सभी स्थितियाँ" },
  inv_status_in_stock: { en: "In Stock", hi: "स्टॉक में" },
  inv_status_sold: { en: "Sold", hi: "बिक गया" },
  inv_col_date: { en: "Date", hi: "तारीख" },
  inv_col_material: { en: "Material", hi: "सामग्री" },
  inv_col_grade: { en: "Grade", hi: "ग्रेड" },
  inv_col_weight: { en: "Weight", hi: "वज़न" },
  inv_col_rate: { en: "Rate", hi: "भाव" },
  inv_col_total: { en: "Total value", hi: "कुल मूल्य" },
  inv_col_status: { en: "Status", hi: "स्थिति" },
  inv_col_actions: { en: "Actions", hi: "कार्रवाई" },
  inv_mark_sold: { en: "Mark sold", hi: "बिका हुआ चिह्नित करें" },
  inv_confirm_delete: { en: "Confirm delete", hi: "हटाना तय करें" },
  inv_cancel: { en: "Cancel", hi: "रद्द करें" },
  inv_total_recovered: { en: "Total recovered value", hi: "कुल वसूली मूल्य" },
  inv_sold_so_far: { en: "Sold so far", hi: "अब तक बिका" },
  inv_waste_diverted: { en: "Landfill waste diverted", hi: "लैंडफिल से बचाया कचरा" },
  inv_co2_offset: { en: "CO₂ offset", hi: "CO₂ भरपाई" },
  inv_no_match_title: { en: "No batches match your filters", hi: "आपके फ़िल्टर से कोई बैच मेल नहीं खाता" },
  inv_clear_filters: { en: "Clear filters", hi: "फ़िल्टर हटाएं" },
  inv_reset_demo: { en: "Reset to sample data", hi: "नमूना डेटा पर रीसेट करें" },
  modal_add_title: { en: "Add manual entry", hi: "मैन्युअल प्रविष्टि जोड़ें" },
  modal_material: { en: "Material", hi: "सामग्री" },
  modal_grade: { en: "Grade", hi: "ग्रेड" },
  modal_weight: { en: "Weight (kg)", hi: "वज़न (किग्रा)" },
  modal_rate: { en: "Rate (₹/kg)", hi: "भाव (₹/किग्रा)" },
  modal_note: { en: "Note (optional)", hi: "नोट (वैकल्पिक)" },
  modal_total_value: { en: "Total value", hi: "कुल मूल्य" },
  modal_add_button: { en: "Add to ledger", hi: "बहीखाते में जोड़ें" },

  buyers_title: { en: "Buyer Match & Lot Bundler", hi: "खरीदार मिलान व लॉट बंडलर" },
  buyers_subtitle: { en: "Your in-stock inventory, bundled into lots and matched with verified recyclers.", hi: "आपकी स्टॉक इन्वेंटरी, लॉट में बंडल कर सत्यापित रीसाइक्लरों से मिलाई गई।" },
  buyers_best_match_badge: { en: "BEST PRICE MATCH", hi: "सर्वश्रेष्ठ भाव मिलान" },
  buyers_generate_quote: { en: "Generate Deal Quote", hi: "डील कोट बनाएं" },
  buyers_ready_lots: { en: "Ready-to-Sell Lots", hi: "बिक्री के लिए तैयार लॉट" },
  buyers_best_price: { en: "BEST PRICE", hi: "सर्वश्रेष्ठ भाव" },
  buyers_meets_min: { en: "Lot meets minimum", hi: "लॉट न्यूनतम पूरा करता है" },
  buyers_quote_this_buyer: { en: "Quote this buyer", hi: "इस खरीदार को कोट करें" },
  buyers_directory_title: { en: "Verified buyer directory", hi: "सत्यापित खरीदार सूची" },
  buyers_min_lot: { en: "Min lot", hi: "न्यूनतम लॉट" },
  buyers_call: { en: "Call", hi: "कॉल करें" },

  route_title: { en: "Pickup Route Planner", hi: "पिकअप रूट प्लानर" },
  route_subtitle: { en: "Pick the buyers you're dropping off at today — we'll order the stops to cut your driving distance.", hi: "आज जिन खरीदारों के पास जाना है उन्हें चुनें — हम दूरी घटाने के लिए क्रम तय करेंगे।" },
  route_who_visiting: { en: "Who are you visiting?", hi: "आप किससे मिलने जा रहे हैं?" },
  route_reset_ready: { en: "Reset to ready lots", hi: "तैयार लॉट पर रीसेट करें" },
  route_ready_badge: { en: "READY", hi: "तैयार" },
  route_yard: { en: "Yard (start & finish)", hi: "यार्ड (शुरुआत व अंत)" },
  route_roundtrip: { en: "Round-trip distance", hi: "आने-जाने की दूरी" },
  route_eta: { en: "Est. drive time", hi: "अनुमानित समय" },
  route_copy: { en: "Copy route for driver", hi: "ड्राइवर के लिए रूट कॉपी करें" },
  route_copied: { en: "Copied!", hi: "कॉपी हो गया!" },
  route_stop_order: { en: "Optimized stop order", hi: "अनुकूलित रुकने का क्रम" },
  route_select_prompt: { en: "Select at least one buyer on the left to build a route.", hi: "रूट बनाने के लिए बाईं ओर कम से कम एक खरीदार चुनें।" },
  route_return_yard: { en: "Return to yard", hi: "यार्ड वापसी" },

  trends_title: { en: "Price Trends & Forecast", hi: "भाव रुझान व पूर्वानुमान" },
  trends_subtitle: { en: "A 14-day read on each material's rate — so you know whether to sell today or hold a little longer.", hi: "हर सामग्री के भाव का 14-दिन का रुझान — ताकि आप तय करें आज बेचें या थोड़ा रुकें।" },
  trends_rising: { en: "Rising", hi: "बढ़ रहा" },
  trends_falling: { en: "Falling", hi: "गिर रहा" },
  trends_stable: { en: "Stable", hi: "स्थिर" },
  trends_hold: { en: "Hold a few more days", hi: "कुछ और दिन रोकें" },
  trends_sell: { en: "Sell soon", hi: "जल्द बेचें" },
  trends_watch: { en: "Watch the market", hi: "बाज़ार पर नज़र रखें" },
  trends_7d: { en: "7-day change", hi: "7-दिन परिवर्तन" },
  trends_current: { en: "Current rate", hi: "मौजूदा भाव" },
  trends_disclaimer: {
    en: "Simulated market trend for demo purposes — swap in a real price feed for production.",
    hi: "डेमो हेतु अनुकरणीय बाज़ार रुझान — उत्पादन के लिए असली भाव फ़ीड जोड़ें।",
  },

  wa_title: { en: "WhatsApp & Voice Intake", hi: "व्हाट्सएप व आवाज़ से एंट्री" },
  wa_subtitle: {
    en: "Log a batch the way a dealer actually works — by voice, or over WhatsApp.",
    hi: "जैसे डीलर असल में काम करता है वैसे बैच दर्ज करें — आवाज़ से, या व्हाट्सएप पर।",
  },
  wa_prototype_banner: {
    en: "Prototype: this chat is simulated in the browser, using the same AI scan API — wire it to the WhatsApp Cloud API / Twilio webhook to go live on a real number.",
    hi: "प्रोटोटाइप: यह चैट ब्राउज़र में नकली है, पर असली AI स्कैन API इस्तेमाल करती है — असली नंबर पर लाइव करने हेतु WhatsApp Cloud API / Twilio से जोड़ें।",
  },
  wa_tab_whatsapp: { en: "WhatsApp simulator", hi: "व्हाट्सएप सिम्युलेटर" },
  wa_tab_voice: { en: "Voice log", hi: "आवाज़ से दर्ज करें" },
  wa_chat_greeting: {
    en: "Namaste! Send a photo of your scrap and I'll grade it, price it, and get it ready for your ledger. 📸",
    hi: "नमस्ते! अपने स्क्रैप की फोटो भेजें, मैं इसे ग्रेड और भाव के साथ तैयार करूँगा। 📸",
  },
  wa_send_sample: { en: "Send a sample photo", hi: "एक सैंपल फोटो भेजें" },
  wa_log_batch: { en: "Log this batch", hi: "यह बैच दर्ज करें" },
  wa_logged_confirm: { en: "Logged! It's in your Inventory & Ledger now. ✅", hi: "दर्ज हो गया! अब यह आपके बहीखाते में है। ✅" },
  wa_voice_prompt: {
    en: "Tap the mic and say something like “eight kilos copper wire grade B”.",
    hi: "माइक दबाएं और बोलें जैसे “आठ किलो तांबे का तार ग्रेड बी”।",
  },
  wa_voice_listening: { en: "Listening…", hi: "सुन रहे हैं…" },
  wa_voice_start: { en: "Tap to speak", hi: "बोलने के लिए दबाएं" },
  wa_voice_not_supported: {
    en: "Voice input isn't supported in this browser — try Chrome on Android/desktop.",
    hi: "इस ब्राउज़र में आवाज़ इनपुट उपलब्ध नहीं — Chrome पर आज़माएं।",
  },
  wa_voice_heard: { en: "Heard:", hi: "सुना गया:" },
  wa_voice_parsed: { en: "Parsed as:", hi: "समझा गया:" },
  wa_voice_confirm: { en: "Add to ledger", hi: "बहीखाते में जोड़ें" },
  wa_voice_retry: { en: "Try again", hi: "फिर कोशिश करें" },
  wa_voice_need_material: {
    en: "Couldn't catch a material + weight — try again, e.g. “ten kg aluminum grade A”.",
    hi: "सामग्री और वज़न समझ नहीं आया — फिर कोशिश करें, जैसे “दस किलो एल्यूमिनियम ग्रेड ए”।",
  },
} as const;

type StringKey = keyof typeof STRINGS;

interface LangValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: StringKey) => string;
}

const Ctx = createContext<LangValue | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "en" || saved === "hi") setLangState(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* ignore */
    }
  };

  const t = (key: StringKey) => STRINGS[key][lang];

  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useLang(): LangValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLang must be used within LangProvider");
  return v;
}

const MATERIAL_HI: Record<Material, string> = {
  "Copper Wire": "तांबे का तार",
  "PET Plastic": "पीईटी प्लास्टिक",
  Aluminum: "एल्यूमिनियम",
  Cardboard: "गत्ता",
  "E-Waste": "ई-कचरा",
  "Ferrous Metal": "लोहा/इस्पात",
};

const GRADE_HI: Record<Grade, string> = {
  "Grade A - Clean": "ग्रेड ए - साफ",
  "Grade B - Mixed": "ग्रेड बी - मिश्रित",
  "Grade C - Contaminated": "ग्रेड सी - दूषित",
};

export function materialLabel(material: Material, lang: Lang): string {
  return lang === "hi" ? MATERIAL_HI[material] : material;
}

export function gradeLabel(grade: Grade, lang: Lang): string {
  return lang === "hi" ? GRADE_HI[grade] : grade;
}
