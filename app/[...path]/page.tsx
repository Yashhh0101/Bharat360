import { cache } from "react";
import { notFound } from "next/navigation";
import { readFileSync, existsSync } from "node:fs";
import { meta, Schema, Crumbs } from "@/lib/seo";
import { areas, placeById, search, stats } from "@/lib/search";
import { type Area, interests, slug } from "@/lib/catalog";
import { Cards } from "@/components/Shared";
import { Discovery, Explorer, InterestCards } from "@/components/Explorer";
import { Account, Contact } from "@/components/Account";
import Travel from "@/components/Travel";
import PlacePage from "@/components/PlacePage";
import tourism from "@/data/tourism.json";

const pages: Record<string, string[]> = {
  explore: [
    "Explore India",
    "Choose a state or union territory on an interactive India map. Browse districts and find places to visit.",
  ],
  destinations: [
    "Destinations",
    "Search the Bharat360 catalogue by place, district, state or interest.",
  ],
  experiences: [
    "Experiences",
    "Find Indian destinations for your interests, from palaces and forts to beaches and waterfalls.",
  ],
  gallery: [
    "Gallery",
    "See India through the lenses of photographers from Wikimedia Commons. Open a photograph to visit its destination.",
  ],
  about: [
    "About Bharat360",
    "Bharat360 is a travel atlas of India. Choose a region, discover its landmarks and build a trip around the places that catch your eye.",
  ],
  "travel-planner": [
    "Travel planner",
    "Create a day-by-day itinerary with Bharat Guide, reorder your stops and open a route map.",
  ],
  profile: ["Your profile", "Manage your saved places and itineraries."],
  sources: [
    "Data sources & asset attribution",
    "Where our places, administrative boundaries, photographs and models come from.",
  ],
  contact: [
    "Contact",
    "Report a correction or send a suggestion to the site operator. Include the destination name and a source link when reporting a change.",
  ],
  privacy: ["Privacy policy", "How Bharat360 stores and uses information."],
  terms: ["Terms of use", "Using Bharat360 for trip planning."],
  guides: [
    "Travel guides",
    "Practical guides to planning a day around an Indian landmark.",
  ],
};
type Route = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string>>;
};
const resolve = cache(async (url: string) => {
  const [root, a, b, c, ...more] = url
    .slice(1)
    .split("/")
    .map(decodeURIComponent);
  if (!Object.hasOwn(pages, root) || more.length) notFound();
  const [title, desc] = pages[root];
  if (!a)
    return { title, desc, root, index: !["profile", "contact"].includes(root) };
  if ((root === "explore" && c) || (root === "destinations" && !b)) {
    const p = await placeById(c || a);
    if (!p || p.url !== url) notFound();
    return {
      root,
      title: p.name + " in " + (p.district || p.state),
      desc:
        p.description ||
        p.name + " in " + p.state + ". Location, directions and nearby places.",
      place: p,
      index: !!p.description,
    };
  }
  if (root === "explore") {
    const state = (await areas()).find((s) => s.slug === a);
    if (!state) notFound();
    const district = b
      ? (await areas(state.id)).find((d) => d.slug === b)
      : undefined;
    if (b && !district) notFound();
    const r = district || state;
    return {
      root,
      state,
      district,
      title:
        (district ? district.name + ", " : "") + state.name + " travel guide",
      desc:
        "Explore " +
        r.name +
        " with " +
        r.count +
        " places in the Bharat360 catalogue. Find landmarks and plan your route.",
      index: !!r.count,
    };
  }
  if (root === "experiences" && !b) {
    const category = interests.find((x) => slug(x) === a);
    if (category)
      return {
        root,
        title: category + " in India",
        desc:
          "Browse " +
          category.toLowerCase() +
          " across India. Open a place for travel information and nearby stops.",
        category,
        index: (await search({ categories: [category], limit: 2 })).length > 1,
      };
  }
  if (root === "guides" && !b) {
    const guide = await placeById(a);
    if (guide?.description && guide.image)
      return {
        root,
        title: "A day around " + guide.name,
        desc: guide.description,
        guide,
        index: true,
      };
  }
  notFound();
});
export async function generateMetadata({ params }: Route) {
  const url = "/" + (await params).path.join("/"),
    r = await resolve(url);
  return meta(url, r.title, r.desc, r.place?.image || r.guide?.image, r.index);
}
async function themes() {
  const photos = await search({ photo: true, limit: 150 });
  return Object.fromEntries(
    interests.map((c, i) => [
      c,
      (
        photos.find((p) => p.categories.includes(c.toLowerCase())) ||
        photos[i % photos.length]
      )?.image,
    ]),
  );
}
function Sources() {
  const images: {
    title: string;
    source: string;
    licence: string;
    licenceUrl: string;
    attribution: string;
    destinationId: string;
  }[] = existsSync("IMAGE_MANIFEST.json")
    ? JSON.parse(readFileSync("IMAGE_MANIFEST.json", "utf8"))
    : [];
  const models: {
    id: string;
    name: string;
    source: string;
    licence: string;
    creator: string;
    kind: string;
  }[] = JSON.parse(readFileSync("MODEL_MANIFEST.json", "utf8"));
  return (
    <div className="prose">
      <h2>Geography</h2>
      <p>
        Ministry of Panchayati Raj,{" "}
        <a href="https://lgdirectory.gov.in/">Local Government Directory</a>.
        Map data from LGD, NIC Bharatmaps via{" "}
        <a href="https://bharatlas.com/releases/bharatlas-lgd_districts-2026.12/">
          bharatlas, December 2026
        </a>
        . Simplified for travel planning. Six Ladakh districts have no
        individual polygons in this release. Administrative and international
        outlines are for orientation only.{" "}
        <a href="https://lgdirectory.gov.in/copyRightPolicy.do">
          LGD copyright policy
        </a>
        .
      </p>
      <p>
        Terrain shading from{" "}
        <a href="https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/">
          Natural Earth
        </a>
        . Location maps and building outlines ©{" "}
        <a href="https://www.openstreetmap.org/copyright">
          OpenStreetMap contributors
        </a>
        , ODbL 1.0.
      </p>
      <p>
        The optional Agra dataset contains 131 OpenStreetMap records, kept
        separate from the national search index. ©{" "}
        <a href="https://www.openstreetmap.org/copyright">
          OpenStreetMap contributors
        </a>
        , ODbL 1.0.
      </p>
      <h2>Travel data</h2>
      <p>
        Overture Maps Foundation and contributors, Places 2026-11-18.0. India
        extract by{" "}
        <a href="https://yashveeeeeeer.github.io/india-geodata/">
          India Geodata
        </a>{" "}
        using DataMeet Maps and Local Government Directory boundaries. Filtered,
        deduplicated and assigned to districts.{" "}
        <a href="/licences/places.txt">Full contributor and licence notices</a>.
      </p>
      <p>
        Selected landmark records use Wikidata (CC0) and tourism sources linked
        on the individual pages. Categories and suggested itineraries are
        editorial. A listing does not guarantee opening hours, admission or
        accessibility.
      </p>
      <details>
        <summary>State and territory tourism portals</summary>
        <ul>
          {Object.entries(tourism).map(([id, url]) => (
            <li key={id}>
              <a href={url}>{url}</a>
            </li>
          ))}
        </ul>
      </details>
      <h2 id="assets">Cinematic assets</h2>
      <p>
        The layered Taj Mahal and sky are original AI-generated illustrations.
        Lighting, weather and the synthesised soundscape are artistic. They do
        not depict live conditions or night access. Manrope and Montserrat use
        the SIL Open Font License. Icons by Lucide.
      </p>
      <h2>Photography</h2>
      <p>
        Wikimedia Commons photos resized, re-encoded, cropped or graded for
        display under the same licences.
      </p>
      <ul>
        {images.map((m) => (
          <li
            style={{ scrollMarginTop: 100 }}
            key={m.destinationId}
            id={m.destinationId}
          >
            <a href={m.source}>{m.title}</a> · {m.attribution} ·{" "}
            <a href={m.licenceUrl}>{m.licence}</a>
          </li>
        ))}
      </ul>
      <h2>3D assets</h2>
      <ul>
        {models.map((m) => (
          <li key={m.id}>
            {m.name} · {m.kind} ·{" "}
            {m.source.startsWith("http") ? (
              <a href={m.source}>{m.creator}</a>
            ) : (
              m.creator
            )}{" "}
            · {m.licence}
          </li>
        ))}
      </ul>
    </div>
  );
}
export default async function Page({ params, searchParams }: Route) {
  const url = "/" + (await params).path.join("/"),
    r = await resolve(url);
  const { root, state, district, category, guide } = r,
    sp = await searchParams;
  if (r.place) return <PlacePage place={r.place} />;
  const top = (
    <>
      <small>Bharat360</small>
      <h1>{r.title}</h1>
      <p>{r.desc}</p>
    </>
  );
  const frame = (body: React.ReactNode) => (
    <main className="page wrap">{body}</main>
  );
  if (root === "profile") return frame(<Account />);
  if (root === "travel-planner")
    return frame(
      <Travel
        states={await areas()}
        anchor={sp.add ? await placeById(sp.add) : undefined}
      />,
    );
  if (root === "explore" && !district) {
    const links = state
      ? [
          ["Explore", "/explore"],
          [state.name, url],
        ]
      : [];
    return frame(
      <>
        {state && (
          <>
            <Crumbs items={links} />
            <Schema
              data={{
                "@type": "TouristDestination",
                name: state.name,
                description: r.desc,
              }}
            />
          </>
        )}
        <Explorer
          states={await areas()}
          state={state}
          districts={state ? await areas(state.id) : []}
        />
        {state && (
          <>
            <a
              href={tourism[state.id as keyof typeof tourism]}
              className="textlink"
              rel="noreferrer"
              target="_blank"
            >
              Visit {state.name} tourism ↗
            </a>
            <section>
              <h2>Places in {state.name}</h2>
              <Cards places={await search({ state: state.id, limit: 8 })} />
            </section>
          </>
        )}
      </>,
    );
  }
  if (root === "destinations" || district || category) {
    const s: Area | undefined =
      state ||
      (sp.state ? (await areas()).find((x) => x.id === sp.state) : undefined);
    const initial = await search({
      state: s?.id,
      district: district?.id,
      categories: category ? [category] : [],
    });
    return frame(
      <>
        {district && s ? (
          <>
            <Crumbs
              items={[
                ["Explore", "/explore"],
                [s.name, "/explore/" + s.slug],
                [district.name, url],
              ]}
            />
            <small>
              {s.name} · {district.count} places
            </small>
            <h1>{district.name}</h1>
            <Schema
              data={{
                "@type": "TouristDestination",
                name: district.name,
                description: r.desc,
              }}
            />
          </>
        ) : (
          <>
            {top}
            {s && (
              <p>
                {s.name} ·{" "}
                <a className="textlink" href="/destinations">
                  All India
                </a>
              </p>
            )}
          </>
        )}
        <Discovery
          state={s}
          district={district}
          initial={initial}
          category={category}
          images={await themes()}
        />
      </>,
    );
  }
  if (root === "experiences")
    return frame(
      <>
        {top}
        <InterestCards images={await themes()} />
      </>,
    );
  if (root === "gallery")
    return frame(
      <>
        {top}
        <a className="textlink" href="/sources#assets">
          Photographers & licences
        </a>
        <Cards places={await search({ photo: true, limit: 150 })} />
      </>,
    );
  if (root === "guides" && guide) {
    const near = await search({ near: [guide.lat, guide.lon], limit: 10 });
    return frame(
      <>
        <Crumbs
          items={[
            ["Guides", "/guides"],
            [guide.name, url],
          ]}
        />
        <div className="split">
          <div>
            {top}
            <h3>Start with {guide.name}</h3>
            <p>
              {guide.history}{" "}
              {guide.hours || "Check opening hours before choosing a time."}{" "}
              {guide.fees}
            </p>
            <a className="textlink" href={guide.url}>
              Location and visitor information
            </a>
            <h3>Leave time for a second stop</h3>
            <p>
              Choose one of the nearby places below. Distances are measured in a
              straight line. Open a route map in the planner to see the journey
              by road.
            </p>
            <a className="primary" href={"/travel-planner?add=" + guide.id}>
              Plan this day
            </a>
          </div>
          <img className="photo" src={guide.image!} alt={guide.name} />
        </div>
        <Cards
          places={near
            .filter((p) => p.id !== guide.id && p.km! < 40)
            .slice(0, 4)}
        />
      </>,
    );
  }
  if (root === "guides")
    return frame(
      <>
        {top}
        <Cards
          places={(await search({ photo: true, limit: 150 }))
            .filter((p) => p.description)
            .map((p) => ({ ...p, url: "/guides/" + p.id }))}
        />
      </>,
    );
  if (root === "sources")
    return frame(
      <>
        {top}
        <Sources />
      </>,
    );
  if (root === "about") {
    const n = await stats();
    return frame(
      <div className="split">
        <div>
          {top}
          <p>
            Explore {n.states} states and {n.uts} union territories. Our
            directory includes {n.districts} districts and{" "}
            {n.places.toLocaleString("en-IN")} places. Some districts have fewer
            listings than others.
          </p>
          <p>
            Move between the map, photographs and 3D views. Bharat Guide
            searches the same catalogue and the planner groups nearby stops.
            Where information is missing, we leave it unverified.
          </p>
          <div className="row">
            <a href="/explore" className="primary">
              Explore India
            </a>
            <a href="/sources" className="textlink">
              Our sources
            </a>
          </div>
        </div>
        <img
          className="photo"
          alt="Golden Temple"
          src="/images/golden-temple.webp"
        />
      </div>,
    );
  }
  return frame(
    <div className="prose">
      {top}
      {root === "contact" ? (
        <Contact />
      ) : root === "privacy" ? (
        <>
          <h2>Your data</h2>
          <p>
            Your guest name, lighting choice, timezone and latest draft stay in
            this browser. Accounts store a name, email, password hash, saved
            places and itineraries on this server. A session cookie lasts up to
            30 days. Signing out clears it and the current local draft. Contact
            submissions are stored for the site operator.
          </p>
          <p>
            Opening a map contacts OpenStreetMap. Directions open Google Maps
            with selected coordinates. If an optional language model is
            configured, the guide can send your question to that provider to
            identify categories. Avoid including private details.
          </p>
          <a href="/contact">Request data removal</a>
        </>
      ) : (
        <>
          <h2>Planning a visit</h2>
          <p>
            Schedules are suggestions. Verify current prices, eligibility,
            transport, access and opening times with the official operator.
            Lighting is illustrative. Maps are simplified and 3D interpretations
            may differ from the actual sites.
          </p>
          <p>
            Sources retain their respective rights. Check the{" "}
            <a href="/sources">asset licences</a> before reuse.
          </p>
        </>
      )}
    </div>,
  );
}
