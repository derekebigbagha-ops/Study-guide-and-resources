import { GoogleGenAI, Chat, Type } from "@google/genai";
import { UploadedFile, AnalysisResult, GlossaryItem } from '../types';

// Initialize the client
const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates the glossary of terms in JSON format.
 */
const generateGlossary = async (file: UploadedFile): Promise<GlossaryItem[]> => {
  const ai = getAiClient();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: file.mimeType, data: file.data } },
          { text: "Identify 10-15 key terms from this document and provide concise, clear definitions for a study glossary." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              definition: { type: Type.STRING }
            },
            required: ["term", "definition"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error: any) {
    // CRITICAL: If it's a permission error, rethrow it so App.tsx can trigger the API key selection flow.
    if (error.toString().includes('403') || error.toString().includes('PERMISSION_DENIED')) {
        throw error;
    }
    console.error("Error generating glossary:", error);
    return [];
  }
};

/**
 * Generates the study guide text and finds resources using Google Search.
 */
const generateStudyGuide = async (file: UploadedFile) => {
  const ai = getAiClient();
  
  const prompt = `
    You are an expert academic tutor creating a study dashboard.
    
    YOUR PRIMARY AND FIRST GOAL IS TO FIND EXTERNAL RESOURCES.
    1. Use the googleSearch tool to find 4-5 specific YouTube VIDEO tutorials explaining this topic.
    2. Use the googleSearch tool to find 4-5 high-quality WEB references/articles.
    
    AFTER finding resources:
    3. Analyze the attached document thoroughly.
    4. Create a comprehensive markdown Study Guide based on the document.
    
    Output Format:
    - The response will be used to generate "Grounding Metadata" (clickable links) for the UI.
    - Ensure you cite the search results in your text so they appear as grounding chunks.
    - The text body should be a well-structured study guide.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: file.mimeType,
            data: file.data
          }
        },
        { text: prompt }
      ]
    },
    config: {
      tools: [{ googleSearch: {} }],
      systemInstruction: "You are a Study Guide generator. You MUST use Google Search to find video tutorials and articles. Your response must facilitate the creation of a list of external links.",
    }
  });

  // Extract text
  const text = response.text || "Analysis complete, but no text returned.";

  // Extract grounding chunks for UI display
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

  return { text, groundingChunks };
};

/**
 * Orchestrates the analysis process: Study Guide + Glossary in parallel.
 */
export const analyzeMaterial = async (file: UploadedFile): Promise<AnalysisResult> => {
  const [studyGuide, glossary] = await Promise.all([
    generateStudyGuide(file),
    generateGlossary(file)
  ]);

  return {
    text: studyGuide.text,
    groundingChunks: studyGuide.groundingChunks as any[],
    glossary: glossary
  };
};

/**
 * Creates a chat session for the interactive tutor using Gemini 3 Pro Preview.
 */
export const createChatSession = async (file: UploadedFile) => {
  const ai = getAiClient();

  const chat = ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: "You are a patient and knowledgeable tutor. The user has uploaded a document. Use the document context to answer their questions. If the question is outside the document's scope, use your general knowledge but mention it's not in the file.",
    }
  });

  const initialResponse = await chat.sendMessage({
    message: {
      parts: [
        {
          inlineData: {
            mimeType: file.mimeType,
            data: file.data
          }
        },
        { text: "I have uploaded this document. Please memorize its content and be ready to answer my questions." }
      ]
    }
  });

  return { chat, initialResponse };
};

/**
 * Sends a user message to the existing chat session.
 */
export const sendChatMessage = async (chat: Chat, message: string): Promise<string> => {
  const response = await chat.sendMessage({
    message: message
  });
  return response.text || "";
};