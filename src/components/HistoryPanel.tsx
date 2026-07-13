import React, { useEffect, useState } from "react";
import { HistoryItem, getLocalHistory, fetchSupabaseHistory, supabase } from "../lib/historyService";
import { Clock, RefreshCw, Cloud, CloudOff, AlertCircle, Trash2, ArrowRight, Shield } from "lucide-react";

interface HistoryPanelProps {
  onLoadItem: (item: HistoryItem) => void;
  triggerRefresh: boolean;
}

export default function HistoryPanel({ onLoadItem, triggerRefresh }: HistoryPanelProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [syncStatus, setSyncStatus] = useState<"synced" | "local" | "error">("local");
  const [loading, setLoading] = useState(false);
  const [showDbGuide, setShowDbGuide] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    // 1. Load Local history first for instant rendering
    const localItems = getLocalHistory();
    setHistory(localItems);

    // 2. If Supabase is configured, try fetching and merging cloud items
    if (supabase) {
      setSyncStatus("synced");
      const cloudItems = await fetchSupabaseHistory();
      if (cloudItems && cloudItems.length > 0) {
        // Merge cloud items, keeping unique ones based on drug names
        const merged = [...cloudItems, ...localItems];
        const unique = merged.reduce<HistoryItem[]>((acc, current) => {
          const isDup = acc.some(
            (item) =>
              (item.drugA.toLowerCase() === current.drugA.toLowerCase() &&
                item.drugB.toLowerCase() === current.drugB.toLowerCase()) ||
              (item.drugA.toLowerCase() === current.drugB.toLowerCase() &&
                item.drugB.toLowerCase() === current.drugA.toLowerCase())
          );
          if (!isDup) acc.push(current);
          return acc;
        }, []);
        setHistory(unique.slice(0, 5));
      } else if (cloudItems === null) {
        setSyncStatus("error");
      }
    } else {
      setSyncStatus("local");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadHistory();
  }, [triggerRefresh]);

  const handleClearHistory = () => {
    if (confirm("Are you sure you want to clear your local scanned history?")) {
      localStorage.removeItem("vedashield_scanned_history");
      setHistory([]);
    }
  };

  const getSeverityBadgeClass = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case "severe":
        return "bg-red-50 text-red-700 border-red-200";
      case "moderate":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "low":
      default:
        return "bg-teal-50 text-teal-700 border-teal-200";
    }
  };

  return (
    <div className="bg-white rounded-[2rem] border border-[#E8E4D9] p-6 shadow-xs space-y-4" id="history-panel-root">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-[#E8EEDC] text-[#4F6D6D] rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-[#2D3332] font-display">Recent Medicine Scans</h2>
            <p className="text-[10px] text-[#8A8E8C] font-semibold">Your last 5 safety reports at a glance</p>
          </div>
        </div>

        {/* Sync Status Badge */}
        <div className="flex items-center gap-2">
          {syncStatus === "synced" && (
            <span 
              className="inline-flex items-center gap-1 text-[9px] font-extrabold text-[#4F6D6D] bg-[#E8EEDC] px-2 py-0.5 rounded-full border border-[#4F6D6D]/15 cursor-pointer"
              onClick={() => setShowDbGuide(!showDbGuide)}
              title="Cloud Synchronization via Supabase is fully active. Click to view table setup guide."
            >
              <Cloud className="w-3 h-3 text-[#4F6D6D]" /> Supabase Active
            </span>
          )}
          {syncStatus === "local" && (
            <span 
              className="inline-flex items-center gap-1 text-[9px] font-extrabold text-[#8A8E8C] bg-[#F9F8F4] px-2 py-0.5 rounded-full border border-[#E8E4D9] cursor-pointer hover:border-[#4F6D6D]/30 transition-all"
              onClick={() => setShowDbGuide(!showDbGuide)}
              title="Storing reports inside secure LocalStorage. Setup Supabase for automatic cloud backups! Click to learn how."
            >
              <CloudOff className="w-3 h-3 text-[#8A8E8C]" /> Local Storage (Click to sync)
            </span>
          )}
          {syncStatus === "error" && (
            <span 
              className="inline-flex items-center gap-1 text-[9px] font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 cursor-pointer"
              onClick={() => setShowDbGuide(!showDbGuide)}
              title="Supabase keys found but connection failed. Make sure your database table exists. Click to see instructions."
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Database Error
            </span>
          )}

          {history.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="p-1.5 text-[#8A8E8C] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Clear Local History"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Database Schema Setup Guide (Collapsible) */}
      {showDbGuide && (
        <div className="bg-[#F9F8F4] border border-[#E8E4D9] rounded-2xl p-4 text-xs text-[#555E5C] space-y-2 animate-fade-in">
          <p className="font-bold text-[#2D3332] flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-[#4F6D6D]" /> How to enable Supabase Cloud Sync
          </p>
          <p className="text-[11px] leading-relaxed">
            1. Configure <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong> environment variables inside your workspace secrets.
          </p>
          <p className="text-[11px] leading-relaxed">
            2. Run this SQL query inside your <strong>Supabase SQL Editor</strong> to construct the target table structure:
          </p>
          <pre className="p-2.5 bg-[#2D3332] text-[#E8EEDC] rounded-lg text-[9px] font-mono overflow-x-auto whitespace-pre">
{`create table if not exists public.vedashield_reports (
  id text primary key,
  timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
  patient_relation text,
  patient_age integer,
  patient_chronic_conditions text[],
  drug_a text,
  drug_b text,
  severity text,
  result_data jsonb
);`}
          </pre>
          <button 
            onClick={() => setShowDbGuide(false)}
            className="text-[10px] font-bold text-[#4F6D6D] underline block pt-1"
          >
            Got it, hide guide
          </button>
        </div>
      )}

      {/* History List */}
      {history.length === 0 ? (
        <div className="border border-dashed border-[#E8E4D9] rounded-2xl p-6 text-center">
          <p className="text-xs text-[#8A8E8C] italic">No medication scans saved yet.</p>
          <p className="text-[11px] text-[#8A8E8C] mt-1">Run an interaction check above or choose a household risk to begin.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {history.map((item) => {
            const date = new Date(item.timestamp).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <div
                key={item.id}
                onClick={() => onLoadItem(item)}
                className="group border border-[#E8E4D9] rounded-xl p-3.5 bg-[#FDFCF9] hover:bg-[#F9F8F4] transition-all cursor-pointer flex justify-between items-center gap-4 hover:border-[#4F6D6D]/40"
              >
                <div className="space-y-1 text-left min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs font-bold text-[#2D3332] truncate">
                      {item.drugA} + {item.drugB}
                    </h4>
                    <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-md border uppercase shrink-0 ${getSeverityBadgeClass(item.result.severity)}`}>
                      {item.result.severity}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#555E5C] font-medium">
                    Checked for: <strong className="text-[#4F6D6D]">{item.patientProfile.relation}</strong> ({item.patientProfile.age} yrs)
                  </p>
                  <p className="text-[8px] text-[#8A8E8C] font-mono flex items-center gap-1">
                    Checked on {date}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[9px] font-bold text-[#4F6D6D] opacity-0 group-hover:opacity-100 transition-opacity">
                    Load Check
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#8A8E8C] group-hover:text-[#4F6D6D] group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
