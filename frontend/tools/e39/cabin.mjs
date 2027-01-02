import {cos, sin, PI, abs, sides, samples, skin, sheet, range, wire, box, oval} from "./geometry.mjs";

// Draw the upholstery as padded, tapered horizontal sections. The shoulder
// rolls forward on the sides and the rear leans back toward the head restraint.
function cushion(material, x, rings) {
  const profile = rings.map(([y,depth,w,b,wing=0])=>samples(32,t=>{
    const u=cos(t*2*PI), v=sin(t*2*PI);
    const flatten=a=>Math.sign(a)*Math.sqrt(abs(a));
    return [x+w*flatten(u),y,depth+b*flatten(v)+wing*u*u];
  }));
  skin(material,profile,true);
}

export function seats(s) {
  const x=s*381;
  cushion("Seats",x,[
    [597,-306,1,1], [624,-313,197,65,43], [653,-325,233,79,50],
    [687,-333,248,83,55], [750,-353,249,79,49], [848,-380,248,74,35],
    [929,-410,244,72,24], [987,-429,228,73,16], [1031,-444,201,70,9],
    [1051,-449,174,54,4], [1058,-454,142,37], [1061,-455,54,14], [1062,-455,1,1],
  ]);
  for(const d of [-1,1]) {
    cushion("Seats",x+d*188,[
      [638,-265,1,1], [651,-244,49,74], [691,-239,64,92],
      [786,-281,61,97], [871,-309,55,85], [932,-342,48,73],
      [974,-376,38,55], [1007,-418,21,34], [1020,-435,1,1],
    ]);
    wire("Cabin",[[x+d*138,669,-218],[x+d*137,784,-265],
      [x+d*139,898,-309],[x+d*146,974,-343],[x+d*149,1022,-375]],1.8);
    wire("Trim",[[x+d*75,1036,-448],[x+d*75,1107,-462]],6);
  }
  cushion("Headrests",x,[
    [1080,-464,1,1], [1082,-464,84,34], [1089,-464,115,55],
    [1106,-466,139,71], [1144,-467,141,74], [1190,-470,139,71],
    [1219,-475,126,59], [1233,-476,106,38], [1238,-476,74,26], [1240,-476,1,1],
  ]);
  wire("Seats",[[x-136,1148,-441],[x-119,1224,-462],[x-58,1239,-470],
    [x+58,1239,-470],[x+119,1224,-462],[x+136,1148,-441]],2.2);
  cushion("Headrests",s*399,[
    [1043,-1336,1,1],[1048,-1336,108,46],[1078,-1340,136,69],
    [1128,-1341,135,67],[1155,-1346,113,49],[1164,-1349,83,31],[1166,-1350,1,1],
  ]);
  box("Seats",[x,599,-42],[493,153,596],61);
  box("Cabin",[s*764,614,-220],[116,568,1980],38);
  // Upper door roll, inset pulls and belt below the window.
  for(const z of [-735,221]){
    box("Seats",[s*742,786,z],[118,165,813],48);
    box("Cabin",[s*688,809,z],[34,43,794],11);
    wire("Trim",[[s*664,812,z+103],[s*663,806,z+195],[s*677,825,z+239]],5.5);
  }
  wire("Post",samples(18,t=>[s*(713+16*t),881-23*t,610-1710*t]),8);
}

export function dashboard() {
  // Curved cross-car pad with a raised brow over the driver's dials.
  const section=[[535,722],[539,475],[690,367],[791,346],[868,358],[903,381],
    [932,413],[947,469],[951,539],[947,686],[928,781],[912,815],[851,806]];
  sheet("Cabin",range(-736,736,40),section,(x,[y,z])=>{
    const t=(x/736)**2;
    return [x,y-53*t,z+89*t];
  });
  wire("Steering",samples(32,t=>{const x=1422*t-711;return [x,866-53*(x/736)**2,357+89*(x/736)**2]}),4);
  for(const x of [-208,208])box("Cabin",[x,793,470],[657,231,200],59);
  const cowl=(u,v)=>{
    const x=236*cos(PI*u);
    return [382+x,892+(118-39*v)*sin(PI*u)-19*v,302+260*v+17*(x/236)**2];
  };
  sheet("Steering",32,9,cowl);
  wire("Steering",samples(32,t=>cowl(t,0)),7);
  oval("Post",[382,913,359],[224,84,43]);
  box("Cabin",[0,671,22],[321,266,672],53);
  box("Headrests",[0,769,-159],[251,102,353],39);
  const wheel=(x,y,z)=>[385+x,913+y,261+.414*y+z];
  wire("Steering",samples(56,u=>wheel(180*cos(2*PI*u),167*sin(2*PI*u),0)),17,true,10);
  wire("Steering",[wheel(0,0,0),[385,868,343],[381,859,482]],42,false,12);
  box("Steering",wheel(0,-4,-7),[181,142,68],26,[.39,0,0]);
  for(const s of sides){
    for(const n of [0,1]){
      const ps=n?[[43,-34],[69,-92],[97,-139]]:[[77,18],[133,30],[169,34]];
      wire("Steering",ps.map(([x,y])=>wheel(s*x,y,-7)),n?15:22,false,10);
    }
    box("Post",wheel(112*s,27,-23),[49,29,9],4);
  }
}
