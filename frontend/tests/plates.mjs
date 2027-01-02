import assert from "node:assert/strict";
import test from "node:test";
import { compact, convex, groupAM, plateFaceDepth, plateHeightFraction, plateLabel, plateSize, projection, validAM } from "../app/garage/studio/plate.ts";
import { fitPhoto, photoMounts, references, tireContacts } from "../app/garage/studio/photo-geometry.ts";
import { readFileSync } from "node:fs";

test("all catalog photos have clockwise in-frame mounts on their own source", () => {
  const photos = JSON.parse(readFileSync(new URL("../../backend/vehicles/references.json", import.meta.url)));
  assert.deepEqual(new Set(Object.values(photos).map(row => row.image)), new Set(Object.keys(photoMounts)));
  for (const [src, points] of Object.entries(photoMounts)) assert.ok(convex(points), src);
});

test("contact shadows stay under separate tires when the near tire crosses the midpoint", () => {
  const base = new Int32Array(1200).fill(480, 30, 1170);
  base.fill(514, 75, 118);
  for (let x=160; x<480; x++) base[x] = 495 + Math.floor((x-160)*.37);
  base.fill(692, 510, 591);
  base.fill(640, 840, 1170);
  assert.deepEqual(tireContacts(base,30,1170), [[96,514],[550,692]]);
  assert.deepEqual(tireContacts(base.reverse(),30,1170), [[649,692],[1103,514]]);
});

test("AM grouping preserves zeroes and does not alter legacy, RU or US text", () => {
  assert.equal(groupAM("35aa555"), "35 AA 555");
  assert.equal(groupAM("77OM077"), "77 OM 077");
  assert.equal(compact("00 aa 007"), "00AA007");
  assert.ok(validAM("00 AA 007"));
  for (const text of ["00A1000","00ԱԱ000","12AA1","1234567"]) assert.equal(validAM(text),false);
  for (const plate_country of ["RU","US"]) assert.equal(plateLabel({plate_country,plate_text:"77OM077"}),"77OM077");
  assert.equal(plateLabel({plate_country:"AM",plate_text:"old-1"}),"old-1");
});

test("only the AM passenger plate uses 520 by 112 proportions", () => {
  assert.equal(plateFaceDepth("RU"), .004);
  assert.equal(plateFaceDepth("US"), .004);
  assert.equal(plateFaceDepth("AM"), .005);
  assert.deepEqual(plateSize("AM"), { width: .556, height: .556 * 112 / 520, pixelWidth: 1440, pixelHeight: 310 });
  assert.ok(Math.abs(plateHeightFraction("AM") * .556 / 3 - .556 * 112 / 520) < 1e-12);
  assert.deepEqual(plateSize("RU"), { width: .556, height: .122, pixelWidth: 1440, pixelHeight: 320 });
  assert.equal(plateHeightFraction("RU"), 1);
  assert.deepEqual(plateSize("US"), { width: .376, height: .177, pixelWidth: 1440, pixelHeight: 700 });
  assert.equal(plateHeightFraction("US"), 1);
});

test("the long plate stays centered on a perspective mount in the vehicle plane", () => {
  const points = [[.3,.3],[.7,.28],[.74,.44],[.33,.51]];
  const project = (matrix, u, v) => {
    const x = u * 1440, y = v * 310;
    const w = matrix[3]*x + matrix[7]*y + matrix[15];
    return [0,1].map(i => (matrix[i]*x + matrix[i+4]*y + matrix[i+12]) / w);
  };
  const mount = projection(points, 1344, 820, 1440, 310);
  for (const country of ["AM", "RU", "US"]) {
    const fraction = plateHeightFraction(country);
    const face = projection(points, 1344, 820, 1440, 310, fraction);
    for (const u of [0, .5, 1]) for (const v of [0, .5, 1]) {
      const actual = project(face, u, v);
      const expected = project(mount, u, .5 + (v - .5) * fraction);
      assert.ok(actual.every((value, i) => Math.abs(value - expected[i]) < 1e-7));
    }
  }
});

test("projective mapping hits all four source corners after scaling", () => {
  const points = [[.3,.3],[.7,.28],[.74,.44],[.33,.51]];
  assert.ok(convex(points));
  assert.equal(convex([points[0],points[2],points[1],points[3]]),false);
  assert.equal(convex(Array(4).fill(points[0])),false);
  for (const [w,h] of [[342,202],[1460,900],[3400,2100]]) {
    const m = projection(points,w,h,1440,320);
    [[0,0],[1440,0],[1440,320],[0,320]].forEach(([x,y],i) => {
      const divisor = x*m[3]+y*m[7]+m[15];
      assert.ok(Math.abs((x*m[0]+y*m[4]+m[12])/divisor-points[i][0]*w)<1e-7);
      assert.ok(Math.abs((x*m[1]+y*m[5]+m[13])/divisor-points[i][1]*h)<1e-7);
    });
  }
});

test("fit ignores transparent padding and leaves a safe margin at every adjustment extreme", () => {
  for (const { bounds } of [...Object.values(references),{bounds:[400,560,721,690]}]) {
    const [l,t,r,b] = bounds;
    for (const [w,h] of [[294,202],[1080,460],[1920,1000]]) for (const offset of [-1,0,1]) {
      for (const source of ["catalog-image", "catalog-render", "upload"]) {
        const fit = fitPhoto({width:1600,height:900,bounds},w,h,
          {source,x:offset,y:offset,scale:1.25},source === "catalog-render");
        const s = fit.width / 1600;
        assert.ok(Math.abs(fit.height/900-s)<1e-9);
        assert.ok(fit.left+l*s>0 && fit.top+t*s>0);
        assert.ok(fit.left+r*s<w && fit.top+b*s<h);
      }
    }
  }
});

test("projected still uses the same optical center and vertical limits as the orbit view", () => {
  const image = {width:1344,height:820,bounds:[165,206,1110,670]};
  const fit = fitPhoto(image,1100,476,{source:"catalog-1",x:0,y:0,scale:1},true);
  assert.ok(Math.abs(fit.left+fit.width/2-550)<.01);
  assert.ok(Math.abs(fit.top+fit.height/2-238)<.01);
  assert.ok(Math.abs(fit.top+670*fit.height/820-476*.95)<.01);
});
