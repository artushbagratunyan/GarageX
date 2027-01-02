import {abs, max,min,mix,blend,ramp,clamp,guide,sides,range,unique,samples,sheet,wire,patch,bead,round,front,rear,ellipse} from "./geometry.mjs";

// Along the door skins the shoulder line rises gently toward the trunk.
// q is a station, z includes the corner wrap at either end.
export const belt=guide([[-2300,933],[-2090,961],[-1950,967],[-1670,958],[-1250,940],[-200,913],[880,887],[1200,866],[1570,833],[1910,783],[2130,737],[2300,693]]);
const width=guide([[-2300,832],[-2210,869],[-2110,879],[-1530,889],[-1290,892.6],[-900,886],[-150,884],[920,885],[1480,890.6],[1820,885],[2100,870],[2210,853],[2300,820]]);
const shape=guide([[145,-41],[204,-33],[252,-26],[293,-23],[312,-26],[330,-21],[450,-6],[554,-1],[636,1],[705,-1],[790,-6],[900,-22],[1000,-43]]);
export const lineY=q=>785-.033*q;
export const moldY=q=>537-.022*q;
const inset=guide([[-215,-2],[-85,-.7],[-32,-.24],[-12,.16],[-4,.51],[0,.65],[5,-.35],[15,-1.86],[38,-3.26],[110,-9.3],[156,-28],[185,-57]]);
const frontZ=guide([[165,2250],[199,2299],[219,2324],[233,2328],[250,2326],[270,2333],[331,2344],[409,2356],[470,2366],[492,2367],[513,2363],[525,2340],[536,2317],[548,2300],[597,2301],[673,2297],[703,2290],[728,2279],[765,2247]]);
const rearZ=guide([[175,2140],[238,2225],[291,2247],[303,2269],[324,2285],[355,2304],[382,2332],[421,2358],[469,2375],[537,2377.9],[575,2369],[599,2342],[613,2308],[629,2300],[680,2303],[790,2300],[907,2299],[969,2312],[1008,2303]]);
const fRadius=362,rRadius=358;
export function archY(q){
  const axle=q>0?front:rear,r=q>0?fRadius:rRadius,d=abs(q-axle);
  return d<=r?326+Math.sqrt(max(0,r*r-d*d))*(q>0?1.004:1):q>0?192:201;
}
function wheelFlare(q,y){
  const offset=q>0?front:rear;
  const d=Math.hypot(q-offset,max(0,y-326)/(q>0?1.004:1))-(q>0?fRadius:rRadius);
  return (9*(1-ramp(8,95,d))-3*(1-ramp(0,9,d)))*(1-ramp(705,785,y));
}
const endSide=(q,y)=>shape(y)+inset(y-lineY(q))*(1-ramp(1900,2250,abs(q)))
  -ramp(1910,2290,abs(q))*(7*ramp(590,685,y)-6*ramp(540,494,y));
function stamp(q,y) {
  const t=(y-moldY(q))/236;
  const roll=ramp(-1260,-910,q)*ramp(1300,940,q);
  const d=(q< -650?q+989:q+48)/99, h=(y-lineY(q)+4)/40;
  return roll*(1.98*Math.sin(Math.PI*clamp(t))**2 - 1.9*ramp(514,460,y)*ramp(315,451,y))
    - 6.2*Math.max(0,1-d*d-h*h)**2;
}
const baseX=(q,y)=>width(q)+endSide(q,y)+wheelFlare(q,y)+stamp(q,y)
  -ramp(1900,2260,abs(q))*(q>0?16*ramp(320,193,y):26*ramp(455,289,y));
