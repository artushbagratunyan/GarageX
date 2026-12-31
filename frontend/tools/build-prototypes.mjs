// Offline, editable exterior studies. Only the measured envelope and wheelbase
// are dimensional references. Panel shapes and details are authored by eye.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { stations } from "./body-stations.mjs";
import { profiles } from "./armenia-profiles.mjs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({"meshopt.encoder":MeshoptEncoder});

const vehicles = new URL("../../backend/vehicles/", import.meta.url);
const data = JSON.parse(readFileSync(new URL("armenia.json", vehicles)));
const target = new URL("../public/models/studies/", import.meta.url);
mkdirSync(target, {recursive:true});
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

function build(row, params) {
  const [base, back, apex, brow, cowl, deck, shoulder, belt, nose, radius, overhang,
    style, mouth, tail, spokes, tint] = params;
  const [length, width, height, wb] = row.dimensions_mm.map(x=>x/1000);
  const half = length/2, w = width/2, r = radius/1000, front = half-overhang/1000, rear = front-wb;
  const body=stations(row.generation);
  const suv = row.body_type === "SUV";
  const bmw = row.make === "BMW", electric = ["BEV","EREV"].includes(row.fuel);
  const mercedes = row.make === "Mercedes-Benz";
  const side = [-1,1], dark = "181B20", bright = "CBD2D5", red = "AC0718", glass = "12202A";
  const parts = new Map();
  function part(group, color, geo, metal=.38, rough=.3) {
    const id = group+"_"+color;
    if (!parts.has(id)) parts.set(id,{group, color, metal, rough, pieces:[]});
    if (geo.index) geo = geo.toNonIndexed();
    geo.deleteAttribute("uv");
    if (!geo.attributes.normal) geo.computeVertexNormals();
    parts.get(id).pieces.push(geo);
  }
  function oval(group, color, pos, size, angle=0, metal=.45, rough=.25) {
    const geo = new T.SphereGeometry(1,24,12).scale(...size).rotateZ(angle).translate(...pos);
    part(group,color,geo,metal,rough);
  }
  function line(group, color, points, thick=.005) {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    part(group,color,new T.TubeGeometry(path,Math.max(6,points.length*2),thick,6,false));
  }
  // A loft grid follows the individual shoulder, roof and arch curves.
  function sheet(group, color, nx, ny, fn, metal=.4, rough=.28) {
    const v=[], indices=[];
    for (let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
      v.push(...fn(i/nx,j/ny));
      const k=j*(nx+1)+i;
      if(i*j) indices.push(k-1,k,k-nx-2,k-nx-2,k,k-nx-1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(v,3));
    geo.setIndex(indices); geo.computeVertexNormals();
    part(group,color,geo,metal,rough);
  }
  const mix = T.MathUtils.lerp, clamp=v=>T.MathUtils.clamp(v,0,1);
  function curve(pairs,t) {
    const i = pairs.findIndex(([x])=>x>=t);
    if(i<=0) return pairs[i<0?pairs.length-1:0][1];
    const [x0,y0]=pairs[i-1], [x1,y1]=pairs[i];
    const u=clamp((t-x0)/(x1-x0));
    return mix(y0,y1,u*(.72+.28*u*(3-2*u)));
  }
  const z=t=>(t/100-.5)*length;
  const waist=t=>height*curve([[0,deck],[base,shoulder],[cowl,belt],[90,belt-3],[97,nose+4],[100,nose]],t)/100;
  const roof=t=>height*curve([[base,shoulder],[back-3,92],[back,97],[apex,100],[brow,97],[brow+3,93],[cowl,belt]],t)/100;
  const sill=suv?.196:.135;
  const wheelZ=t=>Math.min(Math.abs(z(t)-front),Math.abs(z(t)-rear));
  const arch=r+(suv?.061:.036);
  const bottom=t=>wheelZ(t)<arch?r+Math.sqrt(arch**2-wheelZ(t)**2):sill;
  const span=t=>w*curve([[0,body.body[0]],[7,.96],[19,body.body[1]],[46,body.body[2]],[80,body.body[3]],[94,.962],[100,body.body[4]]],t);
  const sideX=(t,h)=>span(t)*(1-body.tuck*(1-h)**3-.052*h**8-.019*Math.sin(2*Math.PI*h));
  const topX=(t,u)=>span(t)*mix(.948,curve([[base,.948],[back,body.roof[0]],[apex,body.roof[1]],
    [brow,body.roof[2]],[cowl,.948]],t),u);
  const edge=t=>Math.max(waist(t)+.003,roof(t)-body.crown*clamp((roof(t)-waist(t))/.29));
  const frame=(s,t,h,extra=0)=>[s*(topX(t,h)+extra),mix(waist(t),edge(t),h),z(t)];
  for(const s of side) {
    for(const [a,b,name] of [[0,base,"RearBumper"],[base,apex,"RearDoors"],[apex,cowl,"FrontDoors"],[cowl,100,"FrontBumper"]]){
      sheet(name,tint,Math.ceil((b-a)*3),12,(u,h)=>{
        const t=mix(a,b,u);
        return [s*sideX(t,h),mix(bottom(t),waist(t),h),z(t)];
      });
    }
    for(const axle of [front,rear]) {
      const lip=[];
      for(let k=0;k<=38;k++){
        const angle=k*Math.PI/38, zz=axle+Math.cos(angle)*arch;
        const t=(zz/length+.5)*100;
        lip.push([s*(sideX(t,0)+.002),r+Math.sin(angle)*arch,zz]);
      }
      line("Arches",suv?dark:tint,lip,suv?.024:.013);
      oval("WheelWells",dark,[s*(w-.125),r+.035,axle],[.115,r+.015,arch+.004],0,0,.87);
    }
    line("Skirts",suv?dark:tint,[[s*w*.967,sill+.026,rear+arch],[s*w*.956,sill,0],[s*w*.967,sill+.026,front-arch]],.029);
    const bPost=body.post;
    const wagon=suv||["G","IV","XW30"].includes(row.generation);
    const panes=wagon?[[base+2,24],[24.6,bPost],[bPost+1,cowl-1]]:[[base+2,bPost],[bPost+1,cowl-1]];
    // The C pillar and rear return are cut into the window contour.
    const start=(h)=>base+2+body.rake*(bmw?Math.abs(h-.28)*1.35:h*h);
    for (const [a,b] of panes) {
      const coords=(u,v)=>{
        const from=a===base+2?start(v):a-.8*v;
        const to=b===cowl-1?b-1.15*v:b-.8*v;
        const h=mix(.038,.903,v)+.05*(1-2*v)*(2*u-1)**12;
        return frame(s,mix(from,to,u),h);
      };
      sheet("SideGlass",glass,38,9,coords,.23,.13);
      for (const end of [0,1]){
        line("Rubber",dark,Array.from({length:32},(_,i)=>coords(i/31,end)),.012);
        line("WindowEdge",bright,Array.from({length:32},(_,i)=>{
          const [x,y,z]=coords(i/31,end); return [x+.008*s,y+.007*(end?1:-1),z];
        }),electric?.003:.005);
      }
      if(a===base+2||b===cowl-1){
        sheet("Pillars",tint,8,24,(u,v)=>frame(s,a===base+2?mix(base,start(v),u):mix(b-1.15*v,cowl,u),v));
      } else sheet("Post",dark,4,12,(u,v)=>frame(s,a-.61-.8*v+.62*u,v));
      if(b===bPost)sheet("Post",dark,5,12,(u,v)=>frame(s,bPost-.8*v+u,v));
    }
    for(const end of [0,1]) sheet("Pillars",tint,84,3,(u,v)=>frame(s,mix(base,cowl,u),end?1-.11*v:.046*v));
    for(const a of [wagon?24.4:base+2,bPost]){
      line("Shutlines","17181A",Array.from({length:22},(_,i)=>{
        const h=i/21;
        const t=a+(1-h)*(a<bPost?4:-.4);
        return [s*(sideX(t,h)+.003),mix(bottom(t),waist(t),h),z(t)];
      }),.004);
      const t=a+4.7, h=.85;
      const hy=mix(bottom(t),waist(t),h);
      oval("Recess",dark,[s*sideX(t,h),hy,z(t)],[.009,.027,.09]);
      oval("Handles",electric?dark:tint,[s*(sideX(t,h)+.01),hy+.008,z(t)],[.017,.016,.096]);
    }
    const mirrorZ=z(cowl-5), mirrorY=waist(cowl)+.052;
    line("MirrorTrim",dark,[[s*w*.912,mirrorY-.05,mirrorZ],[s*w*1.06,mirrorY,mirrorZ]],.026);
    oval("Mirrors",tint,[s*w*1.083,mirrorY+.031,mirrorZ],[.119,.063,.066],s*.11);
    oval("MirrorTrim","727D86",[s*w*1.083,mirrorY+.035,mirrorZ-.048],[.091,.042,.012],s*.11);
    line("Shoulder",tint,Array.from({length:48},(_,i)=>{
      const t=4+i*1.94; return [s*(sideX(t,.91)+.002),waist(t)-.047,z(t)];
    }),.006);
    line("Shutlines","1B2026",[.07,.25,.55,.83,1].map(h=>{
      const t=cowl-.8-h*1.2;
      return [s*(sideX(t,h)+.001),mix(bottom(t),waist(t),h),z(t)];
    }),.003);
    if(bmw||mercedes||style==="golf")line("SideMolding",dark,
      [[s*w*.977,.414,rear+arch],[s*w*.98,.418,0],[s*w*.977,.422,front-arch]],.018);
  }
  for(const [a,b,name] of [[0,base,"Trunk"],[cowl,100,"Hood"]]) {
    sheet(name,tint,34,32,(u,v)=>{
      const t=mix(a,b,v), x=2*u-1;
      return [x*topX(t,0),waist(t)+(.031*(1-x**4)+.009*Math.exp(-160*(Math.abs(x)-.66)**2))
        * Math.min(1,Math.sin(v*Math.PI)*3),z(t)];
    });
  }
  for(const [a,b,name] of [[base,back,"Backlight"],[back,brow,"Roof"],[brow,cowl,"Windscreen"]]){
    const windshield=name!=="Roof";
    sheet(name,windshield?glass:tint,36,32,(u,v)=>{
      const t=mix(a,b,v), x=2*u-1;
      return [x*topX(t,1),mix(roof(t),edge(t),x*x),z(t)];
    },.48,windshield?.16:.27);
  }
  // Triangular returns between the cowl and A pillars.
  for(const t of [base,cowl]) for(const s of side)
    sheet("Pillars",tint,4,4,(u,v)=>[s*topX(t,u),waist(t)-.044*u*v,z(t)]);
  // Dark cabin behind transmissive glazing, with a separate instrument binnacle.
  part("Cabin",dark,new T.BoxGeometry(w*1.76,.13,wb*.86).translate(0,height*.455,0),.05,.82);
  for(const s of side)for(const station of [body.post-15,body.post+6]){
    const p=z(station), yy=height*.579;
    oval("Seats","303138",[s*w*.416,yy,p],[.248,height*.21,.097],0,.05,.76);
    oval("Headrests","38393D",[s*w*.416,yy+height*.216,p-.025],[.146,.107,.071],0,.03,.66);
  }
  oval("Dash",dark,[0,waist(cowl)-.057,z(cowl-4)],[w*.92,.105,.287],0,.04,.71);
  part("Steering",dark,new T.TorusGeometry(.158,.017,8,32).rotateX(-.47)
    .translate(.39,waist(cowl)-.02,z(cowl-11)),.07,.57);
  for(const axle of [rear,front]) for(const s of side) {
    const x=s*(w-.108), y=r, thick=suv?.24:.21;
    const cyl=(group,c,rad,depth,offset,metal,rough)=>{
      part(group,c,new T.CylinderGeometry(rad,rad,depth,56).rotateZ(Math.PI/2).translate(x+s*offset,y,axle),metal,rough);
    };
    // Curved tire section. All four wheel centres share the same physical floor.
    const tube = r*.18;
    part("Tires","141518",new T.TorusGeometry(r-tube,tube,16,64).scale(1,1,thick/(2*tube)).rotateY(Math.PI/2).translate(x,y,axle),.02,.78);
    cyl("Tires","191A1E",r*.936,thick*.87,0,.02,.78);
    const rimRadius=r*(body.rim==="slab"?.644:body.rim==="aero"?.795:.728);
    cyl("Rims","292D33",rimRadius,.16,0,.48,.34);
    for(const edge of [.77,.91])part("Tires","25272A",new T.TorusGeometry(r*edge,.003,5,48)
      .rotateY(Math.PI/2).translate(x+s*(thick*.486),y,axle),.02,.64);
    cyl("Discs","676B71",r*.54,.014,.085,.7,.38);
    oval("Calipers","922727",[x+s*.095,y,axle-r*.45],[.026,.082,.033]);
    part("Rims","A4A9AF",new T.TorusGeometry(rimRadius,.012,8,48).rotateY(Math.PI/2).translate(x+s*.111,y,axle),.76,.25);
    for(let i=0;i<spokes;i++){
      const angle=i*2*Math.PI/spokes;
      const split=body.rim==="split", turbine=body.rim==="aero"||body.rim==="blade";
      for(const fork of (split?[-1,1]:[0])) {
        const size=split?.021:body.rim==="aero"?.068:spokes>7?.033:.054;
        const spoke=new T.BoxGeometry(.023,rimRadius*.854,size,1,4,1);
        const v=spoke.attributes.position;
        for(let j=0;j<v.count;j++){
          const u=v.getY(j)/rimRadius+.44;
          v.setX(j,v.getX(j)+s*(.012-.018*(1-u)**2));
          v.setZ(j,v.getZ(j)*(turbine?.68+u*.92:1.27-.55*u)+
            fork*(.006+.033*u)+(turbine?s*.049*u*u:0));
        }
        spoke.computeVertexNormals();
        part("Spokes",turbine?"838C94":"BAC0C5",spoke.translate(0,rimRadius*.56,0).rotateX(angle)
          .translate(x+s*.109,y,axle),.79,.23);
      }
    }
    cyl("Rims","8A9097",r*.165,.045,.12,.7,.3);
    cyl("Hubs",dark,r*.094,.01,.148,.5,.26);
    for(let i=0;i<5;i++) oval("Lugs","3E4348",[x+s*.146,y+.044*Math.cos(i*1.257),axle+.044*Math.sin(i*1.257)],
      [.006,.007,.007]);
  }
  const fy=waist(100), ry=waist(0), lamp=fy-.095, low=ry-.13;
  for(const direction of side){
    const height=direction>0?fy:ry;
    sheet("Fascia",tint,36,16,(u,v)=>{
      const x=u*2-1;
      return [x*sideX(direction>0?100:0,v),mix(sill,height,v),direction*(half+.008*(1-x*x))];
    });
    line("Splitter",dark,[[-.83,sill+.03],[-.66,sill],[0,sill],[.66,sill],[.83,sill+.03]].map(([x,y])=>[x*w,y,direction*half]),.024);
    const ridge=Array.from({length:23},(_,i)=>[(i/11-1)*w*.84,height*.51,direction*(half+.014)]);
    line("BumperRidge",tint,ridge,.019);
    if(mercedes||bmw||style==="golf"||style==="vectra") {
      line("BumperTrim",dark,ridge.map(([x,y,z])=>[x,y+.028,z]),.011);
      line("BumperChrome",bright,ridge.map(([x,y,z])=>[x,y+.043,z]),.005);
    }
  }
  function opening(group, color, center, y, top, bot, h, depth, direction=1){
    sheet(group,color,24,8,(u,v)=>{
      const x=u*2-1;
      return [center+x*mix(bot,top,v)/2,y+(v-.5)*h*(1-.13*x**8),direction*(half+depth)];
    });
  }
  const grille=mouth*width;
  const lower=style==="whale"||style==="cascade"||style==="hex"||style==="jet";
  const grilleH=lower?fy*.58:mercedes?.265:suv?.217:style==="wide"?.191:.153;
  const centerY=lower?fy*.61:lamp-.024;
  if(bmw){
    for(const s of side){
      oval("KidneySurround",bright,[s*grille*.26,centerY,half+.009],[grille*.253,grilleH*.61,.018],s*.08);
      oval("Grille",dark,[s*grille*.26,centerY,half+.021],[grille*.226,grilleH*.55,.014],s*.08);
      for(let j=-4;j<=4;j++) line("Slats","555961",[-1,1].map(k=>[s*grille*.26+j*grille*.046,k*grilleH*(.5-.013*j*j)+centerY,half+.036]),.005);
    }
  }else if(!["smooth","horizon","split"].includes(style)){
    opening("Grille",dark,0,centerY,grille*(lower?.66:1),grille*(lower?1:.77),grilleH,.018);
    const count=style==="cascade"?18:lower?7:mercedes?4:3;
    for(let j=1;j<count;j++){
      if(style==="cascade")line("GrilleTrim",bright,[.15,.85].map(q=>[(j/count-.5)*grille*(1-.34*q),centerY+grilleH*(q-.5),half+.024]),.008);
      else line("GrilleTrim",mercedes?bright:"555B62",side.map(s=>[s*grille*mix(lower?.49:.375,lower?.32:.48,j/count),centerY+grilleH*(j/count-.5),half+.024]),.006);
    }
    if(mercedes)line("GrilleTrim",bright,[[0,centerY-grilleH*.48,half+.03],[0,centerY+grilleH*.48,half+.03]],.008);
  }
  if(!lower)opening("LowerIntake",dark,0,sill+.125,.89,.98,.135,.018);
  if (mercedes) {
    const rim=grille*.5;
    line("Surround",bright,[[-.79,-.47],[-.93,0],[-.96,.46],[0,.5],[.96,.46],[.93,0],[.79,-.47],[0,-.5],[-.79,-.47]]
      .map(([x,y])=>[rim*x,centerY+grilleH*y,half+.023]),.012);
  }
  if (row.generation==="XV70") for(let k=0;k<7;k++){
    const y=sill+.071+k*.036;
    line("Louvers","4B5054",[-1,0,1].map(v=>[v*(.59-.024*k),y+.02*v*v,half+.026]),.009);
  }
  const ovals=["oval","droplet","peanut"].includes(style);
  for(const s of side){
    const cx=s*w*.59;
    if(ovals){
      for(const j of [0,1]){
        const rad=j?.115:style==="peanut"?.075:.088;
        const x=s*w*(j?.694:.469), y=lamp+(style==="droplet"?(j?.054:-.016):(j?.005:-.008));
        oval("LightTrim",bright,[x,y,half+.006],[rad+.014,rad*(style==="droplet"?1.16:1)+.009,.038],s*.31);
        oval("Lenses","465362",[x,y,half+.023],[rad,rad,.032]);
        part("Reflectors",bright,new T.TorusGeometry(rad*.71,.007,8,30).translate(x,y,half+.047));
        oval("Headlights","E4F5FC",[x,y,half+.046],[rad*.57,rad*.57,.014]);
      }
    }else{
      const slant=style==="eyebrow"?.142:style==="halos"?.006:["jet","pulse","prius","smooth","split"].includes(style)?.095:.035;
      const h=style==="horizon"||style==="split"?.035:bmw?.132:.107;
      const width=w*(style==="eyebrow"?.50:style==="wide"?.408:bmw?.44:style==="golf"?.48:.415);
      sheet("LightTrim","242832",24,8,(u,v)=>[cx+s*(u-.5)*width,lamp+slant*(u-.52)+h*(v-.5)*(1-.22*Math.cos(u*6)),half+.024]);
      if(bmw||style==="golf"){
        for(const dx of [-1,1]){
          const x=cx+dx*width*.191, y=lamp+slant*.21*s*dx;
          oval("Lenses","51575E",[x,y,half+.032],[.061,.06,.012]);
          part("Headlights","DAE7ED",new T.TorusGeometry(.045,.0055,6,28).translate(x,y,half+.044));
        }
      }
      if(!bmw&&!["golf","horizon","split"].includes(style)){
        oval("Lenses","87919B",[cx,lamp,half+.028],[.073,.041,.013],s*slant);
        oval("Projectors","DAE3EA",[cx,lamp,half+.04],[.031,.03,.009]);
      }
      const from=s*(style==="horizon"?0:Math.abs(cx)-width*.45);
      if(bmw||style==="golf")line("Brow",bright,[[from,lamp+h*.48-slant*.44,half+.042],
        [cx,lamp+h*.54,half+.042],[cx+s*width*.48,lamp+h*.47+slant*.5,half+.037],
        [s*w*.85,lamp+h*.44+slant*.55,half-(style==="eyebrow"?.201:.067)]],.008);
      else line("DRL","E7F6FF",[[from,lamp-slant*.43,half+.042],[cx,lamp-h*.23,half+.042],
        [cx+s*.15,lamp+slant*.35,half+.043],[s*w*.83,lamp+slant*.63,half-.075]],.011);
      if(["split","pulse","cascade","horizon"].includes(style))
        opening("AuxiliaryLights",dark,s*w*.695,fy*.545,.162,.116,.195,.026);
    }
    if(!electric&&!lower) opening("Foglights",dark,s*w*.67,sill+.154,.185,.16,.089,.018);
    if(electric&&style==="cascade")line("DRL",bright,[[s*w*.77,lamp,half+.04],[s*w*.78,lamp-.26,half+.04]],.013);
    const high=tail==="vertical", long=["bridge","dotted"].includes(tail);
    const dy=tail==="sweep"?.097:tail==="wedge"?.068:tail==="wing"?.052:.014;
    sheet("Taillights",red,28,10,(u,v)=>{
      const x=mix(high?.59:long?0:.328,.814,u);
      return [s*w*x,low+dy*(u-.5)+(v-.5)*(high?.305:long?.062:.157)*(tail==="triangle"?u+.15:1),-half-.023];
    });
    line("TailStrip","F62E2B",[[s*w*(long?0:high?.615:.36),low-.4*dy,-half-.029],
      [s*w*.78,low+.4*dy,-half-.029],[s*w*.875,low+.5*dy,-half+.09]],.013);
    if(tail==="flag"||tail==="step")opening("Taillights",red,s*w*.71,low-.085,.18,.2,.135,.024,-1);
    if(!long&&!high) {
      const lowerEdge=tail==="triangle"?.47:.35;
      line("ReverseLens",bright,[[s*w*lowerEdge,low-.015-dy*.38,-half-.028],
        [s*w*.614,low-.019,-half-.027],[s*w*.805,low-.017+dy*.45,-half-.027]],.014);
    }
    if(mercedes||bmw) line("DeckSeam","292A2B",[[s*w*.334,ry-.01,-half-.007],
      [s*w*.334,low-.078,-half-.033],[s*w*.334,low-.189,-half-.019]],.004);
    if(!electric&&style!=="prius"&&(s===1||bmw||suv)){
      const x=s*w*.64;
      part("Exhaust","909398",new T.CylinderGeometry(.044,.043,.17,24,1,true).rotateX(Math.PI/2).translate(x,sill+.034,-half+.065),.85,.24);
      oval("ExhaustInner",dark,[x,sill+.034,-half-.013],[.041,.041,.005]);
    }
  }
  const group=new T.Group(), groups={};
  const roles={Tires:"wheels",Rims:"wheels",Spokes:"wheels",Calipers:"brakes",Exhaust:"exhaust",SideGlass:"glass",Windscreen:"glass",Backlight:"glass"};
  for(const [id,part] of parts){
    const geometry=mergeGeometries(part.pieces);
    const positions=geometry.attributes.position;
    // Curve nose and rear corners through panels and lenses with the same falloff.
    const sweep=body.nose/100;
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i), y=positions.getY(i), zz=positions.getZ(i);
      const front=zz>0, end=clamp((Math.abs(zz)-half+.58)/.58);
      if(!end||part.group==="Tires"||part.group==="Rims")continue;
      const round=(front?sweep:body.tail/100)*Math.pow(Math.abs(x/w),3.2);
      const roll=(front?.074:.053)*clamp((y-(front?fy:ry)+.17)/.17)**2;
      const apron=.053*clamp((sill+.145-y)/.145)**2;
      positions.setZ(i,zz-Math.sign(zz)*end*end*(round+roll+apron));
    }
    const glazing=roles[part.group]==="glass";
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
      name:part.group,transparent:glazing,opacity:glazing?.58:1,depthWrite:!glazing,color:"#"+part.color,metalness:part.metal,roughness:part.rough,side:T.DoubleSide,
    }));
    mesh.name=id;
    group.add(mesh);
    const slot=part.color===tint?"paint":roles[part.group]??part.group;
    (groups[slot]??={})[id]=[part.group];
  }
  const bounds=new T.Box3().setFromObject(group,true), scale=4.8/(bounds.max.z-bounds.min.z);
  const center=(bounds.max.z+bounds.min.z)/2;
  const mount=(y,direction,depth)=>({node:"root",position:[0,+((y-bounds.min.y)*scale).toFixed(4),
    +((direction*(half+depth)-center)*scale).toFixed(4)],rotation:[0,direction<0?Math.PI:0,0],scale:.865});
  return {group,groups,attachments:{plateFront:mount(lower?fy*.54:sill+.216,1,style==="astra"?.034:.042),
    plateRear:mount(low-.108,-1,.031)}};
}

