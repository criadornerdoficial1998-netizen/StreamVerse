import { GoogleGenAI } from "@google/genai";

// Ideally, in a real production app, you proxy this request through a backend.
// For this frontend-only demo, we assume the environment variable is available.
const API_KEY = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generateDescription = async (title: string, category: string): Promise<string> => {
  if (!API_KEY) {
    console.warn("Gemini API Key is missing. Returning placeholder.");
    return `Descrição automática indisponível para ${title}. Configure a API KEY.`;
  }

  try {
    const model = "gemini-2.5-flash";
    const prompt = `Escreva uma sinopse curta, envolvente e emocionante (máximo 300 caracteres) em Português para um ${category} chamado "${title}".`;
    
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });

    return response.text || "Sem descrição disponível.";
  } catch (error) {
    console.error("Error generating description with Gemini:", error);
    return "Erro ao gerar descrição.";
  }
};
