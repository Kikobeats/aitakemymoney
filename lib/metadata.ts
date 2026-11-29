import type { Metadata } from "next";

export const SITE_NAME = "AI take my money";
export const SITE_URL = "https://aitakemymoney.vercel.app";
export const THEME_COLOR = "#111418";

type PageMetadata = { title: string; description: string; path: string };

export const createMetadata = ({ title, description, path }: PageMetadata): Metadata => ({
  title: { absolute: title },
  description,
  alternates: { canonical: path },
  openGraph: {
    title,
    description,
    url: path,
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description },
});
