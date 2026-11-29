import type { Metadata } from "next";

export const SITE_NAME = "AI take my money";
export const SITE_URL = "https://aitakemymoney.vercel.app";
export const THEME_COLOR = "#111418";

type SocialImage = { url: string; alt: string; width: number; height: number; type: string };

type PageMetadata = {
  title: string;
  description: string;
  path: string;
  sharePath?: string;
  image?: SocialImage;
};

export const createMetadata = ({
  title,
  description,
  path,
  sharePath = path,
  image,
}: PageMetadata): Metadata => ({
  title: { absolute: title },
  description,
  alternates: { canonical: path },
  openGraph: {
    title,
    description,
    url: sharePath,
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
    ...(image && { images: [image] }),
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    ...(image && { images: [image] }),
  },
});
