import { GoogleGenAI, Type, Modality } from "@google/genai";
import { LearningStyle, ContentAdaptation, Quiz } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const adaptContent = async (text: string, style: LearningStyle): Promise<ContentAdaptation> => {
  const ai = getAI();
  const model = "gemini-3.1-pro-preview";
  
  const prompt = `Adapt the following text for a learner with ${style} profile.
  
  Style Guidelines:
  - adhd: Use Bionic Reading style (bold first half of words), extremely concise, bullet points, clear hierarchy.
  - dyslexia: Use simple sentence structures, avoid large blocks of text, focus on clarity.
  - autism: Use literal language, avoid metaphors, provide clear logical structure and step-by-step explanations.
  - visual: Focus on descriptive language that can be easily visualized, suggest diagrams.
  - auditory: Write in a conversational, rhythmic style that sounds good when read aloud.
  - general: A balanced, clear, and well-structured adaptation.

  Return the result as a JSON object matching this structure:
  {
    "title": "Clear Title",
    "adaptedText": "The full adapted content",
    "summary": ["Point 1", "Point 2", "Point 3"],
    "keyTakeaways": ["Concept A", "Concept B"],
    "visualPrompt": "A detailed prompt for an image generator to illustrate the core concept"
  }

  Text: ${text}`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
    }
  });

  const data = JSON.parse(response.text || "{}");
  return {
    ...data,
    id: Date.now().toString(),
    originalText: text,
    style,
    timestamp: Date.now()
  };
};

export const processMultimodalFile = async (base64: string, mimeType: string): Promise<string> => {
  const ai = getAI();
  const model = "gemini-3.1-pro-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { data: base64, mimeType } },
        { text: "Extract and summarize all the educational content from this file into a clean, structured text format." }
      ]
    }]
  });

  return response.text || "";
};

export const generateVisual = async (prompt: string): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: [{ parts: [{ text: `Educational illustration: ${prompt}. Clean, modern, high contrast, 2D vector style.` }] }],
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to generate image");
};

export const generateAudio = async (text: string): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("Failed to generate audio");

  // Gemini TTS returns raw PCM 16-bit mono at 24000Hz
  // We need to add a WAV header to make it playable by the browser
  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;

  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  /* RIFF identifier */
  view.setUint32(0, 0x52494646, false); // "RIFF"
  /* file length */
  view.setUint32(4, 36 + len, true);
  /* RIFF type */
  view.setUint32(8, 0x57415645, false); // "WAVE"
  /* format chunk identifier */
  view.setUint32(12, 0x666d7420, false); // "fmt "
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (1 is PCM) */
  view.setUint16(20, 1, true);
  /* channel count */
  view.setUint16(22, numChannels, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sampleRate * numChannels * bitsPerSample / 8) */
  view.setUint32(28, sampleRate * numChannels * bitsPerSample / 8, true);
  /* block align (numChannels * bitsPerSample / 8) */
  view.setUint16(32, numChannels * bitsPerSample / 8, true);
  /* bits per sample */
  view.setUint16(34, bitsPerSample, true);
  /* data chunk identifier */
  view.setUint32(36, 0x64617461, false); // "data"
  /* data chunk length */
  view.setUint32(40, len, true);

  const blob = new Blob([header, bytes], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
};

export const generateQuiz = async (text: string): Promise<Quiz> => {
  const ai = getAI();
  const model = "gemini-3.1-pro-preview";
  
  const prompt = `Generate a 5-question multiple choice quiz based on this text. 
  Each question should have 4 options, one correct answer (index 0-3), and a helpful explanation for why the correct answer is right.
  Return as JSON: { "questions": [{ "question": "...", "options": ["...", "..."], "correctAnswer": 0, "explanation": "..." }] }
  
  Text: ${text}`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
    }
  });

  return JSON.parse(response.text || "{}");
};

export const chatWithAssistant = async (message: string, history: any[]) => {
  const ai = getAI();
  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      systemInstruction: "You are NeuroBuddy, a supportive AI assistant for neurodivergent learners. Help them understand concepts, break down tasks, and provide emotional support if they feel overwhelmed.",
    },
    history
  });

  const result = await chat.sendMessage({ message });
  return result.text;
};
