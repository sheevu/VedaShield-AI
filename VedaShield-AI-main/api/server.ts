import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up server-side JSON and URL-encoded parsers with generous limits for base64 image uploads
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Initialize the Google Gemini API client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// A database of standard common Indian drug-drug interactions for quick, high-fidelity reference
const LOCAL_INTERACTIONS: Record<string, { severity: string; clinical_description: string }> = {
  "aspirin + ibuprofen": {
    severity: "Moderate",
    clinical_description: "NSAIDs like ibuprofen may diminish the cardioprotective and antihypertensive effects of Aspirin, ACE inhibitors, and beta-blockers. Coadministration also significantly increases the risk of gastrointestinal irritation and bleeding."
  },
  "paracetamol + nimesulide": {
    severity: "Moderate",
    clinical_description: "Taking multiple pain relievers (NSAIDs) together increases the risk of severe hepatotoxicity (liver damage) and renal impairment. Avoid duplicate therapeutic classes."
  },
  "combiflam + crocin": {
    severity: "Moderate",
    clinical_description: "Combiflam contains Ibuprofen and Paracetamol, while Crocin contains Paracetamol. Combining them causes paracetamol duplication, significantly raising the risk of acute liver toxicity."
  },
  "telmisartan + ibuprofen": {
    severity: "Moderate",
    clinical_description: "Ibuprofen reduces the blood pressure lowering effect of Telmisartan and other ARBs. Together, they can also cause acute kidney strain, especially in older adults."
  },
  "metformin + contrast dye": {
    severity: "Severe",
    clinical_description: "Intravenous contrast dye (used in CT scans) can cause temporary kidney dysfunction, leading to metformin accumulation and a life-threatening risk of Lactic Acidosis."
  },
  "atorvastatin + clarithromycin": {
    severity: "Severe",
    clinical_description: "Clarithromycin inhibits the liver enzymes that process Atorvastatin, leading to extremely high statin levels in the blood. This increases the risk of severe muscle pain and breakdown (rhabdomyolysis)."
  },
  "warfarin + aspirin": {
    severity: "Severe",
    clinical_description: "Combining blood thinners like Warfarin with Aspirin dramatically increases the risk of major internal, gastrointestinal, or intracranial bleeding."
  },
  "digoxin + calcium": {
    severity: "Severe",
    clinical_description: "Calcium administration increases the toxicity of Digoxin, which can trigger dangerous, life-threatening cardiac arrhythmias (irregular heartbeats)."
  },
  "levothyroxine + calcium carbonate": {
    severity: "Moderate",
    clinical_description: "Calcium supplements bind to Levothyroxine in the gut, severely decreasing its absorption and making thyroid therapy ineffective. Separate by at least 4 hours."
  },
  "ciprofloxacin + antacids": {
    severity: "Moderate",
    clinical_description: "Antacids containing calcium, magnesium, or aluminum bind to Ciprofloxacin, reducing its absorption by up to 90%. Separate these medications by at least 2 hours before or 6 hours after."
  }
};

