import React, { useState, useEffect } from "react";
import { PatientProfile, InteractionResult } from "../types";
import { addHistoryItem } from "../lib/historyService";
import { AlertOctagon, HelpCircle, ShieldCheck, Share2, Copy, Check, Printer, ArrowRight, Loader2, Heart, Sparkles } from "lucide-react";
import VoiceInputButton from "./VoiceInputButton";

interface InteractionCheckerProps {
  patientProfile: PatientProfile;
  preloadedIngredients: string[];
  clearPreloadedIngredients: () => void;
  onNewHistoryAdded?: () => void;
  loadedResult?: {
    patientProfile: PatientProfile;
    drugA: string;
    drugB: string;
    result: InteractionResult;
  } | null;
  loadedDrugA?: string;
  loadedDrugB?: string;
  clearLoadedDrugA?: () => void;
  clearLoadedDrugB?: () => void;
}

export default function InteractionChecker({
  patientProfile,
  preloadedIngredients,
  clearPreloadedIngredients,
  onNewHistoryAdded,
  loadedResult,
  loadedDrugA,
  loadedDrugB,
  clearLoadedDrugA,
  clearLoadedDrugB,
}: InteractionCheckerProps) {
  const [drugA, setDrugA] = useState("");
  const [drugB, setDrugB] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InteractionResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [checkedPoints, setCheckedPoints] = useState<Record<number, boolean>>({});

  // Handle incoming applied drug slots from manual lookup
  useEffect(() => {
    if (loadedDrugA) {
      setDrugA(loadedDrugA);
      if (clearLoadedDrugA) clearLoadedDrugA();
      
      // Auto scroll to interaction report check
      setTimeout(() => {
        const element = document.getElementById("interaction-checker-root");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
    }
  }, [loadedDrugA]);

  useEffect(() => {
    if (loadedDrugB) {
      setDrugB(loadedDrugB);
      if (clearLoadedDrugB) clearLoadedDrugB();

      // Auto scroll to interaction report check
      setTimeout(() => {
        const element = document.getElementById("interaction-checker-root");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
    }
  }, [loadedDrugB]);

  // When a historical item is loaded from history list, populate inputs and results instantly
  useEffect(() => {
    if (loadedResult) {
      setDrugA(loadedResult.drugA);
      setDrugB(loadedResult.drugB);
      setResult(loadedResult.result);
      setError(null);
      setCheckedPoints({});
    }
  }, [loadedResult]);

  // When ingredients are loaded from the scanner, auto-fill them
  useEffect(() => {
    if (preloadedIngredients.length > 0) {
      if (preloadedIngredients.length >= 2) {
        setDrugA(preloadedIngredients[0]);
        setDrugB(preloadedIngredients[1]);
      } else {
        // If only 1 ingredient is scanned, place it in Drug A and keep Drug B as is
        setDrugA(preloadedIngredients[0]);
      }
      clearPreloadedIngredients();
    }
  }, [preloadedIngredients]);

  const handleCheckInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drugA.trim() || !drugB.trim()) {
      setError("Please input both medicine names to evaluate interactions.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setCheckedPoints({});

    try {
      const response = await fetch("/api/interaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_profile: {
            relation: patientProfile.relation || "Father",
            age: patientProfile.age || 65,
            chronic_conditions: patientProfile.chronicConditions,
          },
          drug_a: drugA.trim(),
          drug_b: drugB.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data: InteractionResult = await response.json();
      setResult(data);

      // Save scanned results automatically to LocalStorage and sync with Supabase (if configured)
      try {
        await addHistoryItem(
          { ...patientProfile },
          drugA.trim(),
          drugB.trim(),
          data
        );
        if (onNewHistoryAdded) {
          onNewHistoryAdded();
        }
      } catch (saveErr) {
        console.warn("Could not write report to history list:", saveErr);
      }
    } catch (err: any) {
      console.error("Interaction API Error:", err);
      setError("Failed to run safety check. Please check your network connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (!result) return;

    // Generate dynamic deep-link back to the VedaShield app
    const base = window.location.origin;
    const params = new URLSearchParams();
    params.set("drugA", drugA.trim());
    params.set("drugB", drugB.trim());
    params.set("relation", patientProfile.relation);
    params.set("age", String(patientProfile.age));
    if (patientProfile.chronicConditions.length > 0) {
      params.set("conditions", patientProfile.chronicConditions.join(","));
    }

    const deepLink = `${base}/?${params.toString()}`;

    // Indian user-optimized Hinglish report text
    const text = `*VedaShield Sehat Suraksha Alert!* 🚨
Pehle check karein, phir safe rahein! 🙏

Aapke *${patientProfile.relation}* (Age: ${patientProfile.age}) ke liye medicine mix safety check kiya gaya:

💊 *Meds Combination:* ${result.pair}
⚠️ *Clinical Severity:* ${result.severity.toUpperCase()}

*Hinglish Home Guide (Ghar ke bado ke liye):*
"${result.patient_friendly_explanation}"

*Doctor se kya poochhna hai?*
${result.doctor_discussion_points.map((pt) => `🔹 ${pt}`).join("\n")}

🔗 *Open full safety report & doctor checklist instantly:*
${deepLink}

---
_Disclaimer: Yeh information safety awareness ke liye hai, clinical diagnosis nahi. Doctor se advice zaroor lein. VedaShield Index._`;

    const encodedText = encodeURIComponent(text);
    window.open(`https://api.whatsapp.com/send?text=${encodedText}`, "_blank");
  };


  const handleCopyToClipboard = () => {
    if (!result) return;
    const text = `VedaShield Safety Report for ${patientProfile.relation} (Age ${patientProfile.age})
Meds: ${result.pair}
Severity: ${result.severity.toUpperCase()}

Hinglish Safety Explanation:
${result.patient_friendly_explanation}

Questions to ask Doctor:
${result.doctor_discussion_points.map((pt, idx) => `${idx + 1}. ${pt}`).join("\n")}

Disclaimer: ${result.disclaimer}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleCheckPoint = (idx: number) => {
    setCheckedPoints((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Determine Severity Banner Styles
  const getSeverityStyle = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case "severe":
        return {
          bg: "bg-red-50 border-red-200 text-red-900",
          badgeBg: "bg-red-650 text-white font-extrabold",
          iconColor: "text-red-700",
          accentColor: "border-l-4 border-l-red-600",
          title: "असुरक्षित / अत्यधिक खतरा (ASURAKSHIT / HIGH DANGER)",
          desc: "इन दवाओं को एक साथ लेने से पहले तुरंत अपने डॉक्टर से संपर्क करें। बिना डॉक्टर की सलाह के खुराक न बदलें, पर शीघ्र ही चिकित्सीय परामर्श लें। (Consult your doctor urgently before combining these medicines.)",
        };
      case "moderate":
        return {
          bg: "bg-amber-50 border-amber-200 text-amber-900",
          badgeBg: "bg-amber-600 text-white font-extrabold",
          iconColor: "text-amber-700",
          accentColor: "border-l-4 border-l-amber-500",
          title: "सावधान / चिकित्सीय देखरेख आवश्यक (SAAVDHAN / PRECAUTION REQUIRED)",
          desc: "आमतौर पर खुराक में बदलाव या समय के अंतराल की आवश्यकता होती है। सही समय और शेड्यूल जानने के लिए डॉक्टर से पूछें। (Requires monitoring or scheduling adjustments.)",
        };
      case "low":
        return {
          bg: "bg-natural-accent/50 border-natural-accent-border text-natural-text",
          badgeBg: "bg-natural-primary text-white font-extrabold",
          iconColor: "text-natural-primary",
          accentColor: "border-l-4 border-l-natural-primary",
          title: "ध्यान दें / सामान्य निगरानी रखें (DHYAAN DEIN / MONITOR SYMPTOMS)",
          desc: "रिएक्शन आमतौर पर मामूली होता है। सामान्य थकान, अपच या चक्कर आने जैसे लक्षणों पर हल्की नज़र रखें। (Interaction is typically minor. Monitor general symptoms.)",
        };
      default:
        return {
          bg: "bg-natural-accent/30 border-natural-border text-natural-text",
          badgeBg: "bg-natural-primary text-white font-extrabold",
          iconColor: "text-natural-primary",
          accentColor: "border-l-4 border-l-natural-primary",
          title: "सुरक्षित / कोई गंभीर रिएक्शन नहीं (NO SEVERE CLINICAL INTERACTION)",
          desc: "दवाओं के बीच कोई प्रतिकूल आपसी रिएक्शन नहीं पाया गया है। फिर भी, हमेशा अपने डॉक्टर से इसकी पुष्टि करें। (No significant adverse interaction found between these generic salts.)",
        };
    }
  };

  const severityStyle = result ? getSeverityStyle(result.severity) : null;

  return (
    <div className="bg-white rounded-[2rem] border border-natural-border p-6 shadow-xs space-y-6" id="interaction-checker-root">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-natural-primary text-white rounded-xl shadow-2xs">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-natural-text font-display">3. दवा पारस्परिक क्रिया चेक <span className="text-sm font-semibold text-natural-primary font-sans">/ Drug Interaction Checker</span></h2>
          <p className="text-xs text-natural-muted">जेनेरिक सॉल्ट/केमिकल का नाम डालें या स्टेप 2 के स्कैन का उपयोग करें। (Enter generic salts to evaluate safety.)</p>
        </div>
      </div>

      <form onSubmit={handleCheckInteraction} className="space-y-4" id="interaction-checker-form">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-natural-muted mb-1.5 uppercase tracking-wider">
              दवा 1 (Medicine 1 - Generic salt/brand)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={drugA}
                onChange={(e) => setDrugA(e.target.value)}
                placeholder="जैसे: Aspirin, Combiflam, Telma..."
                className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-natural-border bg-natural-light focus:outline-hidden focus:ring-2 focus:ring-natural-primary/15 focus:border-natural-primary text-natural-text"
                required
                id="drug-a-input"
              />
              <VoiceInputButton
                onTranscript={(text) => setDrugA(text)}
                placeholderName="Medicine 1"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-natural-muted mb-1.5 uppercase tracking-wider">
              दवा 2 (Medicine 2 - Generic salt/brand)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={drugB}
                onChange={(e) => setDrugB(e.target.value)}
                placeholder="जैसे: Ibuprofen, Paracetamol, Atorvastatin..."
                className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-natural-border bg-natural-light focus:outline-hidden focus:ring-2 focus:ring-natural-primary/15 focus:border-natural-primary text-natural-text"
                required
                id="drug-b-input"
              />
              <VoiceInputButton
                onTranscript={(text) => setDrugB(text)}
                placeholderName="Medicine 2"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          id="run-interaction-check-btn"
          className="w-full flex items-center justify-center gap-2 py-3 bg-natural-primary hover:bg-natural-primary-hover text-white text-xs font-bold rounded-xl shadow-xs transition-colors disabled:bg-slate-300 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-natural-accent" />
              सुरक्षा मैट्रिक्स की जांच हो रही है (Checking Safety Matrix...)
            </>
          ) : (
            <>
              सुरक्षा जांच शुरू करें (Check Safety Interaction) <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs flex items-center gap-2" id="checker-error-display">
          <AlertOctagon className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Safety Report Output Card */}
      {result && severityStyle && (
        <div className="border border-natural-border rounded-[2rem] overflow-hidden shadow-xs bg-white" id="safety-report-card">
          {/* Header Severity Banner */}
          <div className={`p-6 border-b border-natural-border ${severityStyle.bg} ${severityStyle.accentColor} flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4`}>
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase ${severityStyle.badgeBg}`}>
                  {result.severity}
                </span>
                <span className="text-[10px] font-bold text-natural-muted font-mono">VedaShield Index</span>
              </div>
              <h3 className="text-sm font-black text-natural-text mt-2 font-display">
                {severityStyle.title}
              </h3>
              <p className="text-xs text-natural-muted mt-1 leading-relaxed max-w-xl">
                {severityStyle.desc}
              </p>
            </div>
            {result.clinical_description_used && (
              <div className="bg-white/80 p-3.5 rounded-xl border border-natural-border max-w-xs text-[10px] text-natural-muted italic">
                <span className="font-bold text-natural-text block not-italic mb-0.5 uppercase tracking-wider text-[8px]">Clinical Fact (DrugBank):</span>
                {result.clinical_description_used}
              </div>
            )}
          </div>

          {/* Hinglish Translation Section */}
          <div className="p-6 space-y-5 bg-natural-light/35">
            <div className="space-y-2">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-natural-primary flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-natural-primary" /> मरीज सरल भाषा अनुवाद (Hinglish Care Summary)
              </span>
              <h4 className="text-xs font-bold text-natural-muted">
                आपके/आपकी <span className="text-natural-primary font-bold">{patientProfile.relation}</span> ({patientProfile.age} वर्ष) के लिए सुरक्षा रिपोर्ट:
              </h4>
              <div className="bg-white border border-natural-border rounded-[2rem] p-6 shadow-2xs">
                <p className="text-sm text-natural-text leading-relaxed font-sans font-medium italic">
                  "{result.patient_friendly_explanation}"
                </p>
              </div>
            </div>

            {/* Doctor Discussion Checklist */}
            <div className="space-y-3">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-natural-muted flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-natural-muted" /> डॉक्टर से पूछने योग्य बातें (Doctor Discussion Guide)
              </span>
              <p className="text-xs text-natural-muted">
                डॉक्टर से चेकअप के दौरान मोबाइल पर इन बातों पर टिक करें या इन्हें पूछें (Check off during visit):
              </p>
              
              <div className="space-y-2">
                {result.doctor_discussion_points && result.doctor_discussion_points.length > 0 ? (
                  result.doctor_discussion_points.map((point, idx) => {
                    const isChecked = checkedPoints[idx] || false;
                    return (
                      <div
                        key={idx}
                        onClick={() => toggleCheckPoint(idx)}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                          isChecked
                            ? "bg-natural-accent/40 border-natural-primary/30 text-natural-muted"
                            : "bg-white border-natural-border hover:bg-natural-light text-natural-text"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                          isChecked
                            ? "bg-natural-primary border-natural-primary text-white"
                            : "border-natural-border bg-white"
                        }`}>
                          {isChecked && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <span className={`text-xs ${isChecked ? "line-through text-natural-muted" : "font-semibold"}`}>
                          {point}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-natural-muted italic">No specific questions recommended.</p>
                )}
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap gap-2.5 pt-4 border-t border-natural-border">
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center gap-1.5 px-5 py-2.5 bg-natural-primary hover:bg-natural-primary-hover text-white text-xs font-bold rounded-xl shadow-2xs transition-colors cursor-pointer"
                id="share-whatsapp-btn"
              >
                <Share2 className="w-3.5 h-3.5" /> व्हाट्सएप पर शेयर करें (WhatsApp Share)
              </button>
              <button
                onClick={handleCopyToClipboard}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-natural-light border border-natural-border hover:bg-natural-accent text-natural-text text-xs font-bold rounded-xl transition-colors cursor-pointer"
                id="copy-report-btn"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-natural-primary" /> : <Copy className="w-3.5 h-3.5 text-natural-primary" />}
                {copied ? "Copied!" : "रिपोर्ट कॉपी करें (Copy Report)"}
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-natural-light border border-natural-border hover:bg-natural-accent text-natural-text text-xs font-bold rounded-xl transition-colors cursor-pointer"
                id="print-report-btn"
              >
                <Printer className="w-3.5 h-3.5 text-natural-primary" /> प्रिंट सेफ्टी कार्ड (Print Safety Card)
              </button>
            </div>

            {/* Disclaimer */}
            <div className="bg-natural-light border border-natural-border p-4 rounded-xl text-[10px] text-natural-muted leading-normal" id="report-disclaimer">
              <span className="font-bold text-natural-muted uppercase block mb-1">चेतावनी / Disclaimer</span>
              {result.disclaimer}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
