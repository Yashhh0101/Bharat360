import { baseUrl } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/profile"] }],
    sitemap: baseUrl + "/sitemap.xml",
  };
}
