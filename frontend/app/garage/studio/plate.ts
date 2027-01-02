export type Plate = { plate_country: string; plate_state: string; plate_text: string };
export type Point = [number, number];
export type Studio = { source: string; x: number; y: number; scale: number; corners: Point[] | null };
export const defaults = (source: string): Studio => ({ source, x: 0, y: 0, scale: 1, corners: null });
export const compact = (text: string) => text.replace(/ /g, "").replace(/[a-z]/g, s => s.toUpperCase());
export const validAM = (text: string) => /^[0-9]{2}[A-Z]{2}[0-9]{3}$/.test(compact(text));
export function groupAM(value: string) {
  const text = compact(value);
  return [text.slice(0, 2), text.slice(2, 4), text.slice(4)].filter(Boolean).join(" ");
}
export function plateLabel(plate: Plate) {
  return plate.plate_country === "AM" && validAM(plate.plate_text) ? groupAM(plate.plate_text) : plate.plate_text;
}

const amWidth = .556;
const amPlate = {
  width: amWidth, height: amWidth * 112 / 520,
  pixelWidth: 1440, pixelHeight: Math.round(1440 * 112 / 520),
} as const;
const ruPlate = { width: .556, height: .122, pixelWidth: 1440, pixelHeight: 320 } as const;
const usPlate = { width: .376, height: .177, pixelWidth: 1440, pixelHeight: 700 } as const;
export const plateSize = (country: string) => country === "AM" ? amPlate : country === "US" ? usPlate : ruPlate;

// The shorter AM edge crosses raised trim on the RS6. Give the carrier
// another millimetre of depth without moving its mounting point.
export const plateFaceDepth = (country: string) => country === "AM" ? .005 : .004;

// Both render-stills.mjs and the photo placement tool define a 3:1 mount.
// Keep those anchors and fit the AM face in its plane before perspective division.
export function plateHeightFraction(country: string) {
  return country === "AM" ? 3 * amPlate.height / amPlate.width : 1;
}

// One raster for the form, perspective overlays and model textures.
export function drawPlate(canvas: HTMLCanvasElement, plate: Plate, editing = false, density = 1) {
  const country = plate.plate_country;
  const us = country === "US";
  const { pixelWidth: w, pixelHeight: h } = plateSize(country);
  canvas.width = w * density;
  canvas.height = country === "AM" ? Math.round(h * density) : h * density;
  const ctx = canvas.getContext("2d")!;
  if (country === "AM") ctx.scale(canvas.width / w, canvas.height / h);
  else ctx.scale(density, density);
  const rect = (inset: number, radius: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, radius);
    ctx.fill();
  };
  rect(0, 43, "#848689");
  rect(9, 36, "#fafaf8");
  rect(26, 28, "#101113");
  rect(35, 21, "#fafaf8");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (country === "AM") {
    const center = h / 2;
    const mark = 145;
    const colors = ["#dc1229", "#0033a0", "#ff9600"];
    colors.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(mark - 68, center - 93 + i * 27, 136, 27);
    });
    ctx.fillStyle = "#101113";
    ctx.textBaseline = "alphabetic";
    ctx.font = "bold 72px Arial";
    ctx.fillText("AM", mark, center + 93 - ctx.measureText("AM").actualBoundingBoxDescent);
    const text = editing ? groupAM(plate.plate_text) : plateLabel(plate);
    const label = text || (editing ? "00 AA 000" : "");
    if (!label) return;
    const family = "Consolas, monospace";
    ctx.font = "bold 190px " + family;
    // Fit legacy text uniformly. Canvas fillText(maxWidth) can squeeze glyphs.
    const available = w - 246 - 36 - 32;
    const width = ctx.measureText(label).width;
    if (width > available) ctx.font = `bold ${190 * available / width}px ${family}`;
    const ink = ctx.measureText(label);
    ctx.fillStyle = text ? "#08090a" : "#adafb1";
    ctx.fillText(label, (246 + w - 36) / 2, center + (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2);
    return;
  }
  const left = 36, right = w - (us ? 36 : 215);
  if (us) {
    ctx.fillStyle = "#a0192f";
    ctx.font = "bold 100px Arial";
    ctx.fillText(plate.plate_state || "US", w / 2, 116);
    ctx.fillStyle = "#263968";
    ctx.font = "bold 63px Arial";
    ctx.fillText("UNITED STATES", w / 2, 612);
  } else {
    const x = w - 115;
    const stripes = ["#fff","#003e9d","#ca2029"];
    stripes.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(x - 51, 171 + i * 20, 102, 20);
    });
    ctx.fillStyle = "#101113";
    ctx.font = "bold 67px Arial";
    ctx.fillText("RUS", x, 110);
  }
  const text = plateLabel(plate);
  ctx.font = "900 " + (us ? 381 : 264) + "px Arial, sans-serif";
  ctx.fillStyle = text ? (us ? "#172a56" : "#08090a") : "#adafb1";
  ctx.fillText(text, (left + right) / 2, h / 2 + (us ? 31 : 20), right - left - 32);
}

export function convex(points: Point[]) {
  return points.length === 4 && points.every(([x,y], i) => {
    const [a,b] = points[(i + 1) % 4], [c,d] = points[(i + 2) % 4];
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 && (a-x)*(d-y) - (b-y)*(c-x) > .00001;
  });
}

// Unit square to a clockwise quadrilateral. CSS performs the perspective division.
export function projection(points: Point[], width: number, height: number, sw: number, sh: number, fraction = 1) {
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = points.map(([x,y]) => [x * width, y * height]);
  const a = x1-x2, b = x3-x2, c = y1-y2, d = y3-y2;
  const dx = x0-x1+x2-x3, dy = y0-y1+y2-y3;
  const det = a*d-b*c;
  const g = (dx*d-b*dy)/det, h = (a*dy-dx*c)/det;
  const offset = (1 - fraction) / 2;
  const vx = x3-x0+h*x3, vy = y3-y0+h*y3;
  return [
    (x1-x0+g*x1)/sw, (y1-y0+g*y1)/sw, 0, g/sw,
    vx*fraction/sh, vy*fraction/sh, 0, h*fraction/sh,
    0,0,1,0, x0+vx*offset,y0+vy*offset,0,1+h*offset,
  ];
}
