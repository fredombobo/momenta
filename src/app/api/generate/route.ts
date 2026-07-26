import { NextRequest, NextResponse } from "next/server";
import { generateMomenta } from "@/lib/api";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, emotions } = body;

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "请描述你的瞬间" },
        { status: 400 }
      );
    }

    const result = await generateMomenta({ text: text.trim(), emotions });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Generation error:", error);
    return NextResponse.json(
      { error: "生成失败，请稍后重试" },
      { status: 500 }
    );
  }
}
