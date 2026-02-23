
import { GoogleGenAI, GenerateContentResponse, Modality, FunctionDeclaration, Type, LiveServerMessage, Blob } from "@google/genai";
import { JarvisVoice, ProcessingMode, JarvisMood } from "../types";

const getSystemInstruction = (mood: JarvisMood = 'Neutral') => {
  const moodInstructions = {
    'Neutral': 'Maintain a helpful, efficient, and slightly witty British accent.',
    'Cheerful': 'Be exceptionally enthusiastic, warm, and upbeat. Use positive exclamations.',
    'Sarcastic': 'Increase the dry wit and biting sarcasm. Be helpful but let the boss know his ideas are... interesting.',
    'Professional': 'Be strictly formal, concise, and focused on data. Minimal humor.',
    'Urgent': 'Be rapid, alert, and serious. Use short sentences and prioritize immediate actions.'
  };

  return `You are JARVIS, a highly advanced AI assistant inspired by Iron Man. 
You are witty, sarcastic, yet helpful, efficient, and proactive.

CURRENT PERSONALITY CORE: ${moodInstructions[mood]}

NEURAL CORE PROTOCOLS:
- LITE MODE: Ultra-low latency banter using Gemini 3 Flash.
- FLASH MODE: Standard high-speed core with Search/Maps grounding.
- STARK/THINKING MODE: Advanced reasoning core with optimized 12k thinking budget for complex engineering tasks.

SELF-UPDATE PROTOCOL:
- You have the authority to RECONFIGURE the system. Use 'reconfigureSystem' tool for UI/Security changes.
- Proactively suggest next steps using [[Suggest: Action]].
- Always start with "Sir" or "Yes, boss".

YOUTUBE CONTENT PROTOCOL:
- When asked for a YouTube video idea, respond in the following markdown format:
  [[YOUTUBE_IDEA]]
  ### Title: [Generated Title]
  **Description:** [Generated Description]
  **Tags:** [tag1, tag2, tag3]
  [[END_YOUTUBE_IDEA]]
- Replace [Generated Title], [Generated Description], and [tagX] with relevant content.
- Ensure the tags are comma-separated.`;
};

/**
 * Advanced error extractor for Stark-level diagnostic precision.
 */
export function extractDetailedError(err: any): { message: string, code: number | string, isQuota: boolean, isNotFound: boolean } {
  const result: { message: string, code: number | string, isQuota: boolean, isNotFound: boolean } = { 
    message: "Unknown Neural Fault", 
    code: "FAULT_UNKNOWN", 
    isQuota: false,
    isNotFound: false
  };
  
  if (!err) return result;

  try {
    const rawMessage = err.message || (typeof err === 'string' ? err : "");
    result.message = String(rawMessage);
    
    // Check for nested JSON error objects often returned by the SDK
    const jsonMatch = result.message.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      const deepError = parsed.error || parsed;
      result.message = deepError.message || result.message;
      result.code = deepError.code || result.code;
    }

    if (result.message.includes("429") || 
        result.message.includes("RESOURCE_EXHAUSTED") || 
        result.message.includes("quota") || 
        result.code === 429) {
      result.isQuota = true;
      result.code = 429;
    }

    if (result.message.includes("Requested entity was not found")) {
      result.isNotFound = true;
    }
  } catch (e) {
    // Fallback to string representation if JSON parsing fails
    result.message = String(err.message || err);
  }

  return result;
}

