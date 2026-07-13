import React, { useState, useEffect } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  placeholderName?: string;
  className?: string;
}

export default function VoiceInputButton({ onTranscript, placeholderName = "input", className = "" }: VoiceInputButtonProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    // Check for speech recognition support in window
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    // Set language to Hinglish/Hindi or English (en-IN is excellent for Indian accents)
    rec.lang = "en-IN";

    rec.onstart = () => {
      setIsListening(true);
      setErrorMsg(null);
    };

    rec.onresult = (event: any) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        // Strip trailing periods that some speech recognizers append
        const cleanTranscript = transcript.replace(/\.$/, "").trim();
        onTranscript(cleanTranscript);
      }
    };

    rec.onerror = (event: any) => {
      console.warn("Speech recognition error:", event.error);
      if (event.error === "not-allowed") {
        setErrorMsg("Microphone access blocked. Please enable mic permissions.");
      } else if (event.error === "no-speech") {
        setErrorMsg("No speech detected. Please speak clearly into your mic.");
      } else {
        setErrorMsg(`Speech error: ${event.error}`);
      }
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    setRecognition(rec);
  }, []);

  const toggleListening = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isSupported) {
      alert("Voice input is not supported in your browser. Please try Google Chrome, Safari, or Microsoft Edge.");
      return;
    }

    if (!recognition) return;

    if (isListening) {
      recognition.stop();
    } else {
      setErrorMsg(null);
      try {
        recognition.start();
      } catch (err: any) {
        console.error("Speech recognition start failed:", err);
        recognition.stop();
      }
    }
  };

  // Clear toast error after 4 seconds
  useEffect(() => {
    if (errorMsg) {
      const timer = setTimeout(() => setErrorMsg(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [errorMsg]);

  if (!isSupported) {
    return (
      <button
        type="button"
        disabled
        className={`p-2.5 bg-[#F9F8F4] text-slate-300 rounded-xl border border-dashed border-[#E8E4D9] cursor-not-allowed ${className}`}
        title="Voice dictation is unsupported in this browser"
      >
        <MicOff className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={toggleListening}
        className={`p-2.5 rounded-xl border transition-all relative flex items-center justify-center ${
          isListening
            ? "bg-red-500 border-red-500 text-white animate-pulse"
            : "bg-[#F9F8F4] border-[#E8E4D9] text-[#4F6D6D] hover:bg-[#F1F3ED] hover:border-[#4F6D6D]/30"
        } ${className}`}
        title={isListening ? `Listening... Click to stop dictating ${placeholderName}` : `Dictate ${placeholderName} hands-free`}
      >
        {isListening ? (
          <div className="relative">
            <Mic className="w-4 h-4 text-white" />
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
          </div>
        ) : (
          <Mic className="w-4 h-4" />
        )}
      </button>

      {/* Real-time speech status toast popover */}
      {isListening && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-[#2D3332] text-[#FDFCF9] text-[10px] font-bold rounded-lg shadow-md whitespace-nowrap z-50 flex items-center gap-1.5 pointer-events-none animate-bounce">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
          Meds bolo (Speak now)...
        </div>
      )}

      {/* Floating error notification */}
      {errorMsg && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-red-600 text-white text-[10px] font-bold rounded-lg shadow-lg whitespace-nowrap z-50">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
