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
    <div className="bg-white rounded-[2rem] border border-natural-border p-6 shadow-xs space-y-4" id="history-panel-root">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-natural-accent text-natural-primary rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-natural-text font-display">हालिया दवा स्कैन <span className="text-[11px] font-semibold text-natural-primary font-sans">/ Recent Scans</span></h2>
            <p className="text-[10px] text-natural-muted font-semibold">आपके पिछले 5 सुरक्षा चेक (Your last 5 safety reports)</p>
          </div>
        </div>

        {/* Sync Status Badge */}
        <div className="flex items-center gap-2">
          {syncStatus === "synced" && (
            <span 
              className="inline-flex items-center gap-1 text-[9px] font-extrabold text-natural-primary bg-natural-accent px-2 py-0.5 rounded-full border border-natural-accent-border cursor-pointer"
              onClick={() => setShowDbGuide(!showDbGuide)}
              title="Cloud Synchronization via Supabase is fully active. Click to view table setup guide."
            >
              <Cloud className="w-3 h-3 text-natural-primary" /> Supabase Active
            </span>
          )}
          {syncStatus === "local" && (
            <span 
              className="inline-flex items-center gap-1 text-[9px] font-extrabold text-natural-muted bg-natural-light px-2 py-0.5 rounded-full border border-natural-border cursor-pointer hover:border-natural-primary/30 transition-all"
              onClick={() => setShowDbGuide(!showDbGuide)}
              title="Storing reports inside secure LocalStorage. Setup Supabase for automatic cloud backups! Click to learn how."
            >
              <CloudOff className="w-3 h-3 text-natural-muted" /> Local Storage (Click to sync)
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
              className="p-1.5 text-natural-muted hover:text-red-650 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              title="Clear Local History"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Database Schema Setup Guide (Collapsible) */}
      {showDbGuide && (
        <div className="bg-natural-light border border-natural-border rounded-2xl p-4 text-xs text-natural-muted space-y-2 animate-fade-in">
          <p className="font-bold text-natural-text flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-natural-primary" /> How to enable Supabase Cloud Sync
          </p>
          <p className="text-[11px] leading-relaxed">
            1. Configure <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong> environment variables inside your secrets.
          </p>
          <p className="text-[11px] leading-relaxed">
            2. Run this SQL query inside your <strong>Supabase SQL Editor</strong>:
          </p>
          <pre className="p-2.5 bg-[#2D3332] text-natural-accent rounded-lg text-[9px] font-mono overflow-x-auto whitespace-pre">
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
            className="text-[10px] font-bold text-natural-primary underline block pt-1 cursor-pointer"
          >
            Got it, hide guide
          </button>
        </div>
      )}

      {/* History List */}
      {history.length === 0 ? (
        <div className="border border-dashed border-natural-border rounded-2xl p-6 text-center">
          <p className="text-xs text-natural-muted italic">अभी तक कोई दवा स्कैन नहीं की गई है। (No medication scans saved yet.)</p>
          <p className="text-[11px] text-natural-muted mt-1">सुरक्षा जांच शुरू करें या नीचे दिए गए आम जोखिम वाले कॉम्बिनेशन चुनें।</p>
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
                className="group border border-natural-border rounded-xl p-3.5 bg-white hover:bg-natural-light transition-all cursor-pointer flex justify-between items-center gap-4 hover:border-natural-primary/40"
              >
                <div className="space-y-1 text-left min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs font-bold text-natural-text truncate">
                      {item.drugA} + {item.drugB}
                    </h4>
                    <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-md border uppercase shrink-0 ${getSeverityBadgeClass(item.result.severity)}`}>
                      {item.result.severity}
                    </span>
                  </div>
                  <p className="text-[10px] text-natural-muted font-medium">
                    मरीज (Checked for): <strong className="text-natural-primary">{item.patientProfile.relation}</strong> ({item.patientProfile.age} Yrs)
                  </p>
                  <p className="text-[8px] text-natural-muted font-mono flex items-center gap-1">
                    जांच का समय: {date}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[9px] font-bold text-natural-primary opacity-0 group-hover:opacity-100 transition-opacity">
                    लोड करें (Load check)
                  </span>
                  <ArrowRight className="w-4 h-4 text-natural-muted group-hover:text-natural-primary group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
