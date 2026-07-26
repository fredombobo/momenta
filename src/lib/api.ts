import {
  GenerationRequest,
  GenerationResult,
  AnalysisResult,
  emotionLabelsFromIds,
  primaryEmotionColor,
  normalizeEmotionIds,
} from "./types";

// ============================================================
// API Configuration
// ============================================================
const CONFIG = {
  siliconFlowApiKey: process.env.SILICONFLOW_API_KEY || "",
  siliconFlowBaseUrl: "https://api.siliconflow.cn/v1",
  imageModel: "Qwen/Qwen-Image",
  deepseekApiKey: process.env.DEEPSEEK_API_KEY || "",
  deepseekBaseUrl: "https://api.deepseek.com",
  textModel: "deepseek-v4-flash",
  useMock: !process.env.SILICONFLOW_API_KEY || !process.env.DEEPSEEK_API_KEY,
};

export class GenerationError extends Error {
  code: string;
  constructor(message: string, code = "INTERNAL") {
    super(message);
    this.name = "GenerationError";
    this.code = code;
  }
}

function resolveEmotions(request: GenerationRequest): {
  ids: string[];
  labels: string[];
  emotionText: string;
  emotionColor: string;
} {
  const ids = normalizeEmotionIds(request.emotions);
  const labels = emotionLabelsFromIds(ids);
  return {
    ids,
    labels,
    emotionText: labels.length > 0 ? labels.join("、") : "平静",
    emotionColor: primaryEmotionColor(ids),
  };
}

// ============================================================
// 核心生成函数
// ============================================================
export async function generateMomenta(
  request: GenerationRequest
): Promise<GenerationResult> {
  const normalized: GenerationRequest = {
    text: request.text.trim(),
    emotions: normalizeEmotionIds(request.emotions),
  };

  console.log("generateMomenta called, useMock:", CONFIG.useMock, {
    emotions: normalized.emotions,
  });

  if (CONFIG.useMock) {
    return mockGenerate(normalized);
  }
  return realGenerate(normalized);
}

// ============================================================
// Mock 实现
// ============================================================
const MOCK_IMAGES = [
  "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=1024&h=1024&fit=crop",
  "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=1024&h=1024&fit=crop",
  "https://images.unsplash.com/photo-1539321908154-04927596764d?w=1024&h=1024&fit=crop",
  "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=1024&h=1024&fit=crop",
];

const MOCK_DATA = [
  {
    category: "星尘鹿",
    interpretation:
      "你描述的那个瞬间，被凝固为一只由星尘构成的鹿 — 它站在薄雾中，鹿角上挂着未落下的露珠。这只鹿代表着宁静中的力量，是你内心深处最柔软的坚持。",
  },
  {
    category: "时光树",
    interpretation:
      "你的记忆被凝固为一棵时光树 — 根系是时钟的指针，叶片是半透明的金色。每一次风吹都是时间在低语，记录着你那些不曾说出口的成长。",
  },
  {
    category: "记忆水母",
    interpretation:
      "那个瞬间化作了一只记忆水母 — 它在深海中缓缓漂浮，触须是光线织成的丝线。它代表着你在那个时刻的柔软与透明，一切都刚刚好。",
  },
  {
    category: "梦境星球",
    interpretation:
      "你的瞬间被投射为一颗微型星球 — 表面布满裂纹，裂缝中透出温暖的琥珀色光芒。这颗星球孤独却不自卑，它是你独有宇宙的证据。",
  },
];

async function mockGenerate(
  request: GenerationRequest
): Promise<GenerationResult> {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  await new Promise((resolve) => setTimeout(resolve, 1500));

  const idx = Math.floor(Math.random() * MOCK_IMAGES.length);
  const mock = MOCK_DATA[idx];
  const { emotionColor } = resolveEmotions(request);

  return {
    imageUrl: MOCK_IMAGES[idx],
    prompt: buildMockPrompt(request),
    category: mock.category,
    interpretation: mock.interpretation,
    emotionColor,
    timestamp: new Date().toISOString(),
  };
}

function buildMockPrompt(request: GenerationRequest): string {
  const { emotionText } = resolveEmotions(request);
  return `Surreal dreamlike illustration, dark background, warm amber lighting. A mystical creature emerging from the memory of: "${request.text}". Emotion: ${emotionText}. Ethereal glow, fine art quality.`;
}

