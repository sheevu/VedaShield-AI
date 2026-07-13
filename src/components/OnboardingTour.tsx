import React, { useState, useEffect, useRef } from "react";
import { Sparkles, ChevronRight, ChevronLeft, X, HelpCircle, Eye } from "lucide-react";

interface TourStep {
  targetId: string;
  title: string;
  description: string;
  placement: "top" | "bottom" | "left" | "right" | "center";
}

const TOUR_STEPS: TourStep[] = [
  {
    targetId: "patient-profile-form-container",
    title: "1. Patient Profile Form",
    description: "Start by filling out who you are checking for. Setting their relationship, age, and any chronic conditions (like High BP) helps VedaShield personalize safety warnings.",
    placement: "right",
  },
  {
    targetId: "ocr-scanner-root",
    title: "2. Smart Medicine Scanner",
    description: "Scan your medicine strip using your device camera or upload an image. Our built-in Gemini OCR instantly reads raw text to extract generic formulation salts.",
    placement: "right",
  },
  {
    targetId: "interaction-checker-root",
    title: "3. Drug Interaction Safe-Check",
    description: "Run active checks here. Standardized salts are loaded automatically from the scanner, or you can enter brand names. Gemini cross-references DrugBank clinical databases.",
    placement: "left",
  },
  {
    targetId: "drug-lookup-panel-root",
    title: "4. Live Search Grounded Lookup",
    description: "Can't scan a package? Use our manual lookup with integrated hands-free voice dictation! VedaShield searches Google with live grounding to fetch compositions and usage guidelines instantly.",
    placement: "left",
  },
  {
    targetId: "history-panel-root",
    title: "5. Recent Scans History",
    description: "The last 5 scans are saved automatically here for rapid revisit. No re-scanning needed! You can also configure Supabase for automatic, secure cloud synchronization.",
    placement: "right",
  },
  {
    targetId: "prebundled-reference-root",
    title: "6. Common Household Risks",
    description: "New to the app? Click any preloaded common combination (like Aspirin + Ibuprofen) to immediately load a demo safe-check and view an empathetic Hinglish translation.",
    placement: "top",
  },
];

interface OnboardingTourProps {
  onTourComplete?: () => void;
  forceStart?: boolean;
}

