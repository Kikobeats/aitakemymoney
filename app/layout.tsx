import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI take my money: which model is worth paying for",
  description:
    "Choose the AI model you use and see if there’s a better one for your money. Compare scores, cost per task and plan limits.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${inter.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
