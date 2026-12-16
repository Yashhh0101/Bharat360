import { Cards } from "./Shared";
import { Model, DestinationTools } from "./Explorer";
import { baseUrl, type Place } from "@/lib/catalog";
import { Schema, Crumbs } from "@/lib/seo";
import { search } from "@/lib/search";
export default async function PlacePage({ place: p }: { place: Place }) {
  const urls = p.url.split("/");
  const links = p.district
    ? [
        ["Destinations", "/explore"],
        [p.state, "/explore/" + urls[2]],
        [p.district, urls.slice(0, -1).join("/")],
      ]
    : [["Destinations", "/destinations"]];
  const near: [number, number] = [p.lat, p.lon];
  const [nearby, cafes] = await Promise.all([
    search({ near, limit: 5 }),
    search({ near, limit: 5, categories: ["cafés"] }),
  ]);
  const frame =
    "https://www.openstreetmap.org/export/embed.html?bbox=" +
    [p.lon - 0.018, p.lat - 0.01, p.lon + 0.018, p.lat + 0.01].join("%2C") +
    "&layer=mapnik&marker=" +
    near.join("%2C");
  return (
    <main className="wrap page">
      <Schema
        data={{
          "@type": "TouristAttraction",
          name: p.name,
          description: p.description || undefined,
          url: baseUrl + p.url,
          image: p.image
            ? { "@type": "ImageObject", url: baseUrl + p.image }
            : undefined,
          geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lon },
          address: {
            "@type": "PostalAddress",
            addressRegion: p.state,
            addressCountry: "IN",
          },
        }}
      />
      <Crumbs items={[...links, [p.name, p.url]]} />
      <div className={p.image ? "split" : ""}>
        <div>
          <small>{[p.district, p.state].filter(Boolean).join(" · ")}</small>
          <h1>{p.name}</h1>
          <p className="lead">{p.description || p.categories.join(" · ")}</p>
          <DestinationTools place={p} />
          {p.history && (
            <>
              <h3>History</h3>
              <p>{p.history}</p>
            </>
          )}
          <dl className="facts">
            {[
              ["Opening hours", p.hours],
              ["Best time", p.bestTime],
              ["Admission", p.fees],
              ["Transport", p.transport],
              ["Accessibility", p.accessibility],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value || "No verified information"}</dd>
              </div>
            ))}
          </dl>
          <p>
            <a
              className="textlink"
              href={p.source}
              rel="noreferrer"
              target="_blank"
            >
              Source
            </a>{" "}
            · Record checked {p.verified}
          </p>
        </div>
        {p.image && (
          <div>
            <img className="photo" src={p.image} alt={p.name} />
            <a className="mapCredit" href={"/sources#" + p.id}>
              Photo credits ↗
            </a>
          </div>
        )}
      </div>
      <section>
        <small>In three dimensions</small>
        <h2>Explore {p.name}</h2>
        <Model place={p} />
      </section>
      <section>
        <small>
          {p.lat.toFixed(4)}°, {p.lon.toFixed(4)}°
        </small>
        <h2>Find your way</h2>
        <iframe
          loading="lazy"
          src={frame}
          title={"Map of " + p.name}
          referrerPolicy="no-referrer"
        />
        <a
          href={
            "https://www.openstreetmap.org/?mlat=" +
            p.lat +
            "&mlon=" +
            p.lon +
            "#map=16/" +
            p.lat +
            "/" +
            p.lon
          }
          className="textlink"
        >
          Open larger map · © OpenStreetMap contributors
        </a>
      </section>
      {[
        ["Nearby places", nearby],
        ["Nearby cafés", cafes],
      ].map(([label, items]) => {
        const group = (items as Place[])
          .filter((v) => v.id !== p.id && v.km! <= 40)
          .slice(0, 4);
        return (
          <section key={String(label)}>
            <small>Straight-line distances</small>
            <h2>{label as string}</h2>
            {group.length ? (
              <Cards places={group} />
            ) : (
              <p>No verified entries within 40 km.</p>
            )}
          </section>
        );
      })}
    </main>
  );
}
