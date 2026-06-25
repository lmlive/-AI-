import React, { useState } from "react";
import { Download, Heart, Copy, Check, Sparkles, Loader2, AlertCircle, Info } from "lucide-react";
import { GeneratedImage } from "../types";

interface ImageResultProps {
  image: GeneratedImage | null;
  isLoading: boolean;
  error: string | null;
  onToggleFavorite: (id: string) => void;
}

export default function ImageResult({ image, isLoading, error, onToggleFavorite }: ImageResultProps) {
  const [copied, setCopied] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);

  const handleCopyPrompt = () => {
    if (!image) return;
    navigator.clipboard.writeText(image.finalPromptUsed);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!image) return;
    const link = document.createElement("a");
    link.href = image.imageUrl;
    // Extract a short name from prompt
    const shortPrompt = image.prompt.slice(0, 20).replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
    link.download = `banano-art_${shortPrompt}_${image.id.slice(0, 4)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Get aspect ratio class based on string
  const getAspectRatioClass = (ratio: string) => {
    switch (ratio) {
      case "16:9":
        return "aspect-video";
      case "9:16":
        return "aspect-[9/16]";
      case "4:3":
        return "aspect-[4/3]";
      case "3:4":
        return "aspect-[3/4]";
      case "1:1":
      default:
        return "aspect-square";
    }
  };

  return (
    <div className="bg-[#111827] border border-[#1f2937]/80 rounded-2xl p-6 flex flex-col h-full shadow-2xl justify-between" id="image-result-card">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-[#f1f5f9] flex items-center gap-2 font-display">
            <Sparkles className="w-5 h-5 text-amber-400" />
            生成艺术品画布
          </h2>
          {image && (
            <div className="flex gap-2">
              <button
                onClick={() => onToggleFavorite(image.id)}
                className={`p-2 rounded-lg transition-all border cursor-pointer ${
                  image.isFavorite
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-500"
                    : "bg-[#1f2937] border-[#374151] hover:border-amber-400 text-slate-400 hover:text-white"
                }`}
                title="加入收藏"
                id="btn-fav"
              >
                <Heart className="w-4 h-4 fill-current" />
              </button>
              <button
                onClick={handleDownload}
                className="p-2 bg-[#1f2937] border border-[#374151] text-slate-400 hover:text-white hover:border-amber-400 rounded-lg transition-all cursor-pointer"
                title="保存到本地"
                id="btn-download"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Image Canvas Viewport */}
        <div className="relative rounded-xl overflow-hidden bg-[#0a0f1d] border border-[#1f2937] mb-4 flex items-center justify-center min-h-[300px] md:min-h-[400px]">
          {isLoading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-slate-950/80 backdrop-blur-sm animate-pulse">
              <Loader2 className="w-12 h-12 text-amber-400 animate-spin mb-4" />
              <p className="text-amber-400 font-medium font-display animate-bounce">正在精心绘制中...</p>
              <p className="text-slate-400 text-xs text-center max-w-xs mt-1">
                正在深度学习像素结构并进行艺术色彩合成。这通常需要 5 到 15 秒钟，请稍候。
              </p>
            </div>
          ) : error ? (
            <div className="p-6 text-center max-w-sm">
              <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/30 rounded-full flex items-center justify-center mx-auto mb-4 text-rose-500">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-rose-400 font-medium mb-2">生成失败</h3>
              <p className="text-slate-400 text-xs leading-relaxed mb-4">{error}</p>
              <p className="text-slate-500 text-[10px]">
                提示：如果您正在使用自定义API，请双击验证您的接口 Base URL 与 API Key 输入是否正确；如果是常规引擎，请检查后端 API KEY 设置。
              </p>
            </div>
          ) : image ? (
            <div className={`w-full h-full flex items-center justify-center p-2`}>
              <img
                src={image.imageUrl}
                alt={image.prompt}
                referrerPolicy="no-referrer"
                className={`max-w-full max-h-[500px] object-contain rounded-lg shadow-lg ${getAspectRatioClass(image.aspectRatio)}`}
                id="generated-artwork"
              />
            </div>
          ) : (
            <div className="text-center p-8 max-w-xs">
              <div className="w-16 h-16 bg-[#1f2937]/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-[#374151]">
                <Sparkles className="w-8 h-8 text-amber-500/40" />
              </div>
              <h3 className="text-slate-300 font-medium mb-1">画布当前为空</h3>
              <p className="text-slate-500 text-xs leading-relaxed">
                在左侧输入栏写下您的创意画面想法，配置喜好的艺术风格，点击“开始生成杰作”按钮。
              </p>
            </div>
          )}
        </div>
      </div>

      {image && !isLoading && !error && (
        <div className="mt-2 space-y-4">
          {/* Prompt Section */}
          <div className="bg-[#1a2234] border border-[#2d3a54] rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono tracking-wider text-amber-400/80 uppercase font-bold">生成所用描述词 (增强后)</span>
              <button
                onClick={handleCopyPrompt}
                className="text-[10px] text-slate-400 hover:text-amber-400 flex items-center gap-1 transition-colors cursor-pointer"
                id="btn-copy-prompt"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">已复制到剪贴板</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>复制描述词</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed italic line-clamp-3 hover:line-clamp-none transition-all duration-300">
              "{image.finalPromptUsed}"
            </p>
          </div>

          {/* Metadata Grid */}
          <div>
            <button
              onClick={() => setShowMetadata(!showMetadata)}
              className="text-xs text-amber-500 hover:text-amber-400 flex items-center gap-1 transition-colors mb-2 font-medium cursor-pointer"
            >
              <Info className="w-3 h-3" />
              {showMetadata ? "收起详细参数" : "展开查看详细生成参数"}
            </button>

            {showMetadata && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950/40 rounded-xl p-3 border border-[#1f2937] text-[11px]">
                <div>
                  <span className="text-slate-500 block">生成引擎</span>
                  <span className="text-slate-300 font-medium uppercase">{image.engine.replace("-", " ")}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">基底绘制模型</span>
                  <span className="text-slate-300 font-mono text-[10px]">{image.modelUsed}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">画幅比例</span>
                  <span className="text-slate-300 font-medium">{image.aspectRatio}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">应用艺术预设</span>
                  <span className="text-slate-300 font-medium capitalize">{image.stylePreset}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
