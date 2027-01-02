// Non-destructive trim pass for OverLord's unfinished W124. Always start
// from the preserved, attributed Wave 5 shell, never from an earlier pass.
// Usage from the repository root after npm ci in frontend and frontend/tools
// node frontend/tools/refine-w124.mjs --export-private
// Each run writes a new .local/w124-* folder. Review it before publishing.
import { lstat, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { TessellateModifier } from "three/addons/modifiers/TessellateModifier.js";
import { prune } from "@gltf-transform/functions";
import { mergeVertices, mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

if (process.argv.length !== 3 || process.argv[2] !== "--export-private") {
  throw new Error("Usage: node frontend/tools/refine-w124.mjs --export-private");
}

// The shell topology and vertex IDs below are specific to this source.
const shell = new URL("../public/models/e-class-w124/studio.glb", import.meta.url);
const bytes = new Uint8Array(await readFile(shell));
const hash = (data) => createHash("sha256").update(data).digest("hex");
if (hash(bytes) !== "622d6921d72fb9da0868391ab11e55f484ed09befe59344a510ab21ecef7d4d6") {
  throw new Error("Unexpected W124 source SHA-256. Recalibrate the trim before exporting.");
}
const registry = new URL("../../backend/vehicles/studio_assets.json", import.meta.url);
const entries = JSON.parse(await readFile(registry, "utf8"));
const matches = entries.filter((entry) => entry.codes.includes("mercedes-e-class-w124-1994-e320"));
const [render] = matches;
if (
  matches.length !== 1 ||
  render.codes.length !== 1 ||
  render.path !== "/models/e-class-w124/detailed.glb"
) {
  throw new Error("Expected one dedicated 1994 E320 W124 registry entry");
}
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.readBinary(bytes);
const root = doc.getRoot();
const buffer = root.listBuffers()[0];
const scene = root.listScenes()[0];
// Geometry probes need positions only. NodeIO retains the embedded textures.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });
const { scene: body } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer, "");
body.updateMatrixWorld(true);
const panels = [body.getObjectByName("paint58"), body.getObjectByName("glass90")];
body.traverse((node) => {
  if (node.material?.name === "Bumpers") panels.push(node);
});
for (const panel of panels) panel.material.side = T.DoubleSide;
const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(-1, 0, 0));
const scale = 204.046;
function sidePoint(sign, z, y, offset = 0.004) {
  ray.ray.origin.set(400, y * scale + 0.74, z * scale - 4.16);
  const hit = ray.intersectObjects(panels).find((hit) => hit.point.x > 90);
  if (!hit) {
    for (const delta of [0.002, -0.002, 0.004, -0.004, 0.008, -0.008]) {
      ray.ray.origin.y = (y + delta) * scale + 0.74;
      const nearby = ray.intersectObjects(panels).find((h) => h.point.x > 90);
      if (nearby) return new T.Vector3(sign * (nearby.point.x / scale + offset + 0.45 * delta), y, z);
    }
  }
  if (!hit) throw Error("Outside shell " + [z, y]);
  return new T.Vector3(sign * (hit.point.x / scale + offset), y, z);
}
// Narrow highlights track the W124 shoulder. Keep the original belt and fenders fixed.
// Solve the normal covector under x' = x +/- bulge(y,z), preserving UVs and tangents.
const paintNode = root.listNodes().find((n) => n.getName() === "paint58");
const paint = paintNode.getMesh().listPrimitives()[0];
const mesh = panels[0],
  inv = mesh.matrixWorld.clone().invert();
const smooth = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
function crown(y, z) {
  const door = smooth((z + 1.18) / 0.54) * smooth((1.14 - z) / 0.56);
  return door * smooth((y - 0.53) / 0.27) * smooth((0.934 - y) / 0.136) * 0.0062;
}
const p = paint.getAttribute("POSITION"),
  n = paint.getAttribute("NORMAL"),
  t = paint.getAttribute("TANGENT");
const tmp = new T.Vector3(),
  normal = new T.Vector3();
const base = new T.Vector3(0, 0.74, -4.16);
let count = 0;
for (let i = 0; i < p.getCount(); i++) {
  tmp.fromArray(p.getElement(i, [])).applyMatrix4(mesh.matrixWorld).sub(base).divideScalar(scale);
  const { x, y, z } = tmp,
    d = crown(y, z),
    sign = Math.sign(x);
  if (Math.abs(x) < 0.788 || !d) continue;
  const dy = sign * (crown(y + 0.0005, z) - crown(y - 0.0005, z)) * 1000;
  const dz = sign * (crown(y, z + 0.0005) - crown(y, z - 0.0005)) * 1000;
  tmp.x += sign * d;
  p.setElement(i, tmp.multiplyScalar(scale).add(base).applyMatrix4(inv).toArray());
  normal.fromArray(n.getElement(i, [])).transformDirection(mesh.matrixWorld);
  normal.y -= normal.x * dy;
  normal.z -= normal.x * dz;
  n.setElement(i, normal.transformDirection(inv).toArray());
  const old = t.getElement(i, []);
  tmp.fromArray(old).transformDirection(mesh.matrixWorld);
  tmp.x += tmp.y * dy + tmp.z * dz;
  t.setElement(i, [...tmp.transformDirection(inv), old[3]]);
  mesh.geometry.attributes.position.setXYZ(i, ...p.getElement(i, []));
  count++;
}
console.log("W124 shoulder points shaped", count);

