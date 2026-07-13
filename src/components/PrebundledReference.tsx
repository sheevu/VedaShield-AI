import React from "react";
import { PREBUNDLED_INTERACTIONS } from "../data/prebundled";
import { Info, HelpCircle, ArrowUpRight, Flame, ShieldAlert, BadgeAlert } from "lucide-react";

interface PrebundledReferenceProps {
  onLoadPair: (drugA: string, drugB: string) => void;
}

export default function PrebundledReference({ onLoadPair }: PrebundledReferenceProps) {
  return (
    <div className="bg-white rounded-[2rem] border border-[#E8E4D9] p-6 shadow-xs" id="prebundled-reference-root">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-[#4F6D6D] text-white rounded-xl shadow-2xs">
          <Info className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#2D3332] font-display">Common Indian Household Risks</h2>
          <p className="text-xs text-[#8A8E8C]">Popular medicine combinations that can carry severe or moderate safety warnings.</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4" id="prebundled-list-grid">
        {PREBUNDLED_INTERACTIONS.map((item, idx) => {
          const isSevere = item.severity === "Severe";
          return (
            <div
              key={idx}
              onClick={() => onLoadPair(item.drugA, item.drugB)}
              className="p-4 rounded-xl border border-[#E8E4D9] bg-[#F9F8F4] hover:bg-[#F1F3ED] hover:border-[#4F6D6D]/40 transition-all cursor-pointer flex flex-col justify-between group text-left"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase border border-[#E8E4D9]/20 ${
                    isSevere ? "bg-[#FEF3C7] text-[#92400E]" : "bg-[#E8EEDC] text-[#4F6D6D]"
                  }`}>
                    {item.severity} Warning
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#8A8E8C] group-hover:text-[#4F6D6D] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
                <h3 className="text-xs font-bold text-[#2D3332] font-display mb-1.5 flex items-center gap-1">
                  {item.pair}
                </h3>
                <p className="text-[11px] text-[#555E5C] leading-relaxed line-clamp-2">
                  {item.clinical_description}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#E8E4D9]/60 flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#4F6D6D] group-hover:underline">
                  Load & Check translation →
                </span>
                <span className="text-[8px] text-[#8A8E8C] uppercase font-mono">Reference data</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
