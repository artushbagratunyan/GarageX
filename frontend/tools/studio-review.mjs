// Local-only QA. Generate a browseable index and paired contact sheets from
// successful Playwright batches. Never place personalized captures in public.
import { existsSync } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const folder=fileURLToPath(new URL("../../.local/w55/current/",import.meta.url));
const manifests = (await Promise.all(["studies","studio_assets"].map(async name=>
  JSON.parse(await readFile(new URL("../../backend/vehicles/"+name+".json",import.meta.url),"utf8"))))).flat();
const groups=(await readdir(folder)).filter(f=>/^batch-\d\d\.txt$/.test(f)).sort();
const pages=[], summary={};
let pairCount=0, total=0;
const escape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
for(const file of groups){
  const batch=file.slice(0,-4);
  const codes=(await readFile(join(folder,file),"utf8")).trim().split(/\s+/);
  const measurements=JSON.parse(await readFile(join(folder,batch+".json"),"utf8"));
  total+=codes.length;
  Object.assign(summary,measurements);
  const columns=["2D","3D","Painted 2D","Painted 3D","Front","Rear","Phone 2D","Phone 3D"];
  const W=210,H=116,images=[],out=join(folder,batch+".jpg");
  const makeSheet=!existsSync(out)||process.argv.includes("--refresh");
  for(const [i,code] of codes.entries()){
    if(!/^[a-z0-9-]+$/.test(code)) throw Error("Unexpected vehicle code");
    const asset=manifests.find(a=>a.codes.includes(code));
    const label=asset?.prototype?"Prototype":asset?.unfinished?"Unfinished":asset?"Licensed exterior":"Photo only";
    const title=code+" · "+label;
    const views=asset?["default-still","default-live","painted-still","painted-live","front","rear","mobile-still","mobile-live"]:
      ["photo","mobile-photo"];
    const captures=asset?[...views,"left","right","backQuarter","quarter","showroom","default","paint","phone"]:views;
    if(asset) for (const mode of ["default","painted","mobile"]){
      if(!measurements[code+"-"+mode]) throw Error("Missing measurement for "+code);
      pairCount++;
    }
    const links=captures.map(view=>{
      const src=code+"-"+view+".jpg";
      if(!existsSync(join(folder,src))) throw Error("Missing "+src);
      return '<a href="'+src+'"><img loading="lazy" src="'+src+'" alt="'+view+'"><br>'+view+'</a>';
    });
    pages.push('<section id="'+code+'"><h2>'+title+'</h2><div>'+links.join("")+'</div></section>');
    if(!makeSheet)continue;
    const top=i*(H+28);
    const cells=asset?columns:["2D","Phone"];
    const captions=cells.map((s,k)=>'<text x="'+(k*W+W-6)+'" y="18" text-anchor="end" fill="#d8d9df" font-size="12">'+s+'</text>').join("");
    images.push({input:Buffer.from('<svg width="'+(W*8)+'" height="27">'+captions+'<text x="5" y="18" font-size="10" fill="white">'+escape(code)+'</text></svg>'),left:0,top});
    for(const [k,name] of views.entries()){
      const input=await sharp(join(folder,code+"-"+name+".jpg")).resize(W,H,{fit:"contain",background:"#141519"}).toBuffer();
      images.push({input,left:k*W,top:top+27});
    }
  }
  if(makeSheet)await sharp({create:{width:W*8,height:codes.length*(H+28),channels:3,background:"#1c1d21"}})
    .composite(images).jpeg({quality:92}).toFile(out);
}
const results=Object.values(summary);
const note=total+" variants · "+pairCount+" paired views · "+groups.length+" groups";
const style="body{margin:4vw;color:#f6f6f8;background:#0e0f12;font:16px system-ui}h2{margin-top:60px;font-size:18px}section div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));gap:1rem}a{color:#eee}img{width:100%}nav a{display:inline-block;margin:6px 16px 6px 0;color:#ff6874}";
await writeFile(join(folder,"index.html"),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>GarageX · Wave 5.5</title><style>'+style+'</style><h1>GarageX / Studio review</h1><p>'+note+'</p><p>Local Chrome captures with test plates. Select a view for the full image.</p><nav>'+groups.map(g=>'<a href="'+g.replace(".txt",".jpg")+'">'+g.slice(0,-4)+'</a>').join("")+'</nav>'+pages.join("")+'</html>');
console.log(note, "max mean error", Math.max(...results.map(r=>r.mae)), "max changed fraction",Math.max(...results.map(r=>r.changed)));
