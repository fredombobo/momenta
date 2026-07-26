export interface EmotionOption {
  id: string;
  label: string;
  color: string;
}

export interface GenerationRequest {
  text: string;
  emotions?: string[];
}

export interface GenerationResult {
  imageUrl: string;
  prompt: string;
  category: string;
  interpretation: string;
  emotionColor: string;
  timestamp: string;
}

export interface AnalysisResult {
  category: string;
  visualKeywords: string[];
  composition: string;
  emotionColor: string;
  interpretation: string;
}

export const EMOTIONS: EmotionOption[] = [
  // 温暖系
  { id: "calm", label: "平静", color: "#7EB8C9" },
  { id: "joy", label: "喜悦", color: "#C9A55C" },
  { id: "touched", label: "感动", color: "#D4A0B8" },
  { id: "happy", label: "幸福", color: "#E8A87C" },
  { id: "grateful", label: "感恩", color: "#A8C686" },
  // 炽热系
  { id: "passion", label: "热烈", color: "#C9544D" },
  { id: "excited", label: "兴奋", color: "#E8744F" },
  { id: "thrilled", label: "激动", color: "#D4634B" },
  { id: "proud", label: "骄傲", color: "#D4A04A" },
  // 冷色系
  { id: "lonely", label: "孤独", color: "#5B6B8C" },
  { id: "sorrow", label: "哀伤", color: "#6B7B8D" },
  { id: "lost", label: "迷茫", color: "#9B8EC9" },
  { id: "down", label: "失落", color: "#7A8B9A" },
  // 复杂系
  { id: "relief", label: "释然", color: "#8CB88C" },
  { id: "embarrassed", label: "窘迫", color: "#B8856B" },
  { id: "awkward", label: "尴尬", color: "#A89070" },
  { id: "collapsed", label: "崩溃", color: "#5A4A6B" },
  { id: "nostalgic", label: "怀念", color: "#8FA4B8" },
  { id: "bittersweet", label: "百感交集", color: "#9A8AA0" },
  { id: "awe", label: "敬畏", color: "#4A6B8A" },
];
