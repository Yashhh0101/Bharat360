"use client";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Plus, Minus, RotateCcw } from "lucide-react";
import { disposeTree, makeRenderer } from "./scene-utils";
import css from "./Scene.module.css";

type Props = { selected: string | null; onSelect: (id: string) => void };
type Ring = [number, number][];
type Region = {
  properties: { id: string; name: string };
  geometry:
    | { type: "Polygon"; coordinates: Ring[] }
    | { type: "MultiPolygon"; coordinates: Ring[][] };
};
type Action = "plus" | "minus" | "reset";
const polys = (f: Region) =>
  f.geometry.type === "Polygon"
    ? [f.geometry.coordinates]
    : f.geometry.coordinates;
// Equirectangular with a 22° standard parallel. Coordinates also drive the relief UVs.
const sx = Math.cos((22 * Math.PI) / 180);
const project = ([lon, lat]: number[]) =>
  new T.Vector2((lon - 83) * sx, lat - 21.8);

function SvgBackup({ items, selected, onSelect }: { items: Region[] } & Props) {
  return (
    <svg
      className={css.backup}
      viewBox="-16 -17 32 34"
      aria-label="2D India map"
    >
      {items.map((f) => (
        <path
          key={f.properties.id}
          role="button"
          tabIndex={0}
          aria-label={f.properties.name}
          aria-pressed={selected === f.properties.id}
          fillRule="evenodd"
          d={polys(f)
            .flat()
            .map(
              (ring) =>
                ring
                  .map((point, i) => {
                    const p = project(point);
                    return (
                      (i ? "L" : "M") + p.x.toFixed(4) + "," + (-p.y).toFixed(4)
                    );
                  })
                  .join("") + "Z",
            )
            .join("")}
          onClick={() => onSelect(f.properties.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(f.properties.id);
            }
          }}
        >
          <title>{f.properties.name}</title>
        </path>
      ))}
    </svg>
  );
}

