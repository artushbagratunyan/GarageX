import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Box3, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const manifest = async file => JSON.parse(await readFile(
  new URL("../../backend/vehicles/" + file + ".json", import.meta.url)));
const models = [...await manifest("studies"), ...await manifest("studio_assets")];
const stills = await manifest("renders");

async function decode(code) {
  const matches = models.filter(row => row.codes.includes(code));
  assert.equal(matches.length, 1);
  const [row] = matches;
  assert.equal(row.id ?? code, code, "retain saved paint identity");
  const bytes = await readFile(new URL("../public" + row.path, import.meta.url));
  const sha = createHash("sha256").update(bytes).digest("hex");
  assert.equal(row.version, sha.slice(0, 10));
  assert.equal(stills[code].version, row.version);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(new Uint8Array(bytes).buffer, "");
  scene.updateMatrixWorld(true);
  return { row, scene, sha };
}

async function load(code) {
  const { row, scene, sha } = await decode(code);
  const wheels = Object.keys(row.groups.wheels).map(name =>
    new Box3().setFromObject(scene.getObjectByName(name), true));
  assert.equal(wheels.length, 4);
  for (const box of wheels) assert.ok(Math.abs(box.min.y - wheels[0].min.y) < 0.0001);
  return {row, scene, sha, wheels};
}

test("C190 preserves the artist mesh with subdued projector and brake materials", async () => {
  // The C190 groups wheels by material across both axles.
  const { scene, row } = await decode("mercedes-amg-gt-c190-2016");
  const lamp = scene.getObjectByName("Detail16").material;
  const disc = scene.getObjectByName("Wheels10").material;
  assert.ok(Math.max(...lamp.emissive.toArray()) < 0.1);
  assert.ok(disc.roughness >= 0.4 && Math.max(...disc.color.toArray()) < 0.25);
  const bytes = await readFile(new URL("../public" + row.path, import.meta.url));
  const binaryChunk = bytes.subarray(20 + bytes.readUInt32LE(12));
  assert.equal(createHash("sha256").update(binaryChunk).digest("hex"),
    "6016977e073016bdf50e22d2852149490681d57b080c2736a6878a51dd0fdda0");
});

test("E39 sunroof has a continuous pane in an actual opening, with no steel under the glass", async () => {
  const { scene } = await load("bmw-5-e39-2002-530i");
  const panel = scene.getObjectByName("RoofGlass");
  const steel = scene.getObjectByName("Paint");
  // Stay inside the weatherstrip. Include both long edges and the old fan's X.
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.3);
  for (let x = -360; x <= 360; x += 60) {
    for (let z = -380; z <= 40; z += 35) {
      ray.ray.origin.set(x / 1000, 1.6, z / 1000);
      const hits = ray.intersectObject(panel);
      assert.ok(hits.length && hits[0].normal.y > 0.9, `glass at ${x}, ${z}`);
      assert.equal(ray.intersectObject(steel).length, 0, `roof intrusion at ${x}, ${z}`);
    }
  }
  for (const [x, z] of [[-445,-165],[445,-165],[0,-450],[0,125]]) {
    ray.ray.origin.set(x / 1000, 1.6, z / 1000);
    assert.ok(ray.intersectObject(steel).length, "retain the steel perimeter");
    assert.equal(ray.intersectObject(panel).length, 0);
  }
});

test("E39 mirror caps curve smoothly on both sides and the trim clears the glass", async () => {
  const { scene } = await load("bmw-5-e39-2002-530i");
  const paint = scene.getObjectByName("Paint");
  const assembly = ["Mirror", "Post", "Paint", "Seal"].map(name => scene.getObjectByName(name));
  const front = new Raycaster(new Vector3(), new Vector3(0, 0, -1), 0, 0.23);
  const rear = new Raycaster(new Vector3(), new Vector3(0, 0, 1), 0, 0.23);
  // Sample the caps at 8 mm intervals across the old crease, inside the rolled lip.
  for (const side of [-1, 1]) {
    for (const y of [950, 967, 985, 1003, 1020]) {
      let previous, lastStep;
      for (let x = 859; x <= 955; x += 8) {
        const at = `${side * x}, ${y} mm`;
        front.ray.origin.set(side * x / 1000, y / 1000, 0.827);
        const [hit] = front.intersectObject(paint);
        assert.ok(hit, `missing mirror cap at ${at}`);
        hit.normal.transformDirection(paint.matrixWorld);
        if (previous) {
          const step = hit.point.z - previous.point.z;
          assert.ok(previous.normal.angleTo(hit.normal) < 0.18, `normal discontinuity at ${at}`);
          if (lastStep !== undefined) {
            assert.ok(Math.abs(step - lastStep) < 0.0015, `mirror crease at ${at}`);
          }
          lastStep = step;
        }
        previous = hit;
        rear.ray.origin.set(side * x / 1000, y / 1000, 0.5);
        assert.equal(rear.intersectObjects(assembly)[0]?.object.name, "Mirror", `occlusion at ${at}`);
      }
    }
  }
});

