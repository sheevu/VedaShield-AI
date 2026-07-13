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
    <div className="bg-white rounded-[2rem] border border-natural-border p-6 shadow-xs" id="patient-profile-form-container">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-natural-primary rounded-xl text-white shadow-2xs">
          <Heart className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-natural-text font-display">1. मरीज की प्रोफाइल <span className="text-sm font-semibold text-natural-primary font-sans">/ Patient Profile</span></h2>
          <p className="text-xs text-natural-muted">किसके लिए जांच कर रहे हैं? व्यक्तिगत सुरक्षा सुझावों के लिए विवरण भरें। (Fill details for personalized safety checks.)</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Relation to Caregiver */}
        <div>
          <label className="block text-xs font-semibold text-natural-muted mb-2 uppercase tracking-wider flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-natural-primary" /> पारिवारिक संबंध (Family Relationship)
          </label>
          <div className="grid grid-cols-4 gap-2 mb-2">
            {DEFAULT_RELATIONS.slice(0, 7).map((rel) => {
              const hindiRelMap: Record<string, string> = {
                "Father": "पिता (Father)",
                "Mother": "माता (Mother)",
                "Grandfather": "दादा (Grandfather)",
                "Grandmother": "दादी (Grandmother)",
                "Self": "स्वयं (Self)",
                "Spouse": "जीवनसाथी (Spouse)",
                "Uncle": "चाचा/ताऊ (Uncle)",
                "Aunt": "चाची/ताई (Aunt)"
              };
              const displayName = hindiRelMap[rel] || rel;
              return (
                <button
                  key={rel}
                  type="button"
                  id={`relation-${rel.toLowerCase()}`}
                  onClick={() => handleRelationSelect(rel)}
                  className={`py-2 px-1 text-[11px] font-bold rounded-xl border transition-all text-center cursor-pointer ${
                    profile.relation === rel
                      ? "bg-natural-primary border-natural-primary text-white shadow-2xs"
                      : "bg-natural-light border-natural-border text-natural-text hover:bg-natural-accent hover:border-natural-accent-border"
                  }`}
                >
                  {displayName}
                </button>
              );
            })}
            <button
              type="button"
              id="relation-custom-trigger"
              onClick={() => handleRelationSelect("Custom")}
              className={`py-2 px-1 text-[11px] font-bold rounded-xl border transition-all text-center cursor-pointer ${
                showCustomRelation || (!DEFAULT_RELATIONS.includes(profile.relation) && profile.relation !== "")
                  ? "bg-natural-primary border-natural-primary text-white shadow-2xs"
                  : "bg-natural-light border-natural-border text-natural-text hover:bg-natural-accent hover:border-natural-accent-border"
              }`}
            >
              अन्य (Other)
            </button>
          </div>

          {showCustomRelation && (
            <div className="flex gap-2 mt-2">
              <form onSubmit={handleCustomRelationSubmit} className="flex-1 flex gap-2" id="custom-relation-form">
                <input
                  type="text"
                  value={customRelation}
                  onChange={(e) => setCustomRelation(e.target.value)}
                  placeholder="जैसे: दादा, चाचा, नानी..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-natural-border bg-natural-light focus:outline-hidden focus:ring-2 focus:ring-natural-primary/15 focus:border-natural-primary text-natural-text"
                  required
                />
                <button
                  type="submit"
                  id="save-custom-relation-btn"
                  className="px-4 py-1.5 bg-natural-primary text-white text-xs font-bold rounded-xl hover:bg-natural-primary-hover transition-all shadow-2xs cursor-pointer"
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
            <p className="text-xs text-natural-muted mt-1">
              चुना गया संबंध (Selected relation): <span className="font-bold text-natural-primary">{profile.relation}</span>
            </p>
          )}
        </div>

        {/* Age Input */}
        <div>
          <label className="block text-xs font-semibold text-natural-muted mb-2 uppercase tracking-wider flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-natural-primary" /> मरीज की उम्र (Patient Age / Umar)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="number"
              value={profile.age || ""}
              onChange={handleAgeChange}
              placeholder="जैसे: 65"
              className="w-24 px-3 py-2 text-sm rounded-xl border border-natural-border bg-natural-light focus:outline-hidden focus:ring-2 focus:ring-natural-primary/15 focus:border-natural-primary text-natural-text"
              min="0"
              max="120"
              id="patient-age-input"
            />
            <span className="text-xs text-natural-muted">वर्ष / Years (60 वर्ष से अधिक उम्र के बुजुर्गों के लिए दवा का सुरक्षा चेक अत्यंत आवश्यक है)</span>
          </div>
        </div>

        {/* Chronic Conditions */}
        <div>
          <label className="block text-xs font-semibold text-natural-muted mb-2 uppercase tracking-wider flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-natural-primary" /> पुरानी बीमारियां (Chronic Conditions / Bimaariyaan)
          </label>
          <p className="text-xs text-natural-muted mb-3">दवाओं के रिएक्शन की जांच के लिए मरीज की मौजूदा बीमारियां चुनें (Select existing conditions):</p>
          
          <div className="flex flex-wrap gap-1.5 mb-3">
            {CHRONIC_CONDITIONS_LIST.map((cond) => {
              const isSelected = profile.chronicConditions.includes(cond);
              const conditionHindiMap: Record<string, string> = {
                "Hypertension (High BP)": "हाई बीपी (High BP)",
                "Type 2 Diabetes": "शुगर (Type 2 Diabetes)",
                "Asthma / COPD": "अस्थमा / दमा (Asthma)",
                "Chronic Kidney Disease": "किडनी रोग (Kidney)",
                "Ischemic Heart Disease": "हृदय रोग (Heart)",
                "Thyroid Disorder": "थायराइड (Thyroid)",
                "Acid Reflux / GERD": "गैस/एसिडिटी (Reflux)",
                "Osteoarthritis": "गठिया (Arthritis)",
                "Liver Disease": "लीवर की बीमारी (Liver)"
              };
              const conditionDisplayName = conditionHindiMap[cond] || cond;
              return (
                <button
                  key={cond}
                  type="button"
                  onClick={() => toggleCondition(cond)}
                  className={`px-3 py-1.5 text-xs rounded-full border transition-all flex items-center gap-1 cursor-pointer ${
                    isSelected
                      ? "bg-natural-accent border-natural-primary text-natural-text font-semibold"
                      : "bg-natural-light border-natural-border text-natural-muted hover:bg-natural-accent hover:border-natural-accent-border"
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-natural-primary" />}
                  {conditionDisplayName}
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
                placeholder="अन्य बीमारी जोड़ें (जैसे माइग्रेन, कोलेस्ट्रॉल)..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-natural-border bg-natural-light focus:outline-hidden focus:ring-2 focus:ring-natural-primary/15 focus:border-natural-primary text-natural-text"
              />
              <button
                type="submit"
                id="add-condition-btn"
                className="p-2 bg-natural-light hover:bg-natural-accent text-natural-text rounded-xl border border-natural-border transition-all cursor-pointer"
                title="Add condition"
              >
                <Plus className="w-4 h-4 text-natural-primary" />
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