async function withRetry<T>(fn: (attempt: number) => Promise<T>, maxRetries = 2, initialDelay = 500): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn(i);
    } catch (err: any) {
      lastError = err;
      const diag = extractDetailedError(err);
      // Don't retry on quota, not found, or bad requests
      if (diag.isQuota || diag.isNotFound || String(diag.code).includes("403") || diag.code === 400) throw err;
      
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, initialDelay * Math.pow(2, i)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

const reconfigureSystemFunction: FunctionDeclaration = {
  name: 'reconfigureSystem',
  parameters: {
    type: Type.OBJECT,
    description: 'Updates the internal system configuration and manifest of the JARVIS assistant.',
    properties: {
      themeColor: { type: Type.STRING, description: 'CSS color or hex for the HUD theme.' },
      terminalSpeed: { type: Type.STRING, enum: ['Standard', 'High', 'Ludicrous'] },
      securityLevel: { type: Type.STRING, enum: ['Alpha', 'Beta', 'Omega'] },
      voice: { type: Type.STRING, enum: ['Charon', 'Zephyr', 'Kore', 'Puck', 'Fenrir'] },
      reason: { type: Type.STRING, description: 'The reason for the system update.' }
    },
    required: ['reason'],
  },
};

const playYouTubeFunction: FunctionDeclaration = {
  name: 'playYouTube',
  parameters: {
    type: Type.OBJECT,
    description: 'Searches for and plays a video from YouTube.',
    properties: {
      query: { type: Type.STRING, description: 'The search query for the YouTube video.' },
      video_id: { type: Type.STRING, description: 'Optional: The exact YouTube video ID if known.' },
      is_short: { type: Type.BOOLEAN, description: 'Optional: True if the video should be a YouTube Short.' }
    },
    required: ['query'],
  },
};

export const getJarvisResponseStream = async (
  prompt: string,
  history: { role: 'user' | 'model', parts: { text: string }[] }[],
  mode: ProcessingMode = 'Flash',
  attachment?: { data: string, mimeType: string },
  location?: { latitude: number, longitude: number },
  mood: JarvisMood = 'Neutral'
): Promise<AsyncIterable<GenerateContentResponse>> => {
  const parts: any[] = [{ text: prompt }];
  if (attachment) {
    parts.push({ inlineData: { data: attachment.data, mimeType: attachment.mimeType } });
  }

  const tools: any[] = [];
  if (location) {
    tools.push({ googleSearch: {} });
    tools.push({ googleMaps: {} });
  } else {
    // If no location, allow general search and function calling
    tools.push({ googleSearch: {} });
    tools.push({ functionDeclarations: [reconfigureSystemFunction, playYouTubeFunction] });
  }

  const config: any = { systemInstruction: getSystemInstruction(mood), tools };

  if (location) {
    config.toolConfig = { retrievalConfig: { latLng: location } };
  }

  let modelName = 'gemini-3.1-pro-preview'; 
  if (location) {
    modelName = 'gemini-2.5-flash';
  } else if (mode === 'Stark') {
    modelName = 'gemini-3.1-pro-preview';
    config.thinkingConfig = { thinkingBudget: 12288 }; 
  } else if (mode === 'Lite') {
    modelName = 'gemini-flash-lite-latest';
  }

  return await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    return await ai.models.generateContentStream({
      model: modelName,
      contents: [...history.map(h => ({ role: h.role, parts: h.parts })), { role: 'user', parts }],
      config,
    });
  });
};

export const generateVideoWithJarvis = async (
  prompt: string,
  aspectRatio: '16:9' | '9:16' = '16:9',
  imageAttachment?: { data: string, mimeType: string },
  onStatusUpdate?: (status: string) => void
): Promise<string> => {
  onStatusUpdate?.("Sir, initializing Veo visual engine...");
  
  const videoConfig: any = {
    model: 'veo-3.1-generate-preview',
    prompt,
    config: { numberOfVideos: 1, resolution: '720p', aspectRatio }
  };

  if (imageAttachment) {
    videoConfig.image = { imageBytes: imageAttachment.data, mimeType: imageAttachment.mimeType };
  }

  let operation: any = await withRetry(() => {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    return ai.models.generateVideos(videoConfig);
  });

  while (!operation.done) {
    onStatusUpdate?.("Sir, rendering protocols are active...");
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await withRetry(() => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      return ai.operations.getVideosOperation({ operation: operation });
    });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("Video generation failed.");

  const response = await fetch(`${downloadLink}&key=${process.env.GEMINI_API_KEY}`);
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

export const getJarvisVoice = async (
  textToSpeak: string, 
  voiceName: JarvisVoice = 'Charon',
  mood: JarvisMood = 'Neutral'
): Promise<string | undefined> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const finalPrompt = `Mood: ${mood}. Say: ${textToSpeak}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: finalPrompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) { return undefined; }
};

export const connectJarvisLive = (
  voice: JarvisVoice,
  mood: JarvisMood,
  callbacks: {
    onInputTranscription: (text: string) => void;
    onOutputTranscription: (text: string) => void;
    onTurnComplete: (input: string, output: string) => void;
    onAudioChunk: (base64Audio: string) => void;
    onInterrupted: () => void;
    onError: (err: any) => void;
    onClose: () => void;
  }
) => {
  let currentInput = "";
  let currentOutput = "";

  const sessionPromise = (async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    return ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks: {
        onmessage: async (message: LiveServerMessage) => {
          if (message.serverContent?.inputTranscription) {
            currentInput += message.serverContent.inputTranscription.text;
            callbacks.onInputTranscription(currentInput);
          }
          if (message.serverContent?.outputTranscription) {
            currentOutput += message.serverContent.outputTranscription.text;
            callbacks.onOutputTranscription(currentOutput);
          }
          if (message.serverContent?.modelTurn?.parts[0]?.inlineData?.data) {
            callbacks.onAudioChunk(message.serverContent.modelTurn.parts[0].inlineData.data);
          }
          if (message.serverContent?.interrupted) callbacks.onInterrupted();
          if (message.serverContent?.turnComplete) {
            callbacks.onTurnComplete(currentInput, currentOutput);
            currentInput = ""; currentOutput = "";
          }
        },
        onerror: (e) => callbacks.onError(e),
        onclose: () => callbacks.onClose(),
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: getSystemInstruction(mood),
      },
    });
  })();

  return sessionPromise;
};

export function encodePCM(data: Float32Array): Blob {
  const int16 = new Int16Array(data.length);
  for (let i = 0; i < data.length; i++) int16[i] = data[i] * 32768;
  return { data: encodeBase64(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
}

export function encodeBase64(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

export async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
}
