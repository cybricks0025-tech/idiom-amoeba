import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "成語阿米巴 — 智慧接龍 × 地牢策略",
  description:
    "純前端、免聯網的中文成語跨字接龍遊戲：結合智慧自動對齊、Roguelike 遺物與三大首領戰、限時衝分與雙人領地對決。",
  appleWebApp: {
    capable: true,
    title: "成語阿米巴",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
};

const COLOR_SCHEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('color-scheme');if(s==='light'||s==='dark'){document.documentElement.dataset.colorScheme=s;document.documentElement.style.colorScheme=s;var ms=document.querySelectorAll('meta[name="color-scheme"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute('content',s);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-TW"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: COLOR_SCHEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
