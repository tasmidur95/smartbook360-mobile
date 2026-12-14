import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Inter } from "next/font/google";
import { withBase } from "@/core/config/base-path";
import { Providers } from "./providers";
import { PwaRegister } from "./pwa-register";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Bengali glyphs, so English and Bangla render from one stack.
const hind = Hind_Siliguri({ variable: "--font-hind", subsets: ["bengali"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "SmartBook360 — POS",
  description: "Sales, stock and dues — in one simple app.",
  applicationName: "SmartBook360",
  appleWebApp: { capable: true, title: "SmartBook360", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: { icon: withBase("/icon-192.png"), apple: withBase("/icon-192.png") },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f5f6f8", maximumScale: 1, userScalable: false };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${inter.variable} ${hind.variable}`}>
      <body>
        <Providers>{children}</Providers>
        <PwaRegister />
      </body>
    </html>
  );
}