// January 2, 2027. Retopologize individual curves in OverLord's shell.
// Interpolate UVs, tangents and normals while preserving each index seam.
const w = (value) => new T.Vector3(...value);
function refine(source, node, f) {
  const matrix = node.matrixWorld,
    inverse = matrix.clone().invert();
  const semantics = source.listSemantics();
  const initial = source.getAttribute("POSITION").getCount();
  const rows = Array.from({ length: initial }, (_, i) =>
    Object.fromEntries(semantics.map((k) => [k, source.getAttribute(k).getElement(i, [])])),
  );
  const world = rows.map((r) => w(r.POSITION).applyMatrix4(matrix).sub(base).divideScalar(scale));
  const edges = new Map(),
    triangles = [];
  function key(a, b) {
    return Math.min(a, b) + initial * Math.max(a, b);
  }
  function add(a, b, path) {
    if (edges.has(key(a, b))) return;
    const points = [];
    for (let j = 0; j < path.length; j++) {
      const u = (j + 1) / (path.length + 1),
        r = {};
      for (const k of semantics) r[k] = rows[a][k].map((v, i) => T.MathUtils.lerp(v, rows[b][k][i], u));
      r.POSITION = path[j].clone().multiplyScalar(scale).add(base).applyMatrix4(inverse).toArray();
      const N = w(r.NORMAL).normalize();
      r.NORMAL = N.toArray();
      if (r.TANGENT) {
        const tangent = w(r.TANGENT);
        r.TANGENT = [...tangent.addScaledVector(N, -N.dot(tangent)).normalize(), rows[a].TANGENT[3]];
      }
      points.push(rows.push(r) - 1);
    }
    edges.set(key(a, b), a < b ? points : points.reverse());
  }
  const ix = source.getIndices().getArray();
  f(world, ix, add);
  for (let i = 0; i < ix.length; i += 3) {
    const ids = [ix[i], ix[i + 1], ix[i + 2]];
    const spans = ids.map((a, j) => {
      const b = ids[(j + 1) % 3],
        s = edges.get(key(a, b)) || [];
      return a < b ? s : s.slice().reverse();
    });
    const count = spans.filter((s) => s.length).length;
    if (!count) {
      triangles.push(...ids);
      continue;
    }
    if (count === 1) {
      const i = spans.findIndex((s) => s.length),
        chain = [ids[i], ...spans[i], ids[(i + 1) % 3]];
      for (let k = 1; k < chain.length; k++) triangles.push(chain[k - 1], chain[k], ids[(i + 2) % 3]);
    } else {
      if (count !== 2) throw Error("unexpected tire topology");
      const n = spans.findIndex((s) => !s.length);
      const tip = ids[(n + 2) % 3],
        left = [ids[n], ...spans[(n + 2) % 3].slice().reverse()],
        right = [ids[(n + 1) % 3], ...spans[(n + 1) % 3]];
      if (left.length !== right.length) throw Error("unmatched collar");
      for (let j = 1; j < left.length; j++)
        triangles.push(left[j - 1], right[j - 1], left[j], left[j], right[j - 1], right[j]);
      triangles.push(left.at(-1), right.at(-1), tip);
    }
  }
  for (const k of semantics) {
    const attr = source.getAttribute(k),
      result = attr.clone().setArray(new (attr.getArray().constructor)(rows.length * attr.getElementSize()));
    rows.forEach((row, i) => result.setElement(i, row[k]));
    source.setAttribute(k, result);
    if (attr.listParents().length === 1) attr.dispose();
  }
  const original = source.getIndices();
  source.setIndices(original.clone().setArray(new Uint16Array(triangles)));
  if (original.listParents().length === 1) original.dispose();
  console.log(node.name, initial, rows.length, triangles.length / 3);
}
// Selected exposed boundary adjacency for the geometry with the source digest above.
// The two sides were originally authored with separate, non-contiguous indices.
const arches = [];
refine(paint, mesh, (positions, ix, add) => {
  for (const [axle, side, ids] of [
    [1.553, 1, [830, 828, 826, 824, 822, 820, 818, 805, 803, 792, 790, 763, 1601, 1602, 1604, 1650]],
    [
      1.553,
      -1,
      [2716, 2714, 2615, 2613, 2612, 2609, 2608, 1381, 1412, 1413, 1415, 1444, 1530, 1531, 1532, 1534],
    ],
    [-1.241, 1, [924, 922, 920, 918, 916, 888, 887, 886, 2548, 2549, 2550, 2551, 2543, 2530, 2528, 2527]],
    [
      -1.241,
      -1,
      [2070, 2072, 2074, 2076, 2078, 1362, 1363, 1364, 1366, 2631, 2633, 2658, 2660, 2676, 2678, 2697],
    ],
  ]) {
    const knots = ids.map((i) => positions[i]);
    const arc = new T.CatmullRomCurve3(knots, false, "centripetal");
    const rim = [knots[0]];
    for (let j = 1; j < ids.length; j++) {
      const samples = Math.ceil(knots[j - 1].distanceTo(knots[j]) / 0.014);
      const path = Array.from({ length: samples - 1 }, (_, k) =>
        arc.getPoint((j - 1 + (k + 1) / samples) / (ids.length - 1)),
      );
      if (path.length) add(ids[j - 1], ids[j], path);
      rim.push(...path, knots[j]);
    }
    arches.push({ side, axle, rim });
  }
});
// Recenter the original tire, hub, barrel, rotor, and caliper together behind each lip.
// Keep the existing UV island at the shoulder and the artist's molded tread texture.
const inset = 0.026;
for (const node of root.listNodes()) {
  const part = node.getMesh()?.listPrimitives()[0],
    mat = part?.getMaterial()?.getName();
  if (!["Tire", "Rim_Outter", "Caliper", "Brake_Rotor", "Logo", "Suspension"].includes(mat)) continue;
  const m = body.getObjectByName(node.getName());
  const box = new T.Box3().setFromObject(m, true);
  const c = box.getCenter(new T.Vector3()).sub(base).divideScalar(scale);
  if (mat === "Tire") {
    refine(part, m, (a, ix, add) => {
      for (let i = 0; i < ix.length; i += 3)
        for (let j = 0; j < 3; j++) {
          const ia = ix[i + j],
            ib = ix[i + ((j + 1) % 3)];
          const l = a[ia],
            r = a[ib];
          const angle = (v) => Math.atan2(v.y - c.y, v.z - c.z);
          const radius = (v) => Math.hypot(v.y - c.y, v.z - c.z);
          const delta = angle(r) - angle(l),
            turn = Math.atan2(Math.sin(delta), Math.cos(delta));
          if (Math.abs(turn) < 0.065) continue;
          const points = [0.5].map((t) => {
            const theta = angle(l) + turn * t,
              rad = T.MathUtils.lerp(radius(l), radius(r), t);
            return new T.Vector3(
              T.MathUtils.lerp(l.x, r.x, t),
              c.y + rad * Math.sin(theta),
              c.z + rad * Math.cos(theta),
            );
          });
          add(ia, ib, points);
        }
    });
  }
  const d = inset + (mat === "Rim_Outter" ? 0.024 : 0);
  const localPoint = new T.Vector3().setFromMatrixPosition(m.matrixWorld);
  localPoint.x -= Math.sign(c.x) * scale * d;
  node.setTranslation(localPoint.applyMatrix4(m.parent.matrixWorld.clone().invert()).toArray());
}

const sash = [];
const trim = [],
  chrome = [],
  upholstery = [],
  piping = [],
  cladding = [],
  rubber = [],
  fins = [];
const reflector = [],
  amber = [],
  darkAlloy = [],
  polish = [],
  backing = [],
  red = [],
  tail = [],
  optics = [],
  clear = [],
  rubberDetail = [],
  pillar = [],
  alloyCaps = [];
function curve(parts, path, radius, sections = 20, sides = 7) {
  const points = path.map((p) => (p.isVector3 ? p : new T.Vector3(...p)));
  parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), sections, radius, sides));
}
const center = new T.Vector3(0, 0.74, -4.16);
function primitive(parts, material) {
  const geo = mergeGeometries(
    parts.map((g) => {
      g.deleteAttribute("uv");
      return g.index ? g.toNonIndexed() : g;
    }),
  )
    .scale(scale, scale, scale)
    .translate(...center);
  const packed = mergeVertices(geo, 1e-6);
  const primitive = doc.createPrimitive().setMaterial(material);
  for (const key of ["position", "normal"]) {
    const values = Int16Array.from(packed.attributes[key].array, (v) =>
      Math.round((v * 32767) / (key === "position" ? 512 : 1)),
    );
    primitive.setAttribute(
      key.toUpperCase(),
      doc.createAccessor().setType("VEC3").setNormalized(true).setBuffer(buffer).setArray(values),
    );
  }
  return primitive.setIndices(
    doc.createAccessor().setType("SCALAR").setBuffer(buffer).setArray(packed.index.array),
  );
}
function panel(rows, cols, point, flip = false) {
  const pos = [],
    index = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      pos.push(...point(i, j));
      if (i === 0 || j === 0) continue;
      const k = i * (cols + 1) + j;
      index.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(flip ? index.reverse() : index);
  g.computeVertexNormals();
  return g;
}
// Eight perforated openings in the E320 alloy face, photographed on the
// 1994 US sedan. Keep the source calipers, rotors, textured tires and caps.
const rim = doc.createMaterial("Rims");
rim.setBaseColorFactor([0.356, 0.37, 0.386, 1]).setMetallicFactor(0.58).setRoughnessFactor(0.37);
const shape = new T.Shape();
for (let i = 0; i < 96; i++)
  shape[i === 0 ? "moveTo" : "lineTo"](
    0.193 * Math.cos((i * Math.PI) / 48),
    0.193 * Math.sin((i * Math.PI) / 48),
  );
