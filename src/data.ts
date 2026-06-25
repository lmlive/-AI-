import { StylePreset, AspectRatioOption, SamplePrompt } from "./types";

export const STYLE_PRESETS: StylePreset[] = [
  { id: "raw", name: "无预设 (原始描述)", description: "直接根据您的输入文本进行绘制，不添加额外的风格美化", previewColor: "bg-slate-700", iconName: "Sparkles" },
  { id: "photorealistic", name: "写实摄影", description: "专业摄影级镜头，质感逼真、光影通透，具有单反级景深效果", previewColor: "bg-emerald-600", iconName: "Camera" },
  { id: "cinematic", name: "电影质感", description: "戏剧化的情绪光影、宽荧幕画幅、 volumetric rays、富于电影感的色彩分级", previewColor: "bg-violet-600", iconName: "Film" },
  { id: "anime", name: "活力动漫", description: "日式动漫插画风格，利落的线条勾勒、饱满的赛璐珞上色、唯美的天空背景", previewColor: "bg-pink-500", iconName: "Tv" },
  { id: "digital", name: "3D 数字艺术", description: "精致的 3D 模型渲染，Unreal Engine 5 级的游戏CG质感，华丽的体积光", previewColor: "bg-blue-500", iconName: "Palette" },
  { id: "cyberpunk", name: "赛博朋克", description: "科幻未来感、阴雨天的霓虹霓虹反光街景、黑暗迷幻的大气格调", previewColor: "bg-amber-500", iconName: "Zap" },
  { id: "watercolor", name: "柔和水彩", description: "水流浸润纸张的晕染渐变，细腻的笔触和墨迹，充满梦幻童话感", previewColor: "bg-cyan-500", iconName: "Brush" },
  { id: "sketch", name: "铅笔素描", description: "手绘细节丰富的铅笔画，排线纹理质感，经典黑白单色草稿风格", previewColor: "bg-zinc-600", iconName: "PenTool" },
  { id: "oil", name: "经典油画", description: "厚重的画布笔触，古典巴洛克明暗对照法光影，高级艺术油彩肌理", previewColor: "bg-rose-600", iconName: "Image" }
];

export const ASPECT_RATIOS: AspectRatioOption[] = [
  { value: "1:1", label: "正方形头像 (1:1)", dimensions: "1024 x 1024 像素", ratio: 1 },
  { value: "16:9", label: "电脑壁纸 / 宽屏 (16:9)", dimensions: "1024 x 576 像素", ratio: 1.777 },
  { value: "9:16", label: "手机壁纸 / 竖屏 (9:16)", dimensions: "576 x 1024 像素", ratio: 0.562 },
  { value: "4:3", label: "经典标准比例 (4:3)", dimensions: "1024 x 768 像素", ratio: 1.333 },
  { value: "3:4", label: "纵向肖像 (3:4)", dimensions: "768 x 1024 像素", ratio: 0.75 }
];

export const RESOLUTIONS = [
  { value: "512px", label: "极速草图 (512px)", description: "出图速度极快，适合快速测试创意与风格", badges: ["极速"] },
  { value: "1K", label: "高清标准 (1K)", description: "默认推荐，兼顾出图细节与响应速度", badges: ["推荐"] },
  { value: "2K", label: "超清画质 (2K)", description: "画质更为细腻，细节极其饱满", badges: ["高精"] },
  { value: "4K", label: "画廊级印刷 (4K)", description: "终极清晰度，适合印刷大图或壁纸收藏", badges: ["发烧级"] }
];

export const SAMPLE_PROMPTS: SamplePrompt[] = [
  { text: "一座明亮黄色的有机形状玻璃香蕉雕塑，在极简主义博物馆美术馆里折射出落日的体积光线", category: "Fantasy", style: "cinematic" },
  { text: "可爱的小型婴儿机器人园丁，在一个灯泡生态瓶里快乐地给一朵微型霓虹发光的兰花浇水", category: "Sci-Fi", style: "digital" },
  { text: "宏伟的幻想瀑布，从古老的苔藓覆盖的悬浮岛屿上倾泻而下，成群的发光燕子在周围飞翔", category: "Nature", style: "watercolor" },
  { text: "一座优雅的装饰艺术风格图书馆摩天大楼，穿透铜色的风暴云层，带有电影般的落日余晖反射", category: "Architecture", style: "photorealistic" },
  { text: "液体黄金和深皇家蓝油画颜料的漩涡，在抽象优雅的波浪中与宇宙尘埃融为一体", category: "Abstract", style: "oil" },
  { text: "建造在一个巨大的中空发光黄色南瓜内部的舒适树屋，温暖的光线从窗户透出", category: "Fantasy", style: "anime" },
  { text: "一名宇航员拿着一束香蕉，静静地坐在紫色宇宙星云海边缘的木制码头上", category: "Sci-Fi", style: "cyberpunk" }
];
