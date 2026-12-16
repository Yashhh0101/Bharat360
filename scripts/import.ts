import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { getDB, query } from "../lib/db";
import type { Place, Area } from "../lib/catalog";
const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const states: Area[] = json("data/states.json"),
  districts: Area[] = json("data/districts.json"),
  places: Place[] = json("data/places.json");
const version = createHash("sha256")
  .update(JSON.stringify([states, districts, places]))
  .digest("hex");
async function main() {
  const db = await getDB();
  try {
    await db.transaction(async (q) => {
      for (const sql of readFileSync("database/001.sql", "utf8").split(";"))
        if (sql.trim()) await q(sql);
      for (const [key, data] of [
        ["states", states],
        ["districts", districts],
      ] as const) {
        const map = [
          "public/maps/" + key + ".geojson",
          "data/boundaries/" + key + ".geojson",
        ].find((p) => existsSync(p));
        const polygons = new Map<string, unknown>();
        if (map)
          for (const f of json(map).features)
            polygons.set(String(f.properties.id), f.geometry);
        const state = key === "states";
        for (let i = 0; i < data.length; i += 25) {
          const items = data
            .slice(i, i + 25)
            .map((item) => ({ item, shape: polygons.get(item.id) }));
          await q(
            `INSERT INTO ${key}(id,name,slug,${state ? "type" : "state_id"},info,boundary)
 SELECT item->>'id',item->>'name',item->>'slug',item->>'${state ? "type" : "stateId"}',item,ST_SetSRID(ST_GeomFromGeoJSON(shape::text),4326)
 FROM jsonb_to_recordset($1::jsonb) AS j(item jsonb,shape jsonb)
 ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,info=excluded.info,boundary=excluded.boundary,${state ? "type=excluded.type" : "state_id=excluded.state_id"}`,
            [JSON.stringify(items)],
          );
        }
        console.log(key, data.length, "polygons", polygons.size);
      }
      await q("UPDATE destinations SET active=false");
      for (let i = 0; i < places.length; i += 500) {
        await q(
          `INSERT INTO destinations(id,state_id,district_id,name,location,categories,info)
 SELECT p->>'id',p->>'stateId',p->>'districtId',p->>'name',ST_SetSRID(ST_MakePoint((p->>'lon')::float,(p->>'lat')::float),4326),ARRAY(SELECT lower(x) FROM jsonb_array_elements_text(p->'categories') x),p
 FROM jsonb_array_elements($1::jsonb) p ON CONFLICT(id) DO UPDATE SET active=true,name=excluded.name,state_id=excluded.state_id,district_id=excluded.district_id,location=excluded.location,categories=excluded.categories,info=excluded.info`,
          [JSON.stringify(places.slice(i, i + 500))],
        );
      }
      await q("DELETE FROM categories");
      await q(
        "INSERT INTO categories SELECT DISTINCT unnest(categories) FROM destinations WHERE active",
      );
      await q(
        "INSERT INTO data_sources SELECT DISTINCT info->>'source' FROM (SELECT info FROM destinations UNION ALL SELECT info FROM states UNION ALL SELECT info FROM districts) a WHERE info->>'source' IS NOT NULL ON CONFLICT DO NOTHING",
      );
      await q("DELETE FROM destination_images");
      await q(
        "INSERT INTO destination_images SELECT id,info->>'image' FROM destinations WHERE active AND info->>'image' IS NOT NULL",
      );
      for (const [file, table] of [
        ["IMAGE_MANIFEST.json", "asset_licences"],
        ["MODEL_MANIFEST.json", "models"],
      ]) {
        if (existsSync(file)) {
          const records = json(file);
          const a = Array.isArray(records)
            ? records
            : records.images || records.models || [records];
          await q("DELETE FROM " + table);
          await q(
            `INSERT INTO ${table} SELECT n::text,val FROM jsonb_array_elements($1::jsonb) WITH ORDINALITY AS t(val,n)`,
            [JSON.stringify(Array.isArray(a) ? a : [a])],
          );
        }
      }
      await q("INSERT INTO import_jobs(version,counts) VALUES($1,$2::jsonb)", [
        version,
        JSON.stringify({
          states: states.length,
          districts: districts.length,
          destinations: places.length,
        }),
      ]);
    });
    console.log(
      await query(
        `SELECT version(),postgis_version(),(SELECT count(*) FROM states WHERE type='state') states,(SELECT count(*) FROM states WHERE type='ut') uts,(SELECT count(*) FROM districts) districts,(SELECT count(boundary) FROM districts) districts_with_boundary,(SELECT count(*) FROM destinations WHERE active) places, (SELECT count(*) FROM destination_images) photos`,
      ),
    );
  } finally {
    await db.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