export default function IndiaMap({ selected, onSelect }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const act = useRef<(a: Action) => void>(null);
  const choose = useRef(onSelect),
    current = useRef(selected);
  const sync = useRef<() => void>(null);
  const [items, setItems] = useState<Region[]>([]);
  const [mode, setMode] = useState<"loading" | "ready" | "flat" | "error">(
    "loading",
  );
  const flat = mode === "flat";
  useEffect(() => {
    choose.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    current.current = selected;
    sync.current?.();
  }, [selected]);
  useEffect(() => {
    const cancel = new AbortController();
    fetch("/maps/states.geojson", { signal: cancel.signal })
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data.features) || !data.features.length)
          throw Error("No boundaries");
        setItems(data.features);
      })
      .catch(() => {
        if (!cancel.signal.aborted) setMode("error");
      });
    return () => cancel.abort();
  }, []);
  useEffect(() => {
    const el = canvas.current,
      tip = tooltip.current;
    if (!el || !tip || !items.length || flat) return;
    const renderer = makeRenderer(el);
    if (!renderer) {
      setMode("flat");
      return;
    }
    const scene = new T.Scene(),
      group = new T.Group();
    scene.add(group, new T.AmbientLight(0xfff8e7, 1.25));
    const sun = new T.DirectionalLight(0xfff6ed, 2.55);
    sun.position.set(-12, 14, 18);
    scene.add(sun);
    let alive = true,
      frame = 0,
      pending = true;
    const invalidate = () => {
      pending = true;
      if (alive && !frame) frame = requestAnimationFrame(tick);
    };
    const map = new T.TextureLoader().load(
      "/maps/relief.webp",
      () => {
        if (alive) invalidate();
      },
      undefined,
      () => {
        for (const mesh of regions) {
          mesh.material[0].map = null;
          mesh.material[0].needsUpdate = true;
        }
        invalidate();
      },
    );
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const side = new T.MeshLambertMaterial({ color: "#0e4c43" });
    const border = new T.LineBasicMaterial({
      color: "#f4ce87",
      transparent: true,
      opacity: 0.88,
    });
    const pins: T.Mesh[] = [];
    const regions = items.map((f, i) => {
      const edges: number[] = [];
      const shapes = polys(f)
        .filter((rings) => rings[0]?.length > 3)
        .map((rings) => {
          const shape = new T.Shape(rings[0].map(project));
          for (const hole of rings.slice(1))
            shape.holes.push(new T.Path(hole.map(project)));
          for (const ring of rings)
            for (let j = 1; j < ring.length; j++) {
              const a = project(ring[j - 1]),
                b = project(ring[j]);
              edges.push(a.x, a.y, 0.37, b.x, b.y, 0.37);
            }
          return shape;
        });
      const geo = new T.ExtrudeGeometry(shapes, {
        depth: 0.36,
        bevelEnabled: false,
        steps: 1,
      });
      const pos = geo.getAttribute("position"),
        uv = geo.getAttribute("uv");
      for (let j = 0; j < pos.count; j++)
        uv.setXY(j, (pos.getX(j) / sx + 17) / 34, (pos.getY(j) + 17.8) / 36);
      geo.computeBoundingBox();
      const base = ["#199579", "#187a66", "#137362", "#198771", "#147f68"][
        i % 5
      ];
      const top = new T.MeshLambertMaterial({ color: base, map });
      const mesh = new T.Mesh(geo, [top, side]);
      const lineGeo = new T.BufferGeometry();
      lineGeo.setAttribute("position", new T.Float32BufferAttribute(edges, 3));
      mesh.add(new T.LineSegments(lineGeo, border));
      mesh.userData = {
        ...f.properties,
        base,
        center: geo.boundingBox!.getCenter(new T.Vector3()),
      };
      if (["4", "7", "31", "34", "35", "38"].includes(f.properties.id)) {
        const ring = polys(f)
          .map((r) => r[0].map(project))
          .sort(
            (a, b) =>
              Math.abs(T.ShapeUtils.area(b)) - Math.abs(T.ShapeUtils.area(a)),
          )[0];
        const center = ring
          .reduce((sum, p) => sum.add(p), new T.Vector2())
          .divideScalar(ring.length);
        const pin = new T.Mesh(
          new T.CircleGeometry(0.32, 24),
          new T.MeshBasicMaterial({ color: "#ffe5ae" }),
        );
        pin.userData = mesh.userData;
        pin.position.set(center.x, center.y, 0.4);
        pins.push(pin);
        mesh.add(pin);
      }
      group.add(mesh);
      return mesh;
    });
    const camera = new T.OrthographicCamera(-20, 20, 20, -20, 0.01, 200);
    camera.position.set(-1, -18, 55);
    const orbit = new OrbitControls(camera, el);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    orbit.minPolarAngle = 1;
    orbit.maxPolarAngle = 2.65;
    orbit.minAzimuthAngle = -0.96;
    orbit.maxAzimuthAngle = 0.96;
    orbit.enableDamping = !reduced;
    orbit.dampingFactor = 0.16;
    orbit.minZoom = 0.8;
    orbit.maxZoom = 25;
    orbit.rotateSpeed = 0.4;
    orbit.zoomToCursor = true;
    orbit.saveState();
    const resize = new ResizeObserver(() => {
      const w = el.clientWidth || 1,
        h = el.clientHeight || 1,
        half = Math.max(17.8, (15 * h) / w);
      camera.top = half;
      camera.bottom = -half;
      camera.left = (-half * w) / h;
      camera.right = (half * w) / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      invalidate();
    });
    resize.observe(el);
    let tiltX = 0,
      tiltY = 0,
      hover: string | null = null,
      down: T.Vector2 | null = null;
    let zoom: number | null = null,
      focus: T.Vector3 | null = null;
    let tracking = false;
    function tick() {
      frame = 0;
      if (!alive) return;
      const amount = reduced ? 1 : 0.18;
      let moving = orbit.update();
      if (zoom !== null) {
        camera.zoom = T.MathUtils.lerp(camera.zoom, zoom, amount);
        if (Math.abs(camera.zoom - zoom) < 0.001) {
          camera.zoom = zoom;
          zoom = null;
        }
        camera.updateProjectionMatrix();
        moving = true;
      }
      if (focus) {
        const offset = focus.clone().sub(orbit.target).multiplyScalar(amount);
        orbit.target.add(offset);
        camera.position.add(offset);
        moving = true;
        if (offset.length() < 0.001) focus = null;
      }
      if (
        Math.abs(group.rotation.x - tiltX) +
          Math.abs(group.rotation.y - tiltY) >
        0.0003
      ) {
        group.rotation.x = T.MathUtils.lerp(group.rotation.x, tiltX, 0.11);
        group.rotation.y = T.MathUtils.lerp(group.rotation.y, tiltY, 0.11);
        moving = true;
      }
      for (const mesh of regions) {
        const { id, base } = mesh.userData;
        const active = id === current.current,
          hot = id === hover;
        const z = active ? 0.64 : hot ? 0.32 : 0;
        mesh.material[0].color.set(active ? "#f1bb62" : hot ? "#42d9b0" : base);
        if (Math.abs(mesh.position.z - z) > 0.002) {
          mesh.position.z = T.MathUtils.lerp(mesh.position.z, z, amount);
          moving = true;
        }
      }
      for (const pin of pins) pin.scale.setScalar(1 / camera.zoom);
      if (pending || moving) renderer!.render(scene, camera);
      pending = false;
      if (moving) invalidate();
    }
    act.current = (a) => {
      if (a === "reset") {
        orbit.reset();
        zoom = null;
        focus = null;
        tiltX = tiltY = 0;
      } else
        zoom = T.MathUtils.clamp(
          (zoom ?? camera.zoom) * (a === "plus" ? 1.44 : 1 / 1.44),
          0.8,
          25,
        );
      invalidate();
    };
    sync.current = () => {
      const region = regions.find((r) => r.userData.id === current.current);
      if (region) {
        focus = region.userData.center.clone();
        zoom = 1.8;
      } else act.current?.("reset");
      invalidate();
    };
    sync.current();
    const ray = new T.Raycaster();
    const pos = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      return new T.Vector2(
        ((e.clientX - box.left) / box.width) * 2 - 1,
        1 - ((e.clientY - box.top) / box.height) * 2,
      );
    };
    function hit(p: T.Vector2) {
      ray.setFromCamera(p, camera);
      return (
        ray.intersectObjects(pins, false)[0]?.object.userData ??
        ray.intersectObjects(regions, false)[0]?.object.userData
      );
    }
    function clear() {
      tiltX = tiltY = 0;
      hover = null;
      tip!.hidden = true;
      el!.style.cursor = "grab";
      invalidate();
    }
    function point(e: PointerEvent) {
      if (tracking || e.pointerType === "touch") return;
      const p = pos(e),
        region = hit(p);
      if (!reduced) {
        tiltY = p.x * 0.045;
        tiltX = -p.y * 0.04;
      }
      hover = region?.id ?? null;
      tip!.hidden = !hover;
      if (region) {
        tip!.textContent = region.name;
        tip!.style.left =
          T.MathUtils.clamp(
            e.offsetX - tip!.offsetWidth / 2,
            6,
            el!.clientWidth - tip!.offsetWidth - 6,
          ) + "px";
        tip!.style.top = Math.max(6, e.offsetY - 46) + "px";
      }
      el!.style.cursor = hover ? "pointer" : "grab";
      invalidate();
    }
    const controller = new AbortController(),
      event = { signal: controller.signal };
    el.addEventListener("pointermove", point, event);
    el.addEventListener("pointerleave", clear, event);
    el.addEventListener(
      "pointerdown",
      (e) => {
        down = e.isPrimary && e.button === 0 ? pos(e) : null;
        tip.hidden = true;
      },
      event,
    );
    el.addEventListener(
      "pointerup",
      (e) => {
        const p = pos(e);
        if (down && down.distanceTo(p) < 0.027) {
          const region = hit(p);
          if (region) choose.current(region.id);
        }
        down = null;
      },
      event,
    );
    el.addEventListener("webglcontextlost", () => setMode("flat"), event);
    orbit.addEventListener("start", () => {
      tracking = true;
      focus = null;
      zoom = null;
    });
    orbit.addEventListener("end", () => {
      tracking = false;
      invalidate();
    });
    orbit.addEventListener("change", invalidate);
    setMode("ready");
    invalidate();
    return () => {
      alive = false;
      controller.abort();
      orbit.dispose();
      resize.disconnect();
      cancelAnimationFrame(frame);
      disposeTree(scene);
      renderer.dispose();
      sync.current = null;
      act.current = null;
    };
  }, [items, flat]);
  return (
    <div className={css.map}>
      <canvas
        ref={canvas}
        aria-label="Interactive three-dimensional India map. Select a state on the map or from the list."
        className={css.canvas}
      />
      {mode === "flat" && (
        <SvgBackup items={items} selected={selected} onSelect={onSelect} />
      )}
      <div hidden ref={tooltip} className={css.tooltip} />
      <a className={css.credit} href="/sources">
        LGD · NIC Bharatmaps via bharatlas
      </a>
      {mode === "ready" && (
        <div className={css.mapTools}>
          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => act.current?.("plus")}
          >
            <Plus />
          </button>
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => act.current?.("minus")}
          >
            <Minus />
          </button>
          <button
            type="button"
            title="Reset map"
            aria-label="Reset map"
            onClick={() => act.current?.("reset")}
          >
            <RotateCcw />
          </button>
        </div>
      )}
      <span className={css.mapHint}>
        {mode === "ready"
          ? "Drag to tilt · Pinch or scroll to zoom"
          : mode === "flat"
            ? "2D map · Select a region"
            : mode === "error"
              ? "Map unavailable · Use the region list"
              : "Loading boundaries…"}
      </span>
    </div>
  );
}
