"use client";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  Sun,
  Sunset,
  Moon,
  Maximize,
  Minimize,
  Scan,
  Plus,
  Minus,
  RotateCcw,
  Orbit,
  Layers3,
  Move,
  Gauge,
  Navigation,
} from "lucide-react";
import { disposeTree, makeRenderer } from "./scene-utils";
import css from "./Scene.module.css";
import manifest from "../MODEL_MANIFEST.json";

type Place = {
  id: string;
  name: string;
  categories: string[];
  lat: number;
  lon: number;
};
type LightMode = "day" | "dusk" | "night";
type Action = "in" | "out" | "reset" | "top";
type Settings = {
  light: LightMode;
  pan: boolean;
  orbit: boolean;
  high: boolean;
  wide: boolean;
};
const lighting = {
  day: {
    sun: 0xffedcb,
    key: 3.5,
    sky: 0xe1f3ff,
    hemi: 1.78,
    bounce: 0xffdfbe,
    x: -6,
    y: 9,
  },
  dusk: {
    sun: 0xffb064,
    key: 3.45,
    sky: 0xffe4d5,
    hemi: 1.1,
    bounce: 0xe09974,
    x: 10,
    y: 4,
  },
  night: {
    sun: 0xb3d5ff,
    key: 1.85,
    sky: 0x879cde,
    hemi: 1.15,
    bounce: 0x686fb5,
    x: 4,
    y: 7,
  },
};
function fallbackTheme(categories: string[]) {
  const s = categories.join(" ").toLowerCase();
  return (
    "theme-" +
    (/waterfall/.test(s)
      ? "waterfall"
      : /beach|island|coastal/.test(s)
        ? "beach"
        : /river|lake|dam|backwaters|reservoir/.test(s)
          ? "lake"
          : /caf|restaurant|food|nightlife|shopping/.test(s)
            ? "cafe"
            : /mountain|hill|valley|trek|adventure/.test(s)
              ? "mountain"
              : /forest|wildlife|national park|sanctuar/.test(s)
                ? "forest"
                : /heritage|palace|monument|religious|museum|fort|historic|temple|mosque/.test(
                      s,
                    )
                  ? "heritage"
                  : "garden")
  );
}

