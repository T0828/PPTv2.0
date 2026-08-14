import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;

  return {
    title: "第二章电器控制 · 交互实验室",
    description: "基于原PPT电路图的继电器—接触器控制知识学习与正反转交互仿真。",
    openGraph: {
      title: "第二章 · 电器控制交互实验室",
      description: "操作QF、按钮、互锁与保护，观察三相异步电动机正反转。",
      images: [`${origin}/og.webp`],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "第二章 · 电器控制交互实验室",
      description: "操作QF、按钮、互锁与保护，观察三相异步电动机正反转。",
      images: [`${origin}/og.webp`],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
