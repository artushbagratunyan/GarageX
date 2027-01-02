// Original E39 sedan wheel study. Cross-sections in millimetres, +X outboard.
// Style 82, silver 7J x 16 ET20, 5 x 120. Proportions read from the photographs.
// https://www.hubcaphaven.com/p/2418/aly59350-bmw-525i-530i-540i-wheel-silver-36116751762.html
// https://www.bmwcarwheels.com/bmw/style-82
// https://eeuroparts.com/product/zimmermann-5494561-disc-brake-pad-and-rotor-kit-front-and-rear
import * as T from "three";

const rubber = ["202124", 0, .72];
export const wheelMaterials = {
  TireFL: rubber, TireFR: rubber, TireRL: rubber, TireRR: rubber,
  WheelAlloy: ["9B9FA3", .79, .32],
  WheelBarrel: ["35383D", .45, .51],
  WheelSteel: ["84888c", .76, .38],
  WheelCast: ["545454", .47, .56],
  WheelBright: ["D2D4D6", .90, .185],
  WheelBolt: ["4A4845", .56, .41],
  WheelWell: ["1C1D1F", .16, .55],
  WheelCap: ["12151C", .16, .21],
  WheelBadgeBlue: ["236BAB", .16, .235],
  WheelBadgeWhite: ["E4E6EC", .18, .235],
};
const tau = Math.PI * 2;
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const cycle = n => Array.from({ length: n }, (_, i) => i);
const sat = x => T.MathUtils.clamp(x, 0, 1);

export function addWheels(part, front, rear) {
  for (const [axle, track, z, disc] of [["F", 1512, front, 162], ["R", 1526, rear, 149]]) {
    for (const sign of [1, -1]) {
      makeWheel(part, axle + (sign === 1 ? "L" : "R"), sign, track / 2, z, disc);
    }
  }
}