function stage(size: number, base: number) {
  const root = new T.Group();
  const disk = new T.Mesh(
    new T.CylinderGeometry(size, size, 0.16, 96),
    new T.MeshStandardMaterial({ color: "#223e37", roughness: 0.76 }),
  );
  disk.position.y = base - 0.085;
  disk.receiveShadow = true;
  root.add(disk);
  const trim = new T.MeshBasicMaterial({ color: "#cba265" });
  for (const r of [0.95, 0.98]) {
    const ring = new T.Mesh(
      new T.RingGeometry(size * r - 0.013, size * r, 128),
      trim,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = base;
    root.add(ring);
  }
  return root;
}

function Tool({
  title,
  icon,
  onClick,
  pressed,
}: {
  title: string;
  icon: React.ReactNode;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}

export default function ModelViewer(place: Place) {
  return <Explorer {...place} key={place.id} />;
}
function Explorer({ id, name, categories, lat, lon }: Place) {
  const wrap = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [regional, setRegional] = useState(false);
  const [options, setOptions] = useState<Settings>({
    light: "day",
    pan: false,
    orbit: false,
    high: true,
    wide: false,
  });
  const [full, setFull] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "flat">(
    "loading",
  );
  const action = useRef<(cmd: Action) => void>(null);
  const update = useRef<(settings: Settings) => void>(null);
  const latest = useRef(options);
  const key = regional && id === "taj-mahal" ? "taj-mahal-site" : id;
  const file =
    manifest.find((f) => f.id === key) ??
    manifest.find((f) => f.id === fallbackTheme(categories))!;
  const geographic = file.kind === "geographic";
  const theme = file.id.startsWith("theme-");
  const token = file.id;
  const nativeFull = useRef(false);
  function toggle<K extends keyof Settings>(prop: K, value: Settings[K]) {
    setOptions((old) => ({ ...old, [prop]: value }));
  }
  useEffect(() => {
    latest.current = options;
    update.current?.(options);
  }, [options]);
  useEffect(() => {
    const change = () => {
      if (nativeFull.current) setFull(!!document.fullscreenElement);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    document.addEventListener("fullscreenchange", change);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  async function fullscreen() {
    if (full) {
      if (document.fullscreenElement === wrap.current)
        await document.exitFullscreen();
      setFull(false);
      return;
    }
    nativeFull.current = false;
    try {
      await wrap.current!.requestFullscreen();
      nativeFull.current = true;
    } catch {
      /* Fixed viewport fallback on unsupported browsers. */
    }
    setFull(true);
  }
  useEffect(() => {
    const el = canvas.current!;
    const renderer = makeRenderer(el);
    if (!renderer) {
      setStatus("flat");
      return;
    }
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(36, 1, 0.025, 250);
    const controls = new OrbitControls(cam, el);
    controls.maxPolarAngle = Math.PI * 0.497;
    controls.minPolarAngle = 0.003;
    controls.enableDamping = !matchMedia("(prefers-reduced-motion: reduce)")
      .matches;
    controls.dampingFactor = 0.11;
    controls.autoRotateSpeed = 0.65;
    controls.rotateSpeed = 0.74;
    controls.minDistance = 1.7;
    controls.maxDistance = geographic ? 135 : 28;
    controls.zoomSpeed = 0.68;
    controls.listenToKeyEvents(el);
    const sky = new T.HemisphereLight(),
      sun = new T.DirectionalLight(),
      rim = new T.DirectionalLight(0x98d4f8, 0.95);
    rim.position.set(-1, 4, -5);
    scene.add(sky, sun, rim, sun.target);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -5,
      right: 5,
      top: 5,
      bottom: -5,
      near: 0.1,
      far: 30,
    });
    sun.shadow.normalBias = 0.012;
    sun.shadow.bias = -0.0003;
    sun.shadow.camera.updateProjectionMatrix();
    let alive = true,
      visible = true,
      frame = 0,
      lastTime = 0,
      loaded = false,
      modelStage: T.Group | undefined;
    let current = latest.current,
      distance = 12,
      goal = 12,
      extent = 5,
      atRest = true;
    const redraw = () => {
      if (alive && visible && !frame) frame = requestAnimationFrame(draw);
    };
    function draw(t: number) {
      frame = 0;
      if (!alive || !visible) return;
      if (atRest && Math.abs(goal - distance) > 0.001) {
        distance = T.MathUtils.lerp(
          distance,
          goal,
          controls.enableDamping ? 0.12 : 1,
        );
        cam.position
          .sub(controls.target)
          .setLength(distance)
          .add(controls.target);
        redraw();
      }
      const changed = controls.update(Math.min(0.05, (t - lastTime) * 0.001));
      lastTime = t;
      renderer!.render(scene, cam);
      if (changed || controls.autoRotate) redraw();
    }
    const zoomScale = () => Math.max(1, 1 / cam.aspect);
    const fit = () => {
      const overview = current.wide && geographic;
      const amount = overview
        ? extent * 1.94
        : token === "india-gate"
          ? 11.3
          : token === "amber-fort"
            ? 14
            : 11.75;
      goal = amount * zoomScale();
      goal = Math.min(controls.maxDistance, goal);
      if (!controls.enableDamping || !loaded) distance = goal;
    };
    const reset = (top = false) => {
      controls.target.set(0, 0, 0);
      atRest = true;
      fit();
      distance = goal;
      const angle =
        geographic && current.wide
          ? 0.84
          : theme || token === "amber-fort"
            ? 0.58
            : 0.28;
      cam.position
        .set(
          ...((top ? [0, 1, 0.006] : [0.41, angle, 1]) as [
            number,
            number,
            number,
          ]),
        )
        .setLength(distance);
      controls.update();
      redraw();
    };
    action.current = (cmd) => {
      if (cmd === "top" || cmd === "reset") {
        reset(cmd === "top");
        return;
      }
      if (!atRest) distance = goal = controls.getDistance();
      atRest = true;
      goal = T.MathUtils.clamp(
        goal * (cmd === "in" ? 0.73 : 1.37),
        controls.minDistance,
        controls.maxDistance,
      );
      redraw();
    };
    const resize = () => {
      const w = el.clientWidth || 1,
        h = el.clientHeight || 1;
      renderer.setPixelRatio(Math.min(devicePixelRatio, current.high ? 2 : 1));
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      if (atRest) fit();
      redraw();
    };
    update.current = (next) => {
      const prior = current;
      current = next;
      const values = lighting[next.light];
      sky.color.setHex(values.sky);
      sky.groundColor.setHex(values.bounce);
      sky.intensity = values.hemi;
      sun.color.setHex(values.sun);
      sun.intensity = values.key;
      sun.position.set(values.x, values.y, 5);
      sun.castShadow = next.high;
      rim.intensity = next.light === "night" ? 0.43 : 0.95;
      controls.autoRotate = next.orbit;
      controls.mouseButtons.LEFT = next.pan ? T.MOUSE.PAN : T.MOUSE.ROTATE;
      controls.touches.ONE = next.pan ? T.TOUCH.PAN : T.TOUCH.ROTATE;
      if (modelStage) modelStage.visible = next.wide;
      if (prior.high !== next.high) resize();
      if (geographic && prior.wide !== next.wide) {
        distance = controls.getDistance();
        atRest = true;
        fit();
        controls.target.set(0, 0, 0);
      }
      redraw();
    };
    const controller = new AbortController();
    el.addEventListener(
      "webglcontextlost",
      () => {
        visible = false;
        setStatus("flat");
      },
      { signal: controller.signal },
    );
    el.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "+" || e.key === "=" || e.key === "-")
          action.current?.(e.key === "-" ? "out" : "in");
        if (e.key === "Home") action.current?.("reset");
      },
      { signal: controller.signal },
    );
    controls.addEventListener("start", () => {
      atRest = false;
    });
    controls.addEventListener("change", redraw);
    const watch = new ResizeObserver(resize);
    watch.observe(el);
    const inView = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) redraw();
    });
    inView.observe(el);
    setStatus("loading");
    resize();
    reset();
    update.current(current);
    const loader = new GLTFLoader();
    fetch(file.path, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error("Model unavailable");
        return r.arrayBuffer();
      })
      .then((bytes) => loader.parseAsync(bytes, ""))
      .then(({ scene: mesh }) => {
        if (!alive) {
          disposeTree(mesh);
          return;
        }
        const bounds = new T.Box3().setFromObject(mesh),
          size = bounds.getSize(new T.Vector3());
        const longest = Math.max(size.x, size.y, size.z);
        const scale = geographic
          ? 5 /
            ({
              "india-gate": 44,
              "lotus-temple": 86,
              "amber-fort": 330,
              "taj-mahal-site": 155,
            }[token] ?? longest)
          : 5 / longest;
        const center = geographic
          ? new T.Vector3(
              0,
              {
                "india-gate": 19,
                "lotus-temple": 11,
                "amber-fort": 3,
                "taj-mahal-site": 25,
              }[token] ?? 0,
              0,
            )
          : bounds.getCenter(new T.Vector3());
        extent = longest * scale;
        mesh.scale.setScalar(scale);
        mesh.position.copy(center).multiplyScalar(-scale);
        if (token === "india-gate") mesh.rotation.y = -Math.PI / 2 + 0.04;
        mesh.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            for (const material of [o.material].flat())
              if (material instanceof T.MeshStandardMaterial) {
                material.metalness *= 0.55;
                if (material.normalMap) material.normalScale.setScalar(0.65);
              }
          }
        });
        scene.add(mesh);
        if (!geographic) {
          modelStage = stage(
            theme ? 2.84 : 3.71,
            (bounds.min.y - center.y) * scale,
          );
          modelStage.visible = current.wide;
          scene.add(modelStage);
        }
        reset();
        loaded = true;
        setStatus("ready");
      })
      .catch(() => {
        if (alive) setStatus("error");
      });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      controller.abort();
      controls.dispose();
      watch.disconnect();
      inView.disconnect();
      disposeTree(scene);
      renderer.dispose();
      action.current = null;
      update.current = null;
    };
  }, [file.path, token, geographic, theme]);
  const on = options;
  return (
    <div
      className={css.viewer}
      data-light={on.light}
      data-full={full}
      ref={wrap}
    >
      <div className={css.space}>
        <canvas
          ref={canvas}
          tabIndex={status === "ready" ? 0 : -1}
          className={css.canvas}
          aria-label={
            name +
            " interactive 3D. Drag to orbit, arrow keys to pan, plus and minus to zoom, Home to reset."
          }
        />
        {status === "ready" ? (
          <>
            <div className={css.lights}>
              <Tool
                title={"Daylight"}
                icon={<Sun />}
                onClick={() => toggle("light", "day")}
                pressed={on.light === "day"}
              />
              <Tool
                title={"Evening light"}
                icon={<Sunset />}
                onClick={() => toggle("light", "dusk")}
                pressed={on.light === "dusk"}
              />
              <Tool
                title={"Moonlight"}
                icon={<Moon />}
                onClick={() => toggle("light", "night")}
                pressed={on.light === "night"}
              />
            </div>
            <div className={css.viewerTools}>
              <Tool
                title={"Zoom in"}
                icon={<Plus />}
                onClick={() => action.current?.("in")}
              />
              <Tool
                title={"Zoom out"}
                icon={<Minus />}
                onClick={() => action.current?.("out")}
              />
              <Tool
                title={"Reset view"}
                icon={<RotateCcw />}
                onClick={() => {
                  toggle("orbit", false);
                  toggle("pan", false);
                  action.current?.("reset");
                }}
              />
            </div>
            <div className={css.expand}>
              <Tool
                title={full ? "Exit fullscreen" : "Fullscreen"}
                icon={full ? <Minimize /> : <Maximize />}
                onClick={fullscreen}
              />
            </div>
            <div className={css.bar}>
              <Tool
                title={"Auto orbit"}
                icon={<Orbit />}
                onClick={() => toggle("orbit", !on.orbit)}
                pressed={on.orbit}
              />
              <Tool
                title={"Pan mode"}
                icon={<Move />}
                onClick={() => toggle("pan", !on.pan)}
                pressed={on.pan}
              />
              <Tool
                title={"Top view"}
                icon={<Scan />}
                onClick={() => action.current?.("top")}
              />
              <Tool
                title={"Toggle surroundings"}
                icon={<Layers3 />}
                onClick={() => toggle("wide", !on.wide)}
                pressed={on.wide}
              />
              <Tool
                title={"High graphics quality"}
                icon={<Gauge />}
                onClick={() => toggle("high", !on.high)}
                pressed={on.high}
              />
              {id === "taj-mahal" && (
                <Tool
                  title={"Geographic site model"}
                  icon={<Navigation />}
                  onClick={() => {
                    toggle("wide", !regional);
                    setRegional(!regional);
                  }}
                  pressed={regional}
                />
              )}
            </div>
          </>
        ) : (
          <div role="status" className={css.wait}>
            {status === "loading" ? (
              "Loading 3D scene…"
            ) : (
              <>
                {status === "flat"
                  ? "3D requires WebGL 2."
                  : "This 3D file could not be loaded."}
                <a
                  href={
                    "https://www.openstreetmap.org/?mlat=" +
                    lat +
                    "&mlon=" +
                    lon +
                    "#map=16/" +
                    lat +
                    "/" +
                    lon
                  }
                >
                  View location on OpenStreetMap
                </a>
              </>
            )}
          </div>
        )}
      </div>
      <div className={css.note}>
        {geographic ? (
          <>
            <span>Geographic reconstruction · Estimated geometry</span>
            <a href="https://www.openstreetmap.org/copyright">
              © OpenStreetMap contributors · ODbL
            </a>
          </>
        ) : (
          <>
            <span>
              Illustrative 3D Experience — Not an exact representation.
            </span>
            <span>
              {theme
                ? file.name.replace("Theme ", "") + " scene"
                : "AI model by Mint · CC0"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
