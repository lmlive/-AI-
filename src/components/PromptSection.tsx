import React, { useState, useRef } from "react";
import { Sparkles, Trash2, Upload, HelpCircle, Compass, ShieldAlert } from "lucide-react";
import { STYLE_PRESETS, SAMPLE_PROMPTS } from "../data";
import { StylePreset, SamplePrompt } from "../types";

interface PromptSectionProps {
  prompt: string;
  setPrompt: (val: string) => void;
  stylePreset: string;
  setStylePreset: (val: string) => void;
  negativePrompt: string;
  setNegativePrompt: (val: string) => void;
  referenceImage: string | null;
  setReferenceImage: (val: string | null) => void;
  onApplyPresetPrompt: (sample: SamplePrompt) => void;
}

export default function PromptSection({
  prompt,
  setPrompt,
  stylePreset,
  setStylePreset,
  negativePrompt,
  setNegativePrompt,
  referenceImage,
  setReferenceImage,
  onApplyPresetPrompt,
}: PromptSectionProps) {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("请上传有效的图片文件 (PNG/JPG)。");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setReferenceImage(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearReferenceImage = () => {
    setReferenceImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Chinese category mappings
  const categories = [
    { key: "All", label: "全部灵感" },
    { key: "Nature", label: "大自然" },
    { key: "Sci-Fi", label: "科幻未来" },
    { key: "Fantasy", label: "奇幻魔法" },
    { key: "Architecture", label: "宏伟建筑" },
    { key: "Abstract", label: "抽象艺术" }
  ];

  const filteredSamples = activeCategory === "All" 
    ? SAMPLE_PROMPTS 
    : SAMPLE_PROMPTS.filter(p => p.category === activeCategory);

  return (
    <div className="space-y-6">
      {/* 1. Core Text Prompt */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-200 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            画面创意描述词 (Prompt)
          </label>
          <span className="text-[11px] text-slate-500 font-mono">
            {prompt.length}/500 字
          </span>
        </div>
        
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value.slice(0, 500))}
          placeholder="尽情释放您的想象力... 例如：一个精致的微缩水晶香蕉，静置在森林晨光微露的树叶上，带有柔和的体积光，水彩插画风格..."
          rows={4}
          className="w-full bg-[#111827] border border-[#1f2937]/80 hover:border-[#374151] focus:border-amber-400 rounded-xl px-4 py-3 text-sm text-[#f1f5f9] placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400/20 transition-all resize-none"
          id="prompt-textarea"
        />

        {/* Quick Suggestion Chips */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1 shrink-0">
              <Compass className="w-3 h-3 text-amber-500/80" />
              创意灵感库:
            </span>
            {categories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`text-[10px] px-2 py-0.5 rounded-full border transition-all cursor-pointer shrink-0 ${
                  activeCategory === cat.key
                    ? "bg-amber-400/10 border-amber-400/30 text-amber-400"
                    : "bg-[#111827] border-[#1f2937] text-slate-400 hover:text-white"
                }`}
                id={`cat-chip-${cat.key.toLowerCase()}`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-1.5 max-h-[120px] overflow-y-auto pr-1 scrollbar-thin">
            {filteredSamples.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onApplyPresetPrompt(sample)}
                className="text-left text-[11px] text-slate-400 hover:text-amber-400 bg-[#111827]/40 hover:bg-[#111827] border border-[#1f2937] hover:border-[#374151] rounded-lg px-2.5 py-1.5 transition-all truncate cursor-pointer"
                id={`sample-prompt-${idx}`}
                title={sample.text}
              >
                <span className="text-amber-500 font-mono font-bold mr-1.5">
                  [{categories.find(c => c.key === sample.category)?.label || sample.category}]
                </span>
                {sample.text}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Style Preset Selection Grid */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-200 block">
          艺术风格预设
        </label>
        <div className="grid grid-cols-3 gap-2">
          {STYLE_PRESETS.map((preset) => {
            const isSelected = stylePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setStylePreset(preset.id)}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#1e293b] border-amber-400 text-white shadow-lg ring-1 ring-amber-400/20"
                    : "bg-[#111827] border-[#1f2937] text-slate-400 hover:text-white hover:border-[#374151]"
                }`}
                id={`style-preset-${preset.id}`}
                title={preset.description}
              >
                <div className={`w-2.5 h-2.5 rounded-full ${preset.previewColor} mb-1.5`} />
                <span className="text-[11px] font-medium leading-tight truncate w-full">{preset.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Reference Image Upload (Image-to-Image / Editing) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-200 flex items-center gap-1">
            垫图 / 结构参考图 (可选)
            <HelpCircle className="w-3 h-3 text-slate-500" title="上传一张参考图片，用以引导新生成图片的构图、轮廓或进行画面修改。" />
          </label>
          {referenceImage && (
            <button
              onClick={clearReferenceImage}
              className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-0.5 transition-colors cursor-pointer"
              id="clear-ref-img"
            >
              <Trash2 className="w-3 h-3" />
              清除参考图
            </button>
          )}
        </div>

        {referenceImage ? (
          <div className="relative rounded-xl overflow-hidden bg-[#0d1321] border border-[#1f2937] p-3 flex items-center gap-4">
            <img
              src={referenceImage}
              alt="Reference"
              className="w-16 h-16 object-cover rounded-lg border border-[#374151]"
              id="ref-img-preview"
            />
            <div className="text-xs">
              <span className="text-amber-400 font-medium block">图生图 (Image-to-Image) 模式已激活</span>
              <p className="text-slate-400 text-[11px] mt-0.5 leading-snug">
                AI 将参考此图像的结构、色调和主体轮廓，结合您的描述词生成全新的画面。
              </p>
            </div>
          </div>
        ) : (
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={triggerFileInput}
            className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              dragActive
                ? "border-amber-400 bg-amber-400/5 text-amber-400"
                : "border-[#1f2937]/80 hover:border-[#374151] bg-[#111827]/30 hover:bg-[#111827]/60 text-slate-400"
            }`}
            id="drag-drop-zone"
          >
            <Upload className={`w-5 h-5 mb-2 ${dragActive ? "text-amber-400" : "text-slate-500"}`} />
            <span className="text-xs font-medium text-slate-300">拖拽参考图片到此处</span>
            <span className="text-[10px] text-slate-500 mt-1">或者 点击选择本地文件 (支持 PNG、JPG、WEBP)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              id="ref-file-input"
            />
          </div>
        )}
      </div>

      {/* 4. Negative Prompts */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-200 flex items-center gap-1">
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400/80" />
          反向描述词 (Negative Prompt - 避免出现的内容)
        </label>
        <input
          type="text"
          value={negativePrompt}
          onChange={(e) => setNegativePrompt(e.target.value)}
          placeholder="例如：模糊、低画质、多余的手指、签名、水印、文字、黑白..."
          className="w-full bg-[#111827] border border-[#1f2937]/80 hover:border-[#374151] focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs text-[#f1f5f9] placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400/20 transition-all"
          id="negative-prompt-input"
        />
      </div>
    </div>
  );
}
