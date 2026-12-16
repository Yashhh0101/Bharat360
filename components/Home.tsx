import { featured, stats, search } from "@/lib/search";
import Scene from "./Scene";
import { Schema } from "@/lib/seo";
import { Cards } from "./Shared";
import { baseUrl } from "@/lib/catalog";
export default async function Home() {
  const [slides, n, pics] = await Promise.all([
    featured(),
    stats(),
    search({ photo: true, limit: 10 }),
  ]);
  return (
    <main>
      <Schema
        data={{
          "@type": "WebSite",
          name: "Bharat360",
          url: baseUrl,
          publisher: {
            "@type": "Organization",
            name: "Bharat360",
            url: baseUrl,
          },
        }}
      />
      <Scene slides={slides} stats={n} film={pics} />
      <section className="wrap section">
        <small>Featured destinations</small>
        <h2>Explore India Beyond Reality.</h2>
        <Cards places={slides} />
      </section>
    </main>
  );
}
