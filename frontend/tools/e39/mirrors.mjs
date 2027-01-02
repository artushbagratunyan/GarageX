import { range, samples, sheet, skin, wire, mix, PI, sin, cos } from "./geometry.mjs";

// One implicit shell, five regular grids. The quadratic term keeps curvature
// across the broad face, while the sixth power rounds the corners of the rim.
// Project a point of the open half-cube onto
//   0.29 (u² + v²) + 0.71 (u⁶ + v⁶) + w² = 1
// so the front patch has neither a pole nor long edges spanning the entire cap.
function project(a,b,c) {
  const q = .29*(a*a+b*b)+c*c;
  const r = .71*(a**6+b**6);
  let scale2 = 1;
  for (let i=0;i<7;i++) {
    scale2 -= (scale2*(q+r*scale2*scale2)-1)/(q+3*r*scale2*scale2);
  }
  const scale = Math.sqrt(scale2);
  return [a*scale,b*scale,c*scale];
}

function normalized(x,y,z) {
  const d = Math.hypot(x,y,z);
  return [x/d,y/d,z/d];
}

export function doorMirror(s, cab) {
  // The trailing edge slopes toward the driver. Keep the outer tip at
  // 990.5 mm on either side of the car, including the black perimeter.
  const point = (u,v,d) => [s*(907+83.5*u),984+59*v+4*u,638-21*u+d];
  function panel(U,V,dir) {
    const at = (a,b) => project(...dir(a,b));
    sheet("Paint",U,V,(a,b)=>{
      const [u,v,w] = at(a,b);
      return point(u,v,98*w);
    },s<0,false,(a,b)=>{
      // Analytic gradient, transformed by the inverse transpose of the
      // mounting frame. Adjacent patches agree even after triangulation.
      const [u,v,w] = at(a,b);
      const gx = .29*u+2.13*u**5, gy = (.29*v+2.13*v**5)/59, gz = w/98;
      return normalized(s*(gx-4*gy+21*gz)/83.5,gy,gz);
    });
  }
  const cols = range(-1,1,28), rows = range(-1,1,22);
  const sides = [
    [cols,(t,w)=>[t,-1,w]], [rows,(t,w)=>[1,t,w]],
    [cols,(t,w)=>[-t,1,w]], [rows,(t,w)=>[-1,-t,w]],
  ];
  panel(cols,rows,(a,b)=>[a,b,1]);
  const rim = [];
  for (const [U,dir] of sides) {
    panel(U,range(0,1,12),dir);
    for (const t of U.slice(0,-1)) rim.push(project(...dir(t,0)));
  }
  rim.push(rim[0]);
  const ring = (x,y,d) => rim.map(([u,v])=>point(x*u,y*v,d));
  // Folded painted edge, narrow black backing and raised retaining gasket.
  skin("Paint",[ring(1,1,0),ring(.998,.997,-1.2),ring(.987,.981,-2.4)],s>0);
  skin("Post",[ring(.987,.981,-2.4),ring(.985,.979,-6),ring(.966,.954,-8.5),
    ring(.926,.894,-8.5),ring(.915,.88,-6.8),ring(.915,.88,-1)],s>0);
  wire("Seal",ring(.918,.884,-6.4),1.4,true,6);

  // Convex mirror glass, recessed behind the seal. No decorative lines on
  // the painted housing and no coincident layer over the reflective face.
  const glass = (a,b) => {
    const [u,v] = project(a,b,1-Math.max(a*a,b*b));
    return [.922*u,.89*v];
  };
  sheet("Mirror",cols,rows,(a,b)=>{
    const [u,v] = glass(a,b);
    return point(u,v,-4.6+1.55*u*u+.89*v*v);
  },s>0,false,(a,b)=>{
    const [u,v] = glass(a,b), ny = 1.78*v/59;
    return normalized(s*(-21+3.1*u-4*ny)/83.5,ny,-1);
  });

  // Black triangular sail following the front quarter of the window,
  // with a flared rubber swivel boot rather than a pedestal in mid-air.
  const sail = (t,h) => cab(mix(539+8*h,671-112*h,t),914+h*(99+2*t),6);
  sheet("Seal",12,8,sail,s>0);
  wire("Seal",[...samples(15,t=>sail(0,t)),sail(.5,1),
    ...samples(15,t=>sail(1,1-t)),sail(.5,0),sail(0,0)],2.8,true,7);
  const boot = [
    [781,945,639,34,60], [800,944,647,32,55], [813,942,658,29,46],
    [820,940,672,26,39], [826,938,682,24,32], [834,937,687,22,25],
    [852,937,690,20,24], [876,944,689,19,22], [894,952,688,13,17],
  ];
  skin("Seal",boot.map(([x,y,z,h,w])=>samples(28,t=>[
    s*x, y+h*cos(2*PI*t), z+w*sin(2*PI*t),
  ])),s<0);
}
