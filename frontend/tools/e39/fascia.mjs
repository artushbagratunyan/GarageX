import {PI,abs,cos,sin,mix,blend,guide,sides,range,samples,sheet,wire,ellipse,round,bead,patch,surround,box,skin} from "./geometry.mjs";
import {face,side,endNormal} from "./panels.mjs";
import {topY,hoodAt} from "./roof.mjs";
// Cut apertures into each fascia. A common section defines both paint boundaries
// and the lens/surround perimeter, including the outer corner return.
function aperture(rows){
  const y=[],f=guide(rows.map(([h,x])=>[h,x])),g=guide(rows.map(([h,,x])=>[h,x]));
  for(let i=1;i<rows.length;i++)y.push(...range(rows[i-1][0],rows[i][0],3).slice(0,-1));
  y.push(rows.at(-1)[0]);
  const a=y[0],b=y.at(-1);
  const ring=[...y.map(h=>[f(h),h]),...range(f(b),g(b),16).slice(1).map(x=>[x,b]),...y.slice(0,-1).reverse().map(h=>[g(h),h]),...range(g(a),f(a),16).slice(1).map(x=>[x,a])];
  return {a,b,f,g,y,ring};
}
const kidneys=aperture([[543,89,148],[545,55,181],[550,36,208],[560,23,220],[581,17,228],[627,13,240],[660,12,246],[678,19,241],[687,34,218],[692,51,183],[695,81,145]]);
const head=aperture([[551,335,620],[553,291,692],[561,275,763],[574,280,804],[597,290,822],[621,300,822],[652,317,811],[674,337,782],[683,352,751],[686,404,605]]);
const duct=aperture([[297,0,668],[301,0,694],[312,0,715],[332,0,726],[362,0,724],[378,0,714],[386,0,700],[389,0,684]]);
const lamps=aperture([[709,493,762],[712,447,798],[721,429,830],[747,428,830],[789,438,830],[842,453,830],[880,475,830],[894,496,789],[898,526,682]]);
function closure(end,s,F,holes){
  const ymin=end===1?192:290, high=end===1?688:919;
  const Y=[...new Set([...range(ymin,high,32),...holes.flatMap(h=>h.y),...(end===1?[199,219,228,233,250,251,270,275,409,470,492,513,518,525,532,536,539,543,548,597,673]:[291,303,324,355,366,375,382,421,469,537,575,599,609,613,617,625,629,650,674,827,853,907])])].sort((a,b)=>a-b);
  // Fill between the openings, with the stations split at each join.
  const edges=[ymin,...holes.flatMap(h=>[h.a,h.b]),Y.at(-1)].sort((a,b)=>a-b);
  for(let i=1;i<edges.length;i++){
    const a=edges[i-1],b=edges[i];if(a===b)continue;
    const cuts=holes.filter(h=>h.a<=a&&h.b>=b);
    const y=Y.filter(h=>h>=a&&h<=b);
    for(let j=0;j<=cuts.length;j++){
      const left=cuts[j-1]?.g??(()=>0),right=cuts[j]?.f??(()=>830);
      const count=Math.ceil(Math.max(...y.map(h=>right(h)-left(h)))/17);
      if(!count)continue;
      sheet("Paint",count,y,(t,h)=>F(mix(left(h),right(h),t),h,0),end*s<0,false,
        (t,h)=>endNormal(end,s,mix(left(h),right(h),t),h));
    }
  }
  sheet("Paint",68,5,(u,t)=>F(830*u,mix(Y.at(-1),topY(end,u),t),0),end*s<0,false,
    (u,t)=>endNormal(end,s,830*u,mix(Y.at(-1),topY(end,u),t)));
  sheet("Liner",68,4,(u,t)=>blend(F(830*u,ymin,0),[s*650*u,200,end*1815],t));
}
function kidney(F){
  const loop=kidneys.ring, c=[125,620];
  surround("Chrome",loop,c,F,[[1.023,1.032,-3],[1.018,1.029,7],[1.007,1.016,14],[.988,.986,18],[.956,.951,19],[.926,.906,17],[.899,.877,10],[.888,.86,2],[.875,.837,-16]]);
  surround("Grille",loop,c,F,[[.89,.865,2],[.875,.84,-25],[.84,.8,-64]]);
  patch("Void",loop,c,F,-65);
  for(let i=0;i<11;i++){
    const x=35+i*19.1;
    const valid=kidneys.y.filter(y=>kidneys.f(y)<=x && kidneys.g(y)>=x);
    const edge=round(0,-17,7,43,3,2);
    sheet("Grille",edge.length-1,7,(_,v,k)=>{
      const [dx,d]=edge[k];const h=mix(valid[0]+1,valid.at(-1)-1,v);
      return F(x+dx+(i-5)*.84*(v-.5),h,d+1.3*sin(PI*v));
    },false,true);
    // Polished leading edge on each individually recessed slat.
    sheet("Chrome",4,12,(u,t)=>F(x+1.5*(u-.5)+(i-5)*.84*(t-.5),mix(valid[0]+10,valid.at(-1)-10,t),4.65+.95*sin(PI*u)+.8*sin(PI*t)));
    wire("Slat",samples(12,t=>F(x+(i-5)*.84*(t-.5),mix(valid[0]+12,valid.at(-1)-12,t),3.95+.98*sin(PI*t))),.84);
  }
}
function projector(F,x,y,r,outer){
  const radial=(mat,profile)=>skin(mat,profile.map(([a,d])=>ellipse(x,y,r*a,r*a,64).map(([u,v])=>F(u,v,d))));
  // Cup, machined lip, inner reflector facets and an annular light guide.
  radial("Optic",[[1.03,-45],[1.03,-20],[.96,-13],[.91,-10],[.84,-19],[.67,-41],[.45,-58],[.01,-67]]);
  radial("Seal",[[1.1,-42],[1.07,-16],[1.015,-10],[.98,-10]]);
  radial("Halo",[[.977,-14],[.977,-8],[.956,-5],[.922,-5],[.89,-9],[.898,-14]]);
  radial("Grille",[[1.016,-21],[1.012,-9],[.987,-8.7],[.975,-14]]);
  radial("Reflector",[[.905,-13],[.902,-8],[.886,-8.1],[.875,-15]]);
  // Scalloped high-beam reflector bowl and Fresnel facets, not a painted circle.
  const slices=outer?32:42;
  sheet("Optic",slices*2,8,(u,v,i)=>{
    const a=2*PI*u,dist=r*mix(.24,.875,v);
    return F(x+dist*cos(a),y+dist*sin(a),-63+48*v**1.56+(i%2)*3.65*v);
  },false,true);
  for(let k=0;k<30;k++){
    const t=k*2*PI/30;
    wire("Prism",[.87,.73,.48].map((v,i)=>F(x+r*v*cos(t),y+r*v*sin(t),[-17,-31,-54][i])),.83,false,4);
  }
  if(outer){
    radial("Chrome",[[.715,-37],[.622,-26],[.563,-22],[.535,-22],[.52,-26]]);
    radial("Beam",samples(8,t=>[.523*cos(t*PI/2),-26+17.5*sin(t*PI/2)]));
    radial("Reflector",[[.54,-22],[.52,-21],[.495,-21]]);
  }else{
    radial("Chrome",[[.23,-64],[.174,-47],[.14,-43],[0,-43]]);
    radial("Beam",[[.18,-46],[.13,-42],[.045,-41.6],[0,-41.6]]);
  }
}
function lights(F){
  const loop=head.ring,c=[543,620];
  patch("Void",loop,c,F,-83);
  surround("Seal",loop,c,F,[[1.007,1.046,-6],[1.011,1.04,1],[.998,.999,3.5],[.989,.967,-1],[.989,.965,-85]]);
  projector(F,407,617,62.8,false);projector(F,557,617,63.6,true);
  // The small outer unit is the turn signal, with a reflector instead of
  // a third halo. Leave the clear cover separate from the amber flutes.
  const indicator=ellipse(677,615,38,39,30);
  patch("Optic",indicator,[677,615],F,t=>-59+40*t*t);
  surround("Reflector",indicator,[677,615],F,[[1.08,1.06,-55],[1.035,1.04,-17],[.961,.954,-17],[.96,.93,-23]]);
  patch("Amber",ellipse(677,615,13,16,20),[677,615],F,t=>-26-9*t*t);
  for(let j=0;j<21;j++){
    const a=2*PI*j/21;
    wire("Reflector",samples(5,u=>F(677+(15+22*u)*cos(a),615+(17+20*u)*sin(a),-48+32*u)),1.15);
  }
  const right=guide([[563,720],[580,788],[611,811],[654,797],[668,775],[680,752]]);
  const left=h=>717-9*((h-622)/60)**2;
  sheet("Amber",28,24,(u,v)=>{
    const h=mix(565,678,v);
    return F(mix(left(h),right(h),u),h,-7+3.5*sin(PI*u)*sin(PI*v));
  });
  wire("Grille",range(566,678,20).map(y=>F(left(y)-1,y,-4)),2.3);
  for(let k=0;k<13;k++)wire("Flute",samples(10,t=>{const h=mix(569,678,t);return F(mix(left(h),right(h),k/13),h,-3)}),.65);
  wire("Reflector",samples(45,u=>F(mix(299,716,u),559+2*sin(PI*u),-2)),2.6);
  // Continuous molded polycarbonate rather than a triangle fan pinched at the optical axis.
  sheet("Lens",58,head.y,(u,h)=>F(mix(head.f(h),head.g(h),u),h,2.2+12*sin(u*PI)*sin(PI*(h-head.a)/(head.b-head.a))));
  for(const [h,d] of [[563,-3],[567,-5],[674,-4],[679,-5]]) {
    wire("Reflector",samples(27,t=>F(mix(head.f(h)+6,head.g(h)-42,t),h+2*sin(t*PI),d)),.8);
  }
  bead("Seal",loop,F,3,3.1);
  wire("Gap",samples(22,t=>F(0+t*270,533+6*t*t,2)),1.9);
}
function intake(F,s){
  const loop=duct.ring;
  patch("Void",loop,[351,345],F,-74,8);
  surround("Void",loop,[351,345],F,[[1,1,0],[.995,.97,-12],[.988,.91,-76]]);
  // The non-Sport mouth is one continuous opening. Only roll its outer lip.
  const rim=loop.slice(duct.y.length-1);
  sheet("Paint",rim.length-1,[[1,1,0],[1,.994,.8],[.999,.965,-3],[.998,.91,-11]],
    (_, [a,b,d],i)=>F(rim[i][0]*a,mix(345,rim[i][1],b),d));
  // Recessed fin stack and inclined support stays behind the non-Sport lower intake.
  for(let j=0;j<6;j++)sheet("Grille",32,3,(u,v)=>F(624*u,303+15*j+v*4,-63-v*5));
  for(const side of [0,1]){
    const y=329+side*29;
    wire("Grille",samples(33,u=>F(u*610,y,-30)),3.1);
  }
  for(let i=0;i<5;i++){
    const x=75+i*121;
    sheet("Grille",3,5,(u,v)=>F(x+u*5+v*7,297+v*92,-18+2*u));
  }
  const fog=(x,y,d)=>F(x,y,.78*d-28);
  const ring=ellipse(674,344,47,46);
  surround("Grille",ring,[674,344],fog,[[1.04,1.02,-68],[1.038,1,0],[.92,.91,2],[.84,.85,-13]]);
  patch("Optic",ellipse(674,344,41,40),[674,344],fog,t=>-49+37*t*t,8);
  bead("Reflector",ellipse(674,344,37,37),fog,-8,2.1);
  patch("Beam",ellipse(674,344,20,20),[674,344],fog,t=>-14-8*t*t);
  patch("Crystal",ellipse(674,344,40,39),[674,344],fog,t=>1-8*t*t,9);
  for(let i=0;i<6;i++)wire("Prism",[-27,0,27].map(k=>fog(651+i*9,344+k,-6)),1);
  wire("Trim",samples(54,u=>F(830*u,256,1)),1.1);
  const w=round(555,526,51,12,4);
  patch("Seal",w,[555,526],F,6);bead("Trim",w,F,7,1.1);
  for(const h of [0,1])box("Post",[s*(548+15*h),530,F(548+15*h,530)[2]+6],[9,7,12],3);
}
function rearLight(F){
  const loop=lamps.ring,c=[625,804];
  patch("Optic",loop,c,F,-26);
  surround("Seal",loop,c,F,[[1.02,1.035,-5],[1.009,1.02,3],[.991,.99,3],[.985,.986,-30]]);
  const lamp=(u,y,d)=>F(mix(lamps.f(y),lamps.g(y),u),y,d);
  for(const [a,b,m] of [[710,838,"Ruby"],[838,844,"DarkRed"],[844,897,"ClearTail"]]){
    sheet(m,36,10,(u,v)=>lamp(u,mix(a,b,v),4+3*sin(v*PI)*sin(u*PI)));
  }
  // Fine prismatic flutes behind the red light guides and the clear turn strip.
  // Each shallow ridge has its own highlight, with darker cell divisions.
  for(const [a,b,m,count] of [[712,837,"Ruby",36],[846,894,"ClearTail",42]]){
    sheet(m,count*2,8,(u,v,i)=>lamp(u,mix(a,b,v),7.15+(i%2)*1.12));
  }
  for(const u of [.225,.59,.805]){
    wire("DarkRed",samples(11,v=>lamp(u,mix(716,837,v),8.3)),1.55);
  }
  // Distinct reflector chambers and horizontal optical guides behind the lens.
  for(let j=0;j<3;j++){
    const u0=[.103,.462,.674][j];
    const width=[.087,.116,.11][j];
    sheet("DarkRed",32,6,(u,v,i)=>lamp(u0+width*cos(u*2*PI)*v,788+38*sin(u*2*PI)*v,7.7+1.55*v*v+(i%2)*.48),false,true);
  }
  const rev=round(566,763,101,57,6);
  bead("DarkRed",rev,F,9,2.3);
  patch("ClearTail",rev,[566,763],F,9.25);
  sheet("Reflector",24,4,(u,v,i)=>F(518+96*u,737+52*v,9.4+(i%2)*1.2));
  for(let j=0;j<4;j++)wire("Prism",samples(15,t=>F(516+100*t,743+j*13,10)),1);
  for(let j=0;j<9;j++){
    const h=722+j*13;
    const start=h>734&&h<795?.48:0;
    if(start)wire(j%3===0?"BrightRed":"DarkRed",samples(10,t=>lamp(.185*t,h,9)),1.7);
    wire(j%3===0?"BrightRed":"DarkRed",samples(22,t=>lamp(mix(start,.998,t),h,9.3)),j%3===0?2.4:1.45);
  }
  for(let j=0;j<6;j++)wire("Prism",samples(33,t=>lamp(t,848+j*7,8.65)),1.28);
  // Molded lens over the reflector cells, continuous to the quarter panel.
  wire("Seal",samples(38,t=>lamp(t,841,10)),1.65);
  // Keep the clear reversing pocket and the direction-indicator strip
  // outside the red optical cover, even on steep rear-quarter views.
  const cover=(mat,a,b,left=()=>0,right=()=>1,steps=36)=>{
    const H=range(a,b,Math.ceil((b-a)/6));
    sheet(mat,steps,H,(t,h)=>{
      const u=mix(left(h),right(h),t);
      return lamp(u,h,11.8+6*sin(PI*u)*sin(PI*(h-710)/187));
    });
  };
  const cut=x=>h=>(x-lamps.f(h))/(lamps.g(h)-lamps.f(h));
  cover("TailCover",710,735);
  cover("TailCover",735,791,()=>0,cut(516),9);
  cover("Crystal",735,791,cut(516),cut(616),10);
  cover("TailCover",735,791,cut(616),()=>1,19);
  cover("TailCover",791,843);
  cover("Crystal",843,897);
  const first=loop.findIndex(([x])=>x>=829);
  const last=loop.findLastIndex(([x])=>x>=829);
  wire("Seal",[...loop.slice(last,-1),...loop.slice(0,first+1)].map(([x,y])=>F(x,y,5)),2.6);
}
function badge(map){
  const C=[0,0],disc=r=>ellipse(0,0,r,r,32);
  patch("Badge",disc(43),C,map,3);
  bead("BadgeRim",disc(42),map,4,2.3);
  for(let k=0;k<4;k++)sheet(k%2?"BadgeWhite":"BadgeBlue",14,4,(u,t)=>{
    const a=PI*.5*(u+k);return map(cos(a)*27*t,sin(a)*27*t,5);
  });
  bead("BadgeRim",disc(27),map,5,1);
}
export function fascia(){
  for(const s of sides)for(const end of sides){
    const f=end>0,F=(x,y,d=0)=>face(end,s*x,y,d);
    closure(end,s,F,f?[kidneys,head,duct]:[lamps]);
    if(f){
      kidney(F);lights(F);intake(F,s);
      // Continue the hood shut line to the top of each headlamp.
      wire("Gap",samples(8,t=>F(622.5+t,mix(topY(1,.75),686,t),1)),1.82);
    }else{
      rearLight(F);
      // Turn the lamp into the rear quarter.
      const at=(q,y,d)=>side(s,-q,y,d);
      const low=guide([[721,2300],[725,2222],[746,2196],[812,2200],[849,2215],[875,2260],[880,2300]]);
      for(const [a,b,mat] of [[721,838,"Ruby"],[838,844,"DarkRed"],[844,880,"ClearTail"]]){
        sheet(mat,14,14,(u,v)=>{
          const h=mix(a,b,v),q=mix(low(h),2300,u);
          return blend(at(q,h,4),F(830,h,4),u**6);
        });
      }
      for(const [a,b,cover] of [[721,843,"TailCover"],[843,880,"Crystal"]]){
        sheet(cover,14,12,(u,v)=>{
          const h=mix(a,b,v);
          return blend(at(mix(low(h),2300,u),h,9),F(830,h,11.8),u**6);
        });
      }
      wire("Seal",range(721,880,35).map(y=>at(low(y),y,4)),2);
      for(let j=0;j<9;j++){
        const y=722+13*j;
        wire(j%3===0?"BrightRed":"DarkRed",[...range(low(y),2300,10).map(q=>at(q,y,6)),F(830,y,9)],j%3===0?2:1);
      }
      wire("Gap",[[452,topY(-1,.545)],[452,975],[441,928],[440,898],[433,830],[418,779],[409,722],[393,679],[365,661],[324,658]].map(([x,y])=>F(x,y,2)),2.1);
      wire("Gap",samples(41,u=>F(u*324,658,2)),2.1);
      wire("Trim",samples(36,u=>F(u*830,375,1)),1.15);
      // Trunk lid lip curling into the outer shoulder.
      wire("Paint",samples(36,t=>F(450*t,973-6*t*t,1.1)),1.55);
      if(s<0)bead("Trim",round(625,459,68,54,11),F,2,1.1);
    }
    const val=f?479:558;
    const profile=[[-23,-2],[-22,3],[-18,8],[-13,10],[12,10],[18,9],[21,5],[22,-2]];
    sheet("Paint",75,profile,(u,[y,d])=>F(u*830,val+y,d));
    wire("Gap",samples(65,t=>F(t*830,val-21,4)),1.5);
    wire("Gap",samples(66,t=>F(t*830,f?539:617,1.5)),2.3);
  }
  // The front registration pad wraps into the non-Sport rub strip.
  // Give the blank mounting surface the same shallow bevel as the recess.
  const panel=round(0,448,525,149,12,5);
  const bracket=(x,y,d)=>[x,y,2387.5+d];
  patch("Paint",panel,[0,448],bracket,0,1);
  surround("Paint",panel,[0,448],bracket,
    [[1,1,0],[1.012,1.043,-2.5],[1.02,1.065,-7],[1.05,1.1,-53]]);
  for(const x of [-205,205])for(const y of [406,489]){
    patch("Recess",ellipse(x,y,5,5,12),[x,y],bracket,.4,1);
  }
  // Four factory-style screw seats within the pressed trunk recess.
  // Keep the outer panel in the paint group. The holder remains unlettered.
  const rearPad=(x,y,d)=>[x,y,-2270-d];
  const frame=round(0,755,506,146,9,4);
  patch("Paint",frame,[0,755],rearPad,0,1);
  surround("Paint",frame,[0,755],rearPad,[[1,1,0],[1.02,1.064,-3],[1.061,1.1,-17]]);
  for(const x of [-187,187])for(const y of [705,806]){
    patch("Seal",ellipse(x,y,5.7,5.7,12),[x,y],rearPad,2,1);
    bead("Trim",ellipse(x,y,6,6,12),rearPad,1,1.2);
  }
  // Follow the trunk curvature instead of intersecting it with a straight box.
  const lift=[[-9,-8],[-8,7],[-5,13],[3,15],[7,12],[9,-5]];
  sheet("Paint",64,lift,(u,[offset,depth])=>{
    const x=mix(-282,282,u);
    return face(-1,x,850+offset,depth*(1-abs(2*u-1)**16));
  });
  wire("Trim",samples(46,u=>face(-1,mix(-268,268,u),845,12)),1.5);
  // Stock six-cylinder downturned outlet, mostly concealed by the rear valance.
  const outlet=(y,z,r,angle)=>samples(40,t=>[523+r*cos(2*PI*t),y+r*sin(2*PI*t)*cos(angle),z-r*sin(2*PI*t)*sin(angle)]);
  skin("Trim",[outlet(296,-1930,34,0),outlet(278,-2131,34,.23),outlet(260,-2182,34,.52),outlet(250,-2192,34,.74),outlet(244,-2195,34,.91),outlet(242,-2197,33.7,.91),outlet(241,-2198,32.1,.91),outlet(244,-2195,30,.91)]);
  skin("Void",[outlet(244,-2195,30,.91),outlet(265,-2175,24,.55),outlet(272,-2145,0,0)]);
  badge((x,y,d)=>{const p=hoodAt(2145-y,abs(x)/825,d+2);return [Math.sign(x)*p[0],p[1],p[2]]});
  badge((x,y,d)=>face(-1,x,918+y,d));
}
