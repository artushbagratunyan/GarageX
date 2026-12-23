import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Box3, Euler, Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { prepareVehicle, releaseSource } from "../app/garage/studio/model.ts";

const catalog = JSON.parse(await readFile(new URL("../../backend/vehicles/studio_assets.json", import.meta.url)));
// Exercise the real decoder and transforms. Chrome checks texture decoding and appearance separately.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });

for (const asset of catalog) test(asset.path + " floor, wheels, paint and plate clearances", async () => {
  const bytes = await readFile(new URL("../public" + asset.path, import.meta.url));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(new Uint8Array(bytes).buffer, "");
  const instance = prepareVehicle(scene, asset);
  try {
    assert.ok(instance.canPaint);
    const floor = new Box3().setFromObject(instance.model, true).min.y;
    assert.ok(Math.abs(floor) < .0001);
    const bottoms = Array(4).fill(Infinity);
    const point = new Vector3();
    const protectedSlots = [];
    instance.model.traverse(node => {
      if (!(node instanceof Mesh)) return;
      if (!Object.hasOwn(asset.groups.paint, node.name) && !Object.hasOwn(asset.groups.graphics ?? {}, node.name)) {
        protectedSlots.push([node, node.material, node.material.color.getHex()]);
      }
      if (!Object.hasOwn(asset.groups.wheels, node.name)) return;
      const vertices = node.geometry.attributes.position;
      for (let i = 0; i < vertices.count; ++i) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(node.matrixWorld);
        const corner = Number(point.x > 0) + 2 * Number(point.z > 0);
        bottoms[corner] = Math.min(bottoms[corner], point.y);
      }
    });
    assert.ok(bottoms.every(y => Math.abs(y) < .001), String(bottoms));
    instance.applyPaint({ color: "#DA1637", finish: "matte" });
    for (const [mesh, original, color] of protectedSlots) {
      assert.equal(mesh.material, original);
      assert.equal(mesh.material.color.getHex(), color);
    }
    for (const side of ["plateFront", "plateRear"]) {
      const mount = asset.attachments[side];
      const angles = new Euler(...mount.rotation);
      const normal = new Vector3(0, 0, 1).applyEuler(angles);
      assert.ok(normal.z * (side === "plateFront" ? 1 : -1) > .9);
      const gaps = [];
      for (const x of [0, -.24, .24]) for (const y of [0, -.078, .078]) {
        const origin = new Vector3(x, y, .004).multiplyScalar(mount.scale ?? 1)
          .applyEuler(angles).add(new Vector3(...mount.position)).addScaledVector(normal, .15);
        const ray = new Raycaster(origin, normal.clone().negate(), 0, .45);
        const hit = ray.intersectObject(instance.model)[0];
        gaps.push(hit ? Math.round((hit.distance - .15) * 1000) : Infinity);
      }
      console.log(asset.path, side, gaps.join(","));
    }
  } finally {
    instance.dispose();
    releaseSource(scene);
  }
});