import { NextRequest, NextResponse } from "next/server";
import { generateMomenta, GenerationError } from "@/lib/api";
import {
  MAX_TEXT_LENGTH,
  MAX_EMOTIONS,
  normalizeEmotionIds,
} from "@/lib/types";

// 简易内存限流：同一 IP 每分钟最多 8 次
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 8;
const RATE_LIMIT_WINDOW_MS = 60_000;

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now >= entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "请求过于频繁，请稍后再试", code: "RATE_LIMIT" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { text, emotions } = body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return NextResponse.json(
        { error: "请描述你的瞬间", code: "EMPTY_TEXT" },
        { status: 400 }
      );
    }

    const trimmed = text.trim();
    if (trimmed.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        {
          error: `描述请控制在 ${MAX_TEXT_LENGTH} 字以内`,
          code: "TEXT_TOO_LONG",
        },
        { status: 400 }
      );
    }

    const emotionIds = normalizeEmotionIds(emotions);
    if (Array.isArray(emotions) && emotions.length > MAX_EMOTIONS) {
      return NextResponse.json(
        { error: `情绪最多选择 ${MAX_EMOTIONS} 个`, code: "TOO_MANY_EMOTIONS" },
        { status: 400 }
      );
    }

    const result = await generateMomenta({
      text: trimmed,
      emotions: emotionIds,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Generation error:", error);
    if (error instanceof GenerationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.code === "LLM_FAIL" ? 502 : 500 }
      );
    }
    return NextResponse.json(
      { error: "生成失败，请稍后重试", code: "INTERNAL" },
      { status: 500 }
    );
  }
}
