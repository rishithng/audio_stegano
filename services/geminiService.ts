
import { GoogleGenAI, Type } from "@google/genai";

/**
 * NEW ML FEATURE: Neural Insights & Capacity Analysis
 * Uses Gemini to classify the audio and determine its steganographic capacity.
 */
export const getNeuralInsights = async (audioBase64: string, mimeType: string): Promise<any> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', // Using flash for fast classification
      contents: {
        parts: [
          { inlineData: { data: audioBase64, mimeType: mimeType } },
          {
            text: `SYSTEM: Neural Audio Classifier & Stego-Capacity Engine.
            TASK: Perform a deep scan of this audio signal.
            1. Detect the likely genre or audio type (e.g., Classical, Industrial, Speech, Ambient).
            2. Calculate a 'complexityScore' (0-100) based on spectral density.
            3. Calculate a 'capacityScore' (0-100) reflecting how much data can be hidden without artifacts.
            4. Identify 3 key 'spectralFeatures' (e.g., "High Transient Energy", "Saturated Mid-range").
            5. Provide a technical 'recommendation' for bit-depth adjustment.
            
            Return valid JSON matching the specified schema.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            complexityScore: { type: Type.NUMBER },
            capacityScore: { type: Type.NUMBER },
            genreDetection: { type: Type.STRING },
            spectralFeatures: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendation: { type: Type.STRING }
          },
          required: ["complexityScore", "capacityScore", "genreDetection", "spectralFeatures", "recommendation"]
        }
      }
    });

    return JSON.parse(response.text?.trim() || "{}");
  } catch (error) {
    console.error("Neural insight analysis error:", error);
    throw error;
  }
};

/**
 * PHASE 1: Neural Psychoacoustic Analysis
 * Uses Gemini to evaluate a raw audio spectrum and identify regions 
 * that are naturally "busy" or high-frequency, making them ideal for data hiding.
 */
export const analyzeAudioZones = async (audioBase64: string, mimeType: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { inlineData: { data: audioBase64, mimeType: mimeType } },
          {
            text: `SYSTEM: You are a Neural Psychoacoustic Analyzer. 
            TASK: Identify 3 optimal frequency bands to hide a secret message in this audio file to ensure zero perceptual detection.
            CRITERIA: 
            1. Use frequency masking (high energy peaks).
            2. High-frequency LSB (Least Significant Bit) slots.
            3. Entropy-dense regions.
            
            Return valid JSON with an array 'zones' containing objects with 'band' (string, e.g. "12kHz - 14kHz"), 'securityScore' (number 0-100), and 'reasoning' (short string).`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            zones: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  band: { type: Type.STRING },
                  securityScore: { type: Type.NUMBER },
                  reasoning: { type: Type.STRING }
                },
                required: ["band", "securityScore", "reasoning"]
              }
            }
          },
          required: ["zones"]
        }
      }
    });

    const jsonStr = response.text || "{}";
    return JSON.parse(jsonStr.trim());
  } catch (error) {
    console.error("Neural analysis error:", error);
    throw error;
  }
};

/**
 * PHASE 2: Steganographic Encoding Simulation
 */
export const analyzeAndEncode = async (message: string, audioBase64: string, mimeType: string, selectedZone?: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { inlineData: { data: audioBase64, mimeType: mimeType } },
          {
            text: `SYSTEM: Deep Learning Steganography Engine.
            TASK: Hide the message "${message}" in the audio.
            TARGET ZONE: ${selectedZone || "Auto-detect optimal"}.
            INSTRUCTION: Use advanced spectral phase shifting and LSB substitution. 
            Return JSON with 'signature' (16-char hex) and 'technicalAnalysis'.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            signature: { type: Type.STRING },
            technicalAnalysis: { type: Type.STRING }
          },
          required: ["signature", "technicalAnalysis"]
        }
      }
    });

    const jsonStr = response.text || "{}";
    return JSON.parse(jsonStr.trim());
  } catch (error) {
    console.error("Encoding error:", error);
    throw error;
  }
};

/**
 * PHASE 3: Neural Extraction Protocol
 */
export const decodeMessage = async (signature: string, audioBase64: string, mimeType: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { inlineData: { data: audioBase64, mimeType: mimeType } },
          {
            text: `SYSTEM: Neural Extraction Protocol.
            TASK: Extract data using Signature "${signature}".
            Return JSON with 'decryptedMessage' and 'success'.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            decryptedMessage: { type: Type.STRING },
            success: { type: Type.BOOLEAN }
          },
          required: ["decryptedMessage", "success"]
        }
      }
    });

    const jsonStr = response.text || "{}";
    return JSON.parse(jsonStr.trim());
  } catch (error) {
    console.error("Decoding error:", error);
    throw error;
  }
};