for (let i = 0; i < 8; i++) {
  const angle = (i * Math.PI) / 4;
  const hole = new T.Path();
  for (let j = 0; j < 24; j++) {
    const t = (-j * 2 * Math.PI) / 24;
    const u = 0.048 * Math.cos(t) * (1 + 0.31 * Math.sin(t));
    const v = 0.146 + 0.034 * Math.sin(t) - 1.4 * u * u;
    hole[j === 0 ? "moveTo" : "lineTo"](
      u * Math.cos(angle) + v * Math.sin(angle),
      v * Math.cos(angle) - u * Math.sin(angle),
    );
  }
  shape.holes.push(hole);
}
for (let i = 0; i < 5; i++) {
  const a = i * Math.PI * 0.4;
  const well = new T.Path();
  well.absarc(0.057 * Math.sin(a), 0.057 * Math.cos(a), 0.0125, 0, Math.PI * 2, true);
  shape.holes.push(well);
}
const bore = new T.Path();
bore.absarc(0, 0, 0.034, 0, Math.PI * 2, true);
shape.holes.push(bore);
const face = new TessellateModifier(0.033, 10).modify(
  new T.ExtrudeGeometry(shape, {
    depth: 0.011,
    steps: 1,
    curveSegments: 8,
    bevelSegments: 2,
    bevelThickness: 0.004,
    bevelSize: 0.004,
  }),
);
// A crown across the wheel catches the studio's upper light even in profile.
const { position: pos, normal: normals } = face.attributes;
for (let i = 0; i < pos.count; i++) {
  const n = new T.Vector3().fromBufferAttribute(normals, i);
  const x = pos.getX(i),
    y = pos.getY(i);
  const radius = Math.hypot(x, y),
    R = Math.max(0.00001, radius);
  // Near-parabolic profile keeps normals continuous across the triangulated web.
  const dish = (r) =>
    0.0056 - 0.295 * r * r + 0.0028 * Math.sin((Math.PI * Math.max(0, r - 0.064)) / 0.139) ** 2;
  const slope = (dish(R + 0.0002) - dish(R - 0.0002)) / 0.0004;
  pos.setZ(i, pos.getZ(i) + dish(R));
  if (n.lengthSq() < 1e-6) n.set(0, 0, pos.getZ(i) > dish(R) + 0.005 ? 1 : -1);
  n.addScaledVector(new T.Vector3((-x / R) * slope, (-y / R) * slope, 0), n.z).normalize();
  normals.setXYZ(i, ...n);
}
for (const old of root.listNodes()) {
  const name = old.getName();
  if (!/^wheels(16|34|68|82)$/.test(name)) continue;
  const box = new T.Box3().setFromObject(body.getObjectByName(name), true);
  const c = box.getCenter(new T.Vector3()).sub(center).divideScalar(scale);
  const s = Math.sign(c.x),
    z = c.z,
    y = 0.3235,
    x = (s === 1 ? 0.885 : 0.882) - inset;
  const orient = (geo, d) => geo.rotateY((s * Math.PI) / 2).translate(s * d, y, z);
  // Dark interior barrel behind the brake rotor.
  rubber.push(orient(new T.CircleGeometry(0.204, 40), x - 0.144));
  const pieces = [orient(face.clone(), x - 0.01)];
  pieces.push(orient(new T.TorusGeometry(0.193, 0.006, 8, 112), x - 0.007));
  polish.push(orient(new T.TorusGeometry(0.195, 0.0024, 5, 112), x - 0.002));
  darkAlloy.push(orient(new T.TorusGeometry(0.184, 0.002, 5, 96), x - 0.008));
  pieces.push(orient(new T.TorusGeometry(0.036, 0.0036, 8, 44), x - 0.004));
  polish.push(orient(new T.TorusGeometry(0.0335, 0.0018, 7, 42), x + 0.001));
  const cap = body.getObjectByName(
    { wheels16: "Part22", wheels34: "Part28", wheels68: "Part74", wheels82: "Part76" }[name],
  );
  const capX =
    Math.max(
      Math.abs(new T.Box3().setFromObject(cap, true).max.x / scale),
      Math.abs(new T.Box3().setFromObject(cap, true).min.x / scale),
    ) - inset;
  alloyCaps.push(orient(new T.CircleGeometry(0.032, 48), capX + 0.0006));
  polish.push(orient(new T.TorusGeometry(0.027, 0.0014, 6, 40), capX + 0.0018));
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    polish.push(
      orient(
        new T.CylinderGeometry(0.0008, 0.003, 0.027, 4)
          .rotateZ(-a)
          .translate(0.013 * Math.sin(a), 0.013 * Math.cos(a), 0),
        capX + 0.0024,
      ),
    );
  }
  // A machined edge surrounds each of the eight recessed slots.
  for (let slot = 0; slot < 8; slot++) {
    const a = (slot * Math.PI) / 4,
      edge = [];
    for (let q = 0; q <= 28; q++) {
      const t = (q * Math.PI) / 14;
      const u = 0.048 * Math.cos(t) * (1 + 0.31 * Math.sin(t)),
        v = 0.146 + 0.034 * Math.sin(t) - 1.4 * u * u;
      const R = Math.hypot(u, v),
        dish = 0.0056 - 0.295 * R * R + 0.0028 * Math.sin((Math.PI * Math.max(0, R - 0.064)) / 0.139) ** 2;
      edge.push(
        new T.Vector3(u * Math.cos(a) + v * Math.sin(a), v * Math.cos(a) - u * Math.sin(a), dish + 0.016),
      );
    }
    polish.push(
      orient(
        new T.TubeGeometry(new T.CatmullRomCurve3(edge.slice(0, -1), true), 28, 0.0012, 5, true),
        x - 0.012,
      ),
    );
  }
  const shoulder = [
    [0.206, 0.003],
    [0.214, 0.01],
    [0.228, 0.014],
    [0.242, 0.018],
    [0.256, 0.021],
    [0.275, 0.024],
    [0.284, 0.023],
    [0.291, 0.021],
    [0.3, 0.017],
    [0.306, 0.012],
    [0.311, 0.006],
  ];
  const wall = panel(
    shoulder.length - 1,
    120,
    (i, j) => {
      const [r, d] = shoulder[i],
        a = (j * Math.PI) / 60;
      return [r * Math.cos(a), r * Math.sin(a), d];
    },
    true,
  );
  rubber.push(orient(wall, x));
  // Raised curb guard, molding lines, and fine radial pattern in the tire lip.
  for (const [r, d] of [
    [0.218, 0.013],
    [0.245, 0.02],
    [0.28, 0.024],
    [0.297, 0.02],
  ]) {
    rubberDetail.push(orient(new T.TorusGeometry(r, 0.00125, 4, 112), x + d));
  }

  // Bridge the large original barrel to a 15 inch lip.
  rubber.push(orient(new T.TorusGeometry(0.213, 0.019, 10, 128).scale(1, 1, 0.72), x - 0.004));
  trim.push(orient(new T.TorusGeometry(0.055, 0.024, 6, 32).scale(1, 1, 0.2), x - 0.018));
  for (let j = 0; j < 5; j++) {
    const t = j * Math.PI * 0.4;
    backing.push(
      orient(
        new T.CircleGeometry(0.011, 16).translate(0.057 * Math.sin(t), 0.057 * Math.cos(t), 0),
        x + 0.002,
      ),
    );
    darkAlloy.push(
      orient(
        new T.CylinderGeometry(0.0075, 0.009, 0.014, 6)
          .rotateX(Math.PI / 2)
          .translate(0.057 * Math.sin(t), 0.057 * Math.cos(t), 0),
        x - 0.0005,
      ),
    );
    backing.push(
      orient(
        new T.CircleGeometry(0.0034, 12).translate(
          0.055 * Math.sin(t + 0.628),
          0.055 * Math.cos(t + 0.628),
          0,
        ),
        x + 0.011,
      ),
    );
    darkAlloy.push(
      orient(
        new T.TorusGeometry(0.012, 0.0013, 5, 18).translate(0.057 * Math.sin(t), 0.057 * Math.cos(t), 0),
        x + 0.01,
      ),
    );
  }
  // Stem and rim bead seated on the polished lip, between two openings.
  const a = Math.PI / 8,
    valve = (g) => orient(g.translate(0.158 * Math.cos(a), 0.158 * Math.sin(a), 0), x + 0.002);
  rubberDetail.push(valve(new T.CylinderGeometry(0.004, 0.0055, 0.014, 12).rotateX(Math.PI / 2)));
  darkAlloy.push(
    valve(new T.CylinderGeometry(0.0036, 0.0036, 0.005, 10).rotateX(Math.PI / 2).translate(0, 0, 0.008)),
  );
  old.dispose();
  scene.addChild(
    doc
      .createNode(name)
      .setScale([512, 512, 512])
      .setMesh(doc.createMesh(name).addPrimitive(primitive(pieces, rim))),
  );
}
// Remove the previous lug pattern from this export only.
for (const node of root.listNodes())
  if (node.getMesh()?.listPrimitives()[0].getMaterial()?.getName() === "Bolts") node.dispose();
