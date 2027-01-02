import {
  BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, Mesh, MeshStandardMaterial, TorusGeometry, type Material,
} from "three";

// Original concept coupe. Cross sections run from the rear to the nose along Z.
// Each tuple gives longitudinal position, half width, belt height and crown height.
type Station = [number, number, number, number];

export function createDemo() {
  const car = new Group();
  const paint = new MeshStandardMaterial({ name: "Enamel", color: 0x944339, side: DoubleSide });
  const trim = new MeshStandardMaterial({ color: 0x111316, roughness: 0.48, metalness: 0.32 });
  const glass = new MeshStandardMaterial({ color: 0x101925, metalness: 0.6, roughness: 0.1, side: DoubleSide });
  const alloy = new MeshStandardMaterial({ color: 0xa7acb4, metalness: 0.93, roughness: 0.24 });
  const tyre = new MeshStandardMaterial({ color: 0x101113, roughness: 0.89 });
  const headlamp = new MeshStandardMaterial({ emissive: 0xc3eeff, emissiveIntensity: 2 });
  const brake = new MeshStandardMaterial({ color: 0xbf111b, emissive: 0xfe1015 });

  function add(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(geometry, material);
    if (material === paint) mesh.name = "Panels";
    mesh.position.set(x, y, z);
    car.add(mesh);
    return mesh;
  }
  function box(material: Material, w: number, h: number, d: number, x: number, y: number, z: number) {
    return add(new BoxGeometry(w, h, d), material, x, y, z);
  }

  function shell(rows: Station[], material: Material, cabin = false) {
    const vertices: number[] = [], triangles: number[] = [];
    rows.forEach(([z, w, shoulder, top], row) => {
      const bottom = cabin ? shoulder : 0.17;
      const half = cabin
        ? [[0, top], [.64, top - .012], [.78, top - .043], [1, shoulder], [.85, bottom - .04]]
        : [[0, top], [.58, top + .01], [.8, top + .045], [.95, shoulder], [1, shoulder - .09],
          [.99, .47], [.94, bottom + .09], [.86, bottom]];
      const loop = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])];
      const n = loop.length;
      loop.forEach(([x, y], i) => {
        vertices.push(w * x, y, z);
        const a = row * n + i, b = row * n + (i + 1) % n;
        if (row) triangles.push(a - n, a, b, a - n, b, b - n);
      });
      if (row === 0 || row === rows.length - 1) {
        const a = row * n;
        for (let i = 1; i < n - 1; i++) {
          if (row === 0) triangles.push(a, a + i, a + i + 1);
          else triangles.push(a, a + i + 1, a + i);
        }
      }
    });
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    shape.setIndex(triangles);
    shape.computeVertexNormals();
    add(shape, material);
  }

  shell([
    [-2.22, .86, .79, .85], [-2.18, .94, .84, .9], [-1.99, 1, .88, .94],
    [-1.53, 1.045, .9, .94], [-1.22, 1.03, .87, .91], [-.84, .984, .81, .85],
    [0, .965, .8, .83], [.78, .98, .82, .835], [1.16, 1, .84, .825],
    [1.46, 1.01, .86, .806], [1.7, 1, .81, .764], [2.12, .94, .68, .66],
    [2.26, .83, .58, .59], [2.28, .8, .49, .52],
  ], paint);
  shell([
    [-1.63, .83, .875, .93], [-1.16, .9, .85, 1.114], [-.72, .885, .831, 1.289],
    [-.55, .88, .82, 1.319], [-.04, .878, .812, 1.317], [.12, .88, .81, 1.292],
    [.88, .91, .805, .866], [.95, .89, .8, .84],
  ], glass, true);
  shell([[-.735, .72, 1.236, 1.303], [-.52, .724, 1.267, 1.343],
    [-.04, .717, 1.264, 1.338], [.13, .707, 1.232, 1.306]], paint, true);
  box(trim, 1.7, .05, .24, 0, .16, 2.195);
  box(trim, 1.03, .24, .04, 0, .332, 2.27);
  box(trim, 1.65, .25, .065, 0, .335, -2.205);
  box(trim, 1.73, .16, .04, 0, .686, -2.226);
  box(brake, 1.68, .036, .05, 0, .714, -2.23);
  for (const side of [-1, 1]) {
    box(trim, .29, .17, .06, side * .702, .35, 2.246);
    box(trim, .43, .088, .082, side * .596, .567, 2.252).rotation.y = side * .073;
    box(headlamp, .397, .023, .024, side * .596, .582, 2.29).rotation.y = side * .073;
    box(trim, .105, .075, 2.25, side * .907, .198, 0);
    box(trim, .029, .032, .18, side * .966, .697, -.465);
    box(trim, .18, .035, .045, side * .94, .891, .594);
    box(paint, .17, .074, .145, side * 1.04, .923, .573);
    box(trim, .045, .47, .07, side * .791, 1.043, -.37).rotation.z = side * .41;
    for (const z of [-1.442, 1.439]) {
      const x = side * 1.04;
      function disc(r: number, thickness: number, offset: number, material: Material) {
        add(new CylinderGeometry(r, r, thickness, 48), material, x + side * offset, .406, z).rotation.z = Math.PI / 2;
      }
      disc(.405, .05, -.018, trim);
      disc(.375, .226, -.066, tyre);
      add(new TorusGeometry(.337, .069, 14, 56), tyre, x, .406, z).rotation.y = Math.PI / 2;
      disc(.28, .025, .049, trim);
      disc(.21, .02, .064, alloy);
      add(new TorusGeometry(.263, .012, 8, 48), alloy, x + side * .073, .406, z).rotation.y = Math.PI / 2;
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        box(alloy, .028, .244, .028, x + side * .085,
          .406 + .141 * Math.cos(angle), z + .141 * Math.sin(angle)).rotation.x = angle + .1;
      }
      disc(.067, .034, .092, trim);
    }
  }
  return car;
}
