import React, { useState } from "react";
import { Search, Sparkles, ExternalLink, AlertTriangle, Info, Calendar, ArrowUpRight, Check, Loader2, BookOpen } from "lucide-react";
import VoiceInputButton from "./VoiceInputButton";

interface Citation {
  title: string;
  url: string;
}

interface DrugInfoResult {
  brand_name: string;
  generic_salts: string;
  common_uses_hinglish: string;
  standard_dosage_info: string;
  critical_warnings_hinglish: string;
  quick_tips: string[];
  citations?: Citation[];
}

interface DrugLookupPanelProps {
  onApplyDrug: (drugName: string, slot: "A" | "B") => void;
}

export default function DrugLookupPanel({ onApplyDrug }: DrugLookupPanelProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DrugInfoResult | null>(null);
  const [copiedSlot, setCopiedSlot] = useState<"A" | "B" | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/drug-lookup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: query.trim() }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch medicine details");
      }

      const data: DrugInfoResult = await response.json();
      setResult(data);
    } catch (err: any) {
      console.error("Drug lookup error:", err);
      setError("Medicine details nahi mil paye. Please verify spelling or try another popular brand name.");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToSlot = (drugName: string, slot: "A" | "B") => {
    onApplyDrug(drugName, slot);
    setCopiedSlot(slot);
    setTimeout(() => setCopiedSlot(null), 2000);
  };

  return (
    <div className="bg-white rounded-[2rem] border border-natural-border p-6 shadow-xs space-y-6" id="drug-lookup-panel-root">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-natural-primary text-white rounded-xl shadow-2xs">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-natural-text font-display">4. दवा की सीधी खोज <span className="text-sm font-semibold text-natural-primary font-sans">/ Manual Drug Lookup</span></h2>
          <p className="text-xs text-natural-muted">दवा का नाम या सॉल्ट की जानकारी गूगल सर्च द्वारा प्राप्त करें। (Look up composition with live Google Search.)</p>
        </div>
      </div>

      {/* Search Input Box */}
      <form onSubmit={handleSearch} className="flex gap-2" id="drug-lookup-form">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="जैसे: Montair FX, Augmentin, Liv 52, Telma 40..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-natural-border bg-natural-light focus:outline-hidden focus:ring-2 focus:ring-natural-primary/15 focus:border-natural-primary text-natural-text"
            id="drug-lookup-input"
          />
          <Search className="w-4 h-4 text-natural-muted absolute left-3 top-3.5" />
        </div>
        
        {/* Voice dictation fallback */}
        <VoiceInputButton
          onTranscript={(text) => {
            setQuery(text);
            // Auto search on speech input complete
            setTimeout(() => {
              const inputEl = document.getElementById("drug-lookup-input") as HTMLInputElement;
              if (inputEl) {
                inputEl.focus();
              }
            }, 100);
          }}
          placeholderName="medicine name"
        />

        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="px-5 bg-natural-primary hover:bg-natural-primary-hover text-white text-xs font-bold rounded-xl transition-all shadow-2xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          id="drug-lookup-submit-btn"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white" /> : "खोजें (Search)"}
        </button>
      </form>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-150 rounded-xl text-red-800 text-xs" id="lookup-error">
          {error}
        </div>
      )}

      {/* Loading state indicator */}
      {loading && (
        <div className="p-12 text-center space-y-3" id="lookup-loading-spinner">
          <Loader2 className="w-8 h-8 animate-spin text-natural-primary mx-auto" />
          <p className="text-xs text-natural-primary font-bold uppercase tracking-wider animate-pulse">गूगल पर दवा की जानकारी जांची जा रही है...</p>
          <p className="text-[11px] text-natural-muted">Google Grounding: Consulting verified medical sources in real-time.</p>
        </div>
      )}

      {/* Grounded Drug Details Result Card */}
      {result && (
        <div className="border border-natural-border rounded-2xl overflow-hidden shadow-2xs bg-natural-light/30 p-5 space-y-5 animate-fadeIn" id="lookup-result-card">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-4 border-b border-natural-border/60">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-natural-accent border border-natural-accent-border rounded-full text-natural-primary text-[10px] font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3 h-3 text-natural-primary" /> Live Search Grounded
              </span>
              <h3 className="text-md font-extrabold text-natural-text font-display">{result.brand_name}</h3>
              <p className="text-xs text-natural-muted font-semibold mt-0.5">जेनेरिक सॉल्ट (Generic salt): <span className="font-mono text-natural-primary font-bold">{result.generic_salts}</span></p>
            </div>
            
            {/* Quick Actions: Load into checker slots */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleApplyToSlot(result.generic_salts || result.brand_name, "A")}
                className="px-3 py-1.5 bg-natural-primary text-white text-[10px] font-bold rounded-lg hover:bg-natural-primary-hover transition-all shadow-3xs flex items-center gap-1 cursor-pointer"
                title="Apply as Medicine 1 above"
              >
                {copiedSlot === "A" ? <Check className="w-3 h-3 text-white" /> : <ArrowUpRight className="w-3 h-3 text-white" />}
                दवा 1 में जोड़ें (Add to Med 1)
              </button>
              <button
                type="button"
                onClick={() => handleApplyToSlot(result.generic_salts || result.brand_name, "B")}
                className="px-3 py-1.5 bg-natural-text text-white text-[10px] font-bold rounded-lg hover:bg-opacity-90 transition-all shadow-3xs flex items-center gap-1 cursor-pointer"
                title="Apply as Medicine 2 above"
              >
                {copiedSlot === "B" ? <Check className="w-3 h-3 text-white" /> : <ArrowUpRight className="w-3 h-3 text-white" />}
                दवा 2 में जोड़ें (Add to Med 2)
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5 text-xs">
            {/* Common Uses Section */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-natural-text uppercase tracking-wider flex items-center gap-1.5 font-display">
                <Info className="w-3.5 h-3.5 text-natural-primary" /> दवा किस काम आती है? (Usage)
              </h4>
              <p className="text-natural-muted leading-relaxed bg-white p-3 rounded-xl border border-natural-border">{result.common_uses_hinglish}</p>
            </div>

            {/* Dosages Guide */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-natural-text uppercase tracking-wider flex items-center gap-1.5 font-display">
                <Calendar className="w-3.5 h-3.5 text-natural-primary" /> खुराक और समय (Dosage & Timing)
              </h4>
              <p className="text-natural-muted leading-relaxed bg-white p-3 rounded-xl border border-natural-border">{result.standard_dosage_info}</p>
            </div>
          </div>

          {/* Side Effects / Critical Warning */}
          <div className="space-y-1.5 text-xs">
            <h4 className="font-bold text-natural-gold uppercase tracking-wider flex items-center gap-1.5 font-display">
              <AlertTriangle className="w-3.5 h-3.5 text-natural-gold" /> नुकसान और सावधानियां (Warnings & Side Effects)
            </h4>
            <div className="p-3 bg-natural-gold-light border border-natural-gold/20 rounded-xl text-natural-gold leading-relaxed font-medium">
              {result.critical_warnings_hinglish}
            </div>
          </div>

          {/* Quick Caregiver Tips */}
          {result.quick_tips && result.quick_tips.length > 0 && (
            <div className="space-y-1.5 text-xs">
              <h4 className="font-bold text-natural-text uppercase tracking-wider font-display">
                💡 देखभालकर्ता के लिए आवश्यक टिप्स (Caregiver Tips)
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-natural-muted">
                {result.quick_tips.map((tip, idx) => (
                  <li key={idx} className="leading-relaxed">{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Citation sources */}
          {result.citations && result.citations.length > 0 && (
            <div className="pt-3 border-t border-natural-border text-xs">
              <span className="font-bold text-natural-muted uppercase tracking-widest text-[9px] block mb-2">सत्यापित गूगल संदर्भ (Grounding Sources):</span>
              <div className="flex flex-wrap gap-2">
                {result.citations.map((cite, index) => (
                  <a
                    key={index}
                    href={cite.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-natural-border text-natural-primary hover:text-natural-text hover:border-natural-primary/30 transition-all text-[11px] rounded-lg shadow-3xs"
                    title={cite.title}
                  >
                    <span className="truncate max-w-[150px] font-semibold">{cite.title}</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
