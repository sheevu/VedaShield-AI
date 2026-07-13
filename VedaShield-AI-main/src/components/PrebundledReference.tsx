import React from "react";
import { PREBUNDLED_INTERACTIONS } from "../data/prebundled";
import { Info, HelpCircle, ArrowUpRight, Flame, ShieldAlert, BadgeAlert } from "lucide-react";

interface PrebundledReferenceProps {
  onLoadPair: (drugA: string, drugB: string) => void;
}

export default function PrebundledReference({ onLoadPair }: PrebundledReferenceProps) {
  return (
    <div className="bg-white rounded-[2rem] border border-natural-border p-6 shadow-xs" id="prebundled-reference-root">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-natural-primary text-white rounded-xl shadow-2xs">
          <Info className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-natural-text font-display">भारतीय घरों में आम दवा जोखिम <span className="text-sm font-semibold text-natural-primary font-sans">/ Common Indian Household Risks</span></h2>
          <p className="text-xs text-natural-muted">लोकप्रिय दवाओं के कॉम्बिनेशन जिनके लिए विशेष सावधानी बरतनी चाहिए। (Combinations with safety warnings.)</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4" id="prebundled-list-grid">
        {PREBUNDLED_INTERACTIONS.map((item, idx) => {
          const isSevere = item.severity === "Severe";
          return (
            <div
              key={idx}
              onClick={() => onLoadPair(item.drugA, item.drugB)}
              className="p-4 rounded-xl border border-natural-border bg-natural-light/35 hover:bg-natural-accent hover:border-natural-accent-border transition-all cursor-pointer flex flex-col justify-between group text-left"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase border border-natural-border/20 ${
                    isSevere ? "bg-red-50 text-red-700 border-red-200" : "bg-natural-accent text-natural-primary border-natural-accent-border"
                  }`}>
                    {item.severity} Warning / चेतावनी
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-natural-muted group-hover:text-natural-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
                <h3 className="text-xs font-bold text-natural-text font-display mb-1.5 flex items-center gap-1">
                  {item.pair}
                </h3>
                <p className="text-[11px] text-natural-muted leading-relaxed line-clamp-2">
                  {item.clinical_description}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-natural-border/60 flex items-center justify-between">
                <span className="text-[10px] font-bold text-natural-primary group-hover:underline">
                  लोड करके अनुवाद देखें (Load & Check translation) →
                </span>
                <span className="text-[8px] text-natural-muted uppercase font-mono">डेटा संदर्भ / Reference</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
