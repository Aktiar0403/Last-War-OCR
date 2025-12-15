import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ExtractedPlayerData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      rank: { 
        type: Type.INTEGER, 
        description: "The rank number." 
      },
      alliance: { 
        type: Type.STRING, 
        description: "The alliance tag (content inside brackets e.g. [Tag]). Empty string if none." 
      },
      name: { 
        type: Type.STRING, 
        description: "The name text exactly as it appears, excluding the alliance tag." 
      },
      power: { 
        type: Type.INTEGER, 
        description: "The numeric power value." 
      },
    },
    required: ["rank", "name", "power"],
  },
};

export const extractDataFromImage = async (base64Image: string): Promise<ExtractedPlayerData[]> => {
  try {
    const modelId = "gemini-2.5-flash";
    
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image,
            },
          },
          {
            text: "Analyze this leaderboard screenshot. Extract data exactly as it appears in the image (OCR). Do not fix typos, do not standardize, do not make assumptions. \n\n1. Rank: Integer.\n2. Name/Alliance: If the name row contains brackets like '[ABC] Name', split '[ABC]' into 'alliance' and 'Name' into 'name'. If no brackets, 'alliance' is empty. Preserve strict spelling/capitalization for the name.\n3. Power: Integer.\n\nReturn JSON array.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0, // Zero temperature for maximum determinism (robotic extraction)
      },
    });

    const text = response.text;
    if (!text) return [];
    
    const data = JSON.parse(text) as ExtractedPlayerData[];
    return data;
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw error;
  }
};