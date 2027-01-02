import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";
import { Box3, Euler, Mesh, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { prepareVehicle, projectedBounds, releaseSource, showroom, showroomEye, SHOWROOM_DISTANCE } from "../app/garage/studio/model.ts";
import { fitPhoto, showroomScale } from "../app/garage/studio/photo-geometry.ts";
import { plateFaceDepth, plateSize } from "../app/garage/studio/plate.ts";

const stills = JSON.parse(await readFile(new URL("../../backend/vehicles/renders.json", import.meta.url)));

// Compare actual decoded mesh projections against independent WebP alpha samples.
async function matchStill(instance, asset) {
  const still = stills[asset.codes[0]];
  assert.equal(still.version,asset.version);
  assert.match(still.revision,/^[0-9a-f]{16}$/);
  const buffer = await readFile(new URL("../public"+still.image, import.meta.url));
  const {data,info:{width,height}} = await sharp(buffer).extractChannel("alpha").raw().toBuffer({resolveWithObject:true});
  let l=width, t=height, r=0, b=0;
  for (let i=0;i<data.length;i++) if (data[i]>=32) {
    const x=i%width, y=Math.floor(i/width);
    l=Math.min(l,x); t=Math.min(t,y);
    r=Math.max(r,x+1); b=y+1;
  }
  assert.ok(Math.min(l,t,width-r,height-b)>0, "still clips an edge");
  const { target, direction } = showroomEye(asset, instance.size.y);
  target.add(instance.origin);
  const bounds = projectedBounds(instance,direction,target);
  const up = new Vector3(0,1,0).addScaledVector(direction,-direction.y).normalize();
  const right = new Vector3().crossVectors(up, direction);
  const point = new Vector3();
  let top = Infinity, bottom = -Infinity, tires = -Infinity, tireX = 0;
  instance.model.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const wheel = Object.hasOwn(asset.groups.wheels, mesh.name);
    const positions = mesh.geometry.attributes.position;
    for (let i=0; i<positions.count; i++) {
      point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld).sub(target);
      const depth = SHOWROOM_DISTANCE - point.dot(direction);
      const y = -point.dot(up)/depth;
      top = Math.min(top,y);
      bottom = Math.max(bottom,y);
      if (wheel && y > tires) {
        tires = y;
        tireX = point.dot(right)/depth;
      }
    }
  });
  // A low splitter can project below every wheel. Sample the still at the tire itself.
  const focal = height / (2 * Math.tan((asset.fov ?? showroom.fov) * Math.PI / 360));
  const column = Math.floor(width / 2 + tireX * focal);
  assert.ok(Number.isFinite(tires) && column >= l && column < r, "visible tire");
  let tireRow = b;
  while (tireRow > t && data[(tireRow - 1) * width + column] < 32) tireRow--;
  assert.ok(tireRow > t, "tire is present in still");
  for (const [w,h] of [[1100,474],[739,354],[338,210],[1920,1046]]) {
    const framing = fitPhoto({width,height,bounds:[l,t,r,b]},w,h,{x:0,y:0,scale:1},true);
    const px = showroomScale(w,h,bounds.left,bounds.right,bounds.halfHeight);
    const meshWidth = (bounds.right-bounds.left)*px;
    const stillWidth = (r-l)*framing.width/width;
    assert.ok(Math.abs(meshWidth-stillWidth)<w*.006, "silhouette drift "+meshWidth+" vs "+stillWidth);
    assert.ok(Math.abs(w/2+bounds.left*px-framing.left-l*framing.width/width)<w*.006, "optical center");
    assert.ok(Math.abs(h/2-framing.top-framing.height/2)<1, "vertical center");
    const projected = Math.max(height/2-t,b-height/2)*framing.height/height;
    assert.ok(Math.abs(bounds.halfHeight*px-projected)<h*.02, "vertical silhouette extent");
    const sourceY = pixel => framing.top + pixel*framing.height/height;
    assert.ok(Math.abs((bottom-top)*px-sourceY(b)+sourceY(t))<h*.02, "vehicle height");
    assert.ok(Math.abs(h+(top+bottom)*px-sourceY(t)-sourceY(b))<h*.04, "silhouette center Y");
    assert.ok(Math.abs(h/2+tires*px-sourceY(tireRow))<h*.02, "tire baseline");
    assert.ok(meshWidth<=w*.743 && bounds.halfHeight*px <= h*.451);
  }
}

const catalog = (await Promise.all(["studio_assets","studies"].map(async file =>
  JSON.parse(await readFile(new URL("../../backend/vehicles/"+file+".json", import.meta.url)))))).flat();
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
    await matchStill(instance,asset);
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
    for (const finish of ["glossy", "metallic", "matte"]) {
      instance.applyPaint({ color: "#DA1637", finish });
      for (const [mesh, original, color] of protectedSlots) {
        assert.equal(mesh.material, original);
        assert.equal(mesh.material.color.getHex(), color);
      }
    }
    for (const side of ["plateFront", "plateRear"]) {
      const mount = asset.attachments[side];
      const angles = new Euler(...mount.rotation);
      const normal = new Vector3(0, 0, 1).applyEuler(angles);
      assert.ok(normal.z * (side === "plateFront" ? 1 : -1) > .9);
      const gaps = [];
      // Sample the narrower AM top and bottom edges as well as the original clearance envelope.
      const edge = plateSize("AM").height / 2;
      for (const x of [0, -.24, .24, -.135, .135, -.265, .265]) for (const y of [0, -edge, edge, -.078, .078, -.089, .089]) {
        const depth = Math.abs(y) === edge ? plateFaceDepth("AM") : .004;
        const origin = new Vector3(x, y, depth).multiplyScalar(mount.scale ?? 1)
          .applyEuler(angles).add(new Vector3(...mount.position)).addScaledVector(normal, .15);
        const ray = new Raycaster(origin, normal.clone().negate(), 0, .45);
        const hit = ray.intersectObject(instance.model)[0];
        gaps.push(hit ? Math.round((hit.distance - .15) * 1000) : Infinity);
      }
      assert.ok(gaps.every(gap => gap > 0) && Math.min(...gaps) <= 30, side + " clearance in mm " + gaps);
    }
  } finally {
    instance.dispose();
    releaseSource(scene);
  }
});
