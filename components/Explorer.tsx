"use client";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Check,
  Heart,
  MapPinned,
  Plus,
  Search,
} from "lucide-react";
import { api, Cards, Dialog, useSession } from "./Shared";
import {
  type Area,
  type Place,
  slug,
  interests,
  directions,
} from "@/lib/catalog";

const IndiaMap = dynamic(() => import("./IndiaMap"), {
  ssr: false,
  loading: () => <div className="placeholder">Opening map…</div>,
});
const Viewer = dynamic(() => import("./ModelViewer"), {
  ssr: false,
  loading: () => <div className="placeholder">Loading viewer…</div>,
});

function NameDialog() {
  const { ready, name, setName } = useSession(),
    [skip, close] = useState(false);
  const finish = () => {
    sessionStorage.setItem("skipped", "1");
    close(true);
  };
  useEffect(() => {
    if (sessionStorage.getItem("skipped")) close(true);
  }, []);
  if (skip || !ready || name) return null;
  return (
    <Dialog title="Welcome to India" close={finish}>
      <small>Welcome to Bharat360</small>
      <h2>What should we call you?</h2>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const s = String(new FormData(e.currentTarget).get("name")).trim();
          if (s) {
            setName(s);
            finish();
          }
        }}
      >
        <label>
          Your name
          <input
            name="name"
            placeholder="First name"
            required
            maxLength={32}
            autoComplete="given-name"
          />
        </label>
        <button className="primary">
          Explore India <ArrowRight size={16} />
        </button>
        <button type="button" onClick={finish}>
          Continue as a guest
        </button>
      </form>
    </Dialog>
  );
}

export function Explorer({
  states,
  state,
  districts,
}: {
  states: Area[];
  state?: Area;
  districts: Area[];
}) {
  const { name } = useSession(),
    [filter, set] = useState(""),
    [selected, select] = useState<Area | undefined>(state);
  const list = (state ? districts : states).filter((s) =>
    s.name.toLowerCase().includes(filter.toLowerCase()),
  );
  return (
    <>
      {!state && <NameDialog />}
      <small>
        {state
          ? state.type === "ut"
            ? "Union territory"
            : "State"
          : "Namaste, " + (name || "Traveller") + "!"}
      </small>
      <h1>{state?.name || "Where would you like to explore?"}</h1>
      <div className="split explorer">
        <div className="mapContainer">
          <IndiaMap
            selected={selected?.id || null}
            onSelect={(id) => {
              const a = states.find((s) => s.id === id);
              if (a) {
                select(a);
                if (a.id !== state?.id) location.assign("/explore/" + a.slug);
              }
            }}
          />
          <p className="mapCredit">
            Boundaries from LGD and NIC Bharatmaps via bharatlas.{" "}
            <a href="/sources">Map notes</a>
          </p>
        </div>
        <div className="panel stack">
          <div className="row between">
            <h3>{state ? "Choose a district" : "States & territories"}</h3>
            <small>{list.length}</small>
          </div>
          <label>
            Search {state ? "districts" : "India"}
            <input
              type="search"
              placeholder={state ? "District name" : "State or territory"}
              value={filter}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          {state && (
            <a className="textlink" href={"/destinations?state=" + state.id}>
              All {state.count} places in {state.name}
            </a>
          )}
          <div className="stateList">
            {list.map((a) => (
              <a
                href={"/explore/" + (state ? state.slug + "/" : "") + a.slug}
                key={a.id}
              >
                <span>{a.name}</span>
                <span>
                  {a.count} places <ArrowRight size={14} />
                </span>
              </a>
            ))}
            {!list.length && <p>No match. Try a shorter name.</p>}
          </div>
        </div>
      </div>
    </>
  );
}

