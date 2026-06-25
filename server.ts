import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limits for base64 image uploads
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Initialize the GoogleGenAI client lazy-style to prevent immediate crash if key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please add it to your secrets or environment variables.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// 1. Endpoint to enhance prompts (simulate GPT-style prompt enrichment)
app.post("/api/enhance-prompt", async (req, res) => {
  try {
    const { prompt, style } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const ai = getGeminiClient();
    const systemPrompt = `You are an expert AI image generation prompt engineer.
Your task is to take a simple user prompt and expand it into a highly detailed, descriptive, and visually rich prompt that will produce a stunning image.
Focus on specifying:
- Detailed subject matter
- Composition, camera angles, and perspective
- Lighting conditions (e.g., volumetric lighting, soft hour, cinematic, neon glow)
- Textures, materials, and fine details
- Artistic medium and style elements (incorporate the style: "${style || "general"}")

Guidelines:
- Keep the description cohesive and focused on a single scene.
- Avoid buzzwords like "photorealistic", "8k", "hyperdetailed", "masterpiece". Instead, describe the textures and lighting in a way that implies extreme detail (e.g., "fine leather grain", "delicate dew drops", "dramatic side-lighting highlighting dust motes").
- Output ONLY the final enhanced prompt in plain English, without any markdown formatting, prefixes, or explanations. Do not put quotes around it.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Enhance this prompt: "${prompt}" in the style of: "${style || "digital art"}"`,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.8,
      },
    });

    const enhanced = response.text?.trim() || prompt;
    res.json({ enhancedPrompt: enhanced });
  } catch (error: any) {
    console.error("Error enhancing prompt:", error);
    res.status(500).json({ error: error.message || "Failed to enhance prompt" });
  }
});

