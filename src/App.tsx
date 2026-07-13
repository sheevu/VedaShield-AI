import React, { useState, useEffect } from "react";
import { PatientProfile, InteractionResult } from "./types";
import PatientProfileForm from "./components/PatientProfileForm";
import OnboardingTour from "./components/OnboardingTour";
import OcrScanner from "./components/OcrScanner";
import InteractionChecker from "./components/InteractionChecker";
import PrebundledReference from "./components/PrebundledReference";
import HistoryPanel from "./components/HistoryPanel";
import DrugLookupPanel from "./components/DrugLookupPanel";
import { HistoryItem } from "./lib/historyService";
import { ShieldCheck, Heart, User, CheckCircle2, PhoneCall, HelpCircle, FileText, Compass, Sparkles } from "lucide-react";

export default function App() {
  const [patientProfile, setPatientProfile] = useState<PatientProfile>({
    relation: "Father",
    age: 68,
    chronicConditions: ["Hypertension (High BP)"],
  });

  const [preloadedIngredients, setPreloadedIngredients] = useState<string[]>([]);
  const [runTour, setRunTour] = useState(false);
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(false);
  const [loadedDrugA, setLoadedDrugA] = useState<string>("");
  const [loadedDrugB, setLoadedDrugB] = useState<string>("");
  const [loadedHistoricalResult, setLoadedHistoricalResult] = useState<{
    patientProfile: PatientProfile;
    drugA: string;
    drugB: string;
    result: InteractionResult;
  } | null>(null);

  const handleApplyDrugFromLookup = (drugName: string, slot: "A" | "B") => {
    if (slot === "A") {
      setLoadedDrugA(drugName);
    } else {
      setLoadedDrugB(drugName);
    }
  };

  // Check for incoming WhatsApp deep links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const drugAParam = params.get("drugA");
    const drugBParam = params.get("drugB");
    const relationParam = params.get("relation");
    const ageParam = params.get("age");
    const conditionsParam = params.get("conditions");

    if (relationParam || ageParam || conditionsParam) {
      setPatientProfile({
        relation: relationParam || "Father",
        age: Number(ageParam) || 68,
        chronicConditions: conditionsParam ? conditionsParam.split(",") : ["Hypertension (High BP)"],
      });
    }

    if (drugAParam && drugBParam) {
      setPreloadedIngredients([drugAParam, drugBParam]);
      // Remove query parameters from URL for clean navigation
      window.history.replaceState({}, document.title, window.location.pathname);
      
      // Auto scroll to interaction report check
      setTimeout(() => {
        const element = document.getElementById("interaction-checker-root");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 500);
    } else if (drugAParam) {
      setPreloadedIngredients([drugAParam]);
    }
  }, []);

  const handleIngredientsExtracted = (ingredients: string[]) => {
    setPreloadedIngredients(ingredients);
  };

  const handleLoadPrebundledPair = (drugA: string, drugB: string) => {
    setPreloadedIngredients([drugA, drugB]);
    setLoadedHistoricalResult(null); // Clear loaded result when picking a preset to trigger fresh check
    // Smooth scroll to the checker section
    const checkerSection = document.getElementById("interaction-checker-root");
    if (checkerSection) {
      checkerSection.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleLoadHistoryItem = (item: HistoryItem) => {
    setPatientProfile(item.patientProfile);
    setLoadedHistoricalResult({
      patientProfile: item.patientProfile,
      drugA: item.drugA,
      drugB: item.drugB,
      result: item.result,
    });
    // Smooth scroll to reports
    const checkerSection = document.getElementById("interaction-checker-root");
    if (checkerSection) {
      checkerSection.scrollIntoView({ behavior: "smooth" });
    }
  };


  return (
    <div className="min-h-screen flex flex-col bg-[#FDFCF9] text-[#2D3332]">
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-40 bg-[#FDFCF9]/90 backdrop-blur-md border-b border-[#E8E4D9]" id="app-header-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#4F6D6D] rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-xs">
                V
              </div>
              <div>
                <span className="font-extrabold text-xl text-[#2D3332] tracking-tight font-display flex items-center gap-1.5">
                  VedaShield <span className="text-[11px] bg-[#E8EEDC] text-[#4F6D6D] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-[#4F6D6D]/10">Safety Portal</span>
                </span>
                <p className="text-[9px] text-[#8A8E8C] uppercase tracking-widest font-semibold">Family Caregiving Portal</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  setRunTour(true);
                  setTimeout(() => setRunTour(false), 500);
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#4F6D6D] bg-[#E8EEDC] hover:bg-opacity-90 rounded-xl border border-[#4F6D6D]/15 shadow-2xs transition-all"
                id="start-tour-header-btn"
                title="Start interactive onboarding tour"
              >
                <Compass className="w-4 h-4 text-[#4F6D6D]" />
                <span className="hidden md:inline">Quick Tour</span>
              </button>
              <div className="flex items-center gap-3 bg-[#E8EEDC] px-4 py-2 rounded-xl border border-[#E8E4D9]">
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] font-bold text-[#4F6D6D] uppercase tracking-wider">Active Patient</p>
                  <p className="text-xs font-semibold text-[#2D3332]">{patientProfile.relation} • {patientProfile.age} Yrs • {patientProfile.chronicConditions.length > 0 ? patientProfile.chronicConditions[0].split(' ')[0] : 'None'}</p>
                </div>
                <div className="w-8 h-8 bg-white rounded-full border border-[#4F6D6D] flex items-center justify-center text-[#4F6D6D] font-extrabold text-xs uppercase shadow-2xs">
                  {patientProfile.relation ? patientProfile.relation[0] : 'P'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Visual Block */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="relative overflow-hidden bg-white border border-[#E8E4D9] rounded-[2rem] p-6 sm:p-8 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#4F6D6D]/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-[#E8EEDC]/20 rounded-full blur-2xl pointer-events-none"></div>

          <div className="space-y-3 max-w-2xl z-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8EEDC] border border-[#4F6D6D]/10 rounded-full text-[#4F6D6D] text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-[#4F6D6D] animate-pulse" /> Empathetic Translation Layer
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D3332] tracking-tight font-display">
              Patient Clinical Safety Report
            </h1>
            <p className="text-sm text-[#555E5C] leading-relaxed">
              We translate complex, terrifying clinical drug-drug interactions from standard DrugBank Clinical registries into comforting, clear, and reassuring 
              <span className="font-semibold text-[#4F6D6D]"> "Hinglish" (Hindi + English) explanations</span> for Indian households. Save, print, or share directly with your family doctor.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0 border-t border-[#E8E4D9]/40 pt-4 md:border-t-0 md:pt-0 z-10">
            <div className="flex items-center gap-3 bg-[#F9F8F4] border border-[#E8E4D9] p-3 rounded-2xl">
              <div className="w-8 h-8 rounded-full bg-[#E8EEDC] text-[#4F6D6D] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A8E8C]">Database</p>
                <p className="text-xs font-semibold text-[#2D3332]">DrugBank Clinically Aligned</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-[#F9F8F4] border border-[#E8E4D9] p-3 rounded-2xl">
              <div className="w-8 h-8 rounded-full bg-[#E8EEDC] text-[#4F6D6D] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A8E8C]">Audience</p>
                <p className="text-xs font-semibold text-[#2D3332]">Sandwich Caregivers</p>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Intake & Scanning */}
          <div className="lg:col-span-5 space-y-8">
            {/* Step 1: Patient Profile */}
            <PatientProfileForm
              profile={patientProfile}
              onChange={setPatientProfile}
            />

            {/* Step 2: OCR Scanner */}
            <OcrScanner
              onIngredientsExtracted={handleIngredientsExtracted}
              onBrandNameExtracted={(brand) => {
                console.log("Extracted brand:", brand);
              }}
            />

            {/* Scanned Medication History List */}
            <HistoryPanel
              onLoadItem={handleLoadHistoryItem}
              triggerRefresh={historyRefreshTrigger}
            />
          </div>

          {/* Right Column: Interaction Check Reports */}
          <div className="lg:col-span-7 space-y-8">
            {/* Step 3: Interaction Checker */}
            <InteractionChecker
              patientProfile={patientProfile}
              preloadedIngredients={preloadedIngredients}
              clearPreloadedIngredients={() => setPreloadedIngredients([])}
              onNewHistoryAdded={() => setHistoryRefreshTrigger(prev => !prev)}
              loadedResult={loadedHistoricalResult}
              loadedDrugA={loadedDrugA}
              loadedDrugB={loadedDrugB}
              clearLoadedDrugA={() => setLoadedDrugA("")}
              clearLoadedDrugB={() => setLoadedDrugB("")}
            />

            {/* Step 4: Manual Drug Info Lookup */}
            <DrugLookupPanel
              onApplyDrug={handleApplyDrugFromLookup}
            />
          </div>
        </div>

        {/* Common Household Risks Library */}
        <PrebundledReference
          onLoadPair={handleLoadPrebundledPair}
        />

        {/* Informational FAQ Block */}
        <div className="bg-white border border-[#E8E4D9] rounded-[2rem] p-8 shadow-xs grid md:grid-cols-3 gap-6" id="app-faq">
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#2D3332] uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#4F6D6D]" /> Non-Diagnostic Guide
            </h3>
            <p className="text-xs text-[#555E5C] leading-relaxed">
              VedaShield reports are built for educational awareness. They contain exactly what symptoms to monitor and simple questions to ask, helping you manage care without clinical fear.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#2D3332] uppercase tracking-wider flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-[#4F6D6D]" /> What is Hinglish translation?
            </h3>
            <p className="text-xs text-[#555E5C] leading-relaxed">
              Medical jargon causes severe anxiety. We translate concepts like "nephrotoxicity" into domestic contexts, using terms like "kidney strain" or "gas/acidity" in casual conversation style.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#2D3332] uppercase tracking-wider flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4 text-[#4F6D6D]" /> Doctor Visit Checklist
            </h3>
            <p className="text-xs text-[#555E5C] leading-relaxed">
              Use our built-in print option or share the report on WhatsApp to save a copy. Show it directly to your family physician during your parent's checkup.
            </p>
          </div>
        </div>
      </main>

      {/* App Footer */}
      <footer className="bg-[#F9F8F4] border-t border-[#E8E4D9] mt-12 py-6 text-center text-xs text-[#8A8E8C]" id="app-footer">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 VedaShield Inc. Developed for Indian eldercare with Google AI Studio & Gemini.</p>
          <div className="flex gap-4">
            <span className="hover:text-[#4F6D6D] cursor-pointer font-medium">Privacy Policy</span>
            <span className="hover:text-[#4F6D6D] cursor-pointer font-medium">Terms of Service</span>
            <span className="hover:text-[#4F6D6D] cursor-pointer font-medium">Helpdesk</span>
          </div>
        </div>
      </footer>

      {/* Onboarding Tour Layer */}
      <OnboardingTour
        forceStart={runTour}
        onTourComplete={() => setRunTour(false)}
      />
    </div>
  );
}
