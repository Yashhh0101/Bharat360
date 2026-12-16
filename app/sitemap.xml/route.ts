import { baseUrl } from "@/lib/catalog";
export async function GET() {
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["pages", "places"].map((s) => "<sitemap><loc>" + baseUrl + "/maps-index/" + s + "</loc></sitemap>").join("")}</sitemapindex>`,
    { headers: { "Content-Type": "application/xml" } },
  );
}
