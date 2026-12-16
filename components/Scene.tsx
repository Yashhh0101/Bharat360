"use client";
import { useEffect, useRef, useState } from "react";
import {
  Clock3,
  Moon,
  Sun,
  Sunset,
  AudioLines,
  VolumeX,
  Play,
  Pause,
  ChevronUp,
  ChevronDown,
  ArrowRight,
  MapPin,
  ArrowUpRight,
} from "lucide-react";
import { type Place, type Stats } from "@/lib/catalog";
import { Dialog, useSession } from "./Shared";
import { modes, watchTime, type Choice, type Mode } from "@/lib/time";

function Film({ places, close }: { places: Place[]; close: () => void }) {
  const [current, set] = useState(0),
    [playing, play] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => set((i) => (i + 1) % places.length), 5500);
    return () => clearTimeout(t);
  }, [current, playing, places.length]);
  return (
    <Dialog title="India in motion" close={close} wide>
      <div className={"film " + (playing ? "" : "paused")}>
        {places.map((item, i) => (
          <img
            key={item.id}
            src={item.image!}
            srcSet={
              item.image!.replace(".webp", "-mobile.avif") +
              " 800w, " +
              item.image +
              " 1440w"
            }
            sizes="(max-width: 640px) 100vw, 1000px"
            alt={item.name}
            title={
              item.id === "taj-mahal"
                ? "© Yann Forget / Wikimedia Commons, edited by Jim Carter"
                : item.name
            }
            className={i === current ? "shown" : ""}
          />
        ))}
        <div className="filmText">
          <a href={"/sources#" + places[current].id}>Photo credit ↗</a>
          <br />
          <small>{places[current].state}</small>
          <h2>{places[current].name}</h2>
          <div className="row">
            <button
              aria-label={playing ? "Pause" : "Play"}
              className="icon"
              onClick={() => play(!playing)}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <input
              aria-label="Movie chapter"
              type="range"
              min="0"
              max={places.length - 1}
              value={current}
              onChange={(e) => set(+e.target.value)}
            />{" "}
            {current + 1} / {places.length}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
function Ambience() {
  const context = useRef<AudioContext | null>(null),
    [sound, set] = useState(false);
  function toggle() {
    if (context.current) {
      void context.current.close();
      context.current = null;
      set(false);
      return;
    }
    const a = (context.current = new AudioContext());
    const volume = a.createGain();
    volume.gain.setValueAtTime(0, a.currentTime);
    volume.gain.linearRampToValueAtTime(0.034, a.currentTime + 2);
    volume.connect(a.destination);
    for (const [i, f] of [110, 164.81, 220, 329.63, 440.3].entries()) {
      const wave = a.createOscillator(),
        gain = a.createGain(),
        mod = a.createOscillator(),
        scale = a.createGain();
      gain.gain.value = 0.45;
      scale.gain.value = 0.4;
      mod.frequency.value = 0.04 + i * 0.017;
      mod.connect(scale).connect(gain.gain);
      wave.frequency.value = f;
      wave.connect(gain).connect(volume);
      wave.start();
      mod.start();
    }
    set(true);
  }
  useEffect(
    () => () => {
      void context.current?.close();
    },
    [],
  );
  return (
    <button
      className="sound"
      aria-pressed={sound}
      aria-label={
        sound ? "Sound on, mute ambience" : "Sound off, play ambience"
      }
      onClick={toggle}
    >
      {sound ? <AudioLines /> : <VolumeX />}
      <span>Sound {sound ? "on" : "off"}</span>
    </button>
  );
}
const icons = [Clock3, Sun, Sunset, Moon];
function Environment({ photo, mode }: { photo?: string | null; mode: Mode }) {
  const [error, set] = useState(false);
  const foreground = useRef<HTMLImageElement>(null);
  const [economy, reduce] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    if (navigator.hardwareConcurrency <= 4) {
      reduce(true);
      return;
    }
    let raf = 0,
      frames = 0,
      start = 0;
    function measure(t: number) {
      if (document.hidden) return;
      if (!start) start = t;
      frames++;
      if (t - start > 1800) {
        if (frames < 42) reduce(true);
        return;
      }
      raf = requestAnimationFrame(measure);
    }
    const timer = setTimeout(() => {
      raf = requestAnimationFrame(measure);
    }, 1200);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);
  useEffect(() => {
    const img = foreground.current;
    if (img?.complete && !img.naturalWidth) set(true);
  }, [photo]);
  return (
    <div
      className={"environment " + mode + (economy ? " economy" : "")}
      aria-hidden
    >
      <div className="sky" />
      <div className="stars" />
      <div className="moon" />
      <div className="cloudBox">
        <div className="cloud far">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="cloud mid">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="cloud near">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="light" />
      {photo || error ? (
        <img
          className="land alternate"
          onError={(e) => {
            if (photo && !e.currentTarget.src.endsWith("-card.webp"))
              e.currentTarget.src =
                photo?.replace(".webp", "-card.webp") ||
                "/images/taj-mahal.webp";
          }}
          src={photo || "/images/taj-mahal.webp"}
          alt=""
        />
      ) : (
        <picture>
          <source media="(max-width:600px)" srcSet="/scenes/taj-small.webp" />
          <img
            ref={foreground}
            width={1672}
            height={941}
            decoding="async"
            className="land"
            fetchPriority="high"
            alt=""
            src="/scenes/taj.webp"
            onError={() => set(true)}
          />
        </picture>
      )}
      <div className="vignette" />
    </div>
  );
}
export default function Scene({
  slides,
  stats,
  film,
}: {
  slides: Place[];
  stats: Stats;
  film: Place[];
}) {
  const { name, hi, ready } = useSession();
  const [mode, setMode] = useState<Mode>("evening"),
    [choice, choose] = useState<Choice>("auto"),
    [india, zone] = useState(false),
    [sim, time] = useState("");
  const [index, select] = useState(0),
    [movie, open] = useState(false),
    [hidden, hide] = useState(false),
    [leaving, leave] = useState(false);
  const [simulate, allow] = useState(false);
  useEffect(
    () =>
      allow(
        process.env.NODE_ENV === "development" &&
          location.search.includes("simulate=1"),
      ),
    [],
  );
  const start = useRef([0, 0]);
  const size = slides.length,
    p = slides[index];
  function change(i: number) {
    select((i + size) % size);
  }
  function preview(c: Choice) {
    localStorage.setItem("preview", c);
    choose(c);
    if (c === "auto") time("");
  }
  useEffect(() => {
    const c = localStorage.getItem("preview") as Choice;
    if (modes.includes(c)) choose(c);
    zone(localStorage.getItem("timeZone") === "India");
  }, []);
  useEffect(() => watchTime(setMode, choice, india, sim), [choice, india, sim]);
  useEffect(() => {
    const visible = () => hide(document.hidden);
    function key(e: KeyboardEvent) {
      if (
        movie ||
        scrollY > innerHeight * 0.6 ||
        e.target instanceof HTMLInputElement ||
        e.altKey
      )
        return;
      if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) {
        e.preventDefault();
        select(
          (i) =>
            (i +
              size +
              (["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1)) %
            size,
        );
      }
    }
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("keydown", key);
    };
  }, [movie, size]);
  const figures = [
    [stats.states, hi ? "राज्य" : "States"],
    [stats.uts, hi ? "केंद्र शासित प्रदेश" : "Union territories"],
    [stats.districts, hi ? "ज़िले" : "Districts"],
    [stats.places, hi ? "गंतव्य" : "Destinations"],
  ];
  const cities = ["Agra", "Jaipur", "Amritsar", "Mumbai"];
  return (
    <section
      lang={hi ? "hi" : "en"}
      aria-label="Featured India"
      className={`hero ${hidden ? "paused" : ""} ${leaving ? "leaving" : ""}`}
      data-mode={mode}
      onTouchStart={(e) => {
        start.current = [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchEnd={(e) => {
        if (movie) return;
        const dx = e.changedTouches[0].clientX - start.current[0],
          dy = e.changedTouches[0].clientY - start.current[1];
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
          change(index + (dx < 0 ? 1 : -1));
      }}
    >
      <Environment mode={mode} photo={index ? p.image : null} />
      <div className="frame">
        <div className="story">
          <div
            className="greeting"
            style={{ visibility: ready ? "visible" : "hidden" }}
          >
            {hi
              ? mode === "morning"
                ? "सुप्रभात"
                : "शुभ संध्या"
              : mode === "morning"
                ? "Good Morning"
                : "Good Evening"}
            , {name || (hi ? "यात्री" : "Traveller")}.
          </div>
          <h1>
            <span>{hi ? "अनंत" : "ENDLESS"}</span>
            <span>{hi ? "खोज" : "DISCOVERY"}</span>
          </h1>
          <button className="watch" onClick={() => open(true)}>
            <span>
              <Play strokeWidth={1.5} size={21} />
            </span>
            {hi ? "फ़िल्म देखें" : "Watch Movie"}
          </button>
          <a
            className="primary explore"
            href="/explore"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              leave(true);
              setTimeout(
                () => location.assign("/explore"),
                matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 350,
              );
            }}
          >
            {hi ? "और जानें" : "Explore More"} <ArrowRight size={18} />
          </a>
        </div>
        <aside className="landmark" key={p.id} aria-live="polite">
          <h2>{p.name}</h2>
          <div className="loc">
            <MapPin size={13} />
            {cities[index]}, {p.state}
          </div>
          <p>
            {hi && index === 0
              ? "आगरा में यमुना के किनारे सफ़ेद संगमरमर का यह मकबरा अपनी सममिति के लिए प्रसिद्ध है।"
              : index === 0
                ? "A symphony in white marble, the Taj Mahal rises above the banks of the Yamuna in Agra."
                : p.description}
          </p>
          <a href={p.url}>
            {hi ? "गंतव्य देखें" : "Discover Destination"} <ArrowUpRight size={15} />
          </a>
        </aside>
        <div className="pager">
          <button
            aria-label="Previous destination"
            onClick={() => change(index - 1)}
          >
            <ChevronUp />
          </button>
          0{index + 1}
          <div className="track">
            {slides.map((s, i) => (
              <button
                key={s.id}
                title={s.name}
                aria-label={s.name}
                aria-pressed={index === i}
                onClick={() => select(i)}
              />
            ))}
          </div>
          0{size}
          <button
            aria-label="Next destination"
            onClick={() => change(index + 1)}
          >
            <ChevronDown />
          </button>
        </div>
        <div className="base">
          <div className="controlGroup">
            <Ambience />
            <div className="modes" role="group" aria-label="Preview lighting">
              {modes.map((c, i) => {
                const Icon = icons[i];
                const label = i
                  ? c[0].toUpperCase() + c.slice(1)
                  : "Reset to Auto";
                return (
                  <button
                    title={label}
                    aria-label={label}
                    key={c}
                    aria-pressed={choice === c}
                    onClick={() => preview(c)}
                  >
                    <Icon size={18} />
                  </button>
                );
              })}
            </div>
            <button
              title="Switch between local and India time"
              className="zone"
              aria-label={
                india ? "IST, use local time" : "Local, use India time"
              }
              aria-pressed={india}
              onClick={() => {
                localStorage.setItem("timeZone", india ? "Local" : "India");
                zone(!india);
              }}
            >
              {india ? "IST" : "Local"}
            </button>
            {simulate && (
              <input
                aria-label="Simulate local time"
                type="time"
                value={sim}
                onChange={(e) => time(e.target.value)}
              />
            )}
          </div>
          <div className="figures">
            {figures.map(([n, t]) => (
              <div key={t}>
                <strong>{n.toLocaleString("en-IN")}</strong>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {movie && <Film places={film} close={() => open(false)} />}
    </section>
  );
}
