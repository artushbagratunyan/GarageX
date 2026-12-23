import assert from "node:assert/strict";
import test from "node:test";
import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture, Vector3 } from "three";
import { prepareVehicle, releaseSource } from "../app/garage/studio/model.ts";
import { colors } from "../app/garage/studio/copy.ts";

const asset = {
  groups: { paint: { shell: ["paint"] } }, scale: 1, rotation: [0, 0, 0], capabilities: ["paint"],
};

function sample() {
  const source = new Group();
  const original = new MeshStandardMaterial({ name: "paint", map: new Texture() });
  const trim = new MeshStandardMaterial({ name: "badge" });
  const shell = new Mesh(new BoxGeometry(4, 1, 2), [original, trim]);
  shell.name = "shell";
  source.add(shell);
  for (const name of ["glass", "tyre", "wheel", "lights", "trim", "brake", "carbon", "interior"]) {
    const excluded = new Mesh(shell.geometry, original);
    excluded.name = name;
    source.add(excluded);
  }
  return { original, source, trim };
}

test("paint is isolated by mesh, material slot and instance", () => {
  const { source, original, trim } = sample();
  const a = prepareVehicle(source, asset);
  const b = prepareVehicle(source, asset);
  const body = a.model.getObjectByName("shell").material[0];
  const finishes = new Set();
  for (const finish of ["metallic", "matte", "glossy"]) {
    a.applyPaint({ color: "#C1121F", finish });
    assert.equal(body.color.getHexString(), "c1121f");
    assert.equal(body.map, original.map);
    finishes.add([body.roughness, body.metalness, body.clearcoat].join("/"));
  }
  assert.equal(finishes.size, 3);
  assert.equal(original.color.getHexString(), "ffffff");
  assert.equal(b.model.getObjectByName("shell").material[0].color.getHexString(), "ffffff");
  assert.equal(a.model.getObjectByName("shell").material[1], trim);
  for (const excluded of source.children.slice(1)) {
    assert.equal(a.model.getObjectByName(excluded.name).material, original);
  }
  let drops = 0;
  original.map.addEventListener("dispose", () => drops++);
  a.dispose();
  assert.equal(drops, 0);
  b.dispose();
  releaseSource(source);
  assert.equal(drops, 1);
});

test("bounding box normalization and missing material behavior", () => {
  const { source } = sample();
  source.position.set(-85, 6, 30);
  const instance = prepareVehicle(source, { ...asset, groups: { paint: { shell: ["missing"] } } });
  assert.equal(instance.canPaint, false);
  const box = new Box3().setFromObject(instance.model);
  assert.ok(Math.abs(box.min.y) < 1e-6);
  assert.ok(Math.abs(box.getCenter(new Vector3()).x) < 1e-6);
  assert.ok(Math.abs(instance.size.x - 4.8) < 1e-6);
  assert.throws(() => prepareVehicle(new Group(), asset));
});

test("solid and livery swap only the reviewed UV surface and preserve source textures", () => {
  const {source} = sample();
  const art = new MeshStandardMaterial({ name: "decal", map: new Texture() });
  for (const name of ["FactoryLivery", "badge"]) {
    const mesh = new Mesh(new BoxGeometry(), art);
    mesh.name = name;
    source.add(mesh);
  }
  const manifest = { ...asset, capabilities: ["paint","m_performance"],
    groups: { ...asset.groups, graphics: { FactoryLivery: ["decal"] } } };
  const a = prepareVehicle(source, manifest);
  const panel = a.model.getObjectByName("FactoryLivery");
  for (const finish of ["glossy","metallic","matte"]) {
    a.applyPaint({ color: "#C1121F", finish });
    assert.equal(panel.material, a.model.getObjectByName("shell").material[0]);
    assert.equal(panel.visible, true);
    assert.equal(source.getObjectByName("FactoryLivery").material, art);
    assert.equal(a.model.getObjectByName("badge").material, art);
    a.applyPaint({ color: "#151515", finish, appearance: "m_performance" });
    assert.equal(panel.material, art);
    assert.ok(art.map);
  }
  assert.equal(prepareVehicle(sample().source, manifest).canPaint, false);
  a.dispose();
  releaseSource(source);
});

test("twelve distinct opaque paint options", () => {
  assert.equal(new Set(colors.map(([, hex]) => hex)).size, 12);
  for (const [, hex] of colors) assert.match(hex, /^#[0-9A-F]{6}$/);
});