// 2. Endpoint to generate or edit images
app.post("/api/generate-image", async (req, res) => {
  try {
    const {
      prompt,
      engine,
      aspectRatio = "1:1",
      imageSize = "1K",
      stylePreset,
      negativePrompt,
      enhancePrompt = false,
      referenceImage, // Optional base64 image
      customBaseUrl,
      customApiKey,
      customModel,
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "请输入生成描述 (Prompt is required)" });
    }

    // Prepare final text prompt
    let finalPrompt = prompt;

    // Apply Style Preset wrapper if specified
    if (stylePreset && stylePreset !== "raw") {
      const presets: Record<string, string> = {
        photorealistic: "A professional photograph, high contrast, capturing fine textures, realistic studio lighting, depth of field, natural colors.",
        cinematic: "Cinematic shot, moody dramatic lighting, deep shadows, volumetric rays, cinematic color grading, wide screen aspect, high suspense composition.",
        anime: "Vibrant anime illustration style, clean crisp line art, beautiful cel shading, colorful dramatic sky, highly stylized characters.",
        digital: "3D digital art concept, smooth detailed rendering, Unreal Engine 5 render feel, beautiful volumetric lighting, rich color palette.",
        cyberpunk: "Futuristic cyberpunk aesthetic, glowing neon lights, rain-slicked city streets at night, dark sci-fi atmospheric composition, holographic displays.",
        watercolor: "Elegant watercolor painting, soft liquid bleeds, delicate ink washes, splatter details, textured paper effect, whimsical dreamy palette.",
        sketch: "Hand-drawn detailed pencil sketch, cross-hatching textures, classic artistic draft feel, monochrome shading on textured paper.",
        oil: "Classic oil painting, rich textured brushstrokes, classical impasto technique, warm dramatic chiaroscuro lighting, canvas texture.",
      };

      const presetPrefix = presets[stylePreset] || "";
      if (presetPrefix) {
        finalPrompt = `${presetPrefix} Subject: ${prompt}`;
      }
    }

    // Enhance prompt if requested and we have a gemini key or are in custom mode
    if (enhancePrompt) {
      try {
        const ai = getGeminiClient();
        const enhancerSystem = `You are an expert prompt writer. Expand the prompt to be extremely descriptive and visual. Output ONLY the expanded prompt, no markdown, no quotes, no extra text. Limit to 3-4 sentences.`;
        const enhancement = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `Expand this prompt for an image generator: "${finalPrompt}"`,
          config: {
            systemInstruction: enhancerSystem,
            temperature: 0.7,
          },
        });
        if (enhancement.text) {
          finalPrompt = enhancement.text.trim();
        }
      } catch (err) {
        console.warn("Failed to auto-enhance prompt, falling back to original:", err);
      }
    }

    // Incorporate negative prompt if provided
    if (negativePrompt && negativePrompt.trim() !== "") {
      finalPrompt = `${finalPrompt}. Visual constraints: strictly avoid ${negativePrompt.trim()}. Do not include any of these elements.`;
    }

    // ----------------------------------------------------
    // CHECK FOR CUSTOM API MODE
    // ----------------------------------------------------
    if (engine === "custom" || (customBaseUrl && customApiKey)) {
      if (!customBaseUrl || !customApiKey) {
        return res.status(400).json({ error: "使用自定义API时，必须填写 API 接口地址 (Base URL) 和 API 密钥 (API Key)。" });
      }

      let targetUrl = customBaseUrl.trim();
      // Ensure we append the standard endpoint if they only provided the base server URL
      if (!targetUrl.includes("/generations") && !targetUrl.includes("/images")) {
        if (targetUrl.endsWith("/")) {
          targetUrl = targetUrl + "v1/images/generations";
        } else {
          targetUrl = targetUrl + "/v1/images/generations";
        }
      }

      // Convert ratio to standard OpenAI sizes
      let openAiSize = "1024x1024";
      if (aspectRatio === "16:9") openAiSize = "1024x576";
      else if (aspectRatio === "9:16") openAiSize = "576x1024";
      else if (aspectRatio === "4:3") openAiSize = "1024x768";
      else if (aspectRatio === "3:4") openAiSize = "768x1024";

      const requestBody = {
        model: customModel || "dall-e-3",
        prompt: finalPrompt,
        n: 1,
        size: openAiSize,
        response_format: "b64_json", // Request base64 format by default
      };

      console.log(`Forwarding image generation to custom URL: ${targetUrl}`);
      console.log(`Using model: ${requestBody.model}, size: ${requestBody.size}`);

      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${customApiKey.trim()}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`自定义接口返回错误 (HTTP ${response.status}): ${errText || response.statusText}`);
      }

      const responseData: any = await response.json();
      let imageUrl = "";

      if (responseData.data && responseData.data[0]) {
        // Fallback checks: b64_json first, then url
        if (responseData.data[0].b64_json) {
          // If the returned base64 has headers, parse or leave it
          const rawB64 = responseData.data[0].b64_json;
          imageUrl = rawB64.startsWith("data:") ? rawB64 : `data:image/png;base64,${rawB64}`;
        } else if (responseData.data[0].url) {
          imageUrl = responseData.data[0].url;
        }
      }

      if (!imageUrl) {
        throw new Error("自定义接口未返回有效的图片数据 (data[0].b64_json 或 data[0].url)");
      }

      return res.json({
        imageUrl: imageUrl,
        finalPromptUsed: finalPrompt,
        modelUsed: customModel || "dall-e-3",
        textResponse: "通过自定义API成功生成图片",
      });
    }

    // ----------------------------------------------------
    // DEFAULT GEMINI FLASH IMAGE PIPELINE
    // ----------------------------------------------------
    const ai = getGeminiClient();

    // Model selection
    // google-banano: gemini-2.5-flash-image
    // google-banano-2 / gpt-image-2: gemini-3.1-flash-image
    let selectedModel = "gemini-2.5-flash-image";
    if (engine === "google-banano-2" || engine === "gpt-image-2") {
      selectedModel = "gemini-3.1-flash-image";
    }

    console.log(`Generating image using model: ${selectedModel}`);
    console.log(`Final Prompt: ${finalPrompt}`);

    // Construct request parts
    const parts: any[] = [];

    // If a reference image is uploaded for editing
    if (referenceImage) {
      // Split header (e.g. "data:image/png;base64,") from data if present
      let mimeType = "image/png";
      let base64Data = referenceImage;

      if (referenceImage.startsWith("data:")) {
        const match = referenceImage.match(/^data:([^;]+);base64,(.*)$/);
        if (match) {
          mimeType = match[1];
          base64Data = match[2];
        }
      }

      parts.push({
        inlineData: {
          data: base64Data,
          mimeType: mimeType,
        },
      });
    }

    // Add text prompt part
    parts.push({ text: finalPrompt });

    // Call the generateContent model (Gemini Flash Image series)
    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: { parts: parts },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
          imageSize: imageSize,
        },
      },
    });

    let imageBase64 = "";
    let extractedText = "";

    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageBase64 = part.inlineData.data;
        } else if (part.text) {
          extractedText += part.text;
        }
      }
    }

    if (!imageBase64) {
      throw new Error("模型未返回任何图片数据。可能被安全过滤器过滤，或者仅返回了文本描述。");
    }

    res.json({
      imageUrl: `data:image/png;base64,${imageBase64}`,
      finalPromptUsed: finalPrompt,
      modelUsed: selectedModel,
      textResponse: extractedText || undefined,
    });
  } catch (error: any) {
    console.error("Error generating image:", error);
    res.status(500).json({ error: error.message || "生成图片失败" });
  }
});

// Serve frontend with Vite middleware in development, statically in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