function makeWheel(part, id, sign, centre, z, disc) {
  const tire = "Tire" + id;
  function emit(material, vertices, indices, reverse = false) {
    const positions = [];
    for (const [x, y, depth] of vertices)
      positions.push(sign * (centre + x) / 1000, (.327 + y / 1000), z + sign * depth / 1000);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(reverse ? indices.reverse() : indices);
    geo.computeVertexNormals();
    part(material, geo);
  }

  // The closing edge shares its normal, even when the cross-section is asymmetric.
  function loft(key, rows, columns, sample, reverse = false, wrap = false) {
    const vs = [], fs = [];
    for (let i = 0; i < rows; ++i) {
      for (let j = 0; j < columns; ++j) {
        vs.push(sample(i, j));
        if (!i || (!wrap && !j)) continue;
        const d = i * columns + j;
        const c = j ? d - 1 : d + columns - 1;
        fs.push(c - columns, c, d, c - columns, d, d - columns);
      }
    }
    emit(key, vs, fs, reverse);
  }
  function turned(key, xr, slices = 76, centreYZ = [0, 0], reverse = false) {
    loft(key, xr.length, slices, (i, j) => {
      const [x, r] = xr[i], [p, q] = polar(r, j * tau / slices);
      return [x, p + centreYZ[0], q + centreYZ[1]];
    }, reverse, true);
  }

  // 225/55 R16. One continuous tread with four deep channels and staggered
  // lateral cuts. The stations on the centre rib keep a true 327 mm radius.
  const wall = [
    [91, 208], [98, 214], [100.5, 219], [104, 224], [105, 226],
    [105.7, 226.7], [105.7, 227.7], [105.2, 229],
    [108.4, 238], [110.9, 248], [112.5, 263], [112.4, 274],
    [111.2, 286], [111.35, 287], [111.1, 288], [110.45, 289],
    [109.7, 294], [108.8, 300],
  ];
  const pitches = 44;
  const phases = [0, .28, .5, .56, .64];
  const shoulder = [
    [107,306,0], [104,312,1.2], [100,317,3.5], [94,322,5.2],
    [89,324,5.6], [78,325.5,5.8], [65,326,5.8], [62,325.2,4.8],
    [60,319,0], [54,319,0], [52,325.5,3.4], [43,326.6,3.8],
    [37,326.8,2.5], [27,326.9,0], [24,326,0], [22,320,0],
    [16,320,0], [14,326,0], [12,327,0],
  ];
  const crown = [...shoulder, ...shoulder.slice().reverse().map(([x,r,cut])=>[-x,r,cut])];
  const treadSteps = pitches * phases.length;
  const treadPoint = (i,j) => {
    const [x,r,cut] = crown[i];
    const k = j % phases.length, pitch = Math.floor(j / phases.length);
    const sweep = (107 - Math.abs(x)) / 190;
    const angle = tau * (pitch + phases[k] + sweep) / pitches;
    return [x, ...polar(r - (k === 3 ? cut : 0), angle)];
  };
  loft(tire, crown.length, treadSteps, treadPoint, false, true);
  // Match the shoulder at full resolution and relax tessellation on the sidewall.
  for (const s of [1, -1]) {
    const sides = s === 1 ? wall : wall.slice().reverse().map(([x, r]) => [-x, r]);
    turned(tire, sides, pitches * 2);
    const vs = [], fs = [];
    for (let pitch = 0; pitch < pitches; pitch++) {
      const p = vs.length;
      for (const phase of [0,.5,1])
        vs.push([s * 108.8, ...polar(300, tau * (pitch + phase) / pitches)]);
      for (let j = 0; j <= 5; j++)
        vs.push(treadPoint(s===1 ? 0 : crown.length-1, pitch*5+j));
      for (const ix of [0,3,4, 0,4,1, 1,4,5, 1,5,6, 1,6,2, 2,6,7, 2,7,8]) fs.push(p+ix);
    }
    emit(tire,vs,fs,s===-1);
  }

  // Barrel, bead flanges, raised face and radiused outer rim.
  turned("WheelBarrel", [
    [-100,213], [-101,209], [-101,196], [-99,193], [-84,191],
    [-59,189], [-36,189], [-17,190], [16,190], [44,190], [58,191], [67,192],
  ]);
  turned("WheelAlloy", [
    [67,192], [73,193], [79,195], [84,197], [89.5,200], [94,204],
    [97.8,209], [99,212.5], [98.7,214.6], [97.5,216], [95,216.5],
    [92,216], [89,213], [88.9,203.2], [-89,203.2], [-90,214.5],
    [-94,216], [-98,215.5], [-100,213],
  ]);

  // Bright machined bead and rolled inner return separate the spokes from the tire.
  turned("WheelBright", [[97,208],[99,209],[99.4,211],[99,212.2]],96);
  turned("WheelBarrel", [[76,191],[78,192],[77,193]],88);
  // Air stem reaches through the inner barrel between the spokes.
  const valve=polar(181,tau/40);
  turned("WheelWell",[[65,5],[77,4.8],[83,3.2],[91,3.2],[91,.1]],12,valve);
  turned("WheelBright",[[83,3.3],[86,3.4]],12,valve);
  // Annular hub plate with true sockets. The alternating smaller openings
  // between lug recesses are characteristic of this casting.
  const loop = (n, radius, y = 0, d = 0) => cycle(n).map(j => {
    const [a,b] = polar(radius, tau * j / n);
    return new T.Vector2(a + y, b + d);
  });
  const contour = loop(160,80), holes = [loop(64,35.5)];
  for (let i=0; i<10; i++) {
    const ctr = polar(60, i * tau / 10);
    const pilot = i % 2 === 0;
    if (pilot) {
      holes.push(loop(12,5.2,...ctr));
      turned("WheelAlloy", [[36,3.8],[57,3.8],[59,4.45],[60,5.2]],12,ctr);
      turned("WheelWell", [[36.5,.2],[36.5,3.9]],12,ctr);
    } else {
      holes.push(loop(22,16.2,...ctr));
      turned("WheelAlloy", [[37,12.6],[51,12.6],[55.2,13.1],[58.6,14.4],[60,16.2]],22,ctr);
      turned("WheelWell", [[36.8,5],[36.8,12.7],[49,12.65]],22,ctr);
      turned("WheelBolt", [[37,10],[40,11.8],[42,11.7],[43,9.5]],16,ctr);
      turned("WheelBolt", [[42,9.8],[51,9.8],[52.2,8.4],[52.2,.2]],6,ctr,true);
    }
  }
  const hub = T.ShapeUtils.triangulateShape(contour, holes);
  emit("WheelAlloy", [...contour, ...holes.flat()].map(v=>[60,v.x,v.y]),hub.flat());
  turned("WheelCast", [[20,79.8],[60,79.8]],80);
  turned("WheelAlloy", [[55,34.8],[59,34.8],[60,35.5]],64);
  turned("WheelBright", [[62.1,32.3],[62.6,32.8],[62,34],[60,34.4],[57,34]],64);
  turned("WheelCap", [[63,.01],[63,20.8],[62.7,24],[62.1,32.6]],64);
  for (let k=0; k<4; ++k) {
    const pts = [[63.45,0,0], ...cycle(17).map(i=>[63.3, ...polar(20.5,tau * (k/4+i/64))])];
    emit((k + (sign===1 ? 1 : 0))%2 ? "WheelBadgeBlue" : "WheelBadgeWhite",pts,cycle(16).flatMap(i=>[0,i+1,i+2]));
  }
  turned("WheelBright", [[63.1,20.6],[63.2,21.7],[63.0,22.1]],64);

  // Two blades per sector. The inner edge of each pair stays parallel,
  // while the gap between pairs opens later with a narrower fillet.
  // [radius, inner and outer tangential offsets, axial crown, back face]
  const stations = [
    [80,0,null,60,20], [82,0,null,60.35,22], [83,4,null,60.7,23],
    [85.4,8,null,61.6,24], [88.5,10.8,null,63.4,25],
    [92,12.25,null,65.3,26], [97,13.2,null,68.3,28],
    [98,13.35,28.3,68.9,28.5], [100,13.5,27.6,70.1,29],
    [105,13.8,27.4,73.4,30], [116,14.2,27.5,79,34],
    [136,14.5,27.7,85.7,40], [154,14.8,28.6,89.6,45],
    [174,15,30,92.2,49], [190,15,31.2,94.5,54],
    [197,14.4,32,95.6,56], [202,13,34.4,96.5,58],
    [205.7,10,39,96.8,59], [211,8,41,96,60],
  ];
  const profile = [0,.065,.14,.27,.50,.73,.86,.935,1];
  for (let i=0; i<10; i++) {
    const phi = i * tau / 10;
    for (const hand of [-1,1]) {
      function blade(k,j,back=0) {
        const [r,t0,t1,crown,heel] = stations[k];
        const lo = Math.asin(t0/r), hi = t1 === null ? tau/20 : Math.asin(t1/r);
        const u = k ? profile[j] : j/8;
        const round = [4.4,1.85,.84,.23,0,.23,.84,1.85,4.4][j];
        const fillet = sat((r - (j<4 ? 82 : 97)) / 8);
        const face = crown - round * fillet - 1.45 * fillet * Math.sin(Math.PI*(r-80)/132);
        // A little draft on each cast wall. Fade to zero near the hub.
        const angle = lo + (hi-lo)*u + (u-.5)*.013*back*fillet;
        return [face + (heel-face)*back, ...polar(r,phi+hand*angle)];
      }
      const reverse = hand === -1;
      loft("WheelAlloy",stations.length,9,(k,j)=>blade(k,j),reverse);
      loft("WheelBarrel",stations.length,2,(k,j)=>blade(k,8*j,1),!reverse);
      for (const j of [0,8]) {
        const start = j === 0 ? 1 : 6;
        loft("WheelAlloy",stations.length-start,3,
          (k,h)=>blade(k+start,j,[0,.16,1][h]),j===0 ? !reverse : reverse);
      }
    }
  }

  // Disc faces wrap around a recessed vent band with separate bell and
  // stamped dust shield. The rear disc is smaller and has a taller hat.
  const isFront = id[0]==="F", hat = isFront ? 86 : 99;
  const x = isFront ? -19 : -20, width = isFront ? 30 : 20;
  turned("WheelWell", [
    [x-width-7,48],[x-width-7,disc-24],[x-width-6,disc-7],[x-width-3,disc+3],
    [x-width-3,disc+6],
  ]);
  turned("WheelCast", [
    [20,1],[20,76],[18.5,hat-6],[15,hat-3],[x+3,hat-2],[x,hat],[x,hat+3],
  ]);
  turned("WheelSteel", [
    [x,hat+3],[x+.2,hat+5],[x+.2,disc-3],[x+.45,disc-2],[x+.3,disc-.8],
    [x,disc],[x-width*.29,disc],[x-width*.30,disc-5],[x-width*.70,disc-5],
    [x-width*.71,disc],[x-width,disc],[x-width,hat],
  ]);
  // Curved floating caliper, stepped carrier jaws and inset casting rib.
  const phi = sign * (isFront ? -1.43 : 1.54);
  function caliper(material, angle, span, body) {
    const shape = [
      [-1,.51],[-.96,.78],[-.84,.96],[-.64,1],[.64,1],[.84,.96],
      [.96,.78],[1,.51],
    ];
    const sample = (i,j) => {
      const [t,shrink] = shape[i], [a,b] = body[j];
      return [a*shrink-23*(1-shrink), ...polar(disc-12+(b+12)*shrink,angle+t*span)];
    };
    loft(material,shape.length,body.length,sample,true,true);
    const ends = body.map(([a,b])=>new T.Vector2(a,b));
    const triangles = T.ShapeUtils.triangulateShape(ends,[]).flat();
    for(const i of [0,shape.length-1])
      emit(material,body.map((_,j)=>sample(i,j)),[...triangles],i===0);
  }
  caliper("WheelCast",phi,.44,[
    [9,-34],[10,-1],[8,7],[2,13],[-5,15],[-58,15],[-66,11],[-70,-7],
    [-70,-30],[-61,-43],[-54,-43],[-51,3],[-16,3],[-15,-35],
  ]);
  for(const edge of [-1,1])
    caliper("WheelBolt",phi+edge*.38,.12,[
      [10,-48],[15,-42],[15,-2],[10,5],[-9,3],[-11,-41],[-4,-48],
    ]);
  caliper("WheelSteel",phi,.30,[[8,-27],[12,-22],[12,-16],[8,-12],[5,-20]]);
}