// 1. OCR Medicine Strip / Bottle Scanner Endpoint
app.post("/api/ocr", async (req, res) => {
  try {
    const { image, mimeType } = req.body;
    if (!image) {
      return res.status(400).json({ error: "Missing image data" });
    }

    // Clean up the base64 prefix if present
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
    const imageMimeType = mimeType || "image/jpeg";

    const ocrResponseSchema = {
      type: Type.OBJECT,
      properties: {
        brand_name_raw: {
          type: Type.STRING,
          description: "The commercial/brand name of the medicine, e.g., 'Crocin Advance 500mg' or 'Combiflam'. Do not fix typos, extract exactly as printed. Put 'UNKNOWN' if completely unreadable."
        },
        active_ingredients: {
          type: Type.ARRAY,
          description: "List of all active generic ingredients (chemical salt names) with their respective dosages/strengths",
          items: {
            type: Type.OBJECT,
            properties: {
              generic_name: {
                type: Type.STRING,
                description: "Name of the chemical salt, e.g., 'Paracetamol', 'Ibuprofen', 'Telmisartan'"
              },
              strength: {
                type: Type.STRING,
                description: "Dosage value as printed, e.g., '500 mg', '40 mg', '5 ml', '1%'"
              }
            },
            required: ["generic_name", "strength"]
          }
        },
        batch_or_manufacturing_details_found: {
          type: Type.BOOLEAN,
          description: "True if any batch numbers, manufacturing dates, expiry dates, or company details are visible on the strip/packaging."
        },
        error: {
          type: Type.STRING,
          description: "If the image does not contain a medicine strip, bottle, or legible pharmaceutical text, set this property to 'INVALID_IMAGE'. Otherwise, omit or leave empty."
        },
        message: {
          type: Type.STRING,
          description: "If error is 'INVALID_IMAGE', set this to 'No legible medicine packaging detected. Please ensure good lighting and keep the strip flat.' Otherwise, omit or leave empty."
        }
      },
      required: ["brand_name_raw", "active_ingredients", "batch_or_manufacturing_details_found"]
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: imageMimeType,
            data: base64Data
          }
        },
        {
          text: `You are the core OCR and Vision Extraction engine for VedaShield, a medical safety application. Your job is to extract text from the uploaded image of an Indian medicine strip or bottle and convert it into a clean, structured JSON object.

Analyze the image carefully. Look for the commercial Brand Name, the Active Pharmaceutical Ingredients (Generic Salt Names), and the Strength/Dosage.

Strict Operational Constraints:
1. Do not correct spelling mistakes found on the packaging. Extract text exactly as printed.
2. If text is blurry, truncated, or hard to read, extract what you can see and append a "?" to the word.
3. If the image does not contain a medicine strip, bottle, or legible pharmaceutical text, make sure to set error="INVALID_IMAGE" and message="No legible medicine packaging detected. Please ensure good lighting and keep the strip flat." in the schema output. Otherwise, do not include the error field.`
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: ocrResponseSchema,
        temperature: 0.1
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text from Gemini API");
    }

    const parsed = JSON.parse(text);
    return res.json(parsed);
  } catch (err: any) {
    console.error("OCR API Error:", err);
    return res.status(500).json({ error: "INTERNAL_ERROR", message: err.message || "Failed to parse medicine packaging." });
  }
});

