import * as T from "three";

export function disposeTree(scene: T.Object3D) {
  const materials = new Set<T.Material>(),
    geometries = new Set<T.BufferGeometry>();
  const textures = new Set<T.Texture>();
  scene.traverse((obj) => {
    if (
      obj instanceof T.Mesh ||
      obj instanceof T.Line ||
      obj instanceof T.Points
    ) {
      geometries.add(obj.geometry);
      for (const mat of [obj.material].flat()) materials.add(mat);
    }
    if (
      obj instanceof T.DirectionalLight ||
      obj instanceof T.PointLight ||
      obj instanceof T.SpotLight
    )
      obj.shadow.dispose();
  });
  geometries.forEach((g) => g.dispose());
  for (const m of materials) {
    Object.values(m).forEach((t) => {
      if (t instanceof T.Texture) textures.add(t);
    });
    m.dispose();
  }
  for (const texture of textures) {
    if (
      typeof ImageBitmap !== "undefined" &&
      texture.image instanceof ImageBitmap
    )
      texture.image.close();
    texture.dispose();
  }
}

export function makeRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", {
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  if (!context) return null;
  return new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
}
