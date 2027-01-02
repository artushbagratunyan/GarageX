// Offline build of static alpha masks and lightweight, consistently framed cards.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { references } from "../app/garage/studio/photo-geometry.ts";

const pub = fileURLToPath(new URL("../public", import.meta.url));
const base = pub+"/studio/";
const readJSON = async name => JSON.parse(await readFile(new URL("../../backend/vehicles/"+name+".json",import.meta.url)));
await mkdir(base+"thumbs",{recursive:true});
const renders = await readJSON("renders"), photos = await readJSON("references");
const selected = process.argv.slice(2).filter(arg=>!arg.startsWith("--"));
for (const code of selected) if (!renders[code] && !photos[code]) throw Error("Unknown vehicle: "+code);

// The automatic mask missed the GT3 RS wing and cut through its windscreen.
// Keep the narrow openings below the wing and all original source coordinates.
const gt3 = "porsche-911-992-gt3-rs-2023";
const wing = [
  "M128 402 Q121 305 152 258 Q172 210 231 205 L265 174 Q305 121 352 102 L389 86 L394 92",
  "Q485 71 637 81 Q734 86 767 110 Q813 132 877 213 L887 215 Q874 191 884 182 Q892 175 913 182",
  "Q937 189 936 206 L934 221 Q1010 227 1042 242 Q1082 257 1097 297 L1124 348 Q1136 361 1135 382",
  "L1136 471 L1151 476 L1148 485 L1087 497 Q1070 521 1028 521 L956 521 L948 503 L605 504",
  "Q601 536 552 534 L445 533 Q416 537 400 491 L287 470 L280 488 Q264 499 170 494 Q134 489 128 402 Z",
  "M294 146 L290 125 L142 128 L141 142 Q118 142 112 136 L102 108 L103 85 Q119 82 140 96 L141 100",
  "L262 101 Q253 91 270 84 Q296 84 298 101 L350 102 L322 125 L303 125 L305 141 Z",
].join(" ");
for(const name of selected.length ? selected.filter(code=>code===gt3) : ["brz","gr86",gt3]) {
  const path = "/catalog/"+name+".webp", image=sharp(pub+path);
  const {width,height} = await image.metadata();
  const outline = name === gt3 ? wing : references[path].outline;
  const mask=Buffer.from('<svg width="'+width+'" height="'+height+'"><path d="'+outline+'"/></svg>');
  await image.ensureAlpha().composite([{input:mask,blend:"dest-in"}]).webp({quality:96}).toFile(base+name+".webp");
}

// Remove isolated mask specks, and close small holes inside windscreens.
// Use a four-connected flood fill. Only change alpha, never reconstruct pixels.
function cleanup(data,w,h){
  const visited=new Uint8Array(w*h), queue=new Uint32Array(w*h);
  for(let i=0;i<w*h;i++){
    if(visited[i])continue;
    const opaque=data[i*4+3]>=30;
    let start=0,end=1,edge=false;
    queue[0]=i;visited[i]=1;
    function visit(j){
      if(visited[j]||opaque!==(data[j*4+3]>=30))return;
      queue[end++]=j;visited[j]=1;
    }
    while(start<end){
      const j=queue[start++],x=j%w;
      if(x===0||x===w-1||j<w||j>=w*(h-1))edge=true;
      if(x>0)visit(j-1);
      if(x<w-1)visit(j+1);
      if(j>=w)visit(j-w);
      if(j<w*(h-1))visit(j+w);
    }
    if(opaque?end<w*h*.00045:(!edge&&end<w*h*.008)){
      for(let k=0;k<end;k++)data[queue[k]*4+3]=opaque?0:255;
    }
  }
}
if(process.argv.includes("--clean-fresh-masks")){
  for(const path of new Set(Object.values(photos).map(p=>pub+p.image.replace("/catalog/","/studio/")))){
    if (path.endsWith("/"+gt3+".webp") || selected.length && !selected.some(code=>path.endsWith("/"+code+".webp"))) continue;
    const {data,info}=await sharp(await readFile(path)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    cleanup(data,info.width,info.height);
    await writeFile(path,await sharp(data,{raw:info}).webp({quality:96}).toBuffer());
  }
}

const sources = new Set(selected.length ? [] : ["/studio/brz.webp","/studio/gr86.webp"]);
for (const code of selected.length ? selected : Object.keys({...photos,...renders})) {
  sources.add(renders[code]?.image ?? photos[code].image.replace("/catalog/","/studio/"));
}
for(const src of sources){
  const buf=await sharp(pub+src).trim({threshold:20}).png().toBuffer();
  await sharp(buf).resize(512,248,{fit:"contain",background:"#00000000"}).extend({top:18,bottom:18,left:14,right:14,background:"#00000000"})
    .webp({quality:84}).toFile(base+"thumbs/"+src.split("/").at(-1));
}
console.log("Built",sources.size,"transparent cards.");
