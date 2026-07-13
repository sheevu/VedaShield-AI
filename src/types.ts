export interface PatientProfile {
  relation: string;
  age: number;
  chronicConditions: string[];
}

export interface ActiveIngredient {
  generic_name: string;
  strength: string;
}

export interface OcrResult {
  brand_name_raw: string;
  active_ingredients: ActiveIngredient[];
  batch_or_manufacturing_details_found: boolean;
  error?: string;
  message?: string;
}

export interface InteractionResult {
  pair: string;
  severity: "Severe" | "Moderate" | "Low" | "None";
  clinical_description_used?: string;
  patient_friendly_explanation: string;
  doctor_discussion_points: string[];
  disclaimer: string;
}

export interface PreBundledInteraction {
  pair: string;
  drugA: string;
  drugB: string;
  severity: "Severe" | "Moderate" | "Low";
  clinical_description: string;
}
