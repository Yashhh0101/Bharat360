import { baseUrl, interests, slug } from "@/lib/catalog";
import { query } from "@/lib/db";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ group: string }> },
) {
  const { group } = await params;
  const urls: string[] = [];
  if (group === "pages") {
    urls.push(
      "/",
      "/hi",
      "/about",
      "/explore",
      "/gallery",
      "/experiences",
      "/travel-planner",
      "/guides",
      "/destinations",
      "/sources",
    );
    const rows = await query<{ url: string }>(
      `select distinct '/explore/'||s.slug as url from states s join destinations p on p.state_id=s.id and p.active union select distinct '/explore/'||s.slug||'/'||d.slug from districts d join states s on d.state_id=s.id join destinations p on p.district_id=d.id and p.active`,
    );
    urls.push(...rows.map((x) => x.url));
    const cats = await query<{ name: string }>(
      "select name from (select unnest(categories) name from destinations where active) c group by name having count(*)>1",
    );
    urls.push(
      ...interests
        .filter((c) => cats.some((row) => row.name === c.toLowerCase()))
        .map((s) => "/experiences/" + slug(s)),
    );
  } else if (group === "places") {
    const rows = await query<{ url: string; guide: string | null }>(
      `SELECT CASE WHEN d.id IS NULL THEN '/destinations/'||p.id ELSE '/explore/'||s.slug||'/'||d.slug||'/'||p.id END url,CASE WHEN p.info->>'image' is not null THEN '/guides/'||p.id END guide FROM destinations p join states s on p.state_id=s.id left join districts d on p.district_id=d.id WHERE p.active and length(p.info->>'description')>0`,
    );
    for (const r of rows) {
      urls.push(r.url);
      if (r.guide) urls.push(r.guide);
    }
  } else return new Response(null, { status: 404 });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((s) => "<url><loc>" + baseUrl + s.replaceAll("&", "&amp;") + "</loc></url>").join("")}</urlset>`,
    {
      headers: {
        "Content-Type": "application/xml",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
