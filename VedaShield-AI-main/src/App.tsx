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
      <footer className="bg-white border-t border-[#E8E4D9] mt-12" id="app-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#4F6D6D] rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-xs">
                  V
                </div>
                <div>
                  <span className="font-extrabold text-xl text-[#2D3332] tracking-tight font-display">
                    VedaShield
                  </span>
                  <p className="text-[9px] text-[#8A8E8C] uppercase tracking-widest font-semibold">Family Caregiving Portal</p>
                </div>
              </div>
              <p className="text-xs text-[#555E5C] leading-relaxed">
                Empowering Indian families with clear, empathetic, and actionable health information.
              </p>
            </div>
            <div className="grid grid-cols-2 md:col-span-2 gap-8">
              <div className="space-y-4">
                <h3 className="text-xs font-semibold text-[#2D3332] uppercase tracking-wider">Legal</h3>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="text-[#555E5C] hover:text-[#4F6D6D] transition-colors">Privacy Policy</a></li>
                  <li><a href="#" className="text-[#555E5C] hover:text-[#4F6D6D] transition-colors">Terms of Service</a></li>
                  <li><a href="#" className="text-[#555E5C] hover:text-[#4F6D6D] transition-colors">Disclaimer</a></li>
                </ul>
              </div>
              <div className="space-y-4">
                <h3 className="text-xs font-semibold text-[#2D3332] uppercase tracking-wider">Connect</h3>
                <ul className="space-y-2 text-sm">
                  <li><a href="#" className="text-[#555E5C] hover:text-[#4F6D6D] transition-colors">Helpdesk</a></li>
                  <li><a href="#" className="text-[#555E5C] hover:text-[#4F6D6D] transition-colors">Contact Us</a></li>
                  <li><a href="#" className="text-[#555E5C] hover:text-[#4F6D6D] transition-colors">Feedback</a></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-8 border-t border-[#E8E4D9] pt-8 flex flex-col sm:flex-row justify-between items-center text-xs text-[#8A8E8C]">
            <p>© 2026 VedaShield Inc. Developed for Indian eldercare with Google AI Studio & Gemini.</p>
            <div className="flex space-x-4 mt-4 sm:mt-0">
              <a href="#" aria-label="Twitter" className="text-[#8A8E8C] hover:text-[#4F6D6D] transition-colors"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.35.646 4.118 4.118 0 001.8-2.273 8.224 8.224 0 01-2.605.996A4.107 4.107 0 0014.12 4.493c-2.26 0-4.09 1.83-4.09 4.09 0 .322.037.635.106.935A11.64 11.64 0 013.85 5.5a4.093 4.093 0 001.27 5.46c-.92-.03-1.78-.28-2.54-1.4v.05c0 1.95 1.39 3.58 3.23 3.95-.34.09-.69.14-1.06.14-.26 0-.51-.03-.75-.07.51 1.6 1.99 2.76 3.75 2.8C6.18 18.01 4.54 18.6 2.82 18.6c-.32 0-.64-.02-.95-.06a11.62 11.62 0 006.42 1.88"/></svg></a>
              <a href="#" aria-label="LinkedIn" className="text-[#8A8E8C] hover:text-[#4F6D6D] transition-colors"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg></a>
              <a href="#" aria-label="GitHub" className="text-[#8A8E8C] hover:text-[#4F6D6D] transition-colors"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.11.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.91 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg></a>
            </div>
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
