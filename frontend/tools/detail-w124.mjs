// Non-destructive trim pass for OverLord's unfinished W124. Always start
// from the preserved, attributed Wave 5 shell, never from an earlier pass.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const dir = new URL("../public/models/e-class-w124/",import.meta.url);
const bytes = new Uint8Array(await readFile(new URL("studio.glb", dir)));
const hash = data => createHash("sha256").update(data).digest("hex");
if (!hash(bytes).startsWith("622d6921d7")) throw Error("Recalibrate W124 trim for this shell");
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({"meshopt.decoder":MeshoptDecoder,"meshopt.encoder":MeshoptEncoder});
const doc = await io.readBinary(bytes);
const root = doc.getRoot();
const buffer = root.listBuffers()[0];
const scene = root.listScenes()[0];
// Geometry probes need positions only. NodeIO retains the embedded textures.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1,height:1});
const {scene:body} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer,"");
body.updateMatrixWorld(true);
const panels = [body.getObjectByName("paint58"),body.getObjectByName("glass90")];
body.traverse(node=>{if(node.material?.name==="Bumpers") panels.push(node);});
for (const panel of panels) panel.material.side = T.DoubleSide;
const ray = new T.Raycaster(new T.Vector3(),new T.Vector3(-1,0,0));
const scale = 204.046;
function sidePoint(sign,z,y,offset=.004) {
  ray.ray.origin.set(400, y*scale+.74, z*scale-4.16);
  const hit = ray.intersectObjects(panels).find(hit=>hit.point.x>90);
  if (!hit) throw Error("Outside shell "+[z,y]);
  return new T.Vector3(sign*(hit.point.x/scale+offset),y,z);
}
const trim=[], chrome=[], upholstery=[], piping=[];
for (const s of [-1,1]) {
  function strip(pieces, path, radius, offset) {
    const samples=[];
    for(let i=1;i<path.length;i++){
      const [z,y]=path[i-1], [u,v]=path[i];
      const count=Math.ceil(Math.hypot(z-u,y-v)*14);
      for(let j=0;j<count;j++) samples.push(sidePoint(s,z+(u-z)*j/count,y+(v-y)*j/count,offset));
    }
    samples.push(sidePoint(s,...path.at(-1),offset));
    pieces.push(new T.TubeGeometry(new T.CatmullRomCurve3(samples),samples.length*2,radius,7));
  }
  // Four separate door outlines and the W124 lower protective panels.
  for (const seam of [
    [[-1.14,.93],[-1.13,.77],[-.94,.64],[-.856,.46],[-.846,.344]],
    [[-.365,.936],[-.351,.69],[-.338,.34]],
    [[.795,.925],[.775,.756],[.778,.34]],
  ]) strip(trim,seam,.0046);
  strip(trim,[[-.846,.344],[.78,.34]],.007);
  for(const pair of [[-2.14,-1.64],[-.878,1.145],[1.94,2.13]]){
    strip(trim,pair.map(z=>[z,.535]),.017);
    strip(chrome,pair.map(z=>[z,.548]),.005,.017);
  }
  strip(trim,[[-1.12,.928],[-.76,1.27],[-.68,1.322],[-.34,1.346],[.185,1.319],[.78,.928],[-1.12,.928]],.014);
  strip(chrome,[[-1.15,.919],[-.37,.923],[.786,.913]],.007,.012);
  strip(trim,[[-.37,.932],[-.403,1.341]],.029);
  strip(trim,[[-.838,.93],[-.847,1.178]],.009);
  for(const z of [-.873,-.184]){
    const p=sidePoint(s,z,.824);
    trim.push(new T.SphereGeometry(1,20,8).scale(.016,.029,.097).translate(...p));
    strip(chrome,[[z-.076,.823],[z,.831],[z+.079,.83]],.011,.021);
  }
  for(const axle of [-1.24,1.553]){
    // Follow the rounded lip, keeping a dark liner behind the tire.
    const curve=[];
    for(let j=0;j<=34;j++){
      const a=Math.PI*j/34;
      const y=.329+.373*Math.sin(a), z=axle+.383*Math.cos(a);
      ray.ray.origin.set(400,y*scale+.74,z*scale-4.16);
      const hit=ray.intersectObjects(panels).find(h=>h.point.x>130);
      curve.push(new T.Vector3(s*(hit?hit.point.x/scale:.885),y,z));
    }
    piping.push(new T.TubeGeometry(new T.CatmullRomCurve3(curve),56,.013,8));
    trim.push(new T.CylinderGeometry(.362,.362,.024,52).rotateZ(Math.PI/2).translate(s*.636,.37,axle));
  }
  for(const z of [-.75,.15]){
    upholstery.push(new T.SphereGeometry(1,20,10).scale(.23,.29,.084).rotateX(-.15).translate(s*.368,.801,z));
    upholstery.push(new T.SphereGeometry(1,16,8).scale(.138,.108,.063).translate(s*.368,1.11,z-.048));
  }
}
upholstery.push(new T.BoxGeometry(1.44,.18,.32).translate(0,.819,.75));
trim.push(new T.TorusGeometry(.172,.017,8,36).rotateX(-.47).translate(.36,.86,.477));
for (const material of root.listMaterials()) if (material.getName()==="Windshield") {
  material.setBaseColorTexture(null).setBaseColorFactor([.028,.046,.067,.74])
    .setAlphaMode("BLEND").setDoubleSided(true).setRoughnessFactor(.16).setMetallicFactor(.38);
}
for (const [name,parts,color,metal] of [
  ["W124_DoorSeals",trim,0x15181b,.15],["W124_Brightwork",chrome,0xb9c4cc,.8],
  ["W124_Cabin",upholstery,0x343538,.02],["W124_Fenders",piping,0x3a3e42,.34],
]){
  const geometry=mergeGeometries(parts.map(g=>g.toNonIndexed())).scale(scale,scale,scale).translate(0,.74,-4.16);
  const mat=doc.createMaterial(name).setBaseColorFactor([...new T.Color(color).toArray(),1])
    .setMetallicFactor(metal).setRoughnessFactor(metal>.5?.27:.52);
  const primitive=doc.createPrimitive().setMaterial(mat);
  for(const key of ["position","normal"]) primitive.setAttribute(key.toUpperCase(),
    doc.createAccessor().setType("VEC3").setBuffer(buffer).setArray(geometry.attributes[key].array));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)));
}
const output = await io.writeBinary(doc);
// This earlier study is useful for comparisons. Never replace the registered refinement.
const review = new URL("../../.local/wave56/", import.meta.url);
await mkdir(review, {recursive:true});
await writeFile(new URL("w124-comparison.glb",review),output,{flag:"wx"});
console.log(hash(output),output.length);
