import { NextRequest, NextResponse } from "next/server";
import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { z } from "zod";
import { query } from "@/lib/db";
import { areas, search, stats } from "@/lib/search";
import { type Plan, interests } from "@/lib/catalog";
import { sequence } from "@/lib/planning";
export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => json({ error }, status);
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const password = (s: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(
      s,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 180 * 1024 * 1024 },
      (e, v) => (e ? reject(e) : resolve(v)),
    ),
  );
const sessionCookie = "bharat-session";
async function account(r: NextRequest) {
  const token = r.cookies.get(sessionCookie)?.value;
  if (token)
    return (
      await query<{ name: string; id: string; email: string }>(
        "SELECT u.id,u.email,u.name FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.hash=$1 AND s.expires>now()",
        [hash(token)],
      )
    )[0];
}
const id = z.string().min(1).max(230);
const input = z.object({
  q: z.string().trim().max(160).optional(),
  state: id.optional(),
  district: id.optional(),
  categories: z.array(z.string().max(60)).max(35).optional(),
  accessible: z.boolean().optional(),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
  budget: z.coerce.number().min(0).max(1e8).default(0),
  hours: z.coerce.number().min(1).max(24).default(9),
  days: z.coerce.number().int().min(1).max(14).default(1),
  date: z.union([z.literal(""), z.iso.date()]).optional(),
  traveller: z.string().max(32).default("Solo"),
  anchor: id.optional(),
  near: z
    .tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)])
    .optional(),
});
type Ctx = { params: Promise<{ action: string }> };
const hits = new Map<string, { n: number; until: number }>();
function limited(req: NextRequest, method: string) {
  const now = Date.now(),
    key =
      method +
      ":" +
      (process.env.TRUST_PROXY === "1"
        ? req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
        : "local");
  if (hits.size > 10000)
    for (const [k, v] of hits) if (v.until <= now) hits.delete(k);
  let bucket = hits.get(key);
  if (!bucket || bucket.until <= now) {
    bucket = { n: 0, until: now + 60000 };
    hits.set(key, bucket);
  }
  return (
    ++bucket.n >
    (["login", "register", "contact"].includes(method)
      ? 10
      : method === "guide"
        ? 25
        : 240)
  );
}
export async function GET(req: NextRequest, { params }: Ctx) {
  const { action } = await params;
  if (limited(req, action)) return fail("Please wait a minute.", 429);
  const p = req.nextUrl.searchParams;
  if (action === "stats") return json(await stats());
  if (action === "states") return json(await areas());
  if (action === "districts" && p.get("state"))
    return json(await areas(p.get("state")!));
  if (action === "places") {
    const parsed = input.safeParse(Object.fromEntries(p));
    if (!parsed.success) return fail("Check the filters.");
    return json(await search(parsed.data));
  }
  if (action === "me") {
    const u = await account(req);
    if (!u) return json({ user: null });
    const f = await query<{ destination_id: string }>(
      "SELECT destination_id FROM favourites WHERE user_id=$1",
      [u.id],
    );
    return json({
      user: {
        ...u,
        favourites: f.map((v) => v.destination_id),
        trips: await query(
          "SELECT id,plan FROM itineraries WHERE user_id=$1 ORDER BY updated DESC",
          [u.id],
        ),
      },
    });
  }
  return fail("Unknown endpoint", 404);
}
export async function POST(req: NextRequest, { params }: Ctx) {
  const { action } = await params;
  if (limited(req, action)) return fail("Please wait a minute.", 429);
  const origin = req.headers.get("origin");
  if (origin === "null") return fail("Origin rejected", 403);
  if (
    origin &&
    origin !== process.env.SITE_URL &&
    new URL(origin).host !== req.headers.get("host")
  )
    return fail("Origin rejected", 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return fail("JSON required");
  if (Number(req.headers.get("content-length")) > 65536)
    return fail("Request too large", 413);
  try {
    const b = await req.json();
    if (action === "register" || action === "login") {
      const {
        email,
        password: pw,
        name,
      } = z
        .object({
          email: z.email().max(250).toLowerCase(),
          password: z.string().min(10).max(160),
          name: z.string().trim().min(1).max(40).optional(),
        })
        .parse(b);
      let userId: string;
      if (action === "register") {
        if (!name) return fail("Enter your name.");
        const salt = randomBytes(24).toString("hex");
        userId = randomUUID();
        const created = await query(
          "INSERT INTO users VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING RETURNING id",
          [
            userId,
            email,
            name,
            salt + ":" + (await password(pw, salt)).toString("hex"),
          ],
        );
        if (!created.length)
          return fail("Unable to create this account. Try signing in.");
      } else {
        const row = (
          await query<{ id: string; password_hash: string }>(
            "SELECT id,password_hash FROM users WHERE email=$1",
            [email],
          )
        )[0];
        const [salt, digest] = (row?.password_hash || "unknown:").split(":");
        const derived = await password(pw, salt);
        if (!row || !timingSafeEqual(derived, Buffer.from(digest, "hex")))
          return fail("Check your email and password.", 401);
        userId = row.id;
      }
      const token = randomBytes(32).toString("hex");
      await query("DELETE FROM sessions WHERE expires<=now()");
      await query(
        "INSERT INTO sessions VALUES($1,$2,now()+interval '30 days')",
        [hash(token), userId],
      );
      const res = json({ ok: true });
      res.cookies.set(sessionCookie, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: (process.env.SITE_URL || req.url).startsWith("https:"),
        path: "/",
        maxAge: 2592000,
      });
      return res;
    }
    if (action === "logout") {
      await query("DELETE FROM sessions WHERE hash=$1", [
        hash(req.cookies.get(sessionCookie)?.value || ""),
      ]);
      const res = json({ ok: true });
      res.cookies.delete(sessionCookie);
      return res;
    }
    if (action === "contact") {
      const data = z
        .object({
          email: z.email().max(250),
          message: z.string().trim().min(5).max(2000),
        })
        .parse(b);
      await query("INSERT INTO contact_messages(email,message) VALUES($1,$2)", [
        data.email,
        data.message,
      ]);
      return json({ ok: true });
    }
    if (action === "lookup")
      return json(
        await search({ ids: z.array(id).max(100).parse(b.ids), limit: 100 }),
      );
    if (action === "search") return json(await search(input.parse(b)));
    if (action === "guide") {
      const { q = "", ...f } = input.parse(b);
      const text = q.toLowerCase();
      let cats = interests.filter((c) =>
        text.includes(c.toLowerCase().split(" ")[0].replace(/s$/, "")),
      );
      let state =
        (await areas()).find((a) => text.includes(a.name.toLowerCase()))?.id ||
        f.state;
      let district = f.district;
      if (!district) {
        const matches = await query<{ id: string; state_id: string }>(
          "SELECT id,state_id FROM districts WHERE strpos($1,lower(name))>0 AND ($2::text IS NULL OR state_id=$2) ORDER BY length(name) DESC LIMIT 1",
          [text, state || null],
        );
        if (matches.length) {
          district = matches[0].id;
          state = matches[0].state_id;
        }
      }
      const words = text
        .replace(/[^a-z0-9 ]/g, " ")
        .split(" ")
        .filter((w) => w.length > 3);
      let result = await search({ q, limit: 4 });
      if (!result.length && !cats.length && process.env.GUIDE_KEY) {
        try {
          const r = await fetch(
            (process.env.GUIDE_BASE || "https://api.openai.com/v1") +
              "/chat/completions",
            {
              method: "POST",
              headers: {
                Authorization: "Bearer " + process.env.GUIDE_KEY,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model: process.env.GUIDE_MODEL || "gpt-4.1-mini",
                messages: [
                  {
                    role: "system",
                    content:
                      "Select relevant travel categories from " +
                      interests.join(", ") +
                      ". Return a JSON array of exact category labels only.",
                  },
                  { role: "user", content: q },
                ],
              }),
              signal: AbortSignal.timeout(6000),
            },
          );
          const chosen = z
            .array(z.string())
            .parse(JSON.parse((await r.json()).choices[0].message.content));
          cats = interests.filter((c) => chosen.includes(c));
        } catch {}
      }
      if (!result.length && !state && !cats.length)
        for (const w of words.slice(-4).reverse()) {
          if (
            [
              "show",
              "near",
              "find",
              "trip",
              "with",
              "please",
              "places",
              "visit",
            ].includes(w)
          )
            continue;
          result = await search({ q: w, limit: 4 });
          if (result.length) break;
        }
      if (!result.length && (state || cats.length))
        result = await search({ state, district, categories: cats, limit: 4 });
      return json({
        places: result,
        message: result.length
          ? "I found " +
            result.length +
            " matches" +
            (cats.length ? " for " + cats.join(", ").toLowerCase() : "") +
            ". " +
            (result[0].description ||
              "Open a place for its location and nearby stops.")
          : "I couldn’t match that request. Try a district, a landmark or an interest such as “forts in Rajasthan”.",
      });
    }
    if (action === "plan") {
      const f = input.parse(b);
      const anchor = f.anchor
        ? (await search({ ids: [f.anchor] }))[0]
        : undefined;
      if (anchor) {
        f.state = anchor.stateId;
        f.near = [anchor.lat, anchor.lon];
      }
      const slots = Math.min(3, Math.ceil(f.hours / 3));
      const results = (
        await search({ ...f, limit: Math.max(36, f.days * slots + 1) })
      ).filter((p) => p.id !== anchor?.id);

      const anchorUnavailable =
        anchor &&
        (f.accessible ||
          !!(
            anchor.id === "taj-mahal" &&
            f.date &&
            new Date(f.date).getUTCDay() === 5
          ));
      if (anchorUnavailable)
        return fail(
          "The starting stop is closed on this day or lacks the requested access data. Try another date or change the filter.",
        );
      const list = anchor ? [anchor, ...results] : results;
      if (!list.length)
        return fail(
          "No matching places. Broaden your filters or choose another district.",
        );
      f.near = [list[0].lat, list[0].lon];
      if (!anchor && list.length > 1) {
        const local = await search({
          ...f,
          limit: Math.max(18, f.days * slots),
        });
        for (const place of local)
          if (!list.some((x) => x.id === place.id)) list.push(place);
      }
      const days = sequence(list, f.days, slots);
      return json({
        days,
        title:
          (days[0][0].district || days[0][0].state) +
          " · " +
          f.days +
          (f.days === 1 ? " day" : " days"),
        budget: f.budget,
        traveller: f.traveller,
        start: f.date || "",
        notes: "",
      });
    }
    const u = await account(req);
    if (!u) return fail("Sign in to continue.", 401);
    if (action === "favourite") {
      const { place, save } = z
        .object({ place: id, save: z.boolean() })
        .parse(b);
      await query(
        save
          ? "INSERT INTO favourites SELECT $1,id FROM destinations WHERE id=$2 AND active ON CONFLICT DO NOTHING"
          : "DELETE FROM favourites WHERE user_id=$1 AND destination_id=$2",
        [u.id, place],
      );
      return json({ ok: true });
    }
    if (action === "delete-trip") {
      await query("DELETE FROM itineraries WHERE user_id=$1 AND id=$2", [
        u.id,
        z.uuid().parse(b.id),
      ]);
      return json({ ok: true });
    }
    if (action === "save") {
      const data = z
        .object({
          id: z.uuid().optional(),
          title: z.string().trim().min(1).max(100),
          days: z.array(z.array(id).max(3)).min(1).max(14),
          start: z.union([z.literal(""), z.iso.date()]),
          traveller: z.string().max(32),
          notes: z.string().max(3000),
          budget: z.number().min(0).max(1e8),
        })
        .parse(b);
      const items = await search({ ids: data.days.flat(), limit: 42 });
      if (data.days.flat().some((x) => !items.some((v) => v.id === x)))
        return fail("One of your stops is unavailable.");
      const plan: Plan = {
        ...data,
        days: data.days.map((d) =>
          d.map((x) => items.find((v) => v.id === x)!),
        ),
      };
      const result = await query<{ id: string }>(
        "INSERT INTO itineraries(id,user_id,plan) VALUES($1,$2,$3::jsonb) ON CONFLICT(id) DO UPDATE SET plan=excluded.plan,updated=now() WHERE itineraries.user_id=$2 RETURNING id",
        [data.id || randomUUID(), u.id, JSON.stringify(plan)],
      );
      return result.length ? json(result[0]) : fail("Unable to save.", 403);
    }
    return fail("Unknown endpoint", 404);
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return fail("Please check your entries.");
    console.error(e instanceof Error ? e.message : "Request failed");
    return fail("Unable to process your request.", 500);
  }
}
