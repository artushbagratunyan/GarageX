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

// One raster for the form, perspective overlays and sRGB model textures.
export function drawPlate(canvas: HTMLCanvasElement, plate: Plate, editing = false, density = 1) {
  const country = plate.plate_country;
  const us = country === "US";
  const w = 1440, h = us ? 700 : country === "AM" ? 480 : 320;
  canvas.width = w * density;
  canvas.height = h * density;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(density, density);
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
  let left = 160, right = w - 36;
  if (us) {
    left = 36;
    ctx.fillStyle = "#a0192f";
    ctx.font = "bold 100px Arial";
    ctx.fillText(plate.plate_state || "US", w / 2, 116);
    ctx.fillStyle = "#263968";
    ctx.font = "bold 63px Arial";
    ctx.fillText("UNITED STATES", w / 2, 612);
  } else {
    const am = country === "AM";
    if (!am) { left = 36; right = w - 215; }
    const x = am ? 145 : w - 115;
    const stripes = am ? ["#dc1229","#0033a0","#ff9600"] : ["#fff","#003e9d","#ca2029"];
    stripes.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(x - (am ? 68 : 51), (am ? 106 : 171) + i * (am ? 31 : 20), am ? 136 : 102, am ? 31 : 20);
    });
    ctx.fillStyle = "#101113";
    ctx.font = am ? "bold 78px Arial" : "bold 67px Arial";
    ctx.fillText(am ? "AM" : "RUS", x, am ? 288 : 110);
    if (am) left = 246;
  }
  const text = editing && country === "AM" ? groupAM(plate.plate_text) : plateLabel(plate);
  ctx.font = country === "AM" ? "bold 170px Consolas, monospace" : "900 " + (us ? 381 : 264) + "px Arial, sans-serif";
  ctx.fillStyle = text ? (us ? "#172a56" : "#08090a") : "#adafb1";
  ctx.fillText(text || (editing && country === "AM" ? "00 AA 000" : ""),
    (left + right) / 2, h / 2 + (us ? 31 : 20), right - left - 32);
}

export function convex(points: Point[]) {
  return points.length === 4 && points.every(([x,y], i) => {
    const [a,b] = points[(i + 1) % 4], [c,d] = points[(i + 2) % 4];
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 && (a-x)*(d-y) - (b-y)*(c-x) > .00001;
  });
}

// Unit square to a clockwise quadrilateral. CSS performs the perspective division.
export function projection(points: Point[], width: number, height: number, sw: number, sh: number) {
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = points.map(([x,y]) => [x * width, y * height]);
  const a = x1-x2, b = x3-x2, c = y1-y2, d = y3-y2;
  const dx = x0-x1+x2-x3, dy = y0-y1+y2-y3;
  const det = a*d-b*c;
  const g = (dx*d-b*dy)/det, h = (a*dy-dx*c)/det;
  return [
    (x1-x0+g*x1)/sw, (y1-y0+g*y1)/sw, 0, g/sw,
    (x3-x0+h*x3)/sh, (y3-y0+h*y3)/sh, 0, h/sh,
    0,0,1,0, x0,y0,0,1,
  ];
}
