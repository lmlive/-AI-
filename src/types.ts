export type EngineType = "google-banano" | "google-banano-2" | "gpt-image-2" | "custom";

export interface GenerationSettings {
  prompt: string;
  engine: EngineType;
  aspectRatio: "1:1" | "16:9" | "9:16" | "4:3" | "3:4";
  imageSize: "512px" | "1K" | "2K" | "4K";
  stylePreset: string;
  negativePrompt: string;
  enhancePrompt: boolean;
  referenceImage: string | null; // base64 string
  customBaseUrl?: string;
  customApiKey?: string;
  customModel?: string;
}

export interface GeneratedImage {
  id: string;
  timestamp: string;
  prompt: string;
  finalPromptUsed: string;
  engine: EngineType;
  modelUsed: string;
  imageUrl: string;
  aspectRatio: string;
  stylePreset: string;
  isFavorite: boolean;
  textResponse?: string;
}

export interface StylePreset {
  id: string;
  name: string;
  description: string;
  previewColor: string; // Tailwind class
  iconName: string;
}

export interface AspectRatioOption {
  value: "1:1" | "16:9" | "9:16" | "4:3" | "3:4";
  label: string;
  dimensions: string;
  ratio: number; // width / height
}

export interface SamplePrompt {
  text: string;
  category: "Nature" | "Sci-Fi" | "Fantasy" | "Architecture" | "Abstract";
  style: string;
}
