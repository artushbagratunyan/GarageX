import type { Point, Studio } from "./plate";

type Silhouette = {
  outline: string;
  bounds: [number,number,number,number];
  mount: Point[];
  tires: Point[];
};

// Non-destructive masks and bumper coordinates in the shipped originals' pixel space.
export const references: Record<string, Silhouette> = {
  "/catalog/gr86.webp": {
    bounds: [25,114,1170,692], tires: [[96,514],[550,691]],
    mount: [[944,527],[1093,502],[1091,552],[937,579]],
    outline: "M26 341 Q22 300 46 262 L45 241 65 240 127 187 165 178 Q242 124 387 136 L387 120 396 115 421 131 Q596 121 674 144 Q726 166 778 207 Q824 213 815 243 L841 269 Q1048 287 1086 346 L1158 431 Q1170 462 1151 539 L1170 586 1163 599 885 657 630 654 Q608 706 528 686 Q485 675 460 598 L133 481 Q117 537 66 508 Q34 486 31 358 Z",
  },
  "/catalog/brz.webp": {
    bounds: [21,95,1177,623], tires: [[105,488],[655,621]],
    mount: [[1068,439],[1143,427],[1142,477],[1068,489]],
    outline: "M22 310 Q22 270 44 239 L43 215 74 211 Q96 184 229 133 Q276 114 367 111 L372 96 392 97 410 109 Q569 104 656 126 Q728 148 793 201 Q824 202 820 225 L840 244 Q1048 269 1119 339 L1173 413 1177 446 1162 501 1177 533 944 580 724 582 Q709 632 639 620 Q600 612 579 549 L163 448 Q140 500 87 485 Q42 473 32 410 Z",
  },
  "/models/bmw-m4-g82/preview.webp": {
    bounds: [112,184,1051,632], tires: [[460,629],[955,484]],
    mount: [[121,459],[201,498],[205,548],[124,506]],
    outline: "M113 538 L119 509 Q106 437 131 415 Q139 386 167 371 Q232 329 393 294 L414 273 Q407 249 440 255 Q515 196 614 187 Q730 182 765 193 L790 185 796 198 846 202 861 208 Q934 196 1036 229 L1032 244 1012 251 982 238 959 230 878 213 997 252 1022 247 1048 306 1043 376 1045 398 1001 431 Q981 502 922 484 L903 469 551 568 Q531 637 443 629 L386 607 324 622 231 611 Q133 582 113 538 Z",
  },
};

export type Geometry = {
  width: number; height: number; bounds: Silhouette["bounds"]; tires: Point[];
};

export function measureImage(image: HTMLImageElement, reference?: Silhouette): Geometry {
  const width = image.naturalWidth, height = image.naturalHeight;
  if (reference) return { width, height, bounds: reference.bounds, tires: reference.tires };
  const buffer = document.createElement("canvas");
  buffer.width = width; buffer.height = height;
  const ctx = buffer.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0,0,width,height).data;
  let left = width, top = height, right = 0, bottom = 0;
  const base = new Int32Array(width);
  for (let y = 0; y < height; ++y) for (let x = 0; x < width; ++x) {
    if (data[(y * width + x)*4+3] < 32) continue;
    left = Math.min(left,x); top = Math.min(top,y);
    right = Math.max(right,x+1); bottom = y+1;
    base[x] = bottom;
  }
  if (bottom <= top) throw new Error("Empty cutout");
  return { width, height, bounds: [left,top,right,bottom], tires: tireContacts(base,left,right) };
}

export function tireContacts(base: Int32Array, left: number, right: number): Point[] {
  if (right-left < 2) return [];
  function footprint(start: number, end: number): Point {
    const y = Math.max(...base.slice(start,end));
    let sum = 0, count = 0;
    for (let x = start; x < end; x++) if (base[x] >= y-4) { sum += x; count++; }
    return [sum / count, y];
  }
  // A sill slopes down towards the camera. Find the lowest tire first, then
  // look for a separate local bulge in the outline, away from that tire.
  const width = right-left, radius = Math.max(1, Math.round(width*.07));
  const contact = (x: number) => footprint(Math.max(left,x-radius), Math.min(right,x+radius+1));
  const lowest = base.indexOf(Math.max(...base.slice(left,right)), left);
  let other = lowest < (left+right)/2 ? right-radius : left+radius;
  let best = 0;
  for (let x=left; x<right; x++) {
    if (Math.abs(x-lowest) < width*.26) continue;
    const drop = base[x] - Math.max(base[x-radius] ?? 0, base[x+radius] ?? 0);
    if (drop > best) { best = drop; other = x; }
  }
  return [contact(lowest),contact(other)].sort((a,b) => a[0]-b[0]);
}

// Fit by visible alpha, then apply offsets within the remaining safe margins.
export function fitPhoto(image: Geometry, width: number, height: number, frame: Studio) {
  const [l,t,r,b] = image.bounds;
  const w = r-l, h = b-t;
  const scale = Math.min(width*.94/w, height*.90/h, frame.scale*Math.min(width*.76/w,height*.85/h));
  const dx = (width-w*scale)/2, dy = height-h*scale;
  const top = Math.min(dy-height*.05, Math.max(height*.05, height*.91-h*scale));
  const y = frame.y < 0 ? top + frame.y*(top-height*.05) : top + frame.y*(dy-height*.05-top);
  return { width: image.width*scale, height: image.height*scale,
    left: dx - l*scale + frame.x*(dx-width*.025), top: y - t*scale };
}