// 2. Brand-to-Generic Matcher LLM for VedaShield
app.post("/api/resolve-brand", async (req, res) => {
  try {
    const { raw_ocr_brand, raw_ocr_generics } = req.body;

    const brandResolverResponseSchema = {
      type: Type.OBJECT,
      properties: {
        resolved_brand_name: {
          type: Type.STRING,
          description: "Standardized brand name after cleaning typos and OCR noise, e.g., 'Crocin'"
        },
        resolved_generic_name: {
          type: Type.STRING,
          description: "Standardized Generic Molecule Name, e.g., 'Paracetamol'"
        },
        standard_strength: {
          type: Type.STRING,
          description: "Standard dosage strength with metrics, e.g., '500mg' or '400mg'"
        },
        confidence_score: {
          type: Type.NUMBER,
          description: "Confidence score between 0.0 and 1.0 of the match"
        },
        requires_user_confirmation: {
          type: Type.BOOLEAN,
          description: "True if confidence score is below 0.75, otherwise false"
        }
      },
      required: [
        "resolved_brand_name",
        "resolved_generic_name",
        "standard_strength",
        "confidence_score",
        "requires_user_confirmation"
      ]
    };

    const systemInstruction = `You are the Brand-to-Generic Matcher LLM for VedaShield. Your role is to take raw, messy OCR text extracted from an Indian medicine strip and resolve it to a standardized, clean generic molecule by cross-referencing it with the Indian Medicine Database schema.

Your Instructions:
1. Clean up typos, OCR noise, and common character misreads (e.g., "Croc1n" -> "Crocin", "Paracetam0l" -> "Paracetamol", "Bruf3n" -> "Brufen").
2. Standardize the brand name to match standard Indian pharma nomenclature.
3. Map the brand name precisely to its active generic molecule(s) and standard metric strengths.
4. Calculate a confidence score between 0.0 and 1.0 based on how clear the OCR matches standard drug databases.
5. If the confidence score is below 0.75, set \`requires_user_confirmation\` to true.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          text: `Resolve the following OCR extracted data:
          Raw OCR Brand: ${raw_ocr_brand || "UNKNOWN"}
          Raw OCR Generics: ${JSON.stringify(raw_ocr_generics || [])}
          
          Return a valid JSON matching the schema precisely.`
        }
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: brandResolverResponseSchema,
        temperature: 0.1
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text from Gemini API for brand resolver");
    }

    const parsed = JSON.parse(text);
    return res.json(parsed);
  } catch (err: any) {
    console.error("Brand Resolver API Error:", err);
    return res.status(500).json({ error: "INTERNAL_ERROR", message: err.message || "Failed to resolve brand name." });
  }
});

// 3. Patient-Friendly Hinglish Drug Interaction Translator / Severity Reasoning Layer
app.post("/api/interaction", async (req, res) => {
  try {
    let { 
      patient_profile, 
      drug_a, 
      drug_b,
      drug_pair,
      drugbank_severity,
      clinical_description
    } = req.body;

    // Support both front-end format (drug_a, drug_b) and testing format (drug_pair as "Medicine A + Medicine B")
    if (drug_pair && (!drug_a || !drug_b)) {
      const parts = drug_pair.split("+");
      drug_a = parts[0]?.trim();
      drug_b = parts[1]?.trim();
    }

    if (!drug_a || !drug_b) {
      return res.status(400).json({ error: "Both drugs (or drug_pair) are required." });
    }

    const key = `${drug_a.trim().toLowerCase()} + ${drug_b.trim().toLowerCase()}`;
    const reverseKey = `${drug_b.trim().toLowerCase()} + ${drug_a.trim().toLowerCase()}`;

    // Look up if we have local DrugBank-styled data, otherwise we use inputs or infer
    let severity = drugbank_severity || "";
    let clinicalDescription = clinical_description || "";

    if (!severity) {
      if (LOCAL_INTERACTIONS[key]) {
        severity = LOCAL_INTERACTIONS[key].severity;
        clinicalDescription = LOCAL_INTERACTIONS[key].clinical_description;
      } else if (LOCAL_INTERACTIONS[reverseKey]) {
        severity = LOCAL_INTERACTIONS[reverseKey].severity;
        clinicalDescription = LOCAL_INTERACTIONS[reverseKey].clinical_description;
      }
    }

    const interactionResponseSchema = {
      type: Type.OBJECT,
      properties: {
        pair: {
          type: Type.STRING,
          description: "Name of the drug pair, e.g. Aspirin + Ibuprofen"
        },
        severity: {
          type: Type.STRING,
          description: "Must be exactly the provided drugbank_severity or inferred: Severe, Moderate, or Low. Do NOT escalate, downgrade, or invent."
        },
        patient_friendly_explanation: {
          type: Type.STRING,
          description: "Conversational, highly readable 'Hinglish' (Hindi written in English script) explanation mixed with simple English terms explaining the interaction in a comforting, safety-focused household style."
        },
        doctor_discussion_points: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Bulleted section with 2-4 direct practical questions that the patient can ask their doctor."
        },
        disclaimer: {
          type: Type.STRING,
          description: "Must be: 'This is an informational safety-awareness report and NOT a medical diagnosis. Do not alter dosages without consulting a certified healthcare professional.'"
        }
      },
      required: ["pair", "severity", "patient_friendly_explanation", "doctor_discussion_points", "disclaimer"]
    };

    const relation = patient_profile?.relation || (patient_profile?.Gender ? `${patient_profile.Gender === "Male" ? "Father/Grandfather" : "Mother/Grandmother"}` : "Family Member");
    const age = patient_profile?.age || patient_profile?.Age || "N/A";
    const chronic_conditions = patient_profile?.chronicConditions?.join(", ") || patient_profile?.chronic_conditions?.join(", ") || patient_profile?.ChronicConditions?.join(", ") || "None";

    const systemInstruction = `You are the Severity Reasoning & Patient Communication Layer for VedaShield. Your job is to translate complex, clinical drug-interaction data returned from the DrugBank Clinical API into a highly readable, empathetic, and plain-language report for Indian families (the "Sandwich Generation").

Your Instructions:
1. NEVER invent, escalate, or downgrade a severity rating. Rely 100% on the drugbank_severity provided (or inferred from default references).
2. Translate the raw clinical jargon into a clear, anxiety-free, plain-language explanation.
3. Provide the explanation in a clear, easy-to-read layout using "Hinglish" or simple, conversational language common in urban/semi-urban Indian households.
4. Provide a bulleted section titled "What to discuss with your doctor" (mapped inside doctor_discussion_points).
5. Append the mandatory CDSCO Class A informational disclaimer at the bottom: "This is an informational safety-awareness report and NOT a medical diagnosis. Do not alter dosages without consulting a consulting professional."`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          text: `Evaluate and translate the drug interaction safety report.
          
          Patient Profile:
          - Relation: ${relation}
          - Age: ${age}
          - Chronic Conditions: ${chronic_conditions}
          
          Drug Pair: ${drug_a} + ${drug_b}
          Provided DrugBank Severity: ${severity || "Moderate"}
          Provided Clinical Description: ${clinicalDescription || "No raw medical text provided. Perform clean safety review."}
          
          Return a valid JSON matching the interactionResponseSchema exactly.`
        }
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: interactionResponseSchema,
        temperature: 0.2
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text from Gemini API for interaction");
    }

    const parsed = JSON.parse(text);
    // Include clinical_description_used for backwards compatibility with front-end components
    parsed.clinical_description_used = clinicalDescription || parsed.clinical_description_used || "No clinical description provided.";
    return res.json(parsed);

  } catch (err: any) {
    console.error("Interaction API Error:", err);
    return res.status(500).json({ error: "INTERNAL_ERROR", message: err.message || "Failed to analyze drug interaction." });
  }
});

// 4. Google Search Grounded Drug Information Lookup Endpoint
app.post("/api/drug-lookup", async (req, res) => {
  try {
    const { query } = req.body;
    if (!query || !query.trim()) {
      return res.status(400).json({ error: "Search query is required." });
    }

    const drugLookupSchema = {
      type: Type.OBJECT,
      properties: {
        brand_name: {
          type: Type.STRING,
          description: "Properly capitalized commercial brand name, e.g. 'Montair FX' or 'Liv-52'"
        },
        generic_salts: {
          type: Type.STRING,
          description: "Active generic salts/chemical molecules, e.g., 'Montelukast (10mg) + Fexofenadine (120mg)'"
        },
        common_uses_hinglish: {
          type: Type.STRING,
          description: "Empathetic, clear summary in Hinglish explaining exactly what this medicine is used for. Keep it simple and family-friendly."
        },
        standard_dosage_info: {
          type: Type.STRING,
          description: "General usage frequency (e.g. daily, twice daily) or common food/timing rules. Always include a reminder that only their doctor should specify exact dosages."
        },
        critical_warnings_hinglish: {
          type: Type.STRING,
          description: "Key side effects and safety cautions in Hinglish (e.g., whether it causes sleepiness, liver/kidney strain, or interactions with alcohol/driving)."
        },
        quick_tips: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "2-3 practical tips for the family caregiver managing this medication."
        }
      },
      required: ["brand_name", "generic_salts", "common_uses_hinglish", "standard_dosage_info", "critical_warnings_hinglish", "quick_tips"]
    };

    const systemInstruction = `You are the Google Search Grounded Drug Information Lookup assistant for VedaShield. 
Your role is to perform a web search to fetch highly reliable, accurate, and up-to-date drug details for the medicine query provided.
You must synthesize this information into a supportive, comforting, and helpful format for Indian family caregivers.
Write the explanations in conversational 'Hinglish' (Hindi in Roman script combined with English terms) so it feels approachable and safe.
Strictly ensure all medical details (especially generic salt composition) are verified via the search tool.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          text: `Search the web and provide drug safety information for: "${query}"
          
          Return a valid JSON matching the drugLookupSchema exactly.`
        }
      ],
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: drugLookupSchema,
        temperature: 0.2
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text from Gemini API for drug lookup");
    }

    const parsed = JSON.parse(text);

    // Extract grounding URLs and titles for verification
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const citations: { title: string; url: string }[] = [];
    if (chunks && Array.isArray(chunks)) {
      chunks.forEach((chunk: any) => {
        if (chunk.web?.uri && chunk.web?.title) {
          if (!citations.some(c => c.url === chunk.web.uri)) {
            citations.push({
              title: chunk.web.title,
              url: chunk.web.uri
            });
          }
        }
      });
    }

    parsed.citations = citations;
    return res.json(parsed);

  } catch (err: any) {
    console.error("Drug Lookup API Error:", err);
    return res.status(500).json({ error: "INTERNAL_ERROR", message: err.message || "Failed to lookup drug information." });
  }
});

// Setup Vite or Static File Serving depending on environment
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`VedaShield server running on http://localhost:${PORT} under NODE_ENV=${process.env.NODE_ENV || 'development'}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