export default function OnboardingTour({ onTourComplete, forceStart = false }: OnboardingTourProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({});
  const requestRef = useRef<number | null>(null);

  // Check if first-time user
  useEffect(() => {
    let hasSeenTour = "false";
    try {
      hasSeenTour = localStorage.getItem("vedashield_onboarding_seen") || "false";
    } catch (e) {
      console.warn("localStorage is blocked or restricted in this environment. Defaulting tour seen to true.", e);
      hasSeenTour = "true";
    }

    if (forceStart) {
      setIsOpen(true);
      setCurrentStep(0);
    } else if (hasSeenTour !== "true") {
      setIsOpen(true);
      setCurrentStep(0);
    }
  }, [forceStart]);

  // Handle step elements position updates dynamically
  const updatePosition = () => {
    if (!isOpen) return;
    const step = TOUR_STEPS[currentStep];
    const element = document.getElementById(step.targetId);

    if (element) {
      const rect = element.getBoundingClientRect();
      const scrollY = window.scrollY;
      const scrollX = window.scrollX;

      const elementTop = rect.top + scrollY;
      const elementLeft = rect.left + scrollX;

      setCoords({
        top: elementTop,
        left: elementLeft,
        width: rect.width,
        height: rect.height,
      });

      // Calculate tooltip position
      const gap = 16;
      let top = 0;
      let left = 0;
      const tooltipWidth = 360;
      const tooltipHeight = 240; // Approx height

      // Viewport bounds
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      // Layout strategies based on placement setting and viewport space
      if (viewportWidth < 768) {
        // Mobile layout: Fixed bottom center or overlay
        setTooltipStyle({
          position: "fixed",
          bottom: "16px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "calc(100% - 32px)",
          maxWidth: "400px",
          zIndex: 50,
        });
        return;
      }

      switch (step.placement) {
        case "right":
          left = elementLeft + rect.width + gap;
          top = elementTop + rect.height / 2 - tooltipHeight / 2;
          // Boundary adjustment
          if (left + tooltipWidth > viewportWidth + scrollX) {
            left = elementLeft - tooltipWidth - gap;
          }
          break;
        case "left":
          left = elementLeft - tooltipWidth - gap;
          top = elementTop + rect.height / 2 - tooltipHeight / 2;
          if (left < scrollX) {
            left = elementLeft + rect.width + gap;
          }
          break;
        case "top":
          left = elementLeft + rect.width / 2 - tooltipWidth / 2;
          top = elementTop - tooltipHeight - gap;
          if (top < scrollY) {
            top = elementTop + rect.height + gap;
          }
          break;
        case "bottom":
        default:
          left = elementLeft + rect.width / 2 - tooltipWidth / 2;
          top = elementTop + rect.height + gap;
          break;
      }

      // Check overflow boundaries
      if (left < scrollX + 16) left = scrollX + 16;
      if (left + tooltipWidth > viewportWidth + scrollX - 16) {
        left = viewportWidth + scrollX - tooltipWidth - 16;
      }
      if (top < scrollY + 16) top = scrollY + 16;

      setTooltipStyle({
        position: "absolute",
        top: `${top}px`,
        left: `${left}px`,
        width: `${tooltipWidth}px`,
        zIndex: 50,
      });
    } else {
      // Fallback: Center of screen
      setTooltipStyle({
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: "90%",
        maxWidth: "400px",
        zIndex: 50,
      });
      setCoords(null);
    }
  };

  // Scroll current target into view when step changes
  useEffect(() => {
    if (isOpen) {
      const step = TOUR_STEPS[currentStep];
      const element = document.getElementById(step.targetId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }

      // Wait a moment for scroll to settle, then loop updates to track smooth scrolling
      const timer = setTimeout(() => {
        updatePosition();
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [currentStep, isOpen]);

  // Listen to scrolling/resizing to recalculate position smoothly
  useEffect(() => {
    if (isOpen) {
      const handleScrollResize = () => {
        updatePosition();
      };
      window.addEventListener("scroll", handleScrollResize, { passive: true });
      window.addEventListener("resize", handleScrollResize);
      
      // Setup animation frame loop for high accuracy during transition
      const loop = () => {
        updatePosition();
        requestRef.current = requestAnimationFrame(loop);
      };
      requestRef.current = requestAnimationFrame(loop);

      return () => {
        window.removeEventListener("scroll", handleScrollResize);
        window.removeEventListener("resize", handleScrollResize);
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
      };
    }
  }, [isOpen, currentStep]);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeTour();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const completeTour = () => {
    try {
      localStorage.setItem("vedashield_onboarding_seen", "true");
    } catch (e) {
      console.warn("Could not write to localStorage in sandboxed iframe", e);
    }
    setIsOpen(false);
    if (onTourComplete) onTourComplete();
  };

  if (!isOpen) return null;

  const activeStep = TOUR_STEPS[currentStep];

  return (
    <div className="relative" style={{ zIndex: 9999 }}>
      {/* Dimmed Overlay with quick dismiss */}
      <div 
        onClick={completeTour}
        className="fixed inset-0 bg-[#2D3332]/40 transition-opacity duration-300 z-40 pointer-events-auto cursor-pointer" 
        title="Click anywhere to exit tour"
      />

      {/* Target Highlight Ring */}
      {coords && (
        <div
          className="absolute border-4 border-[#4F6D6D] rounded-[2rem] pointer-events-none transition-all duration-300 z-50 ring-4 ring-amber-400/80 ring-offset-2 ring-offset-[#FDFCF9] shadow-[0_0_40px_rgba(79,109,109,0.45)] bg-[#4F6D6D]/5 animate-pulse"
          style={{
            top: `${coords.top - 8}px`,
            left: `${coords.left - 8}px`,
            width: `${coords.width + 16}px`,
            height: `${coords.height + 16}px`,
          }}
        />
      )}

      {/* Floating Tooltip Card */}
      <div
        style={tooltipStyle}
        className="bg-[#FDFCF9] border border-[#E8E4D9] rounded-[2rem] p-6 shadow-xl transition-all duration-300 flex flex-col gap-4 text-[#2D3332] relative"
        id="onboarding-tooltip-card"
      >
        {/* Floating close button */}
        <button
          onClick={completeTour}
          className="absolute top-4 right-4 p-1 rounded-full text-[#8A8E8C] hover:text-[#2D3332] hover:bg-[#F1F3ED] transition-colors"
          title="Skip Tour"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Step Indicator badge */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] bg-[#E8EEDC] text-[#4F6D6D] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider border border-[#4F6D6D]/10 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#4F6D6D]" /> Onboarding Tour
          </span>
          <span className="text-xs text-[#8A8E8C] font-mono">
            {currentStep + 1} of {TOUR_STEPS.length}
          </span>
        </div>

        {/* Tooltip Content */}
        <div className="space-y-1">
          <h3 className="text-base font-black text-[#2D3332] font-display">
            {activeStep.title}
          </h3>
          <p className="text-xs text-[#555E5C] leading-relaxed">
            {activeStep.description}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between mt-2 pt-4 border-t border-[#E8E4D9]">
          <button
            onClick={completeTour}
            className="text-xs font-bold text-[#8A8E8C] hover:text-[#2D3332] transition-colors"
          >
            Skip
          </button>
          
          <div className="flex gap-2">
            {currentStep > 0 && (
              <button
                onClick={handlePrev}
                className="flex items-center gap-1 px-3 py-2 bg-[#F9F8F4] border border-[#E8E4D9] text-[#2D3332] text-xs font-bold rounded-xl hover:bg-[#F1F3ED] transition-all"
              >
                <ChevronLeft className="w-3 h-3" /> Back
              </button>
            )}
            <button
              onClick={handleNext}
              className="flex items-center gap-1 px-4 py-2 bg-[#4F6D6D] text-white text-xs font-bold rounded-xl hover:bg-opacity-95 shadow-2xs transition-all"
            >
              {currentStep === TOUR_STEPS.length - 1 ? "Finish" : "Next"} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
