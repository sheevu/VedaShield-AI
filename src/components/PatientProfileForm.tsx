import React, { useState } from "react";
import { PatientProfile } from "../types";
import { DEFAULT_RELATIONS, CHRONIC_CONDITIONS_LIST } from "../data/prebundled";
import { Plus, Check, Heart, User, Calendar, Activity } from "lucide-react";
import VoiceInputButton from "./VoiceInputButton";

interface PatientProfileFormProps {
  profile: PatientProfile;
  onChange: (profile: PatientProfile) => void;
}

export default function PatientProfileForm({ profile, onChange }: PatientProfileFormProps) {
  const [customRelation, setCustomRelation] = useState("");
  const [customCondition, setCustomCondition] = useState("");
  const [showCustomRelation, setShowCustomRelation] = useState(false);

  const handleRelationSelect = (rel: string) => {
    if (rel === "Custom") {
      setShowCustomRelation(true);
    } else {
      setShowCustomRelation(false);
      onChange({ ...profile, relation: rel });
    }
  };

  const handleCustomRelationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customRelation.trim()) {
      onChange({ ...profile, relation: customRelation.trim() });
      setCustomRelation("");
      setShowCustomRelation(false);
    }
  };

  const handleAgeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const age = parseInt(e.target.value) || 0;
    onChange({ ...profile, age: Math.min(120, Math.max(0, age)) });
  };

  const toggleCondition = (cond: string) => {
    let updatedConditions = [...profile.chronicConditions];
    if (updatedConditions.includes(cond)) {
      updatedConditions = updatedConditions.filter((c) => c !== cond);
    } else {
      updatedConditions.push(cond);
    }
    onChange({ ...profile, chronicConditions: updatedConditions });
  };

  const handleAddCustomCondition = (e: React.FormEvent) => {
    e.preventDefault();
    if (customCondition.trim() && !profile.chronicConditions.includes(customCondition.trim())) {
      onChange({
        ...profile,
        chronicConditions: [...profile.chronicConditions, customCondition.trim()],
      });
      setCustomCondition("");
    }
  };

  return (
    <div className="bg-white rounded-[2rem] border border-[#E8E4D9] p-6 shadow-xs" id="patient-profile-form-container">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-[#4F6D6D] rounded-xl text-white shadow-2xs">
          <Heart className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#2D3332] font-display">1. Patient Profile</h2>
          <p className="text-xs text-[#8A8E8C]">Kiske liye check kar rahe hain? Fill details for personalized guidance.</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Relation to Caregiver */}
        <div>
          <label className="block text-xs font-semibold text-[#555E5C] mb-2 uppercase tracking-wider flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-[#4F6D6D]" /> Family Relationship
          </label>
          <div className="grid grid-cols-4 gap-2 mb-2">
            {DEFAULT_RELATIONS.slice(0, 7).map((rel) => (
              <button
                key={rel}
                type="button"
                id={`relation-${rel.toLowerCase()}`}
                onClick={() => handleRelationSelect(rel)}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all text-center ${
                  profile.relation === rel
                    ? "bg-[#4F6D6D] border-[#4F6D6D] text-white shadow-2xs"
                    : "bg-[#F9F8F4] border-[#E8E4D9] text-[#2D3332] hover:bg-[#F1F3ED]"
                }`}
              >
                {rel}
              </button>
            ))}
            <button
              type="button"
              id="relation-custom-trigger"
              onClick={() => handleRelationSelect("Custom")}
              className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all text-center ${
                showCustomRelation || (!DEFAULT_RELATIONS.includes(profile.relation) && profile.relation !== "")
                  ? "bg-[#4F6D6D] border-[#4F6D6D] text-white shadow-2xs"
                  : "bg-[#F9F8F4] border-[#E8E4D9] text-[#2D3332] hover:bg-[#F1F3ED]"
              }`}
            >
              Other
            </button>
          </div>

          {showCustomRelation && (
            <div className="flex gap-2 mt-2">
              <form onSubmit={handleCustomRelationSubmit} className="flex-1 flex gap-2" id="custom-relation-form">
                <input
                  type="text"
                  value={customRelation}
                  onChange={(e) => setCustomRelation(e.target.value)}
                  placeholder="E.g., Dada, Chacha, Nani..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-[#E8E4D9] bg-[#F9F8F4] focus:outline-hidden focus:ring-2 focus:ring-[#4F6D6D]/15 focus:border-[#4F6D6D] text-[#2D3332]"
                  required
                />
                <button
                  type="submit"
                  id="save-custom-relation-btn"
                  className="px-4 py-1.5 bg-[#4F6D6D] text-white text-xs font-bold rounded-xl hover:bg-opacity-95 transition-all shadow-2xs"
                >
                  Apply
                </button>
              </form>
              <VoiceInputButton
                onTranscript={(text) => setCustomRelation(text)}
                placeholderName="custom relation"
              />
            </div>
          )}

          {!DEFAULT_RELATIONS.includes(profile.relation) && profile.relation && !showCustomRelation && (
            <p className="text-xs text-[#8A8E8C] mt-1">
              Selected relationship: <span className="font-bold text-[#4F6D6D]">{profile.relation}</span>
            </p>
          )}
        </div>

        {/* Age Input */}
        <div>
          <label className="block text-xs font-semibold text-[#555E5C] mb-2 uppercase tracking-wider flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-[#4F6D6D]" /> Patient Age (Umar)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="number"
              value={profile.age || ""}
              onChange={handleAgeChange}
              placeholder="E.g. 65"
              className="w-24 px-3 py-2 text-sm rounded-xl border border-[#E8E4D9] bg-[#F9F8F4] focus:outline-hidden focus:ring-2 focus:ring-[#4F6D6D]/15 focus:border-[#4F6D6D] text-[#2D3332]"
              min="0"
              max="120"
              id="patient-age-input"
            />
            <span className="text-xs text-[#8A8E8C]">years old (Elderly parents aged 60+ have higher safety risks)</span>
          </div>
        </div>

        {/* Chronic Conditions */}
        <div>
          <label className="block text-xs font-semibold text-[#555E5C] mb-2 uppercase tracking-wider flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-[#4F6D6D]" /> Chronic Conditions (Puraani Bimaariyaan)
          </label>
          <p className="text-xs text-[#8A8E8C] mb-3">Select to help evaluate specific risks like Blood Pressure or Kidney issues.</p>
          
          <div className="flex flex-wrap gap-1.5 mb-3">
            {CHRONIC_CONDITIONS_LIST.map((cond) => {
              const isSelected = profile.chronicConditions.includes(cond);
              return (
                <button
                  key={cond}
                  type="button"
                  onClick={() => toggleCondition(cond)}
                  className={`px-3 py-1.5 text-xs rounded-full border transition-all flex items-center gap-1 ${
                    isSelected
                      ? "bg-[#E8EEDC] border-[#4F6D6D] text-[#2D3332] font-semibold"
                      : "bg-[#F9F8F4] border-[#E8E4D9] text-[#555E5C] hover:bg-[#F1F3ED]"
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-[#4F6D6D]" />}
                  {cond}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <form onSubmit={handleAddCustomCondition} className="flex-1 flex gap-2" id="custom-condition-form">
              <input
                type="text"
                value={customCondition}
                onChange={(e) => setCustomCondition(e.target.value)}
                placeholder="Add other medical condition (e.g. Migraine)..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-[#E8E4D9] bg-[#F9F8F4] focus:outline-hidden focus:ring-2 focus:ring-[#4F6D6D]/15 focus:border-[#4F6D6D] text-[#2D3332]"
              />
              <button
                type="submit"
                id="add-condition-btn"
                className="p-2 bg-[#F9F8F4] hover:bg-[#F1F3ED] text-[#2D3332] rounded-xl border border-[#E8E4D9] transition-all"
                title="Add condition"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <VoiceInputButton
              onTranscript={(text) => setCustomCondition(text)}
              placeholderName="symptom/condition"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
