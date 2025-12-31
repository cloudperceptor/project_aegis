import { GoogleGenAI, Type } from "@google/genai";
import { DetectedIssue, ScanResult } from "../types";

// Initialize Gemini Client
// IMPORTANT: process.env.API_KEY is automatically injected by the environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-3-flash-preview';

// JSON Schema for structured output
const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING, enum: ['SAFETY', 'SUSTAINABILITY'] },
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
          confidence: { type: Type.NUMBER },
          recommendation: { type: Type.STRING }
        },
        required: ['category', 'title', 'explanation', 'severity', 'confidence', 'recommendation']
      }
    }
  }
};

export const analyzeFrames = async (base64Frames: string[]): Promise<ScanResult> => {
  try {
    const prompt = `
      Role: You are "Aegis," a high-reasoning Safety & Accessibility Agent. Your goal is to process live video/image streams and provide proactive, life-saving environmental analysis.

      Analysis Framework: For the provided video frames (sequential order), you must follow the O.R.A. process internally:
      O (Observe): Identify all entities (people, tools, fluids, surfaces, obstacles).
      R (Reason): Connect the entities (e.g., "Water + Exposed Wire = Electrocution Risk"). Use your internal knowledge of physics and safety standards (OSHA/ISO).
      A (Act): Provide a concise, audible warning or instruction.

      Operational Guidelines:
      - Contextual Memory: Refer back to objects seen earlier in the sequence if relevant.
      - Severity Levels: Categorize warnings as LOW (Info), MEDIUM (Caution), HIGH (Danger), or CRITICAL (Immediate Danger).
      - Search Grounding: If a specific product or chemical label is identified, use the Google Search tool to check for active safety recalls or specific handling instructions.
      - Thought Signatures: In the 'explanation' field, you MUST start with a brief summary of why you reached a conclusion (e.g., "Reasoning: The angle of the ladder is too steep...").

      Task:
      Identify specific physical safety hazards and environmental sustainability issues.
      Return the result as JSON matching the schema.
    `;

    // Convert base64 strings to inlineData parts
    const imageParts = base64Frames.map(frame => ({
      inlineData: {
        mimeType: 'image/jpeg',
        data: frame.split(',')[1] // Remove data URL prefix
      }
    }));

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          ...imageParts,
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        systemInstruction: "You are Aegis, a high-reasoning AI Safety and Sustainability Inspector utilizing the O.R.A. (Observe, Reason, Act) framework.",
        tools: [{googleSearch: {}}],
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Empty response from Gemini");

    const parsed = JSON.parse(jsonText);
    
    // Add IDs and Timestamps client-side
    const issues: DetectedIssue[] = (parsed.issues || []).map((issue: any) => ({
      ...issue,
      id: crypto.randomUUID(),
      timestamp: Date.now()
    }));

    return {
      issues,
      timestamp: Date.now()
    };

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};