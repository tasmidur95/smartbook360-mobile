import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import { withBase } from "@/core/config/base-path";
import { Providers } from "./providers";
import { PwaRegister } from "./pwa-register";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Noto Sans Bengali renders crisp, full-height Bangla numerals, Taka signs, and vowel marks on mobile.
const bnFont = Noto_Sans_Bengali({ variable: "--font-bn", subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "SmartBook360 — POS",
  description: "Sales, stock and dues — in one simple app.",
  applicationName: "SmartBook360",
  appleWebApp: { capable: true, title: "SmartBook360", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: { icon: withBase("/icon-192.png"), apple: withBase("/icon-192.png") },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f5f6f8" };

const THEME_INIT = `try{var t=localStorage.getItem("sb2.theme");var r=t==="dark"?"dark":(t===null||t==="system")&&matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light";var d=document.documentElement;d.dataset.theme=r;d.style.colorScheme=r;var p=localStorage.getItem("sb2.palette");if(p&&p!=="ledger")d.dataset.palette=p;}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${inter.variable} ${bnFont.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
        <PwaRegister />
      </body>
    </html>
  );
}
