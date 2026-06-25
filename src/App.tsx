import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Sliders,
  History,
  Heart,
  Wand2,
  Trash2,
  Download,
  Copy,
  Check,
  RefreshCw,
  Image as ImageIcon,
  Compass,
  ArrowRight,
  Info,
  SlidersHorizontal,
  FolderHeart
} from "lucide-react";
import { EngineType, GeneratedImage, GenerationSettings, SamplePrompt } from "./types";
import { ASPECT_RATIOS, RESOLUTIONS, STYLE_PRESETS } from "./data";
import PromptSection from "./components/PromptSection";
import ImageResult from "./components/ImageResult";

export default function App() {
  // Settings state
  const [prompt, setPrompt] = useState<string>("");
  const [engine, setEngine] = useState<EngineType>("google-banano");
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "9:16" | "4:3" | "3:4">("1:1");
  const [imageSize, setImageSize] = useState<"512px" | "1K" | "2K" | "4K">("1K");
  const [stylePreset, setStylePreset] = useState<string>("raw");
  const [negativePrompt, setNegativePrompt] = useState<string>("");
  const [enhancePrompt, setEnhancePrompt] = useState<boolean>(true);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);

  // Custom API configuration
  const [customBaseUrl, setCustomBaseUrl] = useState<string>(() => localStorage.getItem("banano_custom_base_url") || "");
  const [customApiKey, setCustomApiKey] = useState<string>(() => localStorage.getItem("banano_custom_api_key") || "");
  const [customModel, setCustomModel] = useState<string>(() => localStorage.getItem("banano_custom_model") || "");

  // Generation status
  const [currentImage, setCurrentImage] = useState<GeneratedImage | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isEnhancing, setIsEnhancing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // History state (persisted via localStorage)
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  const [viewingHistoryTab, setViewingHistoryTab] = useState<boolean>(false);
  const [filterFavorites, setFilterFavorites] = useState<boolean>(false);

  // Load history from localStorage on startup
  useEffect(() => {
    const saved = localStorage.getItem("banano_art_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history from localStorage", e);
      }
    }
  }, []);

  // Sync history to localStorage
  const saveHistory = (newHistory: GeneratedImage[]) => {
    setHistory(newHistory);
    localStorage.setItem("banano_art_history", JSON.stringify(newHistory));
  };

  // Enhance prompt manual helper
  const handleEnhancePromptManual = async () => {
    if (!prompt.trim()) return;
    setIsEnhancing(true);
    try {
      const response = await fetch("/api/enhance-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, style: stylePreset }),
      });
      const data = await response.json();
      if (response.ok && data.enhancedPrompt) {
        setPrompt(data.enhancedPrompt);
      } else {
        console.warn("Failed to enhance prompt:", data.error);
      }
    } catch (err) {
      console.error("Error calling enhance prompt endpoint:", err);
    } finally {
      setIsEnhancing(false);
    }
  };

  // Core trigger to generate image
  const handleGenerateImage = async () => {
    if (!prompt.trim()) {
      setError("请先在文本框中描述您的画面灵感创意！");
      return;
    }

    if (engine === "custom" && (!customBaseUrl.trim() || !customApiKey.trim())) {
      setError("使用自定义接口模式，必须填写底部的 API 接口地址 (Base URL) 和 API 密钥 (API Key)！");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          engine,
          aspectRatio,
          imageSize,
          stylePreset,
          negativePrompt,
          enhancePrompt,
          referenceImage,
          customBaseUrl: engine === "custom" ? customBaseUrl.trim() : undefined,
          customApiKey: engine === "custom" ? customApiKey.trim() : undefined,
          customModel: engine === "custom" ? customModel.trim() : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "接口返回了错误。请检查服务配置。");
      }

      // Construct history entity
      const newImage: GeneratedImage = {
        id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9),
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        prompt: prompt.trim(),
        finalPromptUsed: data.finalPromptUsed || prompt.trim(),
        engine,
        modelUsed: data.modelUsed || "未知",
        imageUrl: data.imageUrl,
        aspectRatio,
        stylePreset,
        isFavorite: false,
        textResponse: data.textResponse,
      };

      setCurrentImage(newImage);
      saveHistory([newImage, ...history]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "生成图片过程中发生意外错误，请稍后再试。");
    } finally {
      setIsLoading(false);
    }
  };

  // Sample prompt selection action
  const handleApplySamplePrompt = (sample: SamplePrompt) => {
    setPrompt(sample.text);
    if (sample.style) {
      setStylePreset(sample.style);
    }
  };

  // Toggle favorite state
  const handleToggleFavorite = (id: string) => {
    const updated = history.map((img) => {
      if (img.id === id) {
        return { ...img, isFavorite: !img.isFavorite };
      }
      return img;
    });
    saveHistory(updated);

    // Sync with active view
    if (currentImage && currentImage.id === id) {
      setCurrentImage({ ...currentImage, isFavorite: !currentImage.isFavorite });
    }
  };

  // Delete history entity
  const handleDeleteHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("您确定要从本地画廊中永久删除这幅艺术作品吗？")) {
      const updated = history.filter((img) => img.id !== id);
      saveHistory(updated);
      if (currentImage && currentImage.id === id) {
        setCurrentImage(null);
      }
    }
  };

  // Load historical generation settings
  const handleLoadSettings = (img: GeneratedImage) => {
    setPrompt(img.prompt);
    setEngine(img.engine);
    setAspectRatio(img.aspectRatio as any);
    setStylePreset(img.stylePreset);
    setCurrentImage(img);
    // Switch view back to builder on mobile if desired
    setViewingHistoryTab(false);
  };

  // Clear all history
  const handleClearAllHistory = () => {
    if (confirm("您确定要永久清空您的整个生成画廊吗？该操作无法恢复！")) {
      saveHistory([]);
      setCurrentImage(null);
    }
  };

  // Filtered history
  const displayedHistory = filterFavorites 
    ? history.filter((img) => img.isFavorite) 
    : history;

  return (
    <div className="min-h-screen bg-[#070b13] text-[#f1f5f9] font-sans antialiased flex flex-col selection:bg-amber-400 selection:text-black">
      {/* 1. Header Banner */}
      <header className="border-b border-[#1f2937]/60 bg-[#0c101e]/90 sticky top-0 z-40 backdrop-blur-md px-4 sm:px-6 py-4" id="app-header">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-yellow-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/10">
              <span className="text-xl">🍌</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold font-display tracking-tight text-white">香蕉 AI 绘画工坊</h1>
                <span className="text-[10px] bg-amber-400/10 text-amber-400 border border-amber-400/20 px-1.5 py-0.5 rounded font-mono font-medium uppercase">
                  v2.5 Studio
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-none mt-1">
                多通道图像合成实验室 & 自定义 API 接入终端
              </p>
            </div>
          </div>

          {/* Controls menu header */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewingHistoryTab(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                !viewingHistoryTab
                  ? "bg-amber-500 text-black shadow-md shadow-amber-500/10 font-bold"
                  : "bg-[#161c2d] hover:bg-[#1e293b] text-slate-300 border border-[#2d3748]"
              }`}
              id="tab-builder"
            >
              <Sliders className="w-3.5 h-3.5" />
              创意生成工作室
            </button>
            <button
              onClick={() => setViewingHistoryTab(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all relative cursor-pointer ${
                viewingHistoryTab
                  ? "bg-amber-500 text-black shadow-md shadow-amber-500/10 font-bold"
                  : "bg-[#161c2d] hover:bg-[#1e293b] text-slate-300 border border-[#2d3748]"
              }`}
              id="tab-gallery"
            >
              <History className="w-3.5 h-3.5" />
              我的个人画廊
              {history.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[9px] w-4.5 h-4.5 flex items-center justify-center rounded-full font-bold border border-[#070b13]">
                  {history.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 2. Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8" id="app-workspace">
        {!viewingHistoryTab ? (
          /* BUILDER VIEWPORT */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left controls panel */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Profile / Engine Selection Banner */}
              <div className="bg-[#111827] border border-[#1f2937]/80 rounded-2xl p-5 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                    <span className="text-amber-400">⚡</span>
                    选择绘制引擎 (支持自定义 API)
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {/* Engine 1: Google Banano */}
                  <button
                    onClick={() => setEngine("google-banano")}
                    className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                      engine === "google-banano"
                        ? "bg-amber-400/5 border-amber-400 text-white shadow-md shadow-amber-500/5"
                        : "bg-[#161c2d]/40 border-[#1f2937] text-slate-400 hover:border-[#374151]"
                    }`}
                    id="engine-banano"
                  >
                    <div className="mt-0.5">
                      {engine === "google-banano" ? (
                        <div className="w-4 h-4 rounded-full border-4 border-amber-400 bg-black flex-shrink-0" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-slate-600 bg-[#0f172a] flex-shrink-0" />
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-xs text-slate-100 flex items-center gap-1.5">
                        谷歌香蕉 2.5 引擎 (Google Banano)
                        <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1 rounded font-mono">极速</span>
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        基于 <strong>gemini-2.5-flash-image</strong> 核心。闪电般的出图速度，具有极其精湛的构图空间逻辑。
                      </p>
                    </div>
                  </button>

                  {/* Engine 2: Google Banano 2 */}
                  <button
                    onClick={() => setEngine("google-banano-2")}
                    className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                      engine === "google-banano-2"
                        ? "bg-amber-400/5 border-amber-400 text-white shadow-md shadow-amber-500/5"
                        : "bg-[#161c2d]/40 border-[#1f2937] text-slate-400 hover:border-[#374151]"
                    }`}
                    id="engine-banano-2"
                  >
                    <div className="mt-0.5">
                      {engine === "google-banano-2" ? (
                        <div className="w-4 h-4 rounded-full border-4 border-amber-400 bg-black flex-shrink-0" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-slate-600 bg-[#0f172a] flex-shrink-0" />
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-xs text-slate-100 flex items-center gap-1.5">
                        谷歌香蕉 3.1 引擎 (Google Banano Pro)
                        <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1 rounded font-mono font-medium">高精</span>
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        基于 <strong>gemini-3.1-flash-image</strong> 核心。拥有极佳的指令理解、细节刻画及色彩渲染张力。
                      </p>
                    </div>
                  </button>

                  {/* Engine 3: GPT-Image-2 */}
                  <button
                    onClick={() => setEngine("gpt-image-2")}
                    className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                      engine === "gpt-image-2"
                        ? "bg-amber-400/5 border-amber-400 text-white shadow-md shadow-amber-500/5"
                        : "bg-[#161c2d]/40 border-[#1f2937] text-slate-400 hover:border-[#374151]"
                    }`}
                    id="engine-gpt2"
                  >
                    <div className="mt-0.5">
                      {engine === "gpt-image-2" ? (
                        <div className="w-4 h-4 rounded-full border-4 border-amber-400 bg-black flex-shrink-0" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-slate-600 bg-[#0f172a] flex-shrink-0" />
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-xs text-slate-100 flex items-center gap-1.5">
                        GPT-Image-2 (专业创意版)
                        <span className="text-[9px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1 rounded font-mono font-medium">创意</span>
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        深度定制流式图像生成管线，专门优化了人物、风景及现代数字艺术的光影细节。
                      </p>
                    </div>
                  </button>

                  {/* Engine 4: Custom API API */}
                  <button
                    onClick={() => setEngine("custom")}
                    className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                      engine === "custom"
                        ? "bg-amber-400/10 border-amber-400 text-white shadow-md shadow-amber-500/10"
                        : "bg-[#161c2d]/40 border-[#1f2937] text-slate-400 hover:border-[#374151]"
                    }`}
                    id="engine-custom"
                  >
                    <div className="mt-0.5">
                      {engine === "custom" ? (
                        <div className="w-4 h-4 rounded-full border-4 border-amber-400 bg-black flex-shrink-0" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-slate-600 bg-[#0f172a] flex-shrink-0" />
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-xs text-slate-100 flex items-center gap-1.5">
                        自定义图像 API 接口 (兼容 OpenAI)
                        <span className="text-[9px] bg-amber-400/20 text-amber-300 border border-amber-400/30 px-1.5 rounded font-mono">自定义</span>
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        配置您自己的第三方服务商 (如 硅基流动、OpenAI、DeepSeek 等)，支持自由指定绘制模型。
                      </p>
                    </div>
                  </button>
                </div>

                {/* Conditional Custom API Configuration form */}
                {engine === "custom" && (
                  <div className="bg-[#0b0f19] border border-amber-400/20 rounded-xl p-4 space-y-3.5 mt-2 transition-all">
                    <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold border-b border-[#1f2937] pb-2">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                      <span>⚙️ 填写自定义 API 信息 (安全存储于本地浏览器)</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] text-slate-400 font-medium">接口地址 (Base URL)</label>
                        <span className="text-[10px] text-slate-500">须兼容 OpenAI 格式</span>
                      </div>
                      <input
                        type="text"
                        value={customBaseUrl}
                        onChange={(e) => {
                          setCustomBaseUrl(e.target.value);
                          localStorage.setItem("banano_custom_base_url", e.target.value);
                        }}
                        placeholder="例如 https://api.siliconflow.cn/v1"
                        className="w-full bg-[#111827] border border-[#1f2937] focus:border-amber-400 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
                        id="input-custom-url"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 block font-medium">API 授权密钥 (API Key)</label>
                      <input
                        type="password"
                        value={customApiKey}
                        onChange={(e) => {
                          setCustomApiKey(e.target.value);
                          localStorage.setItem("banano_custom_api_key", e.target.value);
                        }}
                        placeholder="请输入您的 sk-xxxxxxxxxxxx"
                        className="w-full bg-[#111827] border border-[#1f2937] focus:border-amber-400 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
                        id="input-custom-key"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] text-slate-400 font-medium">指定生图模型 (Model Name)</label>
                        <span className="text-[10px] text-slate-500">不填默认 dall-e-3</span>
                      </div>
                      <input
                        type="text"
                        value={customModel}
                        onChange={(e) => {
                          setCustomModel(e.target.value);
                          localStorage.setItem("banano_custom_model", e.target.value);
                        }}
                        placeholder="如 black-forest-labs/FLUX.1-schnell"
                        className="w-full bg-[#111827] border border-[#1f2937] focus:border-amber-400 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
                        id="input-custom-model"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Prompt Controls Widget */}
              <div className="bg-[#111827] border border-[#1f2937]/80 rounded-2xl p-5 shadow-xl">
                <PromptSection
                  prompt={prompt}
                  setPrompt={setPrompt}
                  stylePreset={stylePreset}
                  setStylePreset={setStylePreset}
                  negativePrompt={negativePrompt}
                  setNegativePrompt={setNegativePrompt}
                  referenceImage={referenceImage}
                  setReferenceImage={setReferenceImage}
                  onApplyPresetPrompt={handleApplySamplePrompt}
                />
              </div>

              {/* Composition Parameters / Aspect Ratio */}
              <div className="bg-[#111827] border border-[#1f2937]/80 rounded-2xl p-5 shadow-xl space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">画幅比例调整</h3>
                  <p className="text-[11px] text-slate-500 leading-none mt-1">选择最适合当前创意发布场景的画布比例</p>
                </div>

                {/* Aspect Ratio Grid */}
                <div className="grid grid-cols-5 gap-2">
                  {ASPECT_RATIOS.map((option) => {
                    const isSelected = aspectRatio === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setAspectRatio(option.value)}
                        className={`flex flex-col items-center p-2 rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-amber-400/5 border-amber-400 text-white font-semibold"
                            : "bg-[#161c2d]/40 border-[#1f2937] text-slate-400 hover:text-slate-200"
                        }`}
                        id={`aspect-btn-${option.value.replace(":", "-")}`}
                      >
                        {/* Interactive miniature preview framing */}
                        <div className="w-full aspect-square flex items-center justify-center mb-1 bg-slate-900/60 rounded">
                          <div
                            className={`border ${
                              isSelected ? "border-amber-400 bg-amber-400/20" : "border-slate-600 bg-slate-800/40"
                            } transition-all`}
                            style={{
                              width: option.value === "9:16" || option.value === "3:4" ? "45%" : "80%",
                              aspectRatio: option.value.replace(":", "/"),
                              maxHeight: "80%",
                            }}
                          />
                        </div>
                        <span className="text-[10px] truncate w-full text-center">{option.value}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Extra Advanced Controls */}
                <div className="pt-2 border-t border-[#1f2937]/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-300 font-medium block">提示词自动润色增强 (Gemini 扩写)</span>
                      <p className="text-[10px] text-slate-500 mt-0.5">当主描述句简短时，自动润色丰富光影和艺术细节</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEnhancePrompt(!enhancePrompt)}
                      className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        enhancePrompt ? "bg-amber-400" : "bg-slate-700"
                      }`}
                      id="toggle-enrichment"
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-[#070b13] shadow ring-0 transition duration-200 ease-in-out ${
                          enhancePrompt ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Manual enrichment trigger */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleEnhancePromptManual}
                      disabled={isEnhancing || !prompt.trim()}
                      className="text-xs text-amber-500 hover:text-amber-400 font-medium flex items-center gap-1 transition-colors disabled:opacity-40 disabled:hover:text-amber-500 cursor-pointer"
                      id="btn-manual-enhance"
                    >
                      <Wand2 className={`w-3.5 h-3.5 ${isEnhancing ? "animate-spin" : ""}`} />
                      {isEnhancing ? "正在深度脑暴润色中..." : "一键AI深度润色描述词"}
                    </button>
                    <span className="text-[10px] text-slate-500">(调用极速模型重新润色画面细节)</span>
                  </div>
                </div>
              </div>

              {/* Launch Core Trigger Button */}
              <button
                onClick={handleGenerateImage}
                disabled={isLoading || !prompt.trim()}
                className="w-full py-4 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-500 hover:to-amber-700 disabled:from-slate-800 disabled:to-slate-800 text-black font-bold font-display rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 text-base hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                id="btn-generate-main"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>正在雕琢唯美画面...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>开始绘制精美作品</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Display Area */}
            <div className="lg:col-span-7 space-y-6">
              <ImageResult
                image={currentImage}
                isLoading={isLoading}
                error={error}
                onToggleFavorite={handleToggleFavorite}
              />

              {/* Informative tips box */}
              <div className="bg-[#111827]/40 border border-[#1f2937]/50 rounded-2xl p-4 flex gap-3 text-xs text-slate-400">
                <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="text-slate-300 font-medium">💡 专业创作者贴士</span>
                  <p className="leading-relaxed">
                    在下方“垫图”区域上传一张参考图，生图模型能完美吸收它的<strong>构图分布、画面张力以及角色动作轮廓</strong>。结合您在上面写的全新文本描述，可以瞬间完成高难度的“图生图”或者高级画面修改工作！
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* GALLERY TAB VIEWPORT */
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#111827] border border-[#1f2937]/80 rounded-2xl p-5 shadow-xl">
              <div>
                <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
                  <History className="w-5 h-5 text-amber-400" />
                  个人创意成果存档馆
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  浏览您以往在这里诞生的所有精彩大作。支持快速读取当时配置的所有创意关键词与引擎参数。
                </p>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                {/* Favorites filter toggle */}
                <button
                  onClick={() => setFilterFavorites(!filterFavorites)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer ${
                    filterFavorites
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                      : "bg-[#1a2035]/60 border-[#2d3748] text-slate-300 hover:text-white"
                  }`}
                  id="btn-filter-favs"
                >
                  <Heart className={`w-3.5 h-3.5 ${filterFavorites ? "fill-current text-rose-500" : ""}`} />
                  {filterFavorites ? "仅看我收藏的作品" : "显示全部创意画作"}
                </button>

                {history.length > 0 && (
                  <button
                    onClick={handleClearAllHistory}
                    className="px-3 py-1.5 bg-rose-950/20 hover:bg-rose-900/30 border border-rose-500/20 hover:border-rose-500/40 text-rose-400 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                    id="btn-clear-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    清空生成历史
                  </button>
                )}
              </div>
            </div>

            {displayedHistory.length === 0 ? (
              <div className="text-center py-24 bg-[#111827]/40 border border-[#1f2937]/50 rounded-2xl">
                <div className="w-16 h-16 bg-[#1f2937] rounded-full flex items-center justify-center mx-auto mb-4 border border-[#374151]">
                  <ImageIcon className="w-8 h-8 text-slate-500" />
                </div>
                <h3 className="text-slate-300 font-medium mb-1">
                  {filterFavorites ? "您目前还没有收藏的作品" : "历史画廊目前空空如也"}
                </h3>
                <p className="text-slate-500 text-xs max-w-sm mx-auto mb-6">
                  {filterFavorites
                    ? "在画廊或主编辑面板中点击心形收藏图标，喜爱的创意杰作便会集中汇聚到此处。"
                    : "所有生成的画作都会保存在您的本地浏览器中，绝对私密，清理浏览器缓存时会被一同清理。"}
                </p>
                <button
                  onClick={() => setViewingHistoryTab(false)}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-500 text-black font-semibold font-display text-xs rounded-xl shadow-md transition-all inline-flex items-center gap-1 cursor-pointer"
                  id="empty-state-btn"
                >
                  立即去绘制您的第一幅作品 <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {displayedHistory.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleLoadSettings(item)}
                    className="group bg-[#111827] border border-[#1f2937]/80 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 flex flex-col justify-between cursor-pointer hover:border-amber-400/40"
                    id={`gallery-item-${item.id}`}
                  >
                    <div className="relative aspect-square overflow-hidden bg-slate-950 flex items-center justify-center">
                      <img
                        src={item.imageUrl}
                        alt={item.prompt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      
                      {/* Meta overlay top */}
                      <div className="absolute top-2 left-2 right-2 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="bg-black/70 backdrop-blur-md px-2 py-0.5 rounded text-[9px] font-mono font-medium text-slate-300">
                          {item.engine.replace("-", " ")}
                        </span>
                        
                        <div className="flex gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFavorite(item.id);
                            }}
                            className={`p-1.5 rounded bg-black/70 backdrop-blur-md text-slate-300 hover:text-rose-500 transition-colors ${
                              item.isFavorite ? "text-rose-500" : ""
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${item.isFavorite ? "fill-current text-rose-500" : ""}`} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteHistory(item.id, e);
                            }}
                            className="p-1.5 rounded bg-black/70 backdrop-blur-md text-slate-300 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Prompt description overlay bottom */}
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/70 to-transparent p-3 pt-6 text-[11px]">
                        <p className="text-white line-clamp-2 italic font-light">"{item.prompt}"</p>
                        <span className="text-[9px] text-amber-400/80 font-mono mt-1 block">{item.timestamp}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-[#111827] border-t border-[#1f2937]/50 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="capitalize">{STYLE_PRESETS.find(p => p.id === item.stylePreset)?.name || item.stylePreset}</span>
                      <span className="font-mono text-slate-500">{item.aspectRatio}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* 3. Global Footer */}
      <footer className="border-t border-[#1f2937]/40 bg-[#080d19] py-8 text-center text-xs text-slate-500 mt-auto" id="app-footer">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-display font-medium text-slate-400">
            香蕉 & GPT-Image-2 图像生成前沿实验室
          </p>
          <p className="max-w-md mx-auto text-[11px] leading-relaxed text-slate-500">
            所有模型均集成官方服务器安全调用机制。生成后的图片缓存以及自定义接口配置秘钥信息均储存于您本地的浏览器沙盒。
          </p>
          <div className="flex items-center justify-center gap-4 text-[10px] text-slate-600 font-mono pt-2">
            <span>PORT: 3000</span>
            <span>•</span>
            <span>PLATFORM: Node Cloud Run</span>
            <span>•</span>
            <span>STATUS: 正常运转</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
