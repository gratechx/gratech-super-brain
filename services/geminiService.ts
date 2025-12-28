import { GoogleGenAI, Type, FunctionDeclaration, Modality, LiveServerMessage } from "@google/genai";
import { GroundingMetadata } from "../types";

// --- Initialization ---
const getAiClient = (apiKey?: string) => {
  // Prefer provided key (for Veo), else fallback to env
  const key = apiKey || process.env.API_KEY;
  if (!key) throw new Error("API Key not found");
  return new GoogleGenAI({ apiKey: key });
};

// --- Super Brain (Chat) ---
export const sendMessageToSuperBrain = async (
  history: { role: string; parts: { text: string }[] }[],
  newMessage: string,
  options: {
    useThinking: boolean;
    useGrounding: boolean; // Search & Maps
    useLowLatency: boolean;
    image?: string; // Base64
  }
) => {
  const ai = getAiClient();
  
  // Model selection
  let model = 'gemini-2.5-flash'; // Default
  if (options.useThinking) model = 'gemini-3-pro-preview';
  else if (options.useLowLatency) model = 'gemini-2.5-flash-lite-latest';
  else if (options.useGrounding) model = 'gemini-2.5-flash'; // Flash is good for tools
  else if (options.image) model = 'gemini-3-pro-preview'; // Multimodal analysis

  const tools: any[] = [];
  if (options.useGrounding) {
    tools.push({ googleSearch: {} });
    tools.push({ googleMaps: {} });
  }

  const config: any = {
    tools: tools.length > 0 ? tools : undefined,
  };

  if (options.useThinking) {
    // Max thinking budget for Pro
    config.thinkingConfig = { thinkingBudget: 32768 }; 
  }

  // Construct contents
  // If history exists, we should use chat, but for simplicity in this demo structure 
  // we will use generateContent with the history as context if needed, 
  // or use chat. For robust chat, ai.chats.create is better.
  const chat = ai.chats.create({
    model,
    config,
    history: history.map(h => ({ role: h.role, parts: h.parts })),
  });

  const msgParts: any[] = [{ text: newMessage }];
  if (options.image) {
    msgParts.unshift({
      inlineData: {
        mimeType: 'image/jpeg', // Assuming jpeg for simplicity, or detect
        data: options.image.split(',')[1] || options.image,
      }
    });
  }

  const result = await chat.sendMessage({ parts: msgParts });
  
  // Extract grounding
  const groundingChunks = result.candidates?.[0]?.groundingMetadata?.groundingChunks;
  let groundingData: GroundingMetadata | undefined;

  if (groundingChunks) {
    groundingData = {
      searchChunks: groundingChunks.filter((c: any) => c.web),
      mapChunks: groundingChunks.filter((c: any) => c.maps),
    };
  }

  return {
    text: result.text,
    groundingMetadata: groundingData
  };
};

// --- Image Studio ---

// 1. Generation (Pro Image)
export const generateHighQualityImage = async (prompt: string, config: { aspectRatio: string, imageSize: string }) => {
  // Check for user key selection for Veo/High-Quality Image models if required
  // Cast to any to avoid type check issues with global window.aistudio
  const win = window as any;
  if (win.aistudio && await win.aistudio.hasSelectedApiKey() === false) {
     await win.aistudio.openSelectKey();
  }
  
  // Note: Creating new client to pick up potentially new key
  const ai = getAiClient(process.env.API_KEY); // In actual Veo flow, key is injected. Here we rely on env or injection.
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: { parts: [{ text: prompt }] },
    config: {
      imageConfig: {
        aspectRatio: config.aspectRatio,
        imageSize: config.imageSize,
      }
    }
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

// 2. Editing (Flash Image - Nano Banana)
export const editImageWithFlash = async (base64Image: string, prompt: string) => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg', // Assumption
            data: base64Image.split(',')[1] || base64Image,
          },
        },
        { text: prompt },
      ],
    },
  });

   for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No edited image returned");
};

// --- Video Studio (Veo) ---
export const generateVeoVideo = async (prompt: string, config: { aspectRatio: string, resolution: string }) => {
  const win = window as any;
  if (win.aistudio && !(await win.aistudio.hasSelectedApiKey())) {
    await win.aistudio.openSelectKey();
  }

  // Use a fresh client to ensure key is picked up
  const ai = getAiClient(); 
  
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt,
    config: {
      numberOfVideos: 1,
      resolution: config.resolution as any,
      aspectRatio: config.aspectRatio as any,
    }
  });

  // Poll for completion
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video generation failed");

  // Fetch with key appended
  const res = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
};

// --- Live Deck (Real-time Audio) ---
export const connectLiveSession = async (
  onAudioData: (base64: string) => void,
  onClose: () => void
) => {
  const ai = getAiClient();
  
  // We return the session promise so the UI can send data
  const sessionPromise = ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    callbacks: {
      onopen: () => console.log('Live Session Connected'),
      onmessage: (msg: LiveServerMessage) => {
        const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
        if (audioData) {
          onAudioData(audioData);
        }
        if (msg.serverContent?.turnComplete) {
          console.log("Turn complete");
        }
      },
      onclose: () => onClose(),
      onerror: (err) => console.error("Live Error", err),
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
      },
      systemInstruction: "You are Gratech Super Brain, a helpful, witty, and concise AI assistant.",
    }
  });

  return sessionPromise;
};

// Helper to create PCM Blob for Live API
export function createPcmBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    // Clamp
    let s = Math.max(-1, Math.min(1, data[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  
  let binary = '';
  const bytes = new Uint8Array(int16.buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  
  return {
    data: btoa(binary),
    mimeType: 'audio/pcm;rate=16000',
  };
}