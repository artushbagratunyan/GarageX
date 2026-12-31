import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Box3, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const manifest = async file => JSON.parse(await readFile(
  new URL("../../backend/vehicles/" + file + ".json", import.meta.url)));
const models = [...await manifest("studies"), ...await manifest("studio_assets")];
const stills = await manifest("renders");

async function load(code) {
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
  const wheels = Object.keys(row.groups.wheels).map(name =>
    new Box3().setFromObject(scene.getObjectByName(name), true));
  assert.equal(wheels.length, 4);
  for (const box of wheels) assert.ok(Math.abs(box.min.y - wheels[0].min.y) < 0.0001);
  return {row, scene, sha, wheels};
}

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

const s600 = "mercedes-s-class-w140-1997-s600";
test("S600 long wheelbase preserves track, tire dimensions, cabin and optics", async () => {
  const { row, scene, wheels } = await load(s600);
  assert.equal(row.prototype, true);
  assert.deepEqual(row.groups.paint, { Paint: ["Paint"] });
  for (const name of ["Seat", "Cabin", "Alloy", "Reflector", "Lens", "SideGlass"]) {
    assert.equal(scene.getObjectByName(name)?.material.name, name);
  }
  const mm = (value, target) => assert.ok(Math.abs(value * 1000 - target) < 1, value + " m vs " + target + " mm");
  const size = new Box3().setFromObject(scene, true).getSize(new Vector3());
  mm(size.z, 5213);
  mm(size.y, 1482);
  for (const wheel of wheels) {
    const tire = wheel.getSize(new Vector3());
    mm(tire.x, 235);
    mm(tire.y, 688.4);
    mm(wheel.min.y, 0);
  }
  const [fl, fr, rl, rr] = wheels.map(box => box.getCenter(new Vector3())).sort((a, b) => b.z - a.z);
  mm(fl.z - rl.z, 3140);
  mm(fr.z - rr.z, 3140);
  mm(Math.abs(fl.x - fr.x), 1606);
  mm(Math.abs(rl.x - rr.x), 1579);
});
