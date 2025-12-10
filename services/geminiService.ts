

import { GoogleGenAI, Type } from "@google/genai";
import { DiseaseInfo } from "../types";

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API Key not found in environment variables");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const fetchDiseaseInfo = async (diseaseName: string): Promise<DiseaseInfo> => {
  const ai = getAiClient();
  if (!ai) {
    throw new Error("API Config Error: Key missing.");
  }

  try {
    const prompt = `
      Provide a detailed medical summary for the disease: "${diseaseName}".
      Include:
      1. A general description.
      2. A list of common symptoms.
      3. A list of commercial medicines, supplements, or specific drug classes (e.g., "Ibuprofen", "Hydrocortisone cream"). Do NOT include lifestyle advice like "Rest", "Fluids", or "Exercise" in this specific list.
      4. Prevention methods.
      Keep the tone professional yet accessible.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING },
            symptoms: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            medicines: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            preventions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["name", "description", "symptoms", "medicines", "preventions"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No data returned from AI");

    const data = JSON.parse(text);
    
    // Ensure arrays exist to prevent crashes
    return {
      name: data.name || diseaseName,
      description: data.description || "No description available.",
      symptoms: Array.isArray(data.symptoms) ? data.symptoms : [],
      medicines: Array.isArray(data.medicines) ? data.medicines : [],
      preventions: Array.isArray(data.preventions) ? data.preventions : []
    } as DiseaseInfo;

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const suggestNewDiseases = async (existingDiseases: string[]): Promise<string[]> => {
  const ai = getAiClient();
  if (!ai) throw new Error("API Key Missing");

  try {
    // We limit the context to prevent token overflow, though usually fine with Gemini 1.5/2.5
    // If list is massive, we might randomly sample, but for <1000 items it's okay.
    const contextList = existingDiseases.join(", ");

    const prompt = `
      I have a database of medical diseases.
      Current list: ${contextList}.
      
      Please generate a JSON list of 20 NEW, REAL medical diseases that are NOT in the list above.
      - Do not use variations of existing names if possible.
      - Return ONLY a JSON array of strings.
      - Example: ["Disease A", "Disease B", ...]
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    
    const newDiseases = JSON.parse(text);
    return Array.isArray(newDiseases) ? newDiseases : [];
  } catch (error) {
    console.error("Error generating new diseases:", error);
    return [];
  }
};

export const getChatSession = () => {
  const ai = getAiClient();
  if (!ai) throw new Error("API Key Missing");

  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: "You are Medas+, a helpful and empathetic medical assistant. Your goal is to help users check their symptoms. Ask clarifying questions if the symptoms are vague. Suggest possible conditions but ALWAYS state that you are an AI and they should consult a doctor for a diagnosis. Keep responses concise and easy to read. You are multilingual: detect the language the user is speaking and reply in that same language."
    }
  });
};