type Images = Record<string, string | null>;
export function InterestCards({
  images,
  selected = [],
  toggle,
  compact = false,
}: {
  images: Images;
  selected?: string[];
  toggle?: (s: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={"interests " + (compact ? "compact" : "")}>
      {interests.map((c) => {
        const body = (
          <>
            {images[c] && (
              <img
                className="featureImg"
                alt=""
                loading="lazy"
                src={images[c]!.replace(".webp", "-card.webp")}
              />
            )}
            <span>{c}</span>
            {selected.includes(c) && <Check size={18} />}
          </>
        );
        return toggle ? (
          <button
            key={c}
            aria-pressed={selected.includes(c)}
            onClick={() => toggle(c)}
          >
            {body}
          </button>
        ) : (
          <a key={c} href={"/experiences/" + slug(c)}>
            {body}
          </a>
        );
      })}
    </div>
  );
}
export function Discovery({
  state,
  district,
  images,
  initial,
  category,
}: {
  state?: Area;
  district?: Area;
  images: Images;
  initial: Place[];
  category?: string;
}) {
  const [cats, setCats] = useState<string[]>(category ? [category] : []),
    [q, setQ] = useState(""),
    [places, show] = useState(initial),
    [busy, setBusy] = useState(false),
    [more, setMore] = useState(initial.length === 24),
    [error, warn] = useState("");
  const target = useRef<HTMLDivElement>(null);
  async function find(append = false, clear = false) {
    setBusy(true);
    warn("");
    if (clear) {
      setCats([]);
      setQ("");
    }
    try {
      const data: Place[] = await api("search", {
        state: state?.id,
        district: district?.id,
        categories: clear ? [] : cats,
        q: clear ? "" : q.trim(),
        offset: append ? places.length : 0,
      });
      setMore(data.length === 24);
      show(append ? [...places, ...data] : data);
      if (!append) target.current?.scrollIntoView({ block: "start" });
    } catch (e) {
      warn((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <details open={!!district}>
        <summary>
          {district ? "What interests you?" : "Filter by experience"}{" "}
          {cats.length > 0 ? " · " + cats.length + " selected" : ""}
        </summary>
        <p>
          Choose any that appeal to you. Mood and traveller types are editorial
          suggestions. Photos illustrate the themes.
        </p>
        <InterestCards
          images={images}
          selected={cats}
          compact
          toggle={(s) =>
            setCats(
              cats.includes(s) ? cats.filter((c) => c !== s) : [...cats, s],
            )
          }
        />
      </details>
      <div ref={target} style={{ scrollMarginTop: 100 }}>
        <form
          className="row searchBar"
          onSubmit={(e) => {
            e.preventDefault();
            find();
          }}
        >
          <input
            type="search"
            aria-label="Search destinations"
            value={q}
            maxLength={140}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search destinations, districts or states"
          />
          <button disabled={busy} className="primary">
            <Search size={16} /> {district ? "Show matches" : "Search"}
          </button>
          <button
            type="button"
            onClick={() => find(false, true)}
            disabled={busy}
          >
            Clear
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        {!!places.length ? (
          <Cards places={places} />
        ) : (
          <div className="panel">
            <h3>No matching places in this collection</h3>
            <p>Try fewer filters or browse the wider region.</p>
            <a
              className="textlink"
              href={"/destinations" + (state ? "?state=" + state.id : "")}
            >
              Browse {state?.name || "all destinations"}
            </a>
          </div>
        )}
        {more && (
          <button
            className="outline"
            disabled={busy}
            onClick={() => find(true)}
          >
            Load more
          </button>
        )}
      </div>
    </>
  );
}

export function DestinationTools({ place }: { place: Place }) {
  const { user, refresh, ready } = useSession(),
    [error, warn] = useState(""),
    [busy, set] = useState(false);
  const saved = user?.favourites.includes(place.id);
  async function save() {
    if (!user) {
      location.href = "/profile?return=" + encodeURIComponent(place.url);
      return;
    }
    set(true);
    try {
      await api("favourite", { place: place.id, save: !saved });
      await refresh();
    } catch (e) {
      warn((e as Error).message);
    } finally {
      set(false);
    }
  }
  return (
    <>
      <div className="row">
        <button className="outline" disabled={!ready || busy} onClick={save}>
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
          {saved ? "Saved" : "Save"}
        </button>
        <a href={"/travel-planner?add=" + place.id} className="primary">
          <Plus size={16} />
          Add to itinerary
        </a>
        <a
          href={directions([place])}
          target="_blank"
          rel="noreferrer"
          className="outline"
        >
          <MapPinned size={16} />
          Directions
        </a>
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

export function Model({ place: p }: { place: Place }) {
  return (
    <Viewer
      id={p.id}
      name={p.name}
      categories={p.categories}
      lat={p.lat}
      lon={p.lon}
    />
  );
}