for (const s of [-1, 1]) {
  function strip(pieces, path, radius, offset) {
    const samples = [];
    for (let i = 1; i < path.length; i++) {
      const [z, y] = path[i - 1],
        [u, v] = path[i];
      const count = Math.ceil(Math.hypot(z - u, y - v) * 14);
      for (let j = 0; j < count; j++)
        samples.push(sidePoint(s, z + ((u - z) * j) / count, y + ((v - y) * j) / count, offset));
    }
    samples.push(sidePoint(s, ...path.at(-1), offset));
    pieces.push(new T.TubeGeometry(new T.CatmullRomCurve3(samples), samples.length * 2, radius, 7));
  }
  // Four separate door outlines and the W124 lower protective panels.
  for (const seam of [
    [
      [-1.14, 0.93],
      [-1.13, 0.77],
      [-0.94, 0.64],
      [-0.856, 0.46],
      [-0.846, 0.344],
    ],
    [
      [-0.365, 0.936],
      [-0.351, 0.69],
      [-0.338, 0.34],
    ],
    [
      [0.795, 0.925],
      [0.775, 0.756],
      [0.778, 0.34],
    ],
  ])
    strip(trim, seam, 0.0031);
  const profile = [
    [0.342, 0.003],
    [0.349, 0.012],
    [0.364, 0.017],
    [0.515, 0.014],
    [0.53, 0.01],
    [0.54, 0.004],
  ];
  for (const [start, end] of [
    [-0.843, -0.343],
    [-0.331, 0.772],
    [0.786, 1.13],
  ]) {
    cladding.push(
      panel(
        profile.length - 1,
        12,
        (i, j) => {
          const [y, d] = profile[i];
          const shift = ((y - 0.342) / 0.198) ** 1.25;
          const z0 = start === -0.843 ? start - 0.066 * shift : start;
          const z1 = end === 1.13 ? end + 0.084 * shift : end;
          return sidePoint(s, z0 + ((z1 - z0) * j) / 12, y, j === 0 || j === 12 ? 0.003 : d);
        },
        s > 0,
      ),
    );
  }
  strip(
    trim,
    [
      [-0.84, 0.342],
      [1.125, 0.342],
    ],
    0.006,
  );
  for (const pair of [[-0.907, 1.217]]) {
    strip(
      trim,
      pair.map((z) => [z, 0.535]),
      0.008,
      0.012,
    );
    strip(
      chrome,
      pair.map((z) => [z, 0.544]),
      0.004,
      0.012,
    );
  }
  // The window surround seats on the measured A and C post lines of this body.
  // Keep the upper bright rail narrow and retain the fixed rear quarterlight.
  const top = [
    [-1.107, 0.949],
    [-1.086, 0.993],
    [-1.025, 1.053],
    [-0.9, 1.149],
    [-0.821, 1.2],
    [-0.73, 1.262],
    [-0.644, 1.321],
    [-0.592, 1.349],
    [-0.51, 1.354],
    [-0.31, 1.355],
    [-0.09, 1.351],
    [0.08, 1.339],
    [0.192, 1.328],
    [0.244, 1.318],
    [0.436, 1.197],
    [0.59, 1.099],
    [0.67, 1.039],
    [0.68, 1.02],
  ];
  function rail(parts, d, path, radius) {
    const samples = [];
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        [c, e] = path[j];
      const steps = Math.max(1, Math.ceil(Math.hypot(a - c, b - e) * 40));
      for (let i = 0; i < steps; i++)
        samples.push(sidePoint(s, a + ((c - a) * i) / steps, b + ((e - b) * i) / steps, d));
    }
    samples.push(sidePoint(s, ...path.at(-1), d));
    curve(parts, samples, radius, samples.length + 8, 7);
  }
  rail(trim, 0.004, top, 0.009);
  const drip = top.map(([z, y]) => [z + (z < -0.59 ? -0.015 : z > 0.2 ? 0.015 : 0), y + 0.009]);
  rail(chrome, 0.005, drip, 0.0031);
  rail(
    trim,
    0.002,
    [
      [-1.112, 0.934],
      [-0.72, 0.936],
      [-0.4, 0.934],
      [-0.066, 0.928],
      [0.304, 0.921],
      [0.67, 0.914],
    ],
    0.008,
  );
  rail(
    chrome,
    0.006,
    [
      [-1.141, 0.922],
      [-0.76, 0.924],
      [-0.376, 0.922],
      [0.291, 0.909],
      [0.667, 0.902],
    ],
    0.005,
  );
  // Paired door sashes and central reveal, including the bottom weather seal.
  const mid = (y) => -0.352 - 0.096 * (y - 0.93);
  for (const d of [-1, 1]) {
    const path = [];
    for (let i = 0; i <= 22; i++) {
      const y = 0.931 + (0.421 * i) / 22;
      path.push([mid(y) + d * 0.036, y]);
    }
    rail(trim, 0.004, path, 0.007);
    rail(
      chrome,
      0.004,
      path.map(([z, y]) => [z - d * 0.009, y]),
      0.0016,
    );
    sash.push(
      panel(
        24,
        5,
        (i, j) => {
          const y = 0.929 + (0.425 * i) / 24,
            t = j / 5;
          return sidePoint(s, mid(y) + d * (0.002 + 0.023 * t), y, 0.006 + 0.0003 * Math.sin(t * Math.PI));
        },
        s * d > 0,
      ),
    );
  }
  rail(
    trim,
    0.003,
    [
      [mid(0.93), 0.93],
      [mid(1.14), 1.14],
      [mid(1.353), 1.353],
    ],
    0.003,
  );
  rail(
    trim,
    0.003,
    [
      [-0.871, 0.933],
      [-0.815, 1.192],
    ],
    0.007,
  );
  rail(
    chrome,
    0.004,
    [
      [-0.88, 0.933],
      [-0.825, 1.192],
    ],
    0.002,
  );
  // Roof pillar seams extend from the door to the painted roof gutter.
  rail(
    trim,
    0.002,
    [
      [-1.15, 0.931],
      [-1.125, 1.009],
      [-0.945, 1.156],
      [-0.67, 1.33],
      [-0.59, 1.375],
    ],
    0.0021,
  );
  rail(
    trim,
    0.002,
    [
      [0.296, 1.324],
      [0.465, 1.215],
      [0.628, 1.103],
      [0.694, 1.054],
    ],
    0.002,
  );
  for (const z of [-0.873, -0.184]) {
    const p = sidePoint(s, z, 0.824);
    // Cast shadows in recessed handles. Rounded trapezoid pocket, soft
    // hand grip and fine upper brightwork extending over the escutcheons.
    const pocket = new RoundedBoxGeometry(0.043, 0.093, 0.097, 2, 0.02).translate(p.x - s * 0.012, p.y, p.z);
    trim.push(pocket);
    const grip = Array.from({ length: 13 }, (_, i) => {
      const u = i / 6 - 1;
      return new T.Vector3(p.x + s * (0.022 - 0.012 * u * u), p.y + 0.0015 * (1 - u * u), p.z + u * 0.072);
    });
    trim.push(
      panel(
        12,
        12,
        (i, j) => {
          const a = (j * Math.PI) / 6;
          return grip[i].clone().add(new T.Vector3(s * 0.012 * Math.cos(a), 0.016 * Math.sin(a), 0));
        },
        s < 0,
      ),
    );
    for (const dz of [-0.073, 0.073])
      trim.push(
        new RoundedBoxGeometry(0.036, 0.032, 0.039, 2, 0.013).translate(p.x + s * 0.012, p.y, p.z + dz),
      );
    curve(
      chrome,
      grip.map((q) => q.clone().add(new T.Vector3(0.01 * s, 0.008, 0))),
      0.003,
      12,
      7,
    );
    if (z > -0.5) {
      polish.push(
        new T.CylinderGeometry(0.009, 0.009, 0.004, 16)
          .rotateZ(Math.PI / 2)
          .translate(p.x + s * 0.031, p.y, p.z - 0.074),
      );
      trim.push(new T.BoxGeometry(0.002, 0.011, 0.002).translate(p.x + s * 0.034, p.y, p.z - 0.074));
    }
  }

  for (const { side, axle, rim } of arches)
    if (side === s) {
      // Match each sampled steel point exactly, then roll the body-color edge into
      // the wheel opening before returning inward to a black flexible wheel liner.
      const section = [
        [0, 0],
        [0.003, 0.0017],
        [0.008, 0.0031],
        [0.011, 0.0027],
        [0.013, 0.001],
        [0.014, -0.004],
        [0.014, -0.014],
      ];
      const lip = (i, j) => {
        const v = rim[i],
          t = i / (rim.length - 1);
        const dir = new T.Vector3(0, v.y - 0.318, v.z - axle).normalize();
        const taper = 0.23 + 0.77 * smooth(t / 0.1) * smooth((1 - t) / 0.1);
        return v
          .clone()
          .addScaledVector(dir, -section[j][0] * taper)
          .add(new T.Vector3(s * section[j][1] * taper, 0, 0));
      };
      sash.push(panel(rim.length - 1, section.length - 1, lip, s > 0));
      const edge = rim.map((v, i) => lip(i, 5));
      if (axle > 0) {
        for (const [x, y, z] of [
          [0.88, 0.49, 1.885],
          [0.871, 0.4, 1.918],
          [0.863, 0.353, 1.935],
          [0.844, 0.245, 1.967],
        ])
          edge.push(new T.Vector3(s * x, y, z));
      } else {
        for (const [x, y, z] of [
          [0.887, 0.539, -1.571],
          [0.881, 0.402, -1.616],
          [0.872, 0.351, -1.635],
          [0.868, 0.249, -1.645],
        ])
          edge.unshift(new T.Vector3(s * x, y, z));
      }
      const liner = edge.map((v) => v.clone().add(new T.Vector3(-s * 0.011, 0, 0)));
      piping.push(new T.TubeGeometry(new T.CatmullRomCurve3(liner), 100, 0.003, 6));
      backing.push(
        panel(
          edge.length - 1,
          4,
          (i, j) => {
            const v = edge[i],
              k = j / 4;
            const angle = Math.atan2(v.y - 0.3235, v.z - axle);
            return [
              s * 0.702 * k + (1 - k) * (v.x - s * 0.0005),
              (0.3235 + 0.365 * Math.sin(angle)) * k + (1 - k) * v.y,
              (axle + 0.365 * Math.cos(angle)) * k + (1 - k) * v.z,
            ];
          },
          s < 0,
        ),
      );
      backing.push(
        panel(
          edge.length - 1,
          1,
          (i, j) => {
            const v = edge[i];
            const a = Math.atan2(v.y - 0.3235, v.z - axle),
              r = j ? 0.385 : 0.09;
            return [s * 0.702, 0.3235 + r * Math.sin(a), axle + r * Math.cos(a)];
          },
          s < 0,
        ),
      );
    }

  // Visible cabin only. Shape the seat backs with narrow shoulders, forward
  // bolsters and channels across the insert, clear of the B-pillars and glass.
  for (const [row, w, d, x, h] of [
    [0.115, 0.26, 0.14, 0.36, 0.99],
    [-0.742, 0.298, 0.165, 0.398, 0.971],
  ]) {
    const chair = (k, v, dy = 0) => {
      const side = Math.sin(k),
        fore = Math.cos(k);
      const edge = 0.1 * Math.sin(Math.PI * v) - 0.126 * v;
      const u = w * side * (1 + edge);
      return new T.Vector3(
        s * x + u,
        0.535 + v * (h - 0.535) + dy - 0.032 * side * side * v * v,
        row + d * fore * 0.55 - 0.117 * v + 0.087 * side * side * smooth((fore + 0.15) / 0.6),
      );
    };
    upholstery.push(panel(13, 32, (i, j) => chair((j * Math.PI) / 16, i / 13), false));
    upholstery.push(
      panel(
        5,
        32,
        (i, j) => {
          const t = i / 5,
            p = chair((j * Math.PI) / 16, 1);
          return p.lerp(new T.Vector3(s * x, h + 0.014, row - 0.112), 0.975 * t);
        },
        false,
      ),
    );
    // Recessed center panel with horizontal stitch lines.
    for (let j = 2; j <= 7; j++) {
      const v = j / 9;
      curve(
        trim,
        Array.from({ length: 11 }, (_, k) => chair((k - 5) * 0.118, v).add(new T.Vector3(0, 0, 0.0008))),
        0.0016,
        10,
        4,
      );
    }
    const topY = row > 0 ? 1.094 : 1.036;
    for (const dx of [-0.068, 0.068])
      fins.push(
        new T.CylinderGeometry(0.006, 0.006, 0.101, 10).translate(s * x + dx, h + 0.047, row - 0.115),
      );
    const head = new RoundedBoxGeometry(0.255, 0.151, 0.128, 3, 0.052);
    const P = head.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const u = P.getX(i),
        v = P.getY(i);
      P.setZ(i, P.getZ(i) + u * u * 0.7 - v * 0.137);
      P.setX(i, u * (1 - 0.5 * v));
    }
    head.computeVertexNormals();
    upholstery.push(head.translate(s * x, topY, row - 0.106));
    curve(
      trim,
      Array.from(
        { length: 13 },
        (_, i) => new T.Vector3(s * x + (i - 6) * 0.015, topY + 0.015, row - 0.042 + (i - 6) ** 2 * 0.00017),
      ),
      0.0015,
      14,
      4,
    );
  }
  upholstery.push(new RoundedBoxGeometry(0.106, 0.29, 1.59, 2, 0.035).translate(s * 0.732, 0.733, 0.006));
  curve(
    trim,
    [
      [-0.88, -0.07],
      [0.15, 0.01],
      [0.75, 0.025],
    ].map(([z, h]) => new T.Vector3(s * 0.721, 0.883 + h, z)),
    0.018,
    20,
    6,
  );
}
// Lower grille, bright bumper reveals and rear lamp flutes follow the shell.
const probe = new T.Raycaster();
function surface(name, dir, x, y, d) {
  const target = body.getObjectByName(name);
  target.material.side = T.DoubleSide;
  probe.set(new T.Vector3(x * scale, y * scale + 0.74, dir * 600), new T.Vector3(0, 0, -dir));
  const hit = probe.intersectObject(target)[0];
  if (!hit) throw Error("Surface miss " + [name, x, y]);
  return new T.Vector3(x, y, (hit.point.z + 4.16) / scale + dir * d);
}
function line(name, dir, w, y, d, r, parts, x = 0) {
  const span = Math.max(2, Math.min(40, Math.ceil(w * 60)));
  const points = Array.from({ length: span + 1 }, (_, i) =>
    surface(name, dir, x + w * ((i * 2) / span - 1), y, d),
  );
  parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), span, r, 6));
}
// Lower bumper rub line and end caps meet the bumper return rather
// than floating over the intake.
for (const dir of [1, -1]) {
  const y = dir > 0 ? 0.385 : 0.407;
  const w = dir > 0 ? 0.72 : 0.69;
  line("Part94", dir, w, y, 0.001, 0.0027, rubberDetail);
  for (const side of [-1, 1]) {
    const point = surface("Part94", dir, side * w, y, 0.001);
    rubberDetail.push(new T.SphereGeometry(0.0029, 8, 6).translate(...point));
  }
}
const width = (y) => 0.53 + 1.3 * (0.35 - y);
trim.push(
  panel(4, 32, (i, j) => {
    const y = 0.267 + i * 0.02;
    return surface("Part94", 1, width(y) * (j / 16 - 1), y, 0.004);
  }),
);
// Fine vertical ribs behind the bumper intake bars.
for (let k = -6; k <= 6; k++)
  curve(
    fins,
    [0.271, 0.297, 0.321, 0.343].map((y) => surface("Part94", 1, k * 0.077, y, 0.006)),
    0.0028,
    5,
    5,
  );
