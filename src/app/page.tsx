"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { EMOTIONS, GenerationResult } from "@/lib/types";
import html2canvas from "html2canvas";

export default function Home() {
  const [text, setText] = useState("");
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([]);
  const MAX_EMOTIONS = 3;
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showText, setShowText] = useState(true);
  const [introVisible, setIntroVisible] = useState(false);
  const [introFading, setIntroFading] = useState(false);
  const [introTextVisible, setIntroTextVisible] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Intro animation on first visit
  useEffect(() => {
    const visited = localStorage.getItem("momenta-visited");
    if (!visited) {
      setIntroVisible(true);
      // Show dot first, then text, then fade out
      setTimeout(() => setIntroTextVisible(true), 800);
      setTimeout(() => {
        setIntroFading(true);
        setTimeout(() => {
          setIntroVisible(false);
          localStorage.setItem("momenta-visited", "true");
        }, 800);
      }, 3200);
    }
  }, []);

  const selectedEmotionLabels = selectedEmotions.map(id => EMOTIONS.find(e => e.id === id)?.label).filter(Boolean);

  const LOADING_STEPS = [
    { text: "正在解读你的记忆...", icon: "🔮" },
    { text: selectedEmotionLabels.length > 0 ? `发现情绪：${selectedEmotionLabels.join("、")}` : "感受情绪氛围...", icon: "✨" },
    { text: "选择投射形态", icon: "🦌" },
    { text: "凝固中...", icon: "💎" },
  ];

  const handleGenerate = async () => {
    if (!text.trim()) return;

    setIsGenerating(true);
    setError(null);
    setResult(null);
    setLoadingStep(0);

    // Animate loading steps
    const stepInterval = setInterval(() => {
      setLoadingStep((prev) => {
        if (prev < LOADING_STEPS.length - 1) return prev + 1;
        return prev;
      });
    }, 2000);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          emotions: selectedEmotions.length > 0
            ? selectedEmotions.map(id => EMOTIONS.find((e) => e.id === id)?.label).filter(Boolean)
            : undefined,
        }),
      });

      clearInterval(stepInterval);

      if (!response.ok) throw new Error("生成失败");

      const data: GenerationResult = await response.json();
      setResult(data);

      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch {
      clearInterval(stepInterval);
      setError("凝固失败，请稍后重试");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadCard = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: "#0A0A0A",
        scale: 2,
        useCORS: true,
        allowTaint: true,
      });
      const link = document.createElement("a");
      link.download = `momenta-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      // Fallback: open image in new tab
      if (result) window.open(result.imageUrl, "_blank");
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Momenta凝刻",
          text: `我的记忆被凝固为「${result?.category}」— 来冻结你的瞬间`,
          url: window.location.href,
        });
      } catch {
        // User cancelled share
      }
    } else {
      // Fallback: copy link
      navigator.clipboard.writeText(window.location.href);
      alert("链接已复制到剪贴板");
    }
  };

  const handleReset = () => {
    setText("");
    setSelectedEmotions([]);
    setResult(null);
    setError(null);
    setLoadingStep(0);
  };

  const formatTimestamp = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("zh-CN", {
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
    });
  };

  const emotionColor = result?.emotionColor || "#C9A55C";

  return (
    <>
      {/* ====== Intro Animation ====== */}
      {introVisible && (
        <div className={`intro-overlay ${introFading ? "fade-out" : ""}`}>
          <div className="flex flex-col items-center gap-6">
            <div className="intro-dot" />
            {introTextVisible && (
              <p className="intro-text">每个瞬间都值得被冻结</p>
            )}
          </div>
        </div>
      )}

      {/* ====== Floating Particles ====== */}
      <Particles />

      <main className="min-h-screen flex flex-col items-center px-4 py-8 md:py-16">
        {/* ====== Hero ====== */}
        <section className="text-center mb-10 md:mb-14 max-w-2xl">
          <h1
            className="text-4xl md:text-6xl font-light tracking-wide mb-3"
            style={{ fontFamily: "'Noto Serif SC', serif", color: "var(--text-primary)" }}
          >
            Momenta
            <span className="text-2xl md:text-3xl align-top ml-1" style={{ color: "var(--accent-amber)" }}>
              凝刻
            </span>
          </h1>
          <p className="text-lg md:text-xl font-light" style={{ color: "var(--text-secondary)" }}>
            冻结你的瞬间
          </p>
        </section>

        {/* ====== Input Section ====== */}
        {!result && !isGenerating && (
          <section className="w-full max-w-xl mb-12 animate-fade-in">
            <div className="mb-6">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="描述那个瞬间... 一句话，一段记忆，一个画面"
                className="w-full h-32 p-4 rounded-xl resize-none border"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                  fontSize: "1rem",
                  lineHeight: "1.6",
                }}
                maxLength={500}
              />
              <div className="text-right mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
                {text.length}/500
              </div>
            </div>

            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  选择此刻的感受（可选，最多{MAX_EMOTIONS}个）
                </p>
                {selectedEmotions.length > 0 && (
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    已选 {selectedEmotions.length}/{MAX_EMOTIONS}
                  </span>
                )}
              </div>

              {/* 温暖系 */}
              <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>温暖系</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {EMOTIONS.filter(e => ["calm","joy","touched","happy","grateful"].includes(e.id)).map((emotion) => {
                  const isSelected = selectedEmotions.includes(emotion.id);
                  const isDisabled = !isSelected && selectedEmotions.length >= MAX_EMOTIONS;
                  return (
                    <button
                      key={emotion.id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedEmotions(selectedEmotions.filter(id => id !== emotion.id));
                        } else if (selectedEmotions.length < MAX_EMOTIONS) {
                          setSelectedEmotions([...selectedEmotions, emotion.id]);
                        }
                      }}
                      disabled={isDisabled}
                      className="emotion-chip px-4 py-2 rounded-full text-sm border"
                      style={{
                        borderColor: isSelected ? "var(--accent-amber)" : emotion.color + "44",
                        color: isSelected ? "var(--bg-primary)" : isDisabled ? "var(--text-muted)" : emotion.color,
                        backgroundColor: isSelected ? "var(--accent-amber)" : "transparent",
                        opacity: isDisabled ? 0.4 : 1,
                        cursor: isDisabled ? "not-allowed" : "pointer",
                      }}
                    >
                      {emotion.label}
                    </button>
                  );
                })}
              </div>

              {/* 炽热系 */}
              <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>炽热系</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {EMOTIONS.filter(e => ["passion","excited","thrilled","proud"].includes(e.id)).map((emotion) => {
                  const isSelected = selectedEmotions.includes(emotion.id);
                  const isDisabled = !isSelected && selectedEmotions.length >= MAX_EMOTIONS;
                  return (
                    <button
                      key={emotion.id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedEmotions(selectedEmotions.filter(id => id !== emotion.id));
                        } else if (selectedEmotions.length < MAX_EMOTIONS) {
                          setSelectedEmotions([...selectedEmotions, emotion.id]);
                        }
                      }}
                      disabled={isDisabled}
                      className="emotion-chip px-4 py-2 rounded-full text-sm border"
                      style={{
                        borderColor: isSelected ? "var(--accent-amber)" : emotion.color + "44",
                        color: isSelected ? "var(--bg-primary)" : isDisabled ? "var(--text-muted)" : emotion.color,
                        backgroundColor: isSelected ? "var(--accent-amber)" : "transparent",
                        opacity: isDisabled ? 0.4 : 1,
                        cursor: isDisabled ? "not-allowed" : "pointer",
                      }}
                    >
                      {emotion.label}
                    </button>
                  );
                })}
              </div>

              {/* 冷色系 */}
              <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>冷色系</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {EMOTIONS.filter(e => ["lonely","sorrow","lost","down"].includes(e.id)).map((emotion) => {
                  const isSelected = selectedEmotions.includes(emotion.id);
                  const isDisabled = !isSelected && selectedEmotions.length >= MAX_EMOTIONS;
                  return (
                    <button
                      key={emotion.id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedEmotions(selectedEmotions.filter(id => id !== emotion.id));
                        } else if (selectedEmotions.length < MAX_EMOTIONS) {
                          setSelectedEmotions([...selectedEmotions, emotion.id]);
                        }
                      }}
                      disabled={isDisabled}
                      className="emotion-chip px-4 py-2 rounded-full text-sm border"
                      style={{
                        borderColor: isSelected ? "var(--accent-amber)" : emotion.color + "44",
                        color: isSelected ? "var(--bg-primary)" : isDisabled ? "var(--text-muted)" : emotion.color,
                        backgroundColor: isSelected ? "var(--accent-amber)" : "transparent",
                        opacity: isDisabled ? 0.4 : 1,
                        cursor: isDisabled ? "not-allowed" : "pointer",
                      }}
                    >
                      {emotion.label}
                    </button>
                  );
                })}
              </div>

              {/* 复杂系 */}
              <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>复杂系</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {EMOTIONS.filter(e => ["relief","embarrassed","awkward","collapsed","nostalgic","bittersweet","awe"].includes(e.id)).map((emotion) => {
                  const isSelected = selectedEmotions.includes(emotion.id);
                  const isDisabled = !isSelected && selectedEmotions.length >= MAX_EMOTIONS;
                  return (
                    <button
                      key={emotion.id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedEmotions(selectedEmotions.filter(id => id !== emotion.id));
                        } else if (selectedEmotions.length < MAX_EMOTIONS) {
                          setSelectedEmotions([...selectedEmotions, emotion.id]);
                        }
                      }}
                      disabled={isDisabled}
                      className="emotion-chip px-4 py-2 rounded-full text-sm border"
                      style={{
                        borderColor: isSelected ? "var(--accent-amber)" : emotion.color + "44",
                        color: isSelected ? "var(--bg-primary)" : isDisabled ? "var(--text-muted)" : emotion.color,
                        backgroundColor: isSelected ? "var(--accent-amber)" : "transparent",
                        opacity: isDisabled ? 0.4 : 1,
                        cursor: isDisabled ? "not-allowed" : "pointer",
                      }}
                    >
                      {emotion.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={!text.trim()}
              className="btn-primary w-full py-4 rounded-xl text-lg font-medium disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--accent-amber)",
                color: "var(--bg-primary)",
              }}
            >
              冻结这个瞬间
            </button>

            {error && (
              <p className="text-center mt-4 text-sm" style={{ color: "#C9544D" }}>
                {error}
              </p>
            )}
          </section>
        )}

        {/* ====== Loading with Steps ====== */}
        {isGenerating && (
          <section className="flex flex-col items-center my-12 w-full max-w-xs">
            <div className="relative w-20 h-20 mb-8">
              <div
                className="absolute inset-0 rounded-full animate-pulse-glow"
                style={{
                  background: "radial-gradient(circle, var(--accent-amber) 0%, transparent 70%)",
                }}
              />
              <div
                className="absolute inset-3 rounded-full animate-pulse-glow"
                style={{
                  background: "radial-gradient(circle, var(--accent-amber) 0%, transparent 60%)",
                  opacity: 0.5,
                  animationDelay: "0.5s",
                }}
              />
            </div>

            <div className="w-full space-y-3">
              {LOADING_STEPS.map((step, i) => (
                <div
                  key={i}
                  className={`loading-step flex items-center gap-3 px-4 py-2.5 rounded-lg ${
                    i <= loadingStep ? "opacity-100" : "opacity-0"
                  }`}
                  style={{
                    backgroundColor: i === loadingStep ? "var(--accent-glow)" : "transparent",
                    animationDelay: `${i * 0.3}s`,
                    transition: "all 0.5s ease",
                  }}
                >
                  <span className="text-lg">{step.icon}</span>
                  <span
                    className="text-sm"
                    style={{
                      color: i === loadingStep ? "var(--accent-amber)" : "var(--text-muted)",
                      fontWeight: i === loadingStep ? 500 : 400,
                    }}
                  >
                    {step.text}
                  </span>
                  {i === loadingStep && (
                    <span className="ml-auto animate-shimmer h-1 w-12 rounded-full" />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ====== Result Section ====== */}
        {result && (
          <section ref={resultRef} className="w-full max-w-md mb-12 animate-fade-in">
            {/* Memory Card */}
            <div
              ref={cardRef}
              className="memory-card"
              style={{ borderColor: emotionColor + "33" }}
            >
              {/* Image */}
              {result.imageUrl ? (
                <div className="memory-card-image">
                  <img
                    src={result.imageUrl}
                    alt="记忆投射物"
                    crossOrigin="anonymous"
                  />
                  <div className="memory-card-overlay">
                    {showText && (
                      <p
                        className="text-sm md:text-base leading-relaxed"
                        style={{
                          color: "var(--text-primary)",
                          fontFamily: "'Noto Serif SC', serif",
                        }}
                      >
                        &ldquo;{text}&rdquo;
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        {formatTimestamp(result.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className="w-full aspect-square flex items-center justify-center"
                  style={{ backgroundColor: "var(--bg-secondary)" }}
                >
                  <p style={{ color: "#C9544D" }}>图片生成失败</p>
                </div>
              )}

              {/* Card Body */}
              <div className="memory-card-body">
                {/* Category */}
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: emotionColor }}
                  />
                  <span
                    className="text-lg font-medium"
                    style={{ color: emotionColor, fontFamily: "'Noto Serif SC', serif" }}
                  >
                    {result.category}
                  </span>
                </div>

                {/* Interpretation */}
                {result.interpretation && (
                  <p
                    className="text-sm leading-relaxed mb-4"
                    style={{
                      color: "var(--text-secondary)",
                      fontFamily: "'Noto Serif SC', serif",
                      lineHeight: "1.8",
                    }}
                  >
                    {result.interpretation}
                  </p>
                )}

                {/* Divider */}
                <div
                  className="h-px mb-3"
                  style={{ background: `linear-gradient(to right, transparent, ${emotionColor}33, transparent)` }}
                />

                {/* Options */}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showText}
                    onChange={(e) => setShowText(e.target.checked)}
                    className="momenta-checkbox"
                  />
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    在卡片上显示我的文字
                  </span>
                </label>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 mt-6">
              <button
                onClick={handleDownloadCard}
                className="btn-primary w-full py-3.5 rounded-xl text-sm font-medium"
                style={{
                  backgroundColor: "var(--accent-amber)",
                  color: "var(--bg-primary)",
                }}
              >
                保存记忆卡片
              </button>

              <button
                onClick={handleShare}
                className="btn-secondary w-full py-3.5 rounded-xl text-sm font-medium border"
                style={{
                  borderColor: "var(--border-medium)",
                  color: "var(--text-secondary)",
                  backgroundColor: "transparent",
                }}
              >
                分享给朋友
              </button>

              <button
                onClick={handleReset}
                className="text-sm py-2 cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                再冻结一个瞬间 →
              </button>
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="mt-auto pt-8">
          <p className="text-xs" style={{ color: "var(--text-muted)", opacity: 0.6 }}>
            Momenta凝刻 — 每个瞬间都值得被冻结
          </p>
        </footer>
      </main>
    </>
  );
}

// ====== Floating Particles Component ======
function Particles() {
  const [mounted, setMounted] = useState(false);
  const [particles] = useState(() =>
    Array.from({ length: 8 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      dx: `${(Math.random() - 0.5) * 40}px`,
      dy: `${-20 - Math.random() * 40}px`,
      duration: `${6 + Math.random() * 8}s`,
      delay: `${Math.random() * 5}s`,
      size: `${2 + Math.random() * 2}px`,
    }))
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <>
      {particles.map((p) => (
        <div
          key={p.id}
          className="particle"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            ["--dx" as string]: p.dx,
            ["--dy" as string]: p.dy,
            ["--duration" as string]: p.duration,
            ["--delay" as string]: p.delay,
          }}
        />
      ))}
    </>
  );
}
