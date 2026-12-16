import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const dir = "public/scenes";
await mkdir(dir, { recursive: true });
for (const name of ["taj", "clouds"]) {
  const file = process.argv[2]
    ? process.argv[2] + "/" + name + ".png"
    : dir + "/" + name + ".webp";
  const img = sharp(file);
  const meta = await img.metadata();
  if (!meta.width || meta.width < 1000 || (name === "taj" && !meta.hasAlpha))
    throw Error("Invalid " + name + " image");
  if (process.argv[2])
    await img
      .clone()
      .webp({ quality: 86, alphaQuality: 94 })
      .toFile(dir + "/" + name + ".webp");
  await img
    .resize(960)
    .webp({ quality: 82 })
    .toFile(dir + "/" + name + "-small.webp");
  console.log(name, meta.width, meta.height, meta.hasAlpha);
}
