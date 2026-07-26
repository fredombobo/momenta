export interface EmotionOption {
  id: string;
  label: string;
  color: string;
  group: "warm" | "hot" | "cold" | "complex";
}

export interface GenerationRequest {
  text: string;
  /** 情绪 id 列表（推荐契约，最多 3 个） */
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
  { id: "calm", label: "平静", color: "#7EB8C9", group: "warm" },
  { id: "joy", label: "喜悦", color: "#C9A55C", group: "warm" },
  { id: "touched", label: "感动", color: "#D4A0B8", group: "warm" },
  { id: "happy", label: "幸福", color: "#E8A87C", group: "warm" },
  { id: "grateful", label: "感恩", color: "#A8C686", group: "warm" },
  // 炽热系
  { id: "passion", label: "热烈", color: "#C9544D", group: "hot" },
  { id: "excited", label: "兴奋", color: "#E8744F", group: "hot" },
  { id: "thrilled", label: "激动", color: "#D4634B", group: "hot" },
  { id: "proud", label: "骄傲", color: "#D4A04A", group: "hot" },
  // 冷色系
  { id: "lonely", label: "孤独", color: "#5B6B8C", group: "cold" },
  { id: "sorrow", label: "哀伤", color: "#6B7B8D", group: "cold" },
  { id: "lost", label: "迷茫", color: "#9B8EC9", group: "cold" },
  { id: "down", label: "失落", color: "#7A8B9A", group: "cold" },
  // 复杂系
  { id: "relief", label: "释然", color: "#8CB88C", group: "complex" },
  { id: "embarrassed", label: "窘迫", color: "#B8856B", group: "complex" },
  { id: "awkward", label: "尴尬", color: "#A89070", group: "complex" },
  { id: "collapsed", label: "崩溃", color: "#5A4A6B", group: "complex" },
  { id: "nostalgic", label: "怀念", color: "#8FA4B8", group: "complex" },
  { id: "bittersweet", label: "百感交集", color: "#9A8AA0", group: "complex" },
  { id: "awe", label: "敬畏", color: "#4A6B8A", group: "complex" },
];

export const EMOTION_BY_ID = Object.fromEntries(
  EMOTIONS.map((e) => [e.id, e])
) as Record<string, EmotionOption>;

export const EMOTION_BY_LABEL = Object.fromEntries(
  EMOTIONS.map((e) => [e.label, e])
) as Record<string, EmotionOption>;

export const MAX_TEXT_LENGTH = 500;
export const MAX_EMOTIONS = 3;

/**
 * 规范化情绪入参：支持 id 或中文 label，输出合法 id 列表（最多 3 个）。
 */
export function normalizeEmotionIds(raw?: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const ids: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string" || !item.trim()) continue;
    const value = item.trim();
    const byId = EMOTION_BY_ID[value];
    const byLabel = EMOTION_BY_LABEL[value];
    const id = byId?.id || byLabel?.id;
    if (id && !ids.includes(id)) {
      ids.push(id);
    }
    if (ids.length >= MAX_EMOTIONS) break;
  }
  return ids;
}

export function emotionLabelsFromIds(ids: string[]): string[] {
  return ids
    .map((id) => EMOTION_BY_ID[id]?.label)
    .filter((label): label is string => Boolean(label));
}

export function primaryEmotionColor(ids: string[]): string {
  if (ids.length === 0) return "#C9A55C";
  return EMOTION_BY_ID[ids[0]]?.color || "#C9A55C";
}