for (const y of [0.287, 0.312, 0.337]) line("Part94", 1, width(y) - 0.01, y, 0.009, 0.005, fins);
// Complete bumper chrome around the shoulders. End near the wheel openings.
for (const dir of [-1, 1]) {
  for (const [part, yShift, zShift, rad] of [
    [trim, 0, 0.002, 0.0065],
    [chrome, 0.007, 0.005, 0.0036],
  ]) {
    const y = (dir > 0 ? 0.495 : 0.528) + yShift,
      w = dir === 1 ? 0.793 : 0.766;
    const edge = surface("Part94", dir, w, y, 0);
    const stop = dir > 0 ? 1.89 : -1.584;
    const path = Array.from({ length: 65 }, (_, j) => surface("Part94", dir, w * (j / 32 - 1), y, zShift));
    for (let j = 1; j <= 28; j++) {
      const z = edge.z + ((stop - edge.z) * j) / 28;
      const pt = sidePoint(1, z, y, zShift);
      path.unshift(new T.Vector3(-pt.x, y, z));
      path.push(pt);
    }
    curve(part, path, rad, 128);
  }
}
for (const s of [-1, 1]) {
  for (let band = 0; band < 4; band++) {
    const h = 0.666 + band * 0.031;
    const span = band === 3 ? 0.107 : 0.12;
    line("Part6", -1, span, h, 0.0019, 0.0023, band < 3 ? red : tail, s * 0.607);
    line("Part6", -1, span, h + 0.009, 0.0019, 0.0016, band < 3 ? red : tail, s * 0.607);
  }
  // Cover seams and silver top flange.
  line("Part6", -1, 0.077, 0.821, 0.002, 0.003, trim, s * 0.596);
  line("Part6", -1, 0.102, 0.751, 0.003, 0.0021, trim, s * 0.604);
  line("Part6", -1, 0.124, 0.656, 0.002, 0.002, trim, s * 0.605);
  line("Part6", -1, 0.113, 0.711, 0.0024, 0.0013, trim, s * 0.606);
  line("Part6", -1, 0.097, 0.789, 0.002, 0.0024, tail, s * 0.604);
  for (const h of [0.708, 0.728, 0.776, 0.805])
    line("Part6", -1, h > 0.75 ? 0.085 : 0.111, h, 0.0033, 0.0027, h > 0.75 ? tail : red, s * 0.604);
  const seam = [];
  for (const y of [0.603, 0.63, 0.685, 0.729, 0.783, 0.82, 0.855, 0.89, 0.926]) {
    seam.push(surface("paint58", -1, s * (0.355 + 0.38 * (y - 0.603)), y, 0.002));
  }
  curve(trim, seam, 0.00215, 30);
  // Continue the trunk shut line and front fender seam across the top surfaces.
  const upper = (z, x) => {
    probe.set(new T.Vector3(x * scale, 440, z * scale - 4.16), new T.Vector3(0, -1, 0));
    const hit = probe.intersectObject(body.getObjectByName("paint58"))[0];
    if (!hit) throw Error("No hood/trunk panel " + [z, x]);
    return new T.Vector3(x, (hit.point.y - 0.74) / scale + 0.0012, z);
  };
  curve(
    trim,
    Array.from({ length: 48 }, (_, i) => {
      const u = i / 47;
      return upper(2.199 - u * 1.046, s * (0.475 + 0.177 * u));
    }),
    0.0018,
    60,
    5,
  );
  curve(
    trim,
    Array.from({ length: 28 }, (_, i) => {
      const u = i / 27;
      return upper(-2.17 + u * 0.437, s * (0.493 + 0.096 * u));
    }),
    0.0018,
    36,
    5,
  );
  if (s === 1) {
    line("paint58", -1, 0.238, 0.803, 0.003, 0.005, chrome);
    line("paint58", -1, 0.234, 0.791, 0.002, 0.0025, trim);
    for (const dx of [-1, 1]) line("paint58", -1, 0.031, 0.792, 0.003, 0.003, clear, dx * 0.147);
  }
  for (let j = 0; j < 20; j++) {
    const x = s * (0.501 + 0.009 * j);
    line("Part6", -1, 0.003, 0.746, 0.003, 0.0018, tail, x);
  }
}
for (const m of root.listMaterials()) {
  if (["CarPaint", "Windshield", "Bumpers", "Rim_Outter"].includes(m.getName())) {
    m.setMetallicRoughnessTexture(null).setNormalTexture(null);
    const ext = m.getExtension("KHR_materials_clearcoat");
    if (ext) ext.setClearcoatNormalTexture(null).setClearcoatTexture(null).setClearcoatRoughnessTexture(null);
  }
  if (m.getName() === "Grill")
    m.setMetallicFactor(0.72).setRoughnessFactor(0.31).setBaseColorFactor([0.53, 0.55, 0.56, 1]);
  if (m.getName() === "Headlight_Glass")
    m.setBaseColorTexture(null)
      .setBaseColorFactor([0.52, 0.575, 0.627, 0.21])
      .setMetallicFactor(0.24)
      .setRoughnessFactor(0.13);
  if (m.getName() === "Tire")
    m.setMetallicRoughnessTexture(null)
      .setMetallicFactor(0.016)
      .setRoughnessFactor(0.78)
      .setNormalScale(0.73)
      .setBaseColorFactor([0.42, 0.43, 0.45, 1]);
  if (["Rim_Outter", "Brake_Rotor"].includes(m.getName())) {
    m.setBaseColorTexture(null)
      .setMetallicRoughnessTexture(null)
      .setBaseColorFactor([0.056, 0.062, 0.066, 1])
      .setMetallicFactor(0.49)
      .setRoughnessFactor(0.47);
  }
  if (m.getName() === "Suspension" || m.getName() === "Caliper")
    m.setBaseColorTexture(null).setBaseColorFactor([0.042, 0.046, 0.052, 1]).setRoughnessFactor(0.59);
  if (m.getName() === "Bumpers")
    m.setBaseColorFactor([...new T.Color(0x494c51).toArray(), 1])
      .setRoughnessFactor(0.38)
      .setMetallicFactor(0.25);
}
// Set the black, recessed lattice behind the existing chrome grille bars.
function grille(x, y) {
  return new T.Vector3(x, y, 2.337 - 0.41 * (y - 0.57) - 0.123 * x * x);
}
for (let i = -12; i <= 12; i++) {
  const x = i * 0.024;
  fins.push(new T.TubeGeometry(new T.LineCurve3(grille(x, 0.573), grille(x, 0.778)), 1, 0.0023, 5));
}
for (const y of [0.592, 0.632, 0.68, 0.734, 0.759]) {
  const p = Array.from({ length: 15 }, (_, i) => grille(0.302 * (i / 7 - 1), y));
  fins.push(new T.TubeGeometry(new T.CatmullRomCurve3(p), 14, 0.0035, 5));
}
for (const s of [-1, 1]) {
  // Fluted prismatic lenses and an amber corner at either end.
  for (let j = 0; j <= 28; j++) {
    const x = s * (0.415 + j * 0.0098);
    const path = Array.from({ length: 5 }, (_, i) => surface("Part8", 1, x, 0.597 + i * 0.036, 0.002));
    reflector.push(new T.TubeGeometry(new T.CatmullRomCurve3(path), 4, 0.001, 4));
  }
  // Raycast the lens surround from the original glass so its upper
  // corner and its lower shoulder follow the source W124 surface.
  const border = [
    [0.589, 0.355, 0.797],
    [0.596, 0.356, 0.812],
    [0.625, 0.364, 0.809],
    [0.65, 0.371, 0.806],
    [0.675, 0.379, 0.802],
    [0.7, 0.387, 0.798],
    [0.725, 0.395, 0.792],
    [0.738, 0.402, 0.788],
    [0.748, 0.407, 0.785],
    [0.754, 0.412, 0.779],
    [0.762, 0.422, 0.771],
    [0.767, 0.433, 0.762],
    [0.77, 0.454, 0.753],
  ];
  const surround = [];
  for (const [y, left] of border) surround.push(surface("Part8", 1, s * left, y, 0.003));
  for (let j = 1; j < 16; j++)
    surround.push(surface("Part8", 1, s * (0.454 + (0.299 * j) / 16), 0.77, 0.003));
  for (const [y, , right] of border.slice().reverse())
    surround.push(surface("Part8", 1, s * right, y, 0.003));
  for (let j = 1; j < 28; j++)
    surround.push(surface("Part8", 1, s * (0.797 - (0.442 * j) / 28), 0.589, 0.003));
  surround.push(surround[0].clone());
  curve(trim, surround, 0.0028, 81, 6);
  const edge = border.slice(0, -1).map(([y, , right]) => [y, right - 0.001]);
  amber.push(
    panel(
      edge.length - 1,
      14,
      (i, j) => {
        const [y, end] = edge[i];
        return surface("Part8", 1, s * (0.702 + ((end - 0.702) * j) / 14), y, 0.004);
      },
      s < 0,
    ),
  );
  // The fluted amber outer edge wraps around the reflector, unlike
  // the large flat indicator color of the supplied unfinished shell.
  const lensEdge = edge.slice(1, -1);
  amber.push(
    panel(
      lensEdge.length - 1,
      5,
      (i, j) => {
        const [y, end] = lensEdge[i];
        return surface("Part8", 1, s * (end - 0.02 + (0.019 * j) / 5), y, 0.006);
      },
      s < 0,
    ),
  );
  for (let i = 0; i < 10; i++) {
    const y = 0.609 + 0.013 * i;
    line("Part8", 1, 0.027, y, 0.003, 0.00055, clear, s * 0.74);
  }
  for (let j = 1; j <= 5; j++) {
    const x = s * (0.712 + 0.011 * j);
    const path = Array.from({ length: 5 }, (_, i) => surface("Part8", 1, x, 0.61 + i * 0.031, 0.003));
    reflector.push(new T.TubeGeometry(new T.CatmullRomCurve3(path), 4, 0.001, 5));
  }
  // Lamp optics behind the stock glass, modeled per reflector.
  for (const [x, y, z, w, h] of [
    [0.453, 0.676, 2.203, 0.052, 0.058],
    [0.6, 0.679, 2.187, 0.087, 0.069],
  ]) {
    const u = s * x;
    const axis = s * 0.23;
    const lens = (u) => Math.sign(u) * Math.abs(u) ** 0.59;
    const point = (r, a) =>
      new T.Vector3(w * r * lens(Math.cos(a)), h * r * lens(Math.sin(a)), 0.032 * (r * r - 1))
        .applyAxisAngle(new T.Vector3(0, 1, 0), axis)
        .add(new T.Vector3(u, y, z));
    optics.push(panel(7, 40, (i, j) => point(0.08 + (0.92 * i) / 7, j * 0.05 * Math.PI), true));
    const contour = Array.from({ length: 41 }, (_, j) => point(1, j * 0.05 * Math.PI));
    curve(reflector, contour, 0.002, 44, 5);
    optics.push(new T.SphereGeometry(1, 12, 8).scale(0.012, 0.012, 0.008).translate(u, y, z - 0.012));
    clear.push(new T.SphereGeometry(1, 12, 8).scale(0.014, 0.014, 0.009).translate(u, y, z - 0.004));
    for (let i = 1; i < 7; i++) {
      const px = s * (x - w * 0.92 + w * 0.23 * i);
      const cl = Array.from({ length: 5 }, (_, j) =>
        surface("Part8", 1, px, y - h * 0.78 + h * 0.39 * j, 0.0007),
      );
      curve(clear, cl, 0.0012, 5, 4);
    }
  }
  for (const y of [
    0.605, 0.61, 0.615, 0.622, 0.633, 0.642, 0.651, 0.657, 0.666, 0.673, 0.684, 0.696, 0.701, 0.713, 0.722,
    0.735,
  ]) {
    line("Part8", 1, 0.13, y, 0.0006, 0.00069, clear, s * 0.56);
  }
  // Body-seated weatherstrip and painted divider on the indicator.
  curve(
    trim,
    Array.from({ length: 6 }, (_, j) => surface("Part8", 1, s * 0.702, 0.585 + j * 0.035, 0.003)),
    0.0025,
    10,
  );
  // Hood seam on the straight upper edge of the light.
  line("Part8", 1, 0.125, 0.759, 0.002, 0.00135, reflector, s * 0.566);
}
// W124 monoblade and cowl at the base of the windshield.
const blade = Array.from({ length: 45 }, (_, i) =>
  surface("glass90", 1, -0.601 + i * 0.017, 1.017 - 0.016 * Math.sin((i * Math.PI) / 44), 0.006),
);
curve(trim, blade, 0.006, 44);
curve(
  fins,
  blade.map((p) => p.clone().add(new T.Vector3(0, 0.006, 0.004))),
  0.003,
  44,
  6,
);
curve(
  trim,
  [
    [-0.005, 0.966, 1.125],
    [-0.055, 0.995, 1.097],
    [-0.224, 1.012, 1.065],
  ],
  0.011,
  10,
);
trim.push(new RoundedBoxGeometry(0.084, 0.021, 0.072, 3, 0.009).rotateX(0.4).translate(-0.007, 0.97, 1.123));
line("glass90", 1, 0.619, 0.998, 0.002, 0.005, rubberDetail);
for (const y of [1.054, 1.1, 1.145, 1.19, 1.235, 1.28]) {
  line("glass90", -1, 0.485, y, 0.001, 0.0007, pillar);
}
trim.push(new RoundedBoxGeometry(0.206, 0.064, 0.039, 2, 0.016).translate(0, 1.255, 0.385));
trim.push(new T.CylinderGeometry(0.012, 0.012, 0.085, 8).translate(0, 1.322, 0.385));
// Gentle crown and broad port at the driver side of the dash.
upholstery.push(new RoundedBoxGeometry(1.44, 0.23, 0.36, 2, 0.091).rotateX(0.075).translate(0, 0.821, 0.772));
upholstery.push(new T.SphereGeometry(1, 24, 12).scale(0.226, 0.093, 0.188).translate(0.36, 0.924, 0.665));
trim.push(new RoundedBoxGeometry(0.369, 0.096, 0.06, 3, 0.029).rotateX(-0.117).translate(0.36, 0.926, 0.551));
upholstery.push(
  new RoundedBoxGeometry(0.265, 0.175, 0.849, 2, 0.052).rotateX(-0.089).translate(0, 0.562, 0.326),
);
trim.push(new T.TorusGeometry(0.175, 0.016, 8, 40).rotateX(-0.47).translate(0.36, 0.86, 0.477));
for (const i of [-1, 1]) {
  curve(
    trim,
    [
      [0.36 + i * 0.163, 0.889, 0.462],
      [0.36 + i * 0.108, 0.876, 0.468],
      [0.36 + i * 0.051, 0.865, 0.475],
    ],
    0.016,
    6,
    6,
  );
  curve(
    trim,
    [
      [0.36 + i * 0.111, 0.742, 0.538],
      [0.36 + i * 0.084, 0.782, 0.514],
      [0.36 + i * 0.04, 0.826, 0.494],
    ],
    0.016,
    6,
    6,
  );
}
trim.push(new RoundedBoxGeometry(0.164, 0.121, 0.088, 2, 0.041).rotateX(-0.47).translate(0.36, 0.86, 0.477));

