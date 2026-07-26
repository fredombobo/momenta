import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Momenta凝刻 — 冻结你的瞬间",
  description: "用语言冻结一个瞬间，生成专属的记忆投射物。写下你的瞬间，AI 将为你生成独一无二的超现实插画。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Noto+Serif+SC:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
