import { createClient } from "@supabase/supabase-js";
import { PatientProfile, InteractionResult } from "../types";

// Types for historical items
export interface HistoryItem {
  id: string;
  timestamp: string;
  patientProfile: PatientProfile;
  drugA: string;
  drugB: string;
  result: InteractionResult;
}

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || "";
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || "";

// Safe Supabase client initialization (will be null if keys are absent)
export const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

const LOCAL_STORAGE_KEY = "vedashield_scanned_history";

/**
 * Gets the history from LocalStorage
 */
export function getLocalHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const items = JSON.parse(raw);
    if (Array.isArray(items)) {
      return items.slice(0, 5); // Keep last 5
    }
  } catch (err) {
    console.error("Failed to read local history:", err);
  }
  return [];
}

/**
 * Saves history to LocalStorage
 */
export function saveLocalHistory(items: HistoryItem[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items.slice(0, 5)));
  } catch (err) {
    console.error("Failed to write local history:", err);
  }
}

/**
 * Adds a new scan result to local history and syncs it with Supabase if configured
 */
export async function addHistoryItem(
  patientProfile: PatientProfile,
  drugA: string,
  drugB: string,
  result: InteractionResult
): Promise<HistoryItem[]> {
  const newItem: HistoryItem = {
    id: `scan-${Date.now()}`,
    timestamp: new Date().toISOString(),
    patientProfile,
    drugA,
    drugB,
    result,
  };

  const currentList = getLocalHistory();
  // Filter out any duplicates of the same drug pair to avoid clutter
  const filteredList = currentList.filter(
    (item) =>
      !(
        (item.drugA.toLowerCase() === drugA.toLowerCase() && item.drugB.toLowerCase() === drugB.toLowerCase()) ||
        (item.drugA.toLowerCase() === drugB.toLowerCase() && item.drugB.toLowerCase() === drugA.toLowerCase())
      )
  );

  const updatedList = [newItem, ...filteredList].slice(0, 5);
  saveLocalHistory(updatedList);

  // Sync to Supabase if configured
  if (supabase) {
    try {
      const { error } = await supabase.from("vedashield_reports").insert([
        {
          id: newItem.id,
          timestamp: newItem.timestamp,
          patient_relation: patientProfile.relation,
          patient_age: patientProfile.age,
          patient_chronic_conditions: patientProfile.chronicConditions,
          drug_a: drugA,
          drug_b: drugB,
          severity: result.severity,
          result_data: result,
        },
      ]);
      if (error) {
        console.warn("Supabase Sync Warning: Failed to insert report, database table may not exist yet:", error.message);
      } else {
        console.log("Successfully synchronized report with Supabase cloud backup.");
      }
    } catch (e: any) {
      console.warn("Supabase Sync exception (handled gracefully):", e.message || e);
    }
  }

  return updatedList;
}

/**
 * Syncs the local history from Supabase if keys are set and table is ready
 */
export async function fetchSupabaseHistory(): Promise<HistoryItem[] | null> {
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from("vedashield_reports")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(5);

    if (error) {
      console.warn("Failed to fetch from Supabase. Make sure 'vedashield_reports' table is created:", error.message);
      return null;
    }

    if (data && Array.isArray(data)) {
      const mapped: HistoryItem[] = data.map((row) => ({
        id: row.id || `supabase-${row.created_at || Date.now()}`,
        timestamp: row.timestamp || row.created_at || new Date().toISOString(),
        patientProfile: {
          relation: row.patient_relation || "Family Member",
          age: Number(row.patient_age) || 60,
          chronicConditions: row.patient_chronic_conditions || [],
        },
        drugA: row.drug_a || "",
        drugB: row.drug_b || "",
        result: (row.result_data as InteractionResult) || {
          pair: `${row.drug_a} + ${row.drug_b}`,
          severity: row.severity || "Moderate",
          patient_friendly_explanation: "",
          doctor_discussion_points: [],
          disclaimer: "",
        },
      }));
      return mapped;
    }
  } catch (err: any) {
    console.warn("Supabase Fetch Exception:", err.message || err);
  }
  return null;
}
