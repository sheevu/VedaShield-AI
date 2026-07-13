import { PreBundledInteraction } from "../types";

export const DEFAULT_RELATIONS = [
  "Father",
  "Mother",
  "Grandfather",
  "Grandmother",
  "Self",
  "Spouse",
  "Uncle",
  "Aunt"
];

export const CHRONIC_CONDITIONS_LIST = [
  "Hypertension (High BP)",
  "Type 2 Diabetes",
  "Asthma / COPD",
  "Chronic Kidney Disease",
  "Ischemic Heart Disease",
  "Thyroid Disorder",
  "Acid Reflux / GERD",
  "Osteoarthritis",
  "Liver Disease"
];

export const PREBUNDLED_INTERACTIONS: PreBundledInteraction[] = [
  {
    pair: "Aspirin + Ibuprofen",
    drugA: "Aspirin",
    drugB: "Ibuprofen",
    severity: "Moderate",
    clinical_description: "NSAIDs like ibuprofen may diminish the cardioprotective and antihypertensive effects of Aspirin. Together, they significantly elevate risk of gastrointestinal irritation, gas, and internal stomach bleeding."
  },
  {
    pair: "Paracetamol + Nimesulide (Nimulide)",
    drugA: "Paracetamol",
    drugB: "Nimesulide",
    severity: "Moderate",
    clinical_description: "Taking multiple pain relievers (NSAIDs/analgesics) together increases risk of severe hepatotoxicity (liver damage) and renal strain. Duplicate therapy classes should be avoided."
  },
  {
    pair: "Combiflam + Crocin",
    drugA: "Combiflam",
    drugB: "Crocin",
    severity: "Moderate",
    clinical_description: "Combiflam contains Ibuprofen and Paracetamol, while Crocin contains Paracetamol. Combining them causes paracetamol duplication, which significantly increases the risk of acute liver toxicity."
  },
  {
    pair: "Telmisartan + Ibuprofen",
    drugA: "Telmisartan",
    drugB: "Ibuprofen",
    severity: "Moderate",
    clinical_description: "Ibuprofen reduces the blood pressure lowering effect of Telmisartan and other BP medicines. Together, they can also cause acute kidney strain, especially in elderly parents."
  },
  {
    pair: "Metformin + Contrast Dye",
    drugA: "Metformin",
    drugB: "Contrast Dye",
    severity: "Severe",
    clinical_description: "Intravenous contrast dye (used in CT scans/angiography) can cause sudden temporary kidney dysfunction, leading to metformin buildup and a high-risk medical emergency called Lactic Acidosis."
  },
  {
    pair: "Atorvastatin + Clarithromycin",
    drugA: "Atorvastatin",
    drugB: "Clarithromycin",
    severity: "Severe",
    clinical_description: "Clarithromycin blocks the liver enzymes that clear Atorvastatin, resulting in toxic statin levels. This elevates the risk of severe muscle breakdown (rhabdomyolysis) and weakness."
  },
  {
    pair: "Warfarin + Aspirin",
    drugA: "Warfarin",
    drugB: "Aspirin",
    severity: "Severe",
    clinical_description: "Combining blood thinners like Warfarin with Aspirin dramatically increases the risk of major internal, gastrointestinal, or subcutaneous bleeding."
  },
  {
    pair: "Digoxin + Calcium",
    drugA: "Digoxin",
    drugB: "Calcium Carbonate",
    severity: "Severe",
    clinical_description: "Calcium administration increases the cardiac toxicity of Digoxin, which can trigger dangerous, irregular, and potentially life-threatening heart rhythms (arrhythmia)."
  },
  {
    pair: "Levothyroxine + Calcium Carbonate",
    drugA: "Levothyroxine",
    drugB: "Calcium Carbonate",
    severity: "Moderate",
    clinical_description: "Calcium supplements bind to Levothyroxine in the stomach, severely reducing its absorption and making thyroid therapy ineffective. Separate by at least 4 hours."
  },
  {
    pair: "Ciprofloxacin + Antacids (Gas tablets)",
    drugA: "Ciprofloxacin",
    drugB: "Digene / Antacids",
    severity: "Moderate",
    clinical_description: "Antacids containing calcium, magnesium, or aluminum bind to Ciprofloxacin in the gut, reducing its absorption by up to 90%. Separate these by at least 2 hours before or 6 hours after."
  }
];
