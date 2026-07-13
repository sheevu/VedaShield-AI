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
    <div className="bg-white rounded-[2rem] border border-[#E8E4D9] p-6 shadow-xs space-y-6" id="drug-lookup-panel-root">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-[#4F6D6D] text-white rounded-xl shadow-2xs">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#2D3332] font-display">4. Manual Drug Info Lookup</h2>
          <p className="text-xs text-[#8A8E8C]">Can't scan the medicine strip? Look up the brand or salt composition with live Google Search.</p>
        </div>
      </div>

      {/* Search Input Box */}
      <form onSubmit={handleSearch} className="flex gap-2" id="drug-lookup-form">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="E.g., Montair FX, Augmentin, Liv 52, Telma 40..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#E8E4D9] bg-[#F9F8F4] focus:outline-hidden focus:ring-2 focus:ring-[#4F6D6D]/15 focus:border-[#4F6D6D] text-[#2D3332]"
            id="drug-lookup-input"
          />
          <Search className="w-4 h-4 text-[#8A8E8C] absolute left-3 top-3.5" />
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
          className="px-5 bg-[#2D3332] hover:bg-opacity-95 text-white text-xs font-bold rounded-xl transition-all shadow-2xs flex items-center gap-1.5 disabled:opacity-50"
          id="drug-lookup-submit-btn"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-white" /> : "Search"}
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
          <Loader2 className="w-8 h-8 animate-spin text-[#4F6D6D] mx-auto" />
          <p className="text-xs text-[#4F6D6D] font-bold uppercase tracking-wider animate-pulse">Searching Google & Verifying Salt Info...</p>
          <p className="text-[11px] text-[#8A8E8C]">Consulting medical sources with real-time web references.</p>
        </div>
      )}

      {/* Grounded Drug Details Result Card */}
      {result && (
        <div className="border border-[#E8E4D9] rounded-2xl overflow-hidden shadow-2xs bg-[#F9F8F4] p-5 space-y-5 animate-fadeIn" id="lookup-result-card">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-4 border-b border-[#E8E4D9]/60">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#E8EEDC] border border-[#4F6D6D]/10 rounded-full text-[#4F6D6D] text-[10px] font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3 h-3 text-[#4F6D6D]" /> Live Search Grounded
              </span>
              <h3 className="text-md font-extrabold text-[#2D3332] font-display">{result.brand_name}</h3>
              <p className="text-xs text-[#555E5C] font-semibold mt-0.5">Generic salt: <span className="font-mono text-[#4F6D6D]">{result.generic_salts}</span></p>
            </div>
            
            {/* Quick Actions: Load into checker slots */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleApplyToSlot(result.generic_salts || result.brand_name, "A")}
                className="px-3 py-1.5 bg-[#4F6D6D] text-white text-[10px] font-bold rounded-lg hover:bg-opacity-95 transition-all shadow-3xs flex items-center gap-1"
                title="Apply as Medicine 1 above"
              >
                {copiedSlot === "A" ? <Check className="w-3 h-3 text-white" /> : <ArrowUpRight className="w-3 h-3 text-white" />}
                Apply to Medicine 1
              </button>
              <button
                type="button"
                onClick={() => handleApplyToSlot(result.generic_salts || result.brand_name, "B")}
                className="px-3 py-1.5 bg-[#2D3332] text-white text-[10px] font-bold rounded-lg hover:bg-opacity-95 transition-all shadow-3xs flex items-center gap-1"
                title="Apply as Medicine 2 above"
              >
                {copiedSlot === "B" ? <Check className="w-3 h-3 text-white" /> : <ArrowUpRight className="w-3 h-3 text-white" />}
                Apply to Medicine 2
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5 text-xs">
            {/* Common Uses Section */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-[#2D3332] uppercase tracking-wider flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#4F6D6D]" /> Medicine Kis Kaam Aati Hai?
              </h4>
              <p className="text-[#555E5C] leading-relaxed bg-white p-3 rounded-xl border border-[#E8E4D9]/40">{result.common_uses_hinglish}</p>
            </div>

            {/* Dosages Guide */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-[#2D3332] uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#4F6D6D]" /> Standard Timing / Dosage
              </h4>
              <p className="text-[#555E5C] leading-relaxed bg-white p-3 rounded-xl border border-[#E8E4D9]/40">{result.standard_dosage_info}</p>
            </div>
          </div>

          {/* Side Effects / Critical Warning */}
          <div className="space-y-1.5 text-xs">
            <h4 className="font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Side Effects & Cautions (Nuksaan / Saavdhani)
            </h4>
            <div className="p-3 bg-amber-50 border border-amber-200/60 rounded-xl text-amber-900 leading-relaxed">
              {result.critical_warnings_hinglish}
            </div>
          </div>

          {/* Quick Caregiver Tips */}
          {result.quick_tips && result.quick_tips.length > 0 && (
            <div className="space-y-1.5 text-xs">
              <h4 className="font-bold text-[#2D3332] uppercase tracking-wider">
                💡 Caregiver Tips (Bado ki dekhbhaal ke liye)
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-[#555E5C]">
                {result.quick_tips.map((tip, idx) => (
                  <li key={idx} className="leading-relaxed">{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Citation sources */}
          {result.citations && result.citations.length > 0 && (
            <div className="pt-3 border-t border-[#E8E4D9]/60 text-xs">
              <span className="font-bold text-[#8A8E8C] uppercase tracking-widest text-[9px] block mb-2">Verified Google Grounding Sources:</span>
              <div className="flex flex-wrap gap-2">
                {result.citations.map((cite, index) => (
                  <a
                    key={index}
                    href={cite.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#E8E4D9] text-[#4F6D6D] hover:text-[#2D3332] hover:border-[#4F6D6D]/30 transition-all text-[11px] rounded-lg shadow-3xs"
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
