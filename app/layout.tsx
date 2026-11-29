import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import { SITE_NAME, SITE_URL, THEME_COLOR } from "@/lib/metadata";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: "Find the best AI coding plan and model for your money.",
};

export const viewport: Viewport = { themeColor: THEME_COLOR };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${inter.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