test("530i E39 preserves the facelift sedan envelope, axles and tire geometry", async () => {
  const { row, scene, wheels } = await load("bmw-5-e39-2002-530i");
  assert.equal(row.prototype, true);
  assert.deepEqual(Object.keys(row.groups.paint), ["Paint"]);
  for (const part of ["Halo", "Lens", "TailCover", "WheelAlloy", "SideGlass", "Chrome"]) {
    assert.ok(scene.getObjectByName(part)?.isMesh, part);
  }
  const mm = (value, target) => assert.ok(Math.abs(value * 1000 - target) < 1, String(target));
  const size = new Box3().setFromObject(scene, true).getSize(new Vector3());
  mm(size.z, 4775);
  mm(size.x, 1981); // measured including exterior mirrors
  mm(size.y, 1435);
  for (const wheel of wheels) {
    const { x, y, z } = wheel.getSize(new Vector3());
    mm(x, 225);
    mm(y, 654);
    mm(z, 654);
    mm(wheel.min.y, 0);
  }
  const centers = wheels.map(box => box.getCenter(new Vector3())).sort((a, b) => b.z - a.z);
  const [fl, fr, rl, rr] = centers;
  mm(fl.z - rl.z, 2830);
  mm(fr.z - rr.z, 2830);
  mm(Math.abs(fl.x - fr.x), 1512);
  mm(Math.abs(rl.x - rr.x), 1526);
});

test("W124 tires have smooth grounded outlines and the suspension stays neutral", async t => {
  // GLTFLoader needs a bitmap decoder for the embedded maps. Geometry tests only use the bindings.
  const { self, createImageBitmap } = globalThis;
  t.after(() => Object.assign(globalThis, { self, createImageBitmap }));
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });
  const { scene } = await decode("mercedes-e-class-w124-1994-e320");
  const tires = [], suspension = [];
  scene.traverse(mesh => {
    if (mesh.material?.name === "Tire") tires.push(mesh);
    if (mesh.material?.name === "Suspension") suspension.push(mesh);
  });
  assert.equal(suspension.length, 4);
  for (const { material, name } of suspension) {
    const rgb = material.color.toArray();
    assert.equal(material.map, null, `blue suspension texture on ${name}`);
    assert.ok(Math.max(...rgb) < 0.1 && Math.max(...rgb) - Math.min(...rgb) < 0.02, name);
  }
  assert.equal(tires.length, 4);
  const ground = [];
  for (const tire of tires) {
    const box = new Box3().setFromObject(tire, true);
    ground.push(box.min.y);
    const center = box.getCenter(new Vector3());
    const radius = box.max.y - center.y;
    const positions = tire.geometry.getAttribute("position");
    const point = new Vector3(), angles = [];
    // Restrict to the outer tread so rim and sidewall vertices cannot mask a flat spot.
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(tire.matrixWorld).sub(center);
      if (Math.hypot(point.y, point.z) > 0.996 * radius) angles.push(Math.atan2(point.z, point.y));
    }
    assert.ok(angles.length, tire.name);
    angles.sort((a, b) => a - b);
    angles.push(angles[0] + Math.PI * 2);
    for (let i = 1; i < angles.length; i++) {
      assert.ok(angles[i] - angles[i - 1] <= 0.056, `coarse tread segment on ${tire.name}`);
    }
  }
  assert.ok(Math.max(...ground) - Math.min(...ground) < 0.001, "all tires meet one plane");
});

test("the W211 has one verified mapping, with the original study in shared checkouts", async () => {
  const code = "mercedes-e-class-w211-2005-e320";
  const matches = models.filter(row => row.codes.includes(code));
  assert.equal(matches.length, 1);
  const [asset] = matches;
  if (asset.prototype) {
    assert.equal(asset.path, "/models/studies/" + code + ".glb");
    const bytes = await readFile(new URL("../public" + asset.path, import.meta.url));
    const digest = createHash("sha256").update(bytes).digest("hex");
    assert.equal(digest, "04e352a07d77316db22cc7f29da44d5bc8d71884d9bb64325f0a68413f4d0274");
    assert.equal(asset.version, digest.slice(0, 10));
    assert.equal(stills[code].version, asset.version);
    return;
  }
  // Local evaluation only. Keep the restoration and its renders out of Git.
  const { row, sha, scene } = await load(code);
  assert.equal(sha, "61c69960f77a82aea3bd389381704e7d5ead5c249ac315918f2cf05dc3cbf5fc");
  assert.equal(row.unfinished, true);
  assert.ok(!row.prototype);
  assert.deepEqual(row.groups.paint, { Coachwork: ["Coachwork"] });
  assert.deepEqual(row.capabilities, ["paint"]);
  for (const name of ["Rim", "Spokes", "Barrel", "Brake", "Caliper", "Glass"]) {
    assert.equal(scene.getObjectByName(name)?.material.name, name);
  }
  for (const name of ["Merc_TV", "szymonpasterczyk734"]) assert.ok(row.credit.author.includes(name));
  assert.equal(row.credit.license_url, "https://creativecommons.org/licenses/by/4.0/");
});
