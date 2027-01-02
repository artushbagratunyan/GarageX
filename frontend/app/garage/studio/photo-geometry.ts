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

// Clockwise normalized corners on the original, uncropped reference photos.
// Use the path so a replacement image never inherits another photo's projection.
export const photoMounts: Record<string, Point[]> = {
  "/catalog/audi-r8-4s-2016.webp": [[0.8206,0.6467],[0.9294,0.6133],[0.9294,0.7],[0.8206,0.7333]],
  "/catalog/audi-rs6-c8-2020.webp": [[0.7819,0.4346],[0.9034,0.4206],[0.9065,0.486],[0.785,0.5]],
  "/catalog/audi-rs7-c8-2020.webp": [[0.7236,0.6682],[0.8944,0.6262],[0.8944,0.7009],[0.7236,0.7477]],
  "/catalog/bmw-m3-g80-2021-competition.webp": [[0.7618,0.6821],[0.8941,0.6647],[0.8912,0.7399],[0.7588,0.7572]],
  "/catalog/bmw-m5-f90-2018.webp": [[0.8382,0.6851],[0.9382,0.6409],[0.9353,0.7127],[0.8412,0.7569]],
  "/catalog/chevrolet-corvette-c8-2020-stingray.webp": [[0.6702,0.6729],[0.7649,0.6589],[0.7684,0.7103],[0.6702,0.7243]],
  "/catalog/dodge-challenger-iii-hellcat-2016.webp": [[0.6885,0.6121],[0.7944,0.5935],[0.7913,0.6542],[0.6854,0.6729]],
  "/catalog/ford-mustang-vi-gt-2016.webp": [[0.8647,0.6424],[0.9353,0.6291],[0.9353,0.7152],[0.8647,0.7285]],
  "/catalog/honda-civic-fk8-2018-320.webp": [[0.7882,0.7077],[0.9206,0.6667],[0.9206,0.7487],[0.7882,0.7897]],
  "/catalog/honda-civic-fk8-2019-320.webp": [[0.1882,0.6378],[0.3529,0.6531],[0.3529,0.7347],[0.1882,0.7143]],
  "/catalog/honda-civic-fl5-2023-329.webp": [[0.1,0.5864],[0.2235,0.6073],[0.2235,0.7068],[0.1,0.6911]],
  "/catalog/hyundai-i30-iii-2018-n.webp": [[0.0794,0.6059],[0.1971,0.6353],[0.1971,0.7176],[0.0794,0.6882]],
  "/catalog/kia-stinger-2018-gt.webp": [[0.1029,0.6069],[0.1647,0.6276],[0.1647,0.7448],[0.1029,0.7241]],
  "/catalog/lamborghini-aventador-2012-lp700-4.webp": [[0.7509,0.6776],[0.8421,0.6636],[0.8386,0.715],[0.7474,0.7336]],
  "/catalog/lamborghini-huracan-2015-lp610-4.webp": [[0.7676,0.7047],[0.9059,0.6632],[0.9059,0.7358],[0.7676,0.7824]],
  "/catalog/lexus-lc-500-2018.webp": [[0.9,0.6075],[0.9588,0.5748],[0.9559,0.6262],[0.8971,0.6682]],
  "/catalog/mercedes-amg-c63-w205-2016.webp": [[0.0824,0.6138],[0.1559,0.6614],[0.1559,0.7196],[0.0824,0.672]],
  "/catalog/mercedes-amg-e63-w213-2018.webp": [[0.0912,0.6752],[0.2029,0.6815],[0.2029,0.7643],[0.0912,0.7516]],
  "/catalog/mercedes-amg-gt-c190-2016.webp": [[0.0529,0.7261],[0.1559,0.7643],[0.1529,0.8471],[0.05,0.8089]],
  "/catalog/nissan-gt-r-r35-2008.webp": [[0.0947,0.6776],[0.1789,0.6916],[0.1789,0.7664],[0.0947,0.7523]],
  "/catalog/nissan-skyline-gt-r-r34-2000.webp": [[0.1265,0.7103],[0.1958,0.7523],[0.1958,0.8037],[0.1265,0.7617]],
  "/catalog/porsche-911-992-gt3-rs-2023.webp": [[0.6656,0.5997],[0.7578,0.5965],[0.7563,0.6582],[0.6641,0.6614]],
  "/catalog/porsche-911-992-turbo-s-2021.webp": [[0.7618,0.6199],[0.8824,0.5848],[0.8824,0.6667],[0.7618,0.7018]],
  "/catalog/tesla-model-3-highland-2024.webp": [[0.7453,0.6963],[0.8975,0.6729],[0.8975,0.743],[0.7453,0.7664]],
  "/catalog/toyota-camry-xv70-2018.webp": [[0.0735,0.6517],[0.1324,0.6629],[0.1324,0.7416],[0.0735,0.7303]],
  "/catalog/toyota-gr-supra-a90-2019.webp": [[0.8125,0.6822],[0.9094,0.6682],[0.9094,0.7243],[0.8125,0.7383]],
  "/catalog/toyota-supra-a80-1995.webp": [[0.5313,0.5467],[0.6188,0.5421],[0.6188,0.6168],[0.5313,0.6215]],
  "/catalog/volkswagen-golf-viii-2021-gti.webp": [[0.1147,0.6158],[0.2676,0.6474],[0.2676,0.7211],[0.1147,0.6895]],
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

// Both the transparent render and the WebGL camera measure the silhouette
// relative to the optical axis. Inputs may be pixels or camera-space slopes.
export function showroomScale(width: number, height: number, left: number, right: number, halfHeight: number) {
  return Math.min(width*.742/(right-left), width*.45/Math.max(-left,right), height*.45/halfHeight);
}

// Fit by visible alpha, then apply offsets within the remaining safe margins.
export function fitPhoto(image: Geometry, width: number, height: number, frame: Studio, projected = false) {
  const [l,t,r,b] = image.bounds;
  const w = r-l, h = b-t;
  // Renders retain the camera's optical center. Centering the alpha rectangle
  // instead causes the bumper to jump sideways when leaving the orbit viewer.
  const halfHeight = Math.max(image.height/2-t, b-image.height/2);
  const base = projected ? showroomScale(width,height,l-image.width/2,r-image.width/2,halfHeight)
    : Math.min(width*.76/w,height*.85/h);
  const scale = Math.min(width*.94/w, height*.90/h, frame.scale*base);
  const dx = width-w*scale, dy = height-h*scale;
  const left = projected ? Math.max(width*.025,Math.min(dx-width*.025,width/2-(image.width/2-l)*scale)) : dx/2;
  const top = projected ? Math.max(height*.05,Math.min(dy-height*.05,height/2-(image.height/2-t)*scale))
    : frame.source.startsWith("catalog-") ? dy/2 :
    Math.min(dy-height*.05, Math.max(height*.05, height*.91-h*scale));
  const x = frame.x < 0 ? left + frame.x*(left-width*.025) : left + frame.x*(dx-width*.025-left);
  const y = frame.y < 0 ? top + frame.y*(top-height*.05) : top + frame.y*(dy-height*.05-top);
  return { width: image.width*scale, height: image.height*scale,
    left: x - l*scale, top: y - t*scale };
}