for (const material of root.listMaterials())
  if (material.getName() === "Windshield") {
    material
      .setBaseColorTexture(null)
      .setBaseColorFactor([0.033, 0.05, 0.062, 0.54])
      .setAlphaMode("BLEND")
      .setDoubleSided(true)
      .setRoughnessFactor(0.16)
      .setMetallicFactor(0.38);
  }
for (const [name, parts, color, metal] of [
  ["W124_Sashes", sash, 0x454d59, 0.5],
  ["W124_Backing", backing, 0x0c0e10, 0.03],
  ["W124_Polish", polish, 0xc6cace, 0.72],
  ["W124_Socket", darkAlloy, 0x393e44, 0.49],
  ["W124_RedLens", red, 0x800617, 0.31],
  ["W124_TailDetail", tail, 0xbec1be, 0.3],
  ["W124_Optics", optics, 0x9da7b1, 0.79],
  ["W124_Clear", clear, 0xa3b2bd, 0.36],
  ["W124_Rubber", rubberDetail, 0x24272a, 0.03],
  ["W124_Heater", pillar, 0x202329, 0.1],
  ["W124_AlloyCaps", alloyCaps, 0x9ea2a4, 0.65],
  ["W124_DoorSeals", trim, 0x15181b, 0.15],
  ["W124_Brightwork", chrome, 0xb9c4cc, 0.8],
  ["W124_Lens", reflector, 0x8b959a, 0.64],
  ["W124_Amber", amber, 0xc04805, 0.15],
  ["W124_Cladding", cladding, 0x494c51, 0.25],
  ["W124_Fins", fins, 0x292b2e, 0.17],
  ["W124_Sidewalls", rubber, 0x1c1d1e, 0.02],
  ["W124_Cabin", upholstery, 0x282b2c, 0.02],
  ["W124_Fenders", piping, 0x1a1b1d, 0.34],
]) {
  const mat = doc
    .createMaterial(name)
    .setBaseColorFactor([...new T.Color(color).toArray(), 1])
    .setMetallicFactor(metal)
    .setRoughnessFactor(metal > 0.5 ? 0.27 : 0.52);
  if (name === "W124_Amber" || name === "W124_Lens") {
    mat
      .setAlphaMode("BLEND")
      .setBaseColorFactor([...new T.Color(color).toArray(), name === "W124_Amber" ? 0.57 : 0.48]);
  }
  if (["W124_RedLens", "W124_TailDetail", "W124_Clear", "W124_Heater"].includes(name))
    mat
      .setAlphaMode("BLEND")
      .setBaseColorFactor([...new T.Color(color).toArray(), name === "W124_Clear" ? 0.19 : 0.57]);
  if (name === "W124_Backing" || name === "W124_Sashes" || name === "W124_Sidewalls")
    mat.setDoubleSided(true);
  scene.addChild(
    doc
      .createNode(name)
      .setScale([512, 512, 512])
      .setMesh(doc.createMesh(name).addPrimitive(primitive(parts, mat))),
  );
}
await doc.transform(prune());
render.groups.paint.W124_Sashes = ["W124_Sashes"];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => a.map((_, i) => a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const filename = "candidate";
const decoded = await io.readBinary(await io.writeBinary(doc));
for (const m of decoded.getRoot().listMeshes())
  for (const p of m.listPrimitives()) {
    const v = p.getAttribute("POSITION"),
      n = p.getAttribute("NORMAL"),
      ia = p.getIndices();
    if (!n || !ia) continue;
    const ix = ia.getArray(),
      bad = [],
      clean = [];
    for (let i = 0; i < ix.length; i += 3) {
      const ids = Array.from(ix.subarray(i, i + 3)),
        [a, b, c] = ids.map((id) => v.getElement(id, []));
      const direction = cross(sub(b, a), sub(c, a));
      if (dot(direction, direction) < 1e-27) continue;
      clean.push(...ids);
      if (ids.reduce((s, id) => s + dot(direction, n.getElement(id, [])), 0) < 0) {
        const len = Math.hypot(...direction);
        bad.push({ i: clean.length - 3, ids, direction: direction.map((x) => x / len) });
      }
    }
    if (!bad.length && clean.length === ix.length) continue;
    // Preserve winding and all existing positions, material indices and UVs.
    // Split only offending triangle corners so neighboring vertex normals stay intact.
    const start = v.getCount(),
      count = start + 3 * bad.length;
    const next = count > 65535 ? new Uint32Array(clean) : new Uint16Array(clean);
    for (const semantic of p.listSemantics()) {
      const attr = p.getAttribute(semantic),
        src = attr.getArray(),
        dim = attr.getElementSize();
      const array = new src.constructor(count * dim);
      array.set(src);
      const clone = attr.clone().setArray(array);
      bad.forEach(({ ids, i, direction }, face) =>
        ids.forEach((old, j) => {
          const id = start + face * 3 + j;
          next[i + j] = id;
          if (semantic === "NORMAL") clone.setElement(id, direction);
          else array.set(src.subarray(old * dim, old * dim + dim), id * dim);
        }),
      );
      p.setAttribute(semantic, clone);
      if (attr.listParents().length === 1) attr.dispose();
    }
    ia.setArray(next);
    console.log(filename, p.getMaterial().getName(), bad.length);
  }

const output = await io.writeBinary(decoded);
render.version = hash(output).slice(0, 10);
const local = new URL("../../.local/", import.meta.url);
await mkdir(local, { recursive: true });
if (!(await lstat(local)).isDirectory()) throw new Error("Expected .local to be a private directory");
const dest = await mkdtemp(fileURLToPath(new URL("w124-", local)));
await writeFile(join(dest, "detailed.glb"), output, { flag: "wx" });
await writeFile(join(dest, "entry.json"), JSON.stringify(render, null, 2), { flag: "wx" });
console.log("W124 candidate", dest, hash(output), output.length, "bytes");
