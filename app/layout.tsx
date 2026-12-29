import type { Metadata, Viewport } from "next";
import { VersionFooter } from "../components/VersionFooter";
import "./globals.css";

export const metadata: Metadata = {
  title: "小蔡の拼貼空間",
  description: "純前端瀏覽器 HTML5 Canvas 圖片拼貼、長截圖拼接、宮格拆分、海報邊框與自由拼貼工具。",
  appleWebApp: {
    capable: true,
    title: "小蔡の拼貼空間",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hant" className="h-full antialiased">
      <body className="min-h-full bg-white text-neutral-900">
        {children}
        <VersionFooter />
      </body>
    </html>
  );
}
