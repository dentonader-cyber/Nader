import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Question, Specialty } from "../types";
import { getStageName, FALLBACK_QUESTION } from "../constants";

// Initialize Gemini Client
const apiKey = process.env.API_KEY || '';
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// Helper to decode base64 audio
const decodeAudio = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

export const generateQuestionAI = async (
  questionIndex: number,
  specialty: Specialty | null
): Promise<Question> => {
  if (!ai) {
    console.warn("API Key not found, returning fallback.");
    return { ...FALLBACK_QUESTION, id: questionIndex + 1 } as Question;
  }

  const qNum = questionIndex + 1;
  
  // Determine difficulty and context based on prompt rules
  let difficultyContext = "";
  if (qNum <= 11) {
    difficultyContext = `Level: Dentistry Student (Year ${Math.ceil(qNum/2)}). Topic: General Dentistry Basic Sciences. Difficulty: Gradual increase from entry exam to graduation.`;
  } else if (qNum <= 15) {
    difficultyContext = `Level: General Practitioner. Topic: Clinical Practice & Diagnosis. Difficulty: Professional Board Level.`;
  } else if (qNum <= 20) {
    difficultyContext = `Level: Master's Degree. Topic: ${specialty}. Difficulty: Advanced Academic & Clinical. References: Textbooks like Carranza, Ingle, etc.`;
  } else {
    difficultyContext = `Level: PhD / Doctorate. Topic: ${specialty}. Difficulty: Extremely Hard / Expert / Latest Research.`;
  }

  const prompt = `
    You are an expert Professor of Dentistry designing a high-stakes trivia game "Who Will Win the Doctorate".
    Generate Question #${qNum}.
    Context: ${difficultyContext}
    
    Requirements:
    1. The question must be scientifically accurate.
    2. Provide 4 distinct options.
    3. Indicate the correct answer index (0-3).
    4. Provide a detailed scientific explanation.
    5. Cite a real standard textbook or guideline (ADA, WHO, etc.) as the reference.
    
    Language & Formatting:
    - Provide ALL text in both Arabic and English.
    - Format for 'text': "Arabic Question\nEnglish Question"
    - Format for 'options': "Arabic Option\nEnglish Option"
    - Format for 'explanation': "Arabic Explanation\n\nEnglish Explanation"
    
    Output strictly in JSON format.
  `;

  try {
    // Upgraded to gemini-3-flash-preview for better reasoning and instruction following
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "The question text in Arabic followed by English translation (newline separated)" },
            options: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Array of 4 options, each in Arabic followed by English translation (newline separated)"
            },
            correctIndex: { type: Type.INTEGER, description: "Index of correct option (0-3)" },
            explanation: { type: Type.STRING, description: "Scientific explanation in Arabic and English" },
            reference: { type: Type.STRING, description: "Source of information" },
            difficulty: { type: Type.STRING, description: "Easy, Medium, Hard, or Extreme" }
          },
          required: ["text", "options", "correctIndex", "explanation", "reference"]
        }
      }
    });

    const data = JSON.parse(response.text || '{}');
    
    if (!data.text || !data.options) {
      throw new Error("Invalid JSON structure");
    }

    return {
      id: qNum,
      text: data.text,
      options: data.options,
      correctIndex: data.correctIndex,
      explanation: data.explanation,
      reference: data.reference,
      difficulty: data.difficulty as any
    };

  } catch (error) {
    console.error("Gemini Generation Error:", error);
    return {
      id: qNum,
      text: `سؤال احتياطي (خطأ في الاتصال): ما هو التشخيص الأولى لألم الأسنان الحاد في المرحلة ${qNum}؟\nBackup Question (Connection Error): What is the primary diagnosis for acute dental pain at stage ${qNum}?`,
      options: ["التهاب عصب\nPulpitis", "خراج\nAbscess", "تسوس\nCaries", "حساسية\nHypersensitivity"],
      correctIndex: 0,
      explanation: "هذا سؤال احتياطي ظهر بسبب عدم توفر مفتاح API أو خطأ في الاتصال.\nThis is a backup question due to missing API key or connection error.",
      reference: "System Backup",
      difficulty: "Medium"
    };
  }
};

/**
 * Generates Audio (TTS) for the question using Gemini 2.5 Flash TTS
 */
export const generateVoiceOver = async (text: string): Promise<ArrayBuffer | null> => {
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' }, // Using a clear voice
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      return decodeAudio(base64Audio);
    }
    return null;
  } catch (e) {
    console.error("TTS Error", e);
    return null;
  }
};

/**
 * Performs a deep dive search using Google Search Grounding with Gemini 3 Flash
 */
export const getDeepDiveContent = async (query: string) => {
  if (!ai) return null;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Provide a short, up-to-date summary verifying this dental fact: "${query}".`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    return {
      text: response.text,
      groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  } catch (e) {
    console.error("Search Grounding Error", e);
    return null;
  }
};