const entries=[];
const licensed = new Set(JSON.parse(readFileSync(new URL("studio_assets.json", vehicles)))
  .flatMap(asset=>asset.codes));
// Bespoke studies must retain their authored geometry, paint bindings and mounts.
// Validate them before writing any generic studies, including on a checkout
// where only some of the dedicated studies have joined the catalog.
const dedicated = new Map();
const current = JSON.parse(readFileSync(new URL("studies.json", vehicles)));
for (const code of ["bmw-5-e39-2002-530i", "mercedes-s-class-w140-1997-s600"]) {
  if (licensed.has(code) || !data.some(row => row.code === code)) continue;
  const entry = current.find(asset => asset.codes.includes(code));
  const source = readFileSync(new URL(code + ".glb", target));
  if (!entry?.prototype || createHash("sha256").update(source).digest("hex").slice(0,10) !== entry.version) {
    throw Error("Check the dedicated study for " + code + " before regenerating other prototypes");
  }
  dedicated.set(code, entry);
}
for(const row of data) {
  if (licensed.has(row.code)) continue;
  if (dedicated.has(row.code)) {
    entries.push(dedicated.get(row.code));
    continue;
  }
  if (!profiles[row.generation]) continue;
  const params=profiles[row.generation];
  const {group,groups,attachments}=build(row,params);
  const raw=new Uint8Array(await new GLTFExporter().parseAsync(group,{binary:true}));
  const doc=await io.readBinary(raw);
  doc.getRoot().getAsset().extras={creator:"GarageX",reference:row.performance.source,prototype:true};
  await doc.transform(weld(), meshopt({encoder:MeshoptEncoder,level:"medium"}));
  const bytes=await io.writeBinary(doc);
  writeFileSync(new URL(row.code+".glb",target),bytes);
  const version=createHash("sha256").update(bytes).digest("hex").slice(0,10);
  entries.push({codes:[row.code],path:"/models/studies/"+row.code+".glb",version,
    prototype:true,scale:1,rotation:[0,0,0],ground:"wheels",camera:[.88,.15,1],
    original:{color:"#"+params.at(-1),finish:"glossy"},groups,attachments,capabilities:["paint"],
    credit:{title:row.make+" "+row.model+" "+row.generation+" · exterior study",
      author:"GarageX",url:row.performance.source,license:"Original prototype",license_url:row.performance.source}});
}
writeFileSync(new URL("studies.json",vehicles), "[\n"+entries.map(e=>"  "+JSON.stringify(e)).join(",\n")+"\n]\n");
console.log("Generated",entries.length,"original studies");