// ============================================================
// 真实实现
// ============================================================
async function realGenerate(
  request: GenerationRequest
): Promise<GenerationResult> {
  const analysis = await analyzeWithLLM(request);
  const imageUrl = await generateImage(analysis, request);

  return {
    imageUrl,
    prompt: analysis.visualKeywords.join(", "),
    category: analysis.category,
    interpretation: analysis.interpretation,
    emotionColor: analysis.emotionColor,
    timestamp: new Date().toISOString(),
  };
}

async function analyzeWithLLM(
  request: GenerationRequest
): Promise<AnalysisResult> {
  const { emotionText, emotionColor } = resolveEmotions(request);
  console.log("Analyzing with LLM:", { text: request.text, emotions: emotionText });

  const systemPrompt = `你是一个记忆分析师，也是诗人。用户会描述一个瞬间，你需要：
1. 决定最能代表这个瞬间的"记忆投射物"（从以下选一个方向：动物/植物/微生物/物体/星球），给出一个富有诗意的名字
2. 给出3-5个视觉关键词描述这个投射物的外观（用英文）
3. 给出构图建议（用英文）
4. 根据情绪选择一个主色调（hex color）
5. 写一段2-3句的"记忆解读"，用诗意的语言解释为什么这个瞬间被凝固为这个投射物，它代表什么

请以JSON格式返回：
{
  "category": "富有诗意的名字，如：星尘鹿、时光树、记忆水母",
  "visualKeywords": ["keyword1", "keyword2", "keyword3"],
  "composition": "composition description in English",
  "emotionColor": "#hexcolor",
  "interpretation": "2-3句中文解读，诗意而温暖"
}`;

  const userPrompt = `用户描述的瞬间：${request.text}\n用户选择的情绪：${emotionText}`;

  try {
    const response = await fetch(
      `${CONFIG.deepseekBaseUrl}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${CONFIG.deepseekApiKey}`,
        },
        body: JSON.stringify({
          model: CONFIG.textModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.85,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("LLM API error:", response.status, data);
      throw new GenerationError("记忆解读服务暂时不可用", "LLM_FAIL");
    }

    console.log("LLM response received");
    const content = data.choices?.[0]?.message?.content || "";

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          category: parsed.category || "星尘鹿",
          visualKeywords: Array.isArray(parsed.visualKeywords)
            ? parsed.visualKeywords
            : ["starlight", "mist"],
          composition: parsed.composition || "centered, ethereal",
          emotionColor: parsed.emotionColor || emotionColor,
          interpretation:
            parsed.interpretation ||
            "你的瞬间被凝固为此，它代表着那些无法言说却真实存在的力量。",
        };
      } catch (parseError) {
        console.error("LLM JSON parse failed:", parseError);
      }
    }

    return getDefaultAnalysis(emotionColor);
  } catch (error) {
    if (error instanceof GenerationError) throw error;
    console.error("LLM analysis failed:", error);
    // 分析失败时降级默认解读，仍尝试生图
    return getDefaultAnalysis(emotionColor);
  }
}

async function generateImage(
  analysis: AnalysisResult,
  request: GenerationRequest
): Promise<string> {
  const stylePrefix =
    "Surreal dreamlike illustration, dark background, warm amber lighting, ethereal glow, fine art quality, ";
  const { emotionText } = resolveEmotions(request);
  const emotionSuffix = `, atmosphere: ${emotionText}, mood: ${analysis.emotionColor}`;

  const prompt =
    stylePrefix +
    `A ${analysis.category} made of ${analysis.visualKeywords.join(" and ")}, ${analysis.composition}` +
    emotionSuffix;

  try {
    console.log("Generating image, model:", CONFIG.imageModel);

    const response = await fetch(
      `${CONFIG.siliconFlowBaseUrl}/images/generations`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${CONFIG.siliconFlowApiKey}`,
        },
        body: JSON.stringify({
          model: CONFIG.imageModel,
          prompt: prompt,
          image_size: "1024x1024",
          num_inference_steps: 20,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Image API error:", response.status, data);
      return "";
    }

    return data.images?.[0]?.url || "";
  } catch (error) {
    console.error("Image generation failed:", error);
    return "";
  }
}

function getDefaultAnalysis(emotionColor = "#C9A55C"): AnalysisResult {
  return {
    category: "星尘鹿",
    visualKeywords: ["bioluminescent", "starlight", "mist", "crystal antlers"],
    composition: "centered, emerging from fog",
    emotionColor,
    interpretation:
      "你的瞬间被凝固为一只星尘鹿 — 它站在薄雾中，鹿角上挂着未落下的露珠。它代表着宁静中的力量，是你内心深处最柔软的坚持。",
  };
}
