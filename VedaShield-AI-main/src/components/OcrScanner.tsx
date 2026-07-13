import React, { useState, useRef } from "react";
import { OcrResult } from "../types";
import { Camera, Upload, RefreshCw, CheckCircle2, AlertTriangle, Image as ImageIcon, Sparkles } from "lucide-react";

interface OcrScannerProps {
  onIngredientsExtracted: (ingredients: string[]) => void;
  onBrandNameExtracted?: (brand: string) => void;
}

export default function OcrScanner({ onIngredientsExtracted, onBrandNameExtracted }: OcrScannerProps) {
  const [dragActive, setDragActive] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<OcrResult | null>(null);

  // Camera States
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    // Check file type
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPG, JPEG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setImagePreview(base64);
      sendToOcr(base64, file.type);
    };
    reader.readAsDataURL(file);
  };

  // Camera Management
  const startCamera = async () => {
    setError(null);
    setScanResult(null);
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setError("Camera could not be accessed. Please upload an image or check browser permissions.");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const base64 = canvas.toDataURL("image/jpeg");
        setImagePreview(base64);
        stopCamera();
        sendToOcr(base64, "image/jpeg");
      }
    }
  };

  const sendToOcr = async (base64Image: string, mimeType: string) => {
    setIsScanning(true);
    setError(null);
    setScanResult(null);

    try {
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Image, mimeType })
      });

      if (!res.ok) {
        throw new Error(`OCR Server returned status ${res.status}`);
      }

      const data: OcrResult = await res.json();
      
      if (data.error === "INVALID_IMAGE" || (data as any).error === "INVALID_IMAGE") {
        setError(data.message || "Could not read medicine details. Please try with a clearer picture.");
      } else {
        setScanResult(data);
        if (onBrandNameExtracted && data.brand_name_raw && data.brand_name_raw !== "UNKNOWN") {
          onBrandNameExtracted(data.brand_name_raw);
        }
      }
    } catch (err: any) {
      console.error("OCR API error:", err);
      setError("Fail to scan image. Please ensure your backend is active and try again.");
    } finally {
      setIsScanning(false);
    }
  };

  const loadIngredientsToChecker = () => {
    if (scanResult && scanResult.active_ingredients.length > 0) {
      const ingredients = scanResult.active_ingredients.map(ing => ing.generic_name);
      onIngredientsExtracted(ingredients);
    }
  };

  const resetScanner = () => {
    setImagePreview(null);
    setScanResult(null);
    setError(null);
    stopCamera();
  };

  return (
    <div className="bg-white rounded-[2rem] border border-natural-border p-6 shadow-xs" id="ocr-scanner-root">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-natural-primary text-white rounded-xl shadow-2xs">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-natural-text font-display">2. स्मार्ट दवा स्कैनर <span className="text-sm font-semibold text-natural-primary font-sans">/ Smart Medicine Scanner</span></h2>
            <p className="text-xs text-natural-muted">दवा के पत्ते (strip) को स्कैन करके सक्रिय सॉल्ट की जानकारी निकालें। (Scan strip for generic salts.)</p>
          </div>
        </div>
        {imagePreview && (
          <button
            onClick={resetScanner}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-natural-light border border-natural-border hover:bg-natural-accent text-natural-text text-xs font-bold rounded-xl transition-all cursor-pointer"
            id="reset-scanner-btn"
          >
            <RefreshCw className="w-3 h-3 text-natural-primary" /> साफ करें / नया स्कैन (Clear / New)
          </button>
        )}
      </div>

      {/* Main scanner container */}
      <div className="space-y-6">
        {!imagePreview && !isCameraOpen && (
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-[2rem] p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${
              dragActive
                ? "border-natural-primary bg-natural-accent/40"
                : "border-natural-border bg-natural-light hover:bg-natural-accent hover:border-natural-primary/40"
            }`}
            id="upload-drag-zone"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/*"
            />
            <div className="w-12 h-12 rounded-full bg-white shadow-xs flex items-center justify-center text-natural-muted mb-4 border border-natural-border">
              <Upload className="w-6 h-6 text-natural-primary" />
            </div>
            <p className="text-sm font-bold text-natural-text text-center font-display">
              दवा के पत्ते का फोटो अपलोड करें (Upload medicine strip photo)
            </p>
            <p className="text-xs text-natural-muted text-center mt-1">
              फाइल खींचकर यहाँ छोड़ें या <span className="text-natural-primary font-bold underline">ब्राउज़ करें (Browse files)</span>
            </p>
            <p className="text-[10px] text-natural-muted mt-2 text-center bg-natural-light px-2.5 py-1 rounded-md">
              PNG, JPG, JPEG up to 10MB
            </p>

            <div className="w-full flex items-center justify-center gap-2 my-4">
              <div className="h-[1px] bg-natural-border flex-1"></div>
              <span className="text-[10px] font-extrabold text-natural-muted uppercase tracking-wider">या (OR)</span>
              <div className="h-[1px] bg-natural-border flex-1"></div>
            </div>

            <button
              type="button"
              id="open-camera-btn"
              onClick={(e) => {
                e.stopPropagation();
                startCamera();
              }}
              className="flex items-center gap-2 px-5 py-2.5 bg-natural-primary hover:bg-natural-primary-hover text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4" /> डिवाइस कैमरा का उपयोग करें (Use Camera)
            </button>
          </div>
        )}

        {/* Live Camera Stream */}
        {isCameraOpen && (
          <div className="relative rounded-[2rem] overflow-hidden bg-slate-900 border border-natural-border" id="camera-stream-container">
            <video
              ref={videoRef}
              className="w-full max-h-[350px] object-cover"
              playsInline
              muted
            />
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3 px-4">
              <button
                onClick={capturePhoto}
                className="px-5 py-2.5 bg-natural-primary hover:bg-natural-primary-hover text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-1.5 transition-all cursor-pointer"
                id="capture-photo-btn"
              >
                <Camera className="w-4 h-4" /> फोटो खींचें (Snap Photo)
              </button>
              <button
                onClick={stopCamera}
                className="px-5 py-2.5 bg-slate-800/80 hover:bg-slate-850 text-white text-xs font-bold rounded-xl shadow-lg transition-colors cursor-pointer"
                id="cancel-camera-btn"
              >
                रद्द करें (Cancel)
              </button>
            </div>
            {/* Guide frame overlay */}
            <div className="absolute inset-8 border border-white/40 border-dashed rounded-lg pointer-events-none flex items-center justify-center">
              <span className="text-[10px] font-semibold text-white/70 bg-slate-900/60 px-2 py-0.5 rounded-md backdrop-blur-xs">
                दवा को फ्रेम में सीधा रखें (Keep medicine flat in frame)
              </span>
            </div>
          </div>
        )}

        {/* Image Preview & Scanner Progress bar */}
        {imagePreview && (
          <div className="grid md:grid-cols-2 gap-6" id="image-ocr-preview-panel">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-natural-muted uppercase tracking-wider font-sans">अपलोड की गई दवा (Uploaded Packaging)</p>
              <div className="relative rounded-2xl overflow-hidden border border-natural-border bg-natural-light aspect-video flex items-center justify-center">
                <img
                  src={imagePreview}
                  alt="Medicine packaging scan"
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
                {isScanning && (
                  <div className="absolute inset-0 bg-[#2D3332]/20 flex flex-col items-center justify-center gap-3 backdrop-blur-xs">
                    <div className="relative w-12 h-12">
                      <div className="absolute inset-0 rounded-full border-4 border-natural-primary/20"></div>
                      <div className="absolute inset-0 rounded-full border-4 border-t-natural-primary animate-spin"></div>
                    </div>
                    <div className="bg-[#2D3332]/90 px-3 py-1.5 rounded-lg text-white text-xs font-bold tracking-wide shadow-sm flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-pulse" /> AI दवा पढ़ रहा है... (Reading with AI...)
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Scan Error Display */}
            <div className="flex flex-col justify-center">
              {error && (
                <div className="p-5 bg-white border border-amber-200 rounded-2xl text-natural-gold space-y-3" id="ocr-error-display">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-natural-gold shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-bold font-display uppercase tracking-wide">नया स्कैन आवश्यक है (Clearer Scan Required)</h3>
                      <p className="text-xs text-natural-gold/95 mt-1 leading-relaxed">{error}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-natural-gold-light hover:bg-natural-gold/10 text-natural-gold text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1 border border-natural-gold/20 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> Re-upload
                    </button>
                    <button
                      onClick={startCamera}
                      className="px-3 py-1.5 bg-natural-primary hover:bg-natural-primary-hover text-white text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <Camera className="w-3 h-3" /> Retry Camera
                    </button>
                  </div>
                </div>
              )}

              {/* Scanning Success display (The Virtual Medicine Strip) */}
              {scanResult && (
                <div className="space-y-4" id="ocr-success-display">
                  <div className="relative overflow-hidden bg-gradient-to-r from-natural-primary to-natural-primary-hover rounded-2xl p-5 text-white shadow-md border-b-4 border-natural-primary-hover">
                    {/* Metallic reflective effects */}
                    <div className="absolute inset-y-0 left-12 w-6 bg-white/10 skew-x-12 pointer-events-none"></div>
                    <div className="absolute inset-y-0 right-1/4 w-12 bg-white/5 skew-x-12 pointer-events-none"></div>

                    <div className="relative flex justify-between items-start mb-4">
                      <div>
                        <span className="text-[9px] font-extrabold uppercase tracking-widest bg-black/20 px-2 py-0.5 rounded-full border border-white/10">
                          AI Verified Extract / AI सत्यापित
                        </span>
                        <h3 className="text-base font-bold font-display mt-1 tracking-wide">
                          {scanResult.brand_name_raw !== "UNKNOWN" ? scanResult.brand_name_raw : "Extracted Formula"}
                        </h3>
                      </div>
                      <div className="flex flex-col items-end">
                        <CheckCircle2 className="w-5 h-5 text-natural-accent" />
                        <span className="text-[8px] opacity-75 mt-0.5 font-mono">
                          {scanResult.batch_or_manufacturing_details_found ? "Batch Details OK" : "Retail Pack"}
                        </span>
                      </div>
                    </div>

                    <div className="relative bg-white/10 rounded-xl p-3 border border-white/10 space-y-2">
                      <span className="text-[9px] font-bold uppercase tracking-widest text-natural-accent block">
                        सत्यापित सॉल्ट (Generic Salts Composition)
                      </span>
                      {scanResult.active_ingredients && scanResult.active_ingredients.length > 0 ? (
                        <div className="space-y-1.5">
                          {scanResult.active_ingredients.map((ing, idx) => (
                            <div key={idx} className="flex justify-between text-xs font-medium border-b border-white/5 pb-1 last:border-0">
                              <span className="text-white/95">{ing.generic_name}</span>
                              <span className="font-semibold text-white/90 bg-black/20 px-1.5 py-0.5 rounded-md text-[10px]">
                                {ing.strength}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-emerald-100 italic">No chemical active generic ingredients found.</p>
                      )}
                    </div>
                  </div>

                  {scanResult.active_ingredients && scanResult.active_ingredients.length > 0 && (
                    <button
                      onClick={loadIngredientsToChecker}
                      id="ocr-load-ingredients-btn"
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-natural-primary hover:bg-natural-primary-hover text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-natural-accent animate-pulse" /> इस सॉल्ट का उपयोग करके सेफ्टी चेक करें (Use salts)
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