const sweep=(front,x)=>front?48*x**2+74*x**4+81*x**10:38*x**2+37*x**4+59*x**10;
const indent=(x,y)=>36*(1-ramp(271,322,abs(x)))*ramp(650,674,y)*(1-ramp(827,853,y));
// Same wrap function for the end valances, glass covers, brightwork and optics.
export function face(end,x,y,d=0){
  const u=x/830, f=end>0;
  const radius=f?frontZ(y):rearZ(y)-indent(x,y);
  // Carry the strip out along the local normal when it turns onto a flank.
  const turn=ramp(.75,1,abs(u));
  return [x+(baseX(end*2300,y)-830)*u**7+d*Math.sign(x)*turn,y,end*(radius-sweep(f,u)+d*(1-.69*turn))];
}
export const nose=(x,y,d)=>face(1,x,y,d);
export const tail=(x,y,d)=>face(-1,x,y,d);
export function side(s,q,y,d=0){
  const end=Math.sign(q), z0=face(end,830,y)[2];
  const w=ramp(1910,2300,abs(q));
  const dz=(abs(z0)-2300);
  // Only the terminal skin wraps. Preserve the actual arch locations.
  const z=abs(q)+(abs(q)>1910?dz*((abs(q)-1910)/390)**1.32:0);
  // Match the tangent of the end stamping right at the corner.
  const corner=abs(q)-2300;
  const tangent=end>0?-.412:-.397;
  const desired=(1+dz*1.32/390)*(end>0?-.545:-.712);
  const correction=corner*(desired-tangent)*w*w;
  return [s*(baseX(q,y)+d+correction),y,end*(z+.31*w*d)];
}
// Controls along a continuous central belt, measured in the side projection.
// Derivatives of the actual stamping make the normal independent of the
// local triangulation. At each bumper return the two parameterizations share
// the same normal, including where the cross-section spacing changes.
function gradient(point,a,b,sign) {
  const h=.4;
  const dl=point(a-h,b), dr=point(a+h,b), lo=point(a,b-h), hi=point(a,b+h);
  const x=dr[0]-dl[0],y=dr[1]-dl[1],z=dr[2]-dl[2];
  const u=hi[0]-lo[0],v=hi[1]-lo[1],w=hi[2]-lo[2];
  const n=[y*w-z*v,z*u-x*w,x*v-y*u];
  const d=sign/Math.hypot(...n);
  return n.map(k=>k*d);
}
function rolled(A,B,t){
  const n=A.map((v,i)=>mix(v,B[i],.5*t));
  const d=Math.hypot(...n);
  return n.map(k=>k/d);
}
const sideSlope=(s,q,y)=>gradient((x,h)=>side(s,x,h),q,y,-s);
const endSlope=(end,s,x,y)=>gradient((u,h)=>face(end,s*u,h),x,y,s*end);
export function endNormal(end,s,x,y){
  const t=ramp(788,830,x);
  const n=endSlope(end,s,x,y);
  return t?rolled(n,sideSlope(s,end*2299.5,y),t):n;
}
function doorNormal(s,q,y){
  const t=ramp(2250,2300,abs(q));
  const n=sideSlope(s,clamp(q,-2299.5,2299.5),y);
  return t?rolled(n,endSlope(Math.sign(q),s,830,y),t):n;
}
export function panels(){
  for(const s of sides){
    const f=(q,y,d)=>side(s,q,y,d);
    const zone=[-2300,rear-rRadius,rear+rRadius,front-fRadius,front+fRadius,2300];
    for(let i=1;i<zone.length;i++){
      const l=zone[i-1],r=zone[i],arch=i===2||i===4;
      const Q=arch?samples(84,u=>mix(l,r,.5-.5*Math.cos(Math.PI*u))):range(l,r,Math.ceil((r-l)/18));
      const low=q=>arch?archY(q):i===1?mix(290,201,lin01(l,r,q)):192;
      const offsets=unique([...range(0,1,15),.944,.972,.989]);
      // Smooth longitudinal arch sampling with dedicated crease rows.
      const breaks=[-6,0,6,18,38];
      const vals=(q,t)=>{
        const bottom=low(q),top=belt(q),line=min(lineY(q),top-4);
        if(t<=1)return mix(bottom,max(bottom,line-12),t);
        if(t<=6)return min(top,line+breaks[t-2]);
        const begin=min(line+38,top);
        return mix(begin,top,(t-6)/7);
      };
      if(i===1 || i===5){
        // Sample the bumper lip and the vertical return at the same heights
        // as the end skin. Unmatched broad triangles left slits on oblique views.
        const y0=i===1?290:192;
        const stops=i===1?[291,303,324,355,366,375,382,421,469,537,575,599,609,613,617,625,629,652,686,723,790,907]:
          [199,219,228,233,250,251,270,275,331,409,470,492,513,518,525,532,536,539,543,548,597,673];
        // Resolve the shoulder at the same five offsets on both sides of the
        // wheel opening. Keep the lower bumper levels horizontal.
        const join=i===1?684:597;
        const Y=unique([...range(y0,join,26),...stops.filter(y=>y<join)]);
        const height=(q,h)=>h+(low(q)-y0)*ramp(y0+141,y0,h);
        sheet("Paint",Q,Y,(q,h)=>f(q,height(q,h)),s>0,false,(q,h)=>doorNormal(s,q,height(q,h)));
        const upper=(q,t)=>t<=1?mix(join,vals(q,1),t):vals(q,t);
        sheet("Paint",Q,[...range(0,1,9),2,3,4,5,6,...range(7,13,6)],
          (q,t)=>f(q,upper(q,t)),s>0,false,(q,t)=>doorNormal(s,q,upper(q,t)));
      }else{
        sheet("Paint",Q,[...offsets,2,3,4,5,6,...range(7,13,6)],(q,t)=>f(q,vals(q,t)),s>0,false,(q,t)=>doorNormal(s,q,vals(q,t)));
      }
      if(!arch)continue;
      const cut=q=>f(q,low(q));
      const edge=Q.map(cut);
      const arc=[f(l,192),f(l,242),f(l,294),...edge,f(r,294),f(r,242),f(r,192)];
      wire("Paint",arc,2.55,false,7);
      sheet("Liner",arc.length-1,3,(_,v,k)=>{const [x,y,z]=arc[k];return [mix(x,s*575,v),y,z]},s<0);
      sheet("Liner",Q,2,(q,v)=>[s*575,mix(191,low(q),v),q]);
      // Inside return at both vertical ends of the wheel opening.
      for(const z of [l,r])sheet("Liner",2,9,(u,v)=>[s*mix(577,abs(f(z,mix(192,326,v))[0])-1,u),mix(192,326,v),z]);
    }
    // Moulded rocker return and recessed undertray.
    const rack=[[-49,188],[-31,191],[-23,199],[-20,214],[-19,238],[-19,280],[-20,301],[-21,308],[-26,312],[-29,314]];
    sheet("Paint",range(rear+rRadius,front-fRadius,36),rack,(q,[off,y])=>[s*(width(q)+off),y,q]);
    wire("Gap",samples(48,u=>f(mix(rear+rRadius,front-fRadius,u),316,2)),1.8);
    for(const [a,b,high] of [[-2300,-1680,1],[-914,1142,0],[1912,2300,-1]]){
      const rows=[[-23,-2],[-22,3],[-18,8],[-13,10],[12,10],[18,9],[21,5],[22,-2]];
      const Q=range(a,b,max(20,Math.ceil((b-a)/15)));
      const guide=q=>high===1?558:high===-1?479:moldY(q);
      const mold=(q,y,h)=>{
        const w=high?ramp(2200,2300,abs(q)):0;
        const d=h*mix(.82,1,w)*min(1,ramp(a-4,a+20,q)+Number(high===1),ramp(b+4,b-20,q)+Number(high===-1));
        const p=f(q,guide(q)+y,d);
        if(!w)return p;
        // Match the end molding exactly at the joint, including the return
        // along Z so the seam remains closed at glancing angles.
        const end=Math.sign(q);
        const endPoint=face(end,s*830,guide(q)+y,d);
        const offset=f(end*2300,guide(q)+y,d);
        return blend(p,p.map((v,k)=>v+endPoint[k]-offset[k]),w);
      };
      sheet("Paint",Q,rows,(q,[y,h])=>mold(q,y,h));
      wire("Gap",Q.map(q=>mold(q,-21,4)),1.5);
      // Lower edge of the pressed waist moulding.
      wire("Paint",Q.map(q=>mold(q,-17,9)),1.55);
      if(high)wire("Gap",Q.map(q=>f(q,high===1?617:539,1.1)),2);
    }
    // Door and fender shut lines follow the skin and stand off across the rib.
    const gaps=[[[877,316],[895,441],[899,535],[891,712],[859,809],[811,890]],
      [[-209,316],[-194,445],[-189,559],[-196,758],[-221,915]],
      [[-874,316],[-905,502],[-995,631],[-1122,735],[-1199,813],[-1240,879],[-1248,940]]];
    for(const points of gaps){
      const g=guide(points.map(([q,y])=>[y,q]));
      const Y=unique([...range(316,points.at(-1)[1],32),...range(460,594,32)]);
      wire("Gap",Y.map(y=>{
        const q=g(y),dist=y-moldY(q);return f(q,y,.8+8.2*ramp(-23,-16,dist)*ramp(20,14,dist)*ramp(-914,-894,q));
      }),1.54);
    }
    for(const q of [-48,-989]){
      const y=lineY(q);
      // Pressed handle cups follow the genuine depression in the door. The
      // latch turns under at the lower edge to leave a dark finger opening.
      const loop=ellipse(q,y-2,82,28,48);
      patch("Recess",loop,[q,y-2],f,t=>.9+1.45*t*t,7);
      bead("Paint",loop,f,2.4,2);
      const face=(u,h,d)=>{
        const turn=Math.sqrt(max(0,1-u**4));
        return f(q+u*81,y-2+h*turn,2.7+d*turn);
      };
      sheet("Seal",range(-1,1,32),[[-8,3],[-7,11],[-2,17],[4,18]],
        (u,[h,d])=>face(u,h,d));
      sheet("Paint",range(-1,1,36),[[-2,11],[-1,18],[1,21],[6,22],[13,21],[20,18],[25,12],[27,5],[27,1]],
        (u,[h,d])=>face(u,h,d));
      if(q===-48&&s===1){
        patch("Chrome",ellipse(q-93,y+3,9,9,20),[q-93,y+3],f,7);
        wire("Recess",[f(q-93,y-2,8),f(q-93,y+7,8)],1.25);
      }
    }
    if(s===-1)bead("Gap",round(-1432,845,189,137,23),f,1.3,1.7);
    const repeat=round(999,593,93,27,10);
    patch("Reflector",repeat,[999,593],f,t=>9-7*t*t);bead("Seal",repeat,f,2,2.4);
    for(let j=-4;j<=4;j++)wire("Crystal",[-8,0,8].map(h=>f(999+j*8,593+h,9-j*j*.26)),1.3);

  }
  sheet("Liner",10,22,(u,v)=>[mix(-680,680,u),214+43*abs(v-.5),mix(-2025,2070,v)]);
}
function lin01(l,r,q){return clamp((q-l)/(r-l));}
