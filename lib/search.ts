import { cache } from "react";
import { query } from "./db";
import { type Place, type Area, type Stats, features } from "./catalog";

export const stats = cache(
  async () =>
    (
      await query<Stats>(
        `SELECT count(*) filter(where type='state')::int states,count(*) filter(where type='ut')::int uts, (select count(*)::int from districts) districts,(select count(*)::int from destinations where active) places from states`,
      )
    )[0],
);
export const areas = cache(async (id?: string) =>
  query<Area>(
    id
      ? `select d.info || jsonb_build_object('count',count(p.id)) as data from districts d left join destinations p on p.district_id=d.id and p.active where d.state_id=$1 group by d.id order by d.name`
      : `select s.info || jsonb_build_object('count',count(p.id)) as data from states s left join destinations p on p.state_id=s.id and p.active group by s.id order by s.name`,
    id ? [id] : [],
  ).then((rows) => rows.map((r) => (r as unknown as { data: Area }).data)),
);
export type Filter = {
  state?: string;
  district?: string;
  ids?: string[];
  q?: string;
  categories?: string[];
  photo?: boolean;
  near?: [number, number];
  limit?: number;
  offset?: number;
  traveller?: string;
  budget?: number;
  accessible?: boolean;
  hours?: number;
  date?: string;
};
export async function search(f: Filter = {}): Promise<Place[]> {
  const p: unknown[] = [],
    and = ["p.active"],
    order: string[] = [];
  const bind = (x: unknown) => "$" + p.push(x);
  if (f.ids) and.push("p.id=ANY(" + bind(f.ids) + "::text[])");
  if (f.state) and.push("p.state_id=" + bind(f.state));
  if (f.district) and.push("p.district_id=" + bind(f.district));
  if (f.photo) and.push("p.info->>'image' IS NOT NULL");
  if (f.q) {
    const term = bind(f.q.trim().toLowerCase());
    and.push(
      `(strpos(lower(p.name),${term})>0 OR strpos(lower(s.name),${term})>0 OR strpos(lower(d.name),${term})>0)`,
    );
    order.push(
      `(lower(p.name)=${term}) DESC`,
      `(strpos(lower(p.name),${term})=1) DESC`,
    );
  }
  const related: Record<string, string[]> = {
    "couple places": ["lakes", "gardens", "beaches"],
    "romantic destinations": ["lakes", "gardens", "palaces"],
    "peaceful places": ["gardens", "lakes", "religious places"],
    "hidden gems": ["waterfalls", "gardens", "lakes"],
  };
  const matching =
    f.categories?.flatMap((c) =>
      Object.hasOwn(related, c.toLowerCase())
        ? related[c.toLowerCase()]
        : [c.toLowerCase()],
    ) || [];
  if (matching.length)
    and.push("p.categories && " + bind(matching) + "::text[]");
  if (f.accessible) and.push("p.info->>'wheelchair'='yes'");
  const fee =
    f.traveller === "International" ? "feeInternational" : "feeIndian";
  if (f.budget)
    and.push(
      `(nullif(p.info->>'${fee}','')::numeric<=${bind(f.budget)} OR p.info->>'${fee}' IS NULL)`,
    );
  if (f.hours)
    and.push(
      `(nullif(p.info->>'durationMinutes','')::numeric<=${bind(f.hours * 60)} OR p.info->>'durationMinutes' IS NULL)`,
    );
  if (f.date && new Date(f.date).getUTCDay() === 5)
    and.push("p.id<>'taj-mahal'");
  if (f.date)
    and.push(
      `NOT COALESCE((p.info->'closedWeekdays') @> ${bind(JSON.stringify([new Date(f.date).getUTCDay()]))}::jsonb,false)`,
    );
  if (f.traveller === "Family")
    order.push(
      `(p.categories && ARRAY['parks','family places','museums','wildlife']) DESC`,
    );
  if (f.traveller === "Couple")
    order.push(
      `(p.categories && ARRAY['beaches','gardens','lakes','romantic destinations']) DESC`,
    );
  if (f.traveller === "International")
    order.push(
      `(p.categories && ARRAY['heritage sites','monuments','historical places']) DESC`,
    );
  if (f.budget && f.budget < 1500)
    order.push(`('free-entry destinations'=ANY(p.categories)) DESC`);
  let km = "null";
  if (f.near) {
    const point = `ST_SetSRID(ST_MakePoint(${bind(f.near[1])}::float,${bind(f.near[0])}::float),4326)`;
    km = `ST_DistanceSphere(p.location,${point})/1000`;
    order.unshift(km);
  }
  order.push(
    "(p.info->>'image' IS NOT NULL) DESC",
    `array_position(${bind(features)}::text[],p.id) NULLS LAST`,
    "(p.info->>'description' IS NOT NULL) DESC",
    "p.name",
    "p.id",
  );
  const sql = `SELECT p.info || jsonb_build_object('km',${km},'state',s.name,'district',d.name,'url',CASE WHEN d.id IS NULL THEN '/destinations/'||p.id ELSE '/explore/'||s.slug||'/'||d.slug||'/'||p.id END) AS place FROM destinations p JOIN states s ON s.id=p.state_id LEFT JOIN districts d ON d.id=p.district_id WHERE ${and.join(" AND ")} ORDER BY ${order.join(",")} LIMIT ${bind(f.limit || 24)} OFFSET ${bind(f.offset || 0)}`;
  return (await query<{ place: Place }>(sql, p)).map(({ place }) => ({
    ...place,
    reason: [
      place.district || place.state,
      ...place.categories.filter((c) => matching.includes(c.toLowerCase())),
      place.km != null ? place.km.toFixed(1) + " km away" : "",
    ]
      .filter(Boolean)
      .join(" · "),
  }));
}
export const placeById = cache(
  async (id: string) => (await search({ ids: [id] }))[0],
);
export const featured = cache(async () => {
  const rows = await search({ ids: features });
  return features.map((id) => rows.find((x) => x.id === id)!).filter(Boolean);
});
