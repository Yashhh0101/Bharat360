import type { Metadata } from "next";
import { baseUrl } from "./catalog";
export function meta(
  path: string,
  title: string,
  description: string,
  image?: string | null,
  index = true,
): Metadata {
  const alt =
    path === "/" || path === "/hi"
      ? { en: "/", "hi-IN": "/hi", "x-default": "/" }
      : undefined;
  return {
    title:
      path === "/"
        ? {
            absolute:
              "Bharat360 – Explore India in 3D | Travel Planner & Destinations",
          }
        : title,
    description,
    alternates: { canonical: path, languages: alt },
    robots: { index, follow: true },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Bharat360",
      images: [image || "/images/taj-mahal.webp"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image || "/images/taj-mahal.webp"],
    },
  };
}
export function Schema({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...data,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
export function Crumbs({ items }: { items: string[][] }) {
  const all = [["Home", "/"], ...items];
  return (
    <>
      <Schema
        data={{
          "@type": "BreadcrumbList",
          itemListElement: all.map(([name, url], i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
            item: baseUrl + url,
          })),
        }}
      />
      <div className="crumbs">
        {all.map(([name, url]) => (
          <a key={url} href={url}>
            {name}
          </a>
        ))}
      </div>
    </>
  );
}
