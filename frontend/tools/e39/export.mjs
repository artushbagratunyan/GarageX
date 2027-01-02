// E39 only. No sweep, regeneration, UV edits or re-serialization of other studies.
import { createHash } from "node:crypto";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt,weld } from "@gltf-transform/functions";
import {MeshoptEncoder,MeshoptDecoder} from "meshoptimizer";
import {part,batches,front,rear} from "./geometry.mjs";
import {addWheels,wheelMaterials} from "./wheels.mjs";
import {panels} from "./panels.mjs";
import {roof} from "./roof.mjs";
import {fascia} from "./fascia.mjs";

const code="bmw-5-e39-2002-530i";
const vehicles=new URL("../../../backend/vehicles/",import.meta.url);
const registry=new URL("studies.json",vehicles);
const raw=readFileSync(registry,"utf8");
const entries=JSON.parse(raw);
const match=entries.filter(a=>a.codes.includes(code));
const artists=JSON.parse(readFileSync(new URL("studio_assets.json",vehicles)));
if(match.length!==1||artists.some(a=>a.codes.includes(code))||!match[0].prototype)throw Error("Expected one prototype");
const row=match[0];
const target=new URL("../../public/models/studies/"+code+".glb",import.meta.url);
const digest=data=>createHash("sha256").update(data).digest("hex");
if(digest(readFileSync(target)).slice(0,10)!==row.version)throw Error("E39 source bytes do not match registry");
const materials={
  Paint:["B8BDC6",.76,.291],Liner:["101114",0,.91],Gap:["080A0C",.09,.54],Seal:["101216",.08,.59],
  Recess:["71767e",.42,.46],Post:["12151a",.14,.27],Trim:["424750",.6,.35],Chrome:["c3c9ce",.91,.157],
  SideGlass:["162432",.27,.089,.565],Screen:["192937",.35,.086,.48],BackGlass:["141f2a",.23,.109,.67],
  RoofGlass:["101620",.28,.10],Mirror:["a7b8cb",.83,.128],Seats:["76797C",0,.76],Headrests:["727578",0,.74],Steering:["202124",.07,.49],Cabin:["23262b",0,.75],
  Void:["08090c",.02,.84],Grille:["16191c",.27,.39],Slat:["424752",.45,.34],Optic:["999eac",.93,.19],
  Reflector:["adafb6",.89,.226],Halo:["c2cacc",.47,.236,1,"282425"],Prism:["bbbdc1",.79,.27],
  Beam:["253c50",.52,.073],Lens:["334047",.27,.088,.375],Crystal:["9cabbf",.42,.125,.45],
  Amber:["763f20",.38,.27],Flute:["985e2c",.52,.25],TailCover:["990e15",.23,.092,.27],Ruby:["940911",.42,.2,1,"260206"],
  DarkRed:["5c0511",.35,.22],BrightRed:["C50818",.45,.17,1,"260409"],ClearTail:["A7AEB5",.67,.193],
  Badge:["0e1014",.34,.26],BadgeWhite:["efefef",.3,.27],BadgeBlue:["157ecd",.28,.32],BadgeRim:["cdd2de",.95,.19],
  ...wheelMaterials,
};
const groups={lights:{},trim:{},paint:{},wheels:{},glass:{},brakes:{},badges:{},Cabin:{},Headrests:{},Seats:{},Steering:{}};
const model=new T.Group();
panels();roof();fascia();addWheels(part,front/1000,rear/1000);
function pack(group){
  const hasUV=group.some(g=>g.attributes.uv);
  const list=group.map(g=>{
    const geo=g.index?g.toNonIndexed():g;
    if(hasUV && !geo.attributes.uv)geo.setAttribute("uv",new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    return geo;
  });
  const geo=mergeGeometries(list);
  const {position:p,normal:n}=geo.attributes;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3();
  const index=[];
  for(let i=0;i<p.count;i+=3){
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
    const fn=b.sub(a).cross(c.sub(a));
    if(!Number.isFinite(fn.lengthSq()))throw Error("Non-finite surface");
    if(fn.lengthSq()<1e-21)continue;
    fn.normalize();
    for(let j=i;j<i+3;j++){
      normal.fromBufferAttribute(n,j);
      if(!(normal.lengthSq()>.01))normal.copy(fn);
      normal.normalize();n.setXYZ(j,normal.x,normal.y,normal.z);
      index.push(j);
    }
  }
  geo.setIndex(index);
  return geo.toNonIndexed();
}
// Consolidate equivalent opaque slots. Keep all movable, glass and
// paintable targets independent, including each tire contact group.
const shared={WheelCap:"Post",WheelWell:"Liner",WheelBright:"Chrome",WheelBolt:"Trim",
  WheelBadgeBlue:"BadgeBlue",WheelBadgeWhite:"BadgeWhite",Slat:"Trim",
  Prism:"Reflector"};
for(const [from,to] of Object.entries(shared)){
  batches.get(to).push(...batches.get(from));
  batches.delete(from);
}
for(const [name,group] of batches){
  const [color,metalness,roughness,opacity=1,emissive="000000"]=materials[name];
  const material=new T.MeshStandardMaterial({name,color:"#"+color,metalness,roughness,opacity,emissive:"#"+emissive,transparent:opacity<1,side:T.DoubleSide});
  const geo=pack(group);
  // The study is entirely physical geometry. Keep authored UVs for mapped
  // materials, omit unused channels from the current texture-free export.
  if(!material.map&&!material.normalMap&&!material.roughnessMap)geo.deleteAttribute("uv");
  const mesh=new T.Mesh(geo,material);mesh.name=name;model.add(mesh);
  const slot=Object.hasOwn(groups,name)?name:name==="Paint"?"paint":name.startsWith("Tire")?"wheels":/Glass|Screen/.test(name)?"glass":/Badge/.test(name)?"badges":/Wheel(Cast|Steel)/.test(name)?"brakes":/Optic|Halo|Amber|Flute|Lens|Beam|Tail|Ruby|Red|Crystal|Reflector/.test(name)?"lights":/Chrome|Grille|Seal|Trim/.test(name)?"trim":null;
  if(slot)groups[slot][name]=[name];
}
const bounds=new T.Box3().setFromObject(model,true);
console.log("bounds",bounds.min.toArray(),bounds.max.toArray());
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend();}};
const data=await new GLTFExporter().parseAsync(model,{binary:true});
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.encoder":MeshoptEncoder,"meshopt.decoder":MeshoptDecoder});
const doc=await io.readBinary(new Uint8Array(data));
doc.getRoot().getAsset().extras={creator:"GarageX",prototype:true,reference:row.credit.url,description:"2002 530i E39 sedan. Revised door mirrors, lights, bumpers and cabin. Original section and panel study, Style 82 wheels."};
await doc.transform(weld(),meshopt({encoder:MeshoptEncoder,level:"medium",quantizePosition:16,quantizeNormal:12}));
// Quantization can merge adjacent coordinates at the tips of revolved
// surfaces. Test in the final attribute space, after the meshopt transform.
function cleanQuantized(primitive){
  const indices=primitive.getIndices();
  const src=indices.getArray(),dst=new src.constructor(src.length);
  const position=primitive.getAttribute("POSITION");
  const normals=primitive.getAttribute("NORMAL");
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const tmp=[],n=new T.Vector3(),sum=new T.Vector3();
  let count=0;
  for(let k=0;k<src.length;k+=3){
    const i=src[k],j=src[k+1],l=src[k+2];
    a.fromArray(position.getElement(i,tmp));
    b.fromArray(position.getElement(j,tmp));
    c.fromArray(position.getElement(l,tmp));
    const cross=b.sub(a).cross(c.sub(a));
    if(cross.lengthSq()<1e-27)continue;
    sum.fromArray(normals.getElement(i,tmp));
    sum.add(n.fromArray(normals.getElement(j,tmp)));
    sum.add(n.fromArray(normals.getElement(l,tmp)));
    const reverse=cross.dot(sum)<0;
    dst[count++]=i;dst[count++]=reverse?l:j;dst[count++]=reverse?j:l;
  }
  indices.setArray(dst.slice(0,count));
}
for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives())cleanQuantized(p);
const bytes=await io.writeBinary(doc);
const decoded=(await io.readBinary(bytes)).getRoot();
const tris=decoded.listMeshes().reduce((sum,m)=>sum+m.listPrimitives()[0].getIndices().getCount()/3,0);
const nodes=new Map(decoded.listNodes().map(n=>[n.getName(),n.getMesh()?.listPrimitives()[0].getMaterial().getName()]));
for(const group of Object.values(groups))for(const [name,[mat]] of Object.entries(group))if(nodes.get(name)!==mat)throw Error("Unbound "+name);
const k=4.8/(bounds.max.z-bounds.min.z), center=(bounds.max.z+bounds.min.z)/2;
const mount=(y,z)=>({node:"root",position:[0,y*k,(z-center)*k],rotation:[0,z>0?0:Math.PI,0],scale:.865});
const entry={...row,original:{color:"#B8BDC6",finish:"metallic"},version:digest(bytes).slice(0,10),groups,attachments:{plateFront:mount(.448,2.392),plateRear:mount(.754,-2.285)}};
const updated=raw.replace(/^[ \t]*\{"codes":\["bmw-5-e39-2002-530i"\].*$/m,m=>"  "+JSON.stringify(entry)+(m.trimEnd().endsWith(",")?",":""));
if(JSON.stringify(JSON.parse(updated))!==JSON.stringify(entries.map(e=>e===row?entry:e)))throw Error("Unexpected registry change");
// The review export never touches the installed GLB, studies or previews.
if (process.argv.length===3 && process.argv[2]==="--candidate") {
  const folder=new URL("../../../.local/wave56/final-refinement/e39/",import.meta.url);
  mkdirSync(folder,{recursive:true});
  writeFileSync(new URL("candidate.glb",folder),bytes);
  writeFileSync(new URL("candidate.json",folder),JSON.stringify(entry,null,2)+"\n");
} else if (process.argv.length===2) {
  writeFileSync(target,bytes);
  writeFileSync(registry,updated);
} else throw Error("Usage: node tools/e39/export.mjs [--candidate]");
console.log(code,digest(bytes),bytes.length,tris,"triangles",nodes.size,"nodes");
