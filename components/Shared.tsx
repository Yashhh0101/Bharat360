"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  X,
  UserRound,
  Menu,
  Globe2,
  Check,
  ChevronDown,
  Compass,
  ArrowUpRight,
} from "lucide-react";
import { usePathname } from "next/navigation";
import type { Place, Plan } from "@/lib/catalog";

export async function api(path: string, data?: unknown) {
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const out = await r.json();
  if (!r.ok) throw Error(out.error || "Please try again.");
  return out;
}
export function Dialog({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modalBody">
        <button
          autoFocus
          className="icon close"
          aria-label="Close"
          onClick={close}
        >
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export type Account = {
  name: string;
  email: string;
  favourites: string[];
  trips: { id: string; plan: Plan }[];
};
const Session = createContext<{
  name: string;
  setName: (s: string) => void;
  user?: Account;
  refresh: () => Promise<void>;
  hi: boolean;
  ready: boolean;
}>({
  name: "",
  setName: () => {},
  refresh: async () => {},
  hi: false,
  ready: false,
});
export const useSession = () => useContext(Session);
const nav = [
  ["/", "Home", "होम"],
  ["/about", "About Us", "हमारे बारे में"],
  ["/explore", "Destinations", "गंतव्य"],
  ["/experiences", "Experiences", "अनुभव"],
  ["/travel-planner", "Travel Planner", "यात्रा योजना"],
  ["/gallery", "Gallery", "गैलरी"],
];
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(),
    home = path === "/" || path === "/hi";
  const [lang, setLang] = useState(false),
    [menu, setMenu] = useState(false),
    [scroll, setScroll] = useState(false);
  const [guest, setGuest] = useState(""),
    [user, setUser] = useState<Account>(),
    [ready, setReady] = useState(false);
  const hi = path === "/hi";
  const refresh = useCallback(async () => {
    try {
      const { user } = await api("me");
      setUser(user || undefined);
    } catch {
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    setGuest(localStorage.getItem("guest") || "");
    refresh();
  }, [refresh]);
  useEffect(() => {
    function onScroll() {
      setScroll(scrollY > window.innerHeight * 0.82);
    }
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLang(false);
        setMenu(false);
      }
    }
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, []);
  const name = user?.name || guest;
  return (
    <Session.Provider
      value={{
        ready,
        name,
        user,
        hi,
        refresh,
        setName: (s) => {
          localStorage.setItem("guest", s);
          setGuest(s);
        },
      }}
    >
      <header className={home && !scroll ? "onHero" : "solid"}>
        <a className="brand" href={hi ? "/hi" : "/"}>
          BHARAT<span>360</span>
          <b>°</b>
        </a>
        <nav aria-label="Main" className={menu ? "open" : ""}>
          {nav.map(([url, en, hindi]) => (
            <a
              key={url}
              href={url === "/" && hi ? "/hi" : url}
              aria-current={
                (url === "/" ? home : path.startsWith(url)) ? "page" : undefined
              }
            >
              {hi ? hindi : en}
            </a>
          ))}
        </nav>
        <div className="tools">
          <div className="relative">
            <button
              className="language"
              aria-expanded={lang}
              aria-label={hi ? "HI · Language" : "EN · Language"}
              onClick={() => {
                setLang(!lang);
                setMenu(false);
              }}
            >
              <Globe2 size={17} />
              {hi ? "HI" : "EN"}
              <ChevronDown size={13} />
            </button>
            {lang && (
              <div className="dropdown">
                <small>Homepage</small>
                <a href="/">{!hi && <Check size={14} />}English</a>
                <a href="/hi">{hi && <Check size={14} />}हिन्दी</a>
              </div>
            )}
          </div>
          <a className="icon profile" aria-label="Your profile" href="/profile">
            {user ? user.name[0].toUpperCase() : <UserRound size={19} />}
          </a>
          <button
            className="icon toggle"
            aria-expanded={menu}
            aria-label="Menu"
            onClick={() => {
              setMenu(!menu);
              setLang(false);
            }}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {children}
      <footer>
        <div className="footBody">
          <div>
            <a className="brand" href="/">
              BHARAT<span>360</span>
              <b>°</b>
            </a>
            <p>Explore India Beyond Reality.</p>
          </div>
          <div>
            <a href="/explore">Explore India</a>
            <a href="/destinations">Destinations</a>
            <a href="/experiences">Experiences</a>
            <a href="/travel-planner">Travel planner</a>
            <a href="/guides">Travel guides</a>
          </div>
          <div>
            <a href="/about">About</a>
            <a href="/contact">Contact</a>
            <a href="/privacy">Privacy policy</a>
            <a href="/terms">Terms</a>
          </div>
          <div>
            <a href="/sources">Data sources</a>
            <a href="/sources#assets">Asset attribution</a>
            <a href="/gallery">Gallery</a>
            <a href="/profile">Saved places</a>
          </div>
        </div>
        <div className="credit">
          © {new Date().getFullYear()} Bharat360. All rights reserved.
          <br />
          <strong>Made by Yash</strong>
        </div>
      </footer>
    </Session.Provider>
  );
}
export function Cards({ places }: { places: Place[] }) {
  return (
    <div className="cards">
      {places.map((p) => (
        <a
          className={"card " + (!p.image ? "noImage" : "")}
          key={p.id}
          href={p.url}
        >
          {p.image ? (
            <img
              loading="lazy"
              alt={p.name}
              src={p.image.replace(".webp", "-card.webp")}
              title={
                p.id === "taj-mahal"
                  ? "© Yann Forget / Wikimedia Commons, edited by Jim Carter"
                  : p.name
              }
            />
          ) : (
            <Compass className="compass" size={70} strokeWidth={0.7} />
          )}
          <div>
            <small>{p.categories.slice(0, 2).join(" · ")}</small>
            <h3>
              {p.name} <ArrowUpRight size={17} />
            </h3>
            <p>{p.reason || p.district || p.state}</p>
          </div>
        </a>
      ))}
    </div>
  );
}
