// Original E39 surface tools. Control points are millimetres, Y up, nose +Z.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const {abs,sin,cos,sqrt,PI,pow,min,max}=Math;
export const mix=(a,b,u)=>a+(b-a)*u;
export const blend=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
export const clamp=(v,l=0,h=1)=>max(l,min(h,v));
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export const lin=(a,b,t)=>clamp((t-a)/(b-a));
export const ramp=(a,b,t)=>smooth(lin(a,b,t));
export const sides=[1,-1];
export const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
export const range=(a,b,n)=>samples(n,t=>mix(a,b,t));
export const unique=values=>[...new Set(values)].sort((a,b)=>a-b);
// Shape-preserving cubic interpolation at nonuniform cross sections.
export function guide(pairs) {
  const slopes=pairs.slice(1).map(([x,y],i)=>(y-pairs[i][1])/(x-pairs[i][0]));
  const tangent=pairs.map((_,i)=>{
    const a=slopes[i-1], b=slopes[i];
    return a===undefined?b:b===undefined?a:a*b<=0?0:2*a*b/(a+b);
  });
  return x=>{
    if(x<=pairs[0][0])return pairs[0][1];
    let i=1;
    while(i<pairs.length && x>pairs[i][0])i++;
    if(i===pairs.length)return pairs[i-1][1];
    const [l,a]=pairs[i-1],[r,b]=pairs[i], h=r-l,t=(x-l)/h;
    return mix(a,b,smooth(t))+h*t*(1-t)*((1-t)*tangent[i-1]-t*tangent[i]);
  };
}
export const batches=new Map();
export function part(name,geo){
  if(!batches.has(name))batches.set(name,[]);
  batches.get(name).push(geo);
}
export function add(name,geo){
  part(name,geo.scale(.001,.001,.001));
}
// Calculate normals only after the full compound curvature has been applied.
// Join the normals at the closing edge of a wrapped surface.
export function sheet(name,U,V,fn,flip=false,wrap=false,normalAt=null){
  if(typeof U==="number")U=range(0,1,U);
  if(typeof V==="number")V=range(0,1,V);
  const w=U.length, h=V.length;
  const p=[],index=[],uv=[],normals=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    p.push(...fn(U[i],V[j],i,j));uv.push(i/(w-1),j/(h-1));
    if(normalAt)normals.push(...normalAt(U[i],V[j],i,j));
    const k=j*w+i;
    if(i&&j)index.push(k-w-1,k-w,k,k-w-1,k,k-1);
  }
  if(flip)index.reverse();
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  if(normalAt)geo.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
  else geo.computeVertexNormals();
  if(wrap){
    const n=geo.attributes.normal;
    for(let j=0;j<h;j++){
      const a=j*w,b=a+w-1;
      const v=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();
      n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
    }
  }
  add(name,geo);
}
export function skin(name,rings,flip=false){
  sheet(name,rings[0].length-1,rings.length-1,(_,t,i,j)=>rings[j][i],flip,true);
}
export function path(points,closed=true,num=points.length*5){
  return new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)),closed).getPoints(num).map(p=>p.toArray());
}
export function wire(name,points,r=2,closed=false,n=5){
  const curve=new T.CatmullRomCurve3(points.slice(0,closed?-1:undefined).map(p=>new T.Vector3(...p)),closed);
  add(name,new T.TubeGeometry(curve,max(5,points.length-1),r,r<1.85?4:n,closed));
}
export function box(name,c,size,r=2,ang=[0,0,0]){
  add(name,new RoundedBoxGeometry(...size,r<=2?1:2,r).rotateX(ang[0]).rotateY(ang[1]).rotateZ(ang[2]).translate(...c));
}
export function oval(name,c,r,ang=0){
  add(name,new T.SphereGeometry(1,20,10).scale(...r).rotateY(ang).translate(...c));
}
export const ellipse=(x,y,w,h,n=36)=>samples(n,t=>[x+w*cos(t*2*PI),y+h*sin(t*2*PI)]);
export function round(x,y,w,h,r=5,n=7){
  const out=[];
  for(let i=0;i<4;i++){
    const sx=i===0||i===3?1:-1,sy=i<2?1:-1;
    for(let k=0;k<=n;k++){
      const a=PI*.5*(i+k/n);
      out.push([x+sx*(w*.5-r)+r*cos(a),y+sy*(h*.5-r)+r*sin(a)]);
    }
  }
  return [...out,out[0]];
}
export function patch(name,loop,center,fn,depth=0,steps=4){
  const [cx,cy]=center;
  sheet(name,loop.length-1,steps,(_,t,i)=>{
    const [x,y]=loop[i];return fn(mix(cx,x,t),mix(cy,y,t),typeof depth==='function'?depth(t):depth);
  },false,true);
}
export function surround(name,loop,center,fn,profile){
  skin(name,profile.map(([a,b,d])=>loop.map(([x,y])=>fn(mix(center[0],x,a),mix(center[1],y,b),d))));
}
export const bead=(name,loop,fn,d,r)=>wire(name,loop.map(([x,y])=>fn(x,y,d)),r,true);
export const front=1528,rear=front-2830;
