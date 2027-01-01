import {abs,max,mix,ramp,guide,range,sides,samples,sheet,wire,round,box,oval,bead,patch,PI,cos,sin} from "./geometry.mjs";
import {side,belt,face} from "./panels.mjs";

// Stations through the roof rails. Keep the narrow, rounded Hofmeister return
// distinct from the much longer shallow slope of the backlight.
const railY=guide([[-1680,982],[-1540,1044],[-1360,1148],[-1120,1280],[-900,1364],[-720,1390],[-402,1399],[-91,1390],[130,1354],[268,1287],[490,1142],[709,985],[862,908]]);
const crown=guide([[-2300,997],[-2210,1023],[-1900,1058],[-1680,1072],[-1430,1217],[-1100,1371],[-959,1407],[-711,1431],[-489,1435],[-160,1431],[36,1416],[163,1385],[320,1319],[604,1156],[862,994],[1180,958],[1560,909],[1830,860],[2060,811],[2190,775],[2260,750],[2290,729],[2300,717]]);
const outer=guide([[-1680,777],[-1540,750],[-1360,709],[-1120,652],[-900,622],[-720,609],[-410,607],[-50,612],[135,626],[275,646],[490,687],[710,747],[862,780]]);
const glassTop=guide([[-1260,1025],[-1235,1081],[-1123,1175],[-987,1264],[-855,1311],[-675,1330],[-400,1335],[-111,1328],[76,1302],[197,1254],[412,1119],[670,944],[685,916]]);
const lower=q=>max(belt(q)+5,922-q*.024);
const ring=guide([[-2300,0],[-1680,-144],[-1050,-71],[-650,0],[32,9],[261,95],[862,215],[1700,66],[2300,0]]);
function pillar(s,q,y,d=0){
  const b=belt(q),h=railY(q),v=(y-b)/(h-b),u=abs(side(s,q,b)[0]);
  const loss=10*ramp(0,.28,v)+14*ramp(.89,1,v);
  return [s*(mix(u,outer(q),v)+sin(v*PI)*11-loss+v*24+d),y,q];
}
function cap(s,q,u,d=0){
  const b=belt(q), outside=abs(side(s,q,b)[0]);
  const wing=q>862||q< -1680;
  const hood=q>862;
  const t=wing?(hood?ramp(862,1280,q):ramp(-1680,-2070,q)):0;
  const x=mix(outer(q),outside,t);
  const edge=mix(railY(q),b,t);
  const c=crown(q);
  // A large-radius shoulder turns down into the fender. The warped section
  // parameter remains monotonic right to the corners of the bumper.
  const roll=1-Math.sqrt(max(0,1-u**14));
  const lift=mix(u**2.45,.54*u**2+.46*roll,t);
  const ridgeU=mix(.891,.312,ramp(754,2490,q));
  const ridge=6.25*ramp(ridgeU-.085,ridgeU+.045,u)*ramp(ridgeU+.32,ridgeU+.045,u)*ramp(875,1200,q)*ramp(2290,2030,q);
  const y=mix(c,edge,lift)-ridge + 7.5*ramp(860,1380,q)*ramp(2275,1995,q)*(1-u*u)**2;
  const end=Math.sign(q);
  const z0=face(end,830*u,y);
  const blend=Math.max(0,(abs(q)-1910)/390)**1.32;
  const uEdge=side(s,q,b);
  const shift=blend*(z0[2]-2300*end);
  const x1=x*u+blend*(z0[0]-abs(face(end,830,b)[0])*u);
  const z=q+ring(q)*(1-u*u)+shift;
  if(u===1&&t===1)return [uEdge[0],b+d,uEdge[2]];
  return [s*x1,y+d,z];
}
// Stations on the roof surface (mm). Cut the opening out of the steel.
// A radial fan between the four corner arcs used to chord through the crown.
const hatchStart = -403, hatchEnd = 73, corner = 48, halfWidth = 405;
const hatchRows = [
  ...samples(9, t => hatchStart + corner * (1 - cos(t * PI / 2))),
  ...range(hatchStart + corner, hatchEnd - corner, 28).slice(1),
  ...samples(9, t => hatchEnd - corner + corner * sin(t * PI / 2)).slice(1),
];
function opening(z) {
  const dz = max(0, hatchStart + corner - z, z - hatchEnd + corner);
  return halfWidth - corner + Math.sqrt(max(0, corner ** 2 - dz ** 2));
}
function glassPoint(t,z) {
  return cap(Math.sign(t) || 1, z, abs(t) * opening(z) / outer(z), -1);
}
function roofPanel(s, u, a, b) {
  // Regular stations across both long edges of the opening keep the surround
  // and the pane on the same compound curve, including the front roll-off.
  for (const [from,to] of [[a,hatchStart],[hatchEnd,b]]) {
    sheet("Paint",u,range(from,to,Math.ceil((to-from)/14)),(x,z)=>cap(s,z,x),s>0);
  }
  const strip = [...range(0,.8,16),.86,.91,.95,.98,.994,1];
  sheet("Paint",strip,hatchRows,(t,z)=>cap(s,z,mix(opening(z)/outer(z),1,t)),s>0);
}
function sunroof() {
  const cols = range(-1,1,60);
  sheet("RoofGlass",cols,hatchRows,glassPoint,true);
  const rim = [
    ...cols.map(t=>glassPoint(t,hatchStart)),
    ...hatchRows.slice(1).map(z=>glassPoint(1,z)),
    ...cols.slice(0,-1).reverse().map(t=>glassPoint(t,hatchEnd)),
    ...hatchRows.slice(0,-1).reverse().map(z=>glassPoint(-1,z)),
  ];
  // Recess the gasket into the cut edge. Its top lip sits flush with the
  // surrounding steel and does not increase the sedan's overall height.
  wire("Seal",rim.map(([x,y,z])=>[x,y-2.1,z]),3.5,true,8);
}
export function roof(){
  for(const s of sides){
    const cab=(q,y,d)=>pillar(s,q,y,d);
    // Upper window boundary and B/C divisions share the same convex door surface.
    for(const [a,b,material] of [[-1680,-1260,"Paint"],[-1260,-887,"SideGlass"],[-887,-869,"Post"],[-869,-285,"SideGlass"],[-285,-177,"Post"],[-177,685,"SideGlass"],[685,862,"Paint"]]){
      const q=range(a,b,Math.ceil((b-a)/11));
      const slant=guide([[-1260,0],[-887,37],[-869,37],[-285,-68],[-177,-68],[685,0]]);
      const cut=(q,v)=>{
        const z=q+slant(q)*v;
        return cab(z,mix(lower(z),glassTop(z),v),material==="Post"?1:0);
      };
      if(material==="Paint"){
        sheet("Paint",q,16,(z,v)=>cab(z,mix(belt(z),railY(z),v)));
      }else{
        sheet(material,q,12,cut);
        sheet("Paint",q,3,(z,v)=>cab(z,mix(belt(z),lower(z),v)));
        sheet("Paint",q,7,(x,v)=>{
          const z=x+slant(x);
          return cab(z,mix(glassTop(z),railY(z),v));
        });
        if(material==="Post"){
          for(const z of [a,b])wire("Seal",samples(20,v=>cut(z,v)),3);
          if(a===-285)wire("Gap",samples(20,v=>cut(-223,v)),2.4);
        }
      }
    }
    // The lower return of the chrome surround curls forward into the door.
    const turn=[[-1260,1025],[-1258,1002],[-1247,982],[-1228,969],[-1195,lower(-1195)+4],[-1134,lower(-1134)]];
    const kink=guide(turn.map(([q,h])=>[q,h]));
    sheet("Paint",range(-1260,-1134,24),4,(q,v)=>cab(q,mix(lower(q),kink(q),v),1.8));
    const upper=samples(135,t=>{const q=mix(-1260,685,t);return [q,glassTop(q)]});
    const lowerLine=samples(60,t=>{const q=mix(685,-1134,t);return [q,lower(q)]});
    const loop=[...upper,...lowerLine,...turn.slice(0,-1).reverse()];
    const mapped=d=>loop.map(([q,y])=>cab(q,y,d));
    wire("Seal",mapped(1),9.6,true);
    wire("Chrome",mapped(8),6.1,true,10);
    wire("Trim",upper.map(([q,y])=>cab(q,y-10,2)),3.7);
    wire("Chrome",lowerLine.map(([q,y])=>cab(q,y-5,6.4)),2.95);

    // Windshield, backlight and roof follow one continuous longitudinal guide.
    for(const [a,b,mat] of [[-2300,-1680,"Paint"],[-1680,-937,"BackGlass"],[-937,224,"Paint"],[224,862,"Screen"],[862,2300,"Paint"]]){
      const q=range(a,b,Math.ceil((b-a)/(mat==="Paint"?14:22))),glazing=mat!=="Paint";
      const limit=glazing?.933:1;
      const U=glazing?range(0,limit,25):[...range(0,.93,38),.952,.971,.984,.993,.998,1];
      if (a === -937 && b === 224) roofPanel(s,U,a,b);
      else sheet(mat,U,q,(u,z)=>cap(s,z,u),s>0);
      if(glazing){
        sheet("Paint",range(limit,1,4),q,(u,z)=>cap(s,z,u),s>0);
        wire("Seal",q.map(z=>cap(s,z,limit)),9);
        wire("Post",q.map(z=>cap(s,z,limit-.025)),9);
        for(const z of [a,b])wire("Seal",samples(36,u=>cap(s,z,u*limit,1)),7.5);
      }
      if (glazing) {
        // Black ceramic frit band, following the actual curvature of each screen.
        for(const [q0,q1] of [[a,a+18],[b-23,b]]) {
          sheet("Post",28,3,(u,v)=>cap(s,mix(q0,q1,v),u*limit,1.55),s>0);
        }
        sheet("Post",3,q,(u,z)=>cap(s,z,limit-.03+.03*u,1.4),s>0);
        if (a<0) for(let i=0;i<13;i++){
          wire("Trim",samples(28,t=>cap(s,-1614+i*47,t*.89,.75)),.42);
        }
      }
      if(b===224)wire("Seal",q.map(z=>cap(s,z,.95)),3.2);
      if(b===2300||a===-2300){
        const bridge=b===2300?range(862,1280,28):range(-2070,-1680,27);
        sheet("Paint",bridge,5,(z,t)=>{
          const a=cap(s,z,1),b=side(s,z,belt(z));
          const roll=t*t;
          return [mix(a[0],b[0],t),mix(a[1],b[1],roll),mix(a[2],b[2],t)];
        });
        const seam=(z)=>b===2300?mix(.936,.75,Math.pow((z-862)/1438,1.17)):mix(.545,.808,(z+2300)/620);
        wire("Gap",q.map(z=>cap(s,z,seam(z),.5)),2);
      }
    }
    // Short seal at the feet of the C and A pillars.
    for(const z of [-1680,862])wire("Gap",samples(12,t=>cab(z,mix(belt(z),railY(z),t))),1.9);
    // Door mirror pedestal, trailing glass, folded return and shaped cap.
    const mount=[[650,882],[819,891],[736,948],[654,976],[650,882]];
    patch("Post",mount,[738,916],(z,y,d)=>[s*(805+d),y,z],12);
    oval("Seal",[s*827,928,704],[66,25,50],-.12*s);
    const mirror=round(902,979,167.6,123,33,8);
    const rim=(x,y,d)=>[s*x,y,632-.24*(x-902)+d];
    sheet("Paint",mirror.length-1,15,(_,u,i)=>{
      const [x,y]=mirror[i],a=u*PI*.5;
      return rim(mix(906,x,cos(a)),mix(986,y,cos(a)),7+121*sin(a));
    },false,true);
    bead("Paint",mirror,rim,8,4.6);
    bead("Gap",mirror,rim,16,1.35);
    bead("Seal",mirror,rim,3,3.6);
    bead("Trim",mirror,rim,6.4,2.6);
    patch("Mirror",mirror,[908,975],rim,t=>1.4-1.3*t*t);
    // A compact dark cabin, visible through the glass.
    box("Seats",[s*381,789,-454],[508,551,158],55,[-.17,0,0]);
    // Slim posts seen through the glazing, independent of the dark upholstery.
    for(const x of [-71,71])wire("Trim",[[s*381+x,1024,-491],[s*381+x,1096,-511]],6);
    box("Headrests",[s*381,1150,-510],[261,171,124],58,[-.11,0,0]);
    box("Headrests",[s*393,1124,-1374],[259,136,141],48);
    box("Seats",[s*485,649,-45],[510,179,660],58);
    box("Cabin",[s*776,620,-207],[102,532,2020],28);
    wire("Post",samples(18,u=>[s*(694+32*u),873-10*u,595-1510*u]),9);
    const blade=t=>cap(s,784+27*sin(t*PI),.04+.82*t,9);
    wire("Seal",samples(32,blade),5);
    wire("Trim",samples(24,t=>cap(s,790+28*sin(t*PI),.23+.44*t,15)),3.2);
    wire("Trim",[cap(s,844,.72,4),cap(s,829,.60,10),cap(s,814,.5,14)],5.5);
    oval("Post",cap(s,844,.72,7),[13,5,8]);
    // Door casings and seat shoulder bolsters visible through the glazing.
    for(const z of [-885,255])box("Seats",[s*764,808,z],[93,158,750],45);
    for(const dx of [-190,190])box("Seats",[s*381+dx,809,-385],[96,421,98],32,[-.158,0,0]);
    wire("Trim",[[s*317,1105,-502],[s*317,1072,-492]],4.4);

    oval("Seal",cap(s,1038,.49,2),[14,4,11]);
  }
  box("Cabin",[0,830,603],[1490,247,474],78);
  box("Seats",[0,786,-1294],[1410,606,251],90);
  box("Cabin",[0,452,-40],[1480,175,2880],48);
  box("Seal",[0,1239,219],[220,69,43],19);
  wire("Post",[[0,1253,229],[0,1282,322],[0,1314,385]],10);

  box("Post",[0,1033,-1588],[312,48,92],15);
  box("DarkRed",[0,1040,-1636],[248,23,9],4);
  oval("Post",[375,937,523],[237,103,172]);
  box("Cabin",[0,1015,-1514],[1350,45,289],19);
  wire("Steering",samples(52,u=>[385+176*cos(2*PI*u),913+154*sin(2*PI*u),261+73*sin(2*PI*u)]),17,true,10);
  oval("Steering",[385,916,268],[102,82,53]);
  sunroof();
}
export const topY=(s,u)=>cap(1,s*2300,u)[1];
export const hoodAt=(q,u,d=0)=>cap(1,q,u,d);
