// Public photo cards are prepared exclusively from credited cutouts. Use the
// calibrated plate plane in source coordinates before trimming and resizing.
import { readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import sharp from "sharp";
import { photoMounts } from "../app/garage/studio/photo-geometry.ts";

// The remaining photographs show an empty mount or manufacturer artwork.
const registrations = new Set([
  "bmw-m3-g80-2021-competition", "bmw-m5-f90-2018", "ford-mustang-vi-gt-2016",
  "mercedes-amg-e63-w213-2018", "porsche-911-992-gt3-rs-2023",
  "porsche-911-992-turbo-s-2021", "tesla-model-3-highland-2024", "volkswagen-golf-viii-2021-gti",
]);

export async function checkPhotoCards(studio, photos, renders, check) {
  for (const code of registrations) {
    if (renders[code]) continue;
    const path = photos[code].image;
    const name = basename(path);
    const source = sharp(join(studio, name));
    const { width, height } = await source.metadata();
    const points = photoMounts[path].map(([x, y]) => [x * width, y * height].join(",")).join(" ");
    const mask = Buffer.from(`<svg width="${width}" height="${height}">
      <polygon points="${points}" fill="#34363b" stroke="#23252a" stroke-width="2"/>
    </svg>`);
    const masked = await source.composite([{input:mask, blend:"atop"}]).png().toBuffer();
    const cropped = await sharp(masked).trim({threshold:20}).png().toBuffer();
    const expected = await sharp(cropped).resize(512,248,{fit:"contain",background:"#00000000"})
      .extend({top:18,bottom:18,left:14,right:14,background:"#00000000"}).webp({quality:84}).toBuffer();
    const target = join(studio, "thumbs", name);
    const current = await readFile(target).catch(error => {
      if (error.code !== "ENOENT") throw error;
    });
    if (current?.equals(expected)) continue;
    if (check) throw Error("Photo card needs a registration mask: " + code);
    await writeFile(target, expected);
  }
}
