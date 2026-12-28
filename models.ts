import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const V = T.Vector3,
  pi = Math.PI;
export function group(parent: any, x = 0, y = 0, z = 0, name = "") {
  const g = new T.Bone();
  g.position.set(x, y, z);
  g.name = name;
  parent.add(g);
  return g;
}
export function mat(color: any, metalness = 0.22, roughness = 0.36) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
export const gold = mat(0xffc66e, 0.82, 0.24),
  bronze = mat(0xda8050, 0.76),
  ivory = mat(0xe2cea9),
  iron = mat(0x30405a, 0.65),
  shade = mat(0x16131b),
  steel = mat(0xb3c5cc, 0.83),
  red = mat(0x94132b),
  blue = mat(0x19455f);
export function mesh(g: any, geo: any, m: any, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}
export function box(g, m, x, y, z, a, b, c) {
  return mesh(g, new T.BoxGeometry(a, b, c), m, x, y, z);
}
function ball(g, m, x, y, z, a, b = a, c = a) {
  let o = mesh(g, new T.SphereGeometry(1, 16, 12), m, x, y, z);
  o.scale.set(a, b, c);
  return o;
}
export function cyl(g, m, x, y, z, a, b, h, n = 32) {
  return mesh(g, new T.CylinderGeometry(a, b, h, n), m, x, y, z);
}
function curve(g, m, a, r) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(a.map((v) => new V(...v))),
      16,
      r,
      8,
    ),
    m,
  );
}
export function ring(g, m, r, y, w = 0.013) {
  let o = mesh(g, new T.TorusGeometry(r, w, 6, 32), m, 0, y);
  o.rotation.x = pi / 2;
  return o;
}
function spikes(g, m, n, r, y, h) {
  for (let i = 0; i < n; i++) {
    let a = (i * 2 * pi) / n;
    cyl(g, m, r * Math.cos(a), y, r * Math.sin(a), 0.002, 0.044, h, 5);
  }
}
export function combine(g) {
  const batches = new Map();
  for (let o of [...g.children]) {
    if (!o.isMesh) {
      combine(o);
      continue;
    }
    o.updateMatrix();
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrix);
    if (!batches.has(o.material)) batches.set(o.material, []);
    batches.get(o.material).push(geo);
    g.remove(o);
    o.geometry.dispose();
  }
  for (let [m, arr] of batches) mesh(g, mergeGeometries(arr), m);
}
// Smooth tapered anatomy along a curved spine, with folds concentrated near the tip.
function tapered(parent, material, points, r0, r1, folds = 0) {
  const path = new T.CatmullRomCurve3(points.map((a) => new V(...a)));
  const n = folds ? 124 : 32;
  const geo = new T.TubeGeometry(path, n, 1, 16, false),
    pos = geo.attributes.position;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      c = path.getPointAt(u);
    const radius = (r0 + (r1 - r0) * u) * (1 + folds * Math.cos(u * 49 * pi));
    for (let j = 0; j <= 16; j++) {
      const k = i * 17 + j,
        d = new V()
          .fromBufferAttribute(pos, k)
          .sub(c)
          .multiplyScalar(radius)
          .add(c);
      pos.setXYZ(k, d.x, d.y, d.z);
    }
  }
  geo.computeVertexNormals();
  return mesh(parent, geo, material);
}
export const veining = new T.TextureLoader().load("/veins.webp");
veining.colorSpace = T.SRGBColorSpace;
veining.wrapS = veining.wrapT = T.RepeatWrapping;
for (const m of [ivory, iron]) {
  m.map = veining;
  m.bumpMap = veining;
  m.bumpScale = 0.003;
}
const skinMap = document.createElement("canvas");
skinMap.width = skinMap.height = 256;
const brush = skinMap.getContext("2d");
brush.fillStyle = "#868686";
brush.fillRect(0, 0, 256, 256);
for (let i = 0; i < 4600; i++) {
  brush.strokeStyle = "rgba(0,0,0," + Math.random() * 0.42 + ")";
  const x = Math.random() * 256,
    y = Math.random() * 256;
  brush.beginPath();
  brush.moveTo(x, y);
  brush.quadraticCurveTo(
    x + 4,
    y + 2,
    x + Math.random() * 11,
    y + Math.random() * 8 - 4,
  );
  brush.stroke();
}
const hideMap = new T.CanvasTexture(skinMap);
hideMap.wrapS = hideMap.wrapT = T.RepeatWrapping;
hideMap.repeat.set(3, 3);
function horseHead(g, m, trim) {
  for (let i = 0; i < 9; i++)
    ball(g, trim, 0, 0.07 + i * 0.042, -0.12 + i * 0.019, 0.058, 0.083, 0.06);
  ball(g, m, 0, 0.22, 0, 0.135, 0.29, 0.135).rotation.x = 0.38;
  ball(g, m, 0, 0.41, 0.13, 0.126, 0.133, 0.165);
  ball(g, m, 0, 0.344, 0.24, 0.086, 0.096, 0.16).rotation.x = 0.49;
  ball(g, m, 0, 0.267, 0.35, 0.087, 0.07, 0.067);
  for (let s of [-1, 1]) {
    cyl(g, m, s * 0.07, 0.551, 0.07, 0, 0.043, 0.139).rotation.x = -0.2;
    ball(g, trim, s * 0.115, 0.439, 0.17, 0.022);
    ball(g, shade, s * 0.048, 0.283, 0.4, 0.017);
    curve(
      g,
      trim,
      [
        [s * 0.08, 0.49, 0.04],
        [s * 0.123, 0.36, 0.14],
        [s * 0.083, 0.265, 0.34],
      ],
      0.012,
    );
  }
}
export function statue(p, w, arena, detail = 40) {
  let g = new T.Group(),
    m = w ? ivory : iron,
    t = w ? gold : bronze;
  const h = { p: 0.43, b: 0.64, n: 0.5, r: 0.5, k: 0.78, q: 0.72 }[p];
  const points = [
    [0, 0],
    [0.302, 0],
    [0.325, 0.035],
    [0.32, 0.084],
    [0.285, 0.098],
    [0.28, 0.124],
    [0.3, 0.139],
    [0.28, 0.169],
    [0.234, 0.18],
    [0.23, 0.199],
    [0.248, 0.211],
    [0.23, 0.24],
    [0.18, 0.26],
    [0.144, 0.29],
    [0.121, h * 0.72],
    [0.107, h * 0.88],
    [0.158, h - 0.024],
    [0.196, h],
    [0.19, h + 0.034],
    [0.14, h + 0.05],
    [0, h + 0.05],
  ];
  if (p === "r") for (let i = 12; i < 17; i++) points[i][0] = 0.19;
  mesh(
    g,
    new T.LatheGeometry(
      points.map((a) => new T.Vector2(...a)),
      detail,
    ),
    m,
  );
  for (let [r, y] of [
    [0.322, 0.055],
    [0.286, 0.129],
    [0.237, 0.207],
    [0.19, h + 0.017],
  ])
    ring(g, t, r, y);
  const enamel = textiles[arena],
    gem = w ? enamel : inlays[arena];
  const contrast = w ? shade : ivory;
  // Keep the regional ornament below the crown so each piece reads from overhead.
  const facets = [12, 7, 8, 16, 10, 6, 14][arena];
  cyl(g, gem, 0, 0.158, 0, 0.276, 0.302, 0.044, facets);
  ring(g, t, 0.276, 0.184, 0.009);
  for (let i = 0; i < facets; i++) {
    const angle = ((i + 0.5) * 2 * pi) / facets;
    const stone = mesh(
      g,
      new T.OctahedronGeometry(0.027),
      t,
      0.286 * Math.sin(angle),
      0.158,
      0.286 * Math.cos(angle),
    );
    stone.scale.y = 0.77;
  }
  if (p === "p") {
    ball(g, m, 0, h + 0.178, 0, 0.171);
  }
  if (p === "n") {
    const head = group(g, 0, h, -0.076);
    head.rotation.y = -0.93;
    head.scale.set(1.14, 1, 0.93);
    horseHead(head, m, t);
    for (let j = 0; j < 7; j++)
      ball(
        head,
        gem,
        0,
        0.401 - j * 0.049,
        -0.047 - j * 0.018,
        0.048,
        0.058,
        0.044,
      );
    for (let side of [-1, 1])
      ball(head, contrast, side * 0.121, 0.439, 0.171, 0.021);
    if (arena === 3)
      mesh(
        head,
        new T.TorusGeometry(0.104, 0.032, 6, 20, pi),
        gem,
        0,
        0.492,
        -0.043,
      ).rotation.y = pi / 2;
  }
  if (p === "r") {
    cyl(g, m, 0, h + 0.124, 0, 0.256, 0.191, 0.218, 8);
    cyl(g, gem, 0, h + 0.164, 0, 0.243, 0.232, 0.046, 8);
    box(g, m, 0, h + 0.24, 0, 0.447, 0.07, 0.447);
    box(g, contrast, 0, h + 0.281, 0, 0.305, 0.018, 0.305);
    for (let side of [-1, 1]) {
      box(g, t, 0, h + 0.274, 0.216 * side, 0.445, 0.023, 0.028);
      box(g, t, 0.216 * side, h + 0.274, 0, 0.028, 0.023, 0.445);
      for (let j = -1; j <= 1; j++) {
        box(g, m, j * 0.166, h + 0.328, 0.166 * side, 0.109, 0.123, 0.109);
        if (!j) box(g, m, 0.166 * side, h + 0.328, 0, 0.109, 0.123, 0.109);
      }
    }
  }
  if (p === "b") {
    // Two halves of a pointed mitre, separated by a recessed diagonal channel.
    const mitre = group(g, 0, h + 0.047, 0);
    mitre.rotation.y = 0.73;
    const profile = [
      [0, 0],
      [0.131, 0],
      [0.17, 0.061],
      [0.177, 0.127],
      [0.153, 0.204],
      [0.1, 0.28],
      [0.034, 0.355],
      [0, 0.376],
    ];
    for (const sign of [-1, 1]) {
      const half = mesh(
        mitre,
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          32,
          sign > 0 ? 0 : pi,
          pi,
        ),
        m,
        sign * 0.027,
        0,
        0,
      );
      half.scale.z = 1.17;
    }
    const stripe = box(mitre, contrast, 0, 0.187, 0, 0.054, 0.052, 0.347);
    stripe.scale.y = 1.5;
    ring(g, t, 0.185, h + 0.082, 0.017);
  }
  if (p === "q") {
    const count = [8, 7, 6, 8, 7, 6, 9][arena];
    cyl(g, m, 0, h + 0.145, 0, 0.18, 0.127, 0.225);
    cyl(g, gem, 0, h + 0.247, 0, 0.203, 0.181, 0.081, count * 2);
    ring(g, t, 0.197, h + 0.225, 0.019);
    ring(g, t, 0.203, h + 0.283, 0.014);
    ball(g, gem, 0, h + 0.289, 0, 0.124, 0.099, 0.124);
    for (let j = 0; j < count; j++) {
      const a = (j * 2 * pi) / count,
        prong = group(g, 0, h + 0.269, 0);
      prong.rotation.y = a;
      const spike = cyl(
        prong,
        t,
        0,
        0.078,
        0.224,
        0.017,
        0.077,
        0.207,
        arena === 5 ? 4 : 6,
      );
      spike.rotation.x = 0.417;
      if (arena === 4 || arena === 3) {
        const leaf = ball(prong, t, 0, 0.091, 0.228, 0.036, 0.099, 0.027);
        leaf.rotation.x = 0.51;
        leaf.rotation.z = 0.25;
      }
      ball(prong, t, 0, 0.169, 0.264, 0.037);
    }
    if (arena === 5) {
      // Solar disk and winged brow of the Egyptian diadem.
      cyl(g, t, 0, h + 0.405, 0, 0.082, 0.082, 0.036).rotation.x = pi / 2;
      for (let sign of [-1, 1])
        for (let j = 0; j < 3; j++)
          box(
            g,
            j === 1 ? gem : t,
            sign * (0.117 + j * 0.028),
            h + 0.267 + j * 0.031,
            0.172,
            0.122,
            0.026,
            0.024,
          ).rotation.z = sign * 0.32;
    } else ball(g, t, 0, h + 0.39, 0, 0.046);
  }
  if (p === "k") {
    cyl(g, m, 0, h + 0.145, 0, 0.21, 0.114, 0.213);
    ring(g, t, 0.204, h + 0.237, 0.02);
    ball(g, gem, 0, h + 0.244, 0, 0.188, 0.125, 0.188);
    // Crossed finial on both the vertical and horizontal planes.
    box(g, t, 0, h + 0.405, 0, 0.094, 0.236, 0.094);
    for (let i = 0; i < 2; i++) {
      const arm = group(g, 0, h + 0.445, 0);
      arm.rotation.y = (i * pi) / 2;
      box(arm, contrast, 0, 0, 0, 0.523, 0.091, 0.104);
      for (let sign of [-1, 1])
        box(arm, t, sign * 0.228, 0, 0, 0.065, 0.107, 0.139);
    }
    mesh(g, new T.OctahedronGeometry(0.06), gem, 0, h + 0.529, 0);
  }
  if (p !== "p") {
    const bandY = h - 0.063;
    cyl(
      g,
      gem,
      0,
      bandY,
      0,
      p === "r" ? 0.201 : 0.164,
      p === "r" ? 0.199 : 0.141,
      0.066,
      facets,
    );
    if (arena === 5)
      for (const side of [-1, 1])
        for (let j = 0; j < 6; j++)
          box(
            g,
            j % 2 ? gem : t,
            side * (0.148 + j * 0.009),
            h - 0.022 - j * 0.038,
            0,
            0.066,
            0.038,
            0.127,
          );
    if (arena === 2 || arena === 6 || arena === 4)
      for (const sign of [-1, 1]) {
        const wing = mesh(
          g,
          new T.OctahedronGeometry(1),
          arena === 2 ? t : gem,
          sign * 0.172,
          bandY - 0.031,
          0,
        );
        wing.scale.set(0.041, 0.113, 0.055);
        wing.rotation.z = -sign * 0.61;
      }
  }
  combine(g);
  return g;
}
const inlays = [
  0xe36554, 0xff651f, 0x86d4ff, 0xe44c35, 0x40cf87, 0x34cbd4, 0xbb9aff,
].map((c) => mat(c, 0.37));
const textiles = [
  0x8e1833, 0xc3360e, 0x4486ab, 0xaa2337, 0x23664d, 0x158ea3, 0x6254b9,
].map((x) => mat(x, 0.07));
export function fighter(p, w, arena) {
  const root = new T.Group(),
    g = group(root, 0, 0, 0, "body"),
    trim = w ? gold : bronze,
    armor = w ? steel : iron,
    cloth = textiles[arena],
    skin = mat(w ? 0xad7050 : 0x774533),
    leather = mat(0x462720);
  const sides = [-1, 1];
  function soldier(parent, ride = false) {
    const torso = group(parent, 0, ride ? 0 : 0.54, 0, "chest");
    for (let s of sides) {
      let leg = group(torso, s * (ride ? 0.29 : 0.101), 0, 0, "leg" + s);
      ball(leg, leather, 0, -0.14, 0, 0.092, 0.172, 0.089);
      ball(leg, trim, 0, -0.273, 0.043, 0.086, 0.083, 0.077);
      cyl(leg, armor, 0, -0.389, 0, 0.075, 0.057, 0.219);
      ball(leg, shade, 0, -0.498, 0.041, 0.077, 0.066, 0.124);
      if (ride) leg.rotation.x = -0.42;
    }
    const cape = group(torso, 0, 0.32, -0.11, "cape");
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.42;
      const lamella = box(
        torso,
        j % 2 ? armor : trim,
        0.199 * Math.sin(a),
        -0.01,
        0.199 * Math.cos(a),
        0.071,
        0.181,
        0.018,
      );
      lamella.rotation.order = "YXZ";
      lamella.rotation.y = a;
      lamella.rotation.x = -0.26;
    }
    for (let j = -4; j <= 4; j++) {
      const strip = box(
        cape,
        Math.abs(j) === 4 ? trim : cloth,
        j * 0.045,
        -0.36,
        -0.08 + 0.005 * j * j,
        0.052,
        0.72,
        0.027,
      );
      strip.rotation.z = j * 0.034;
    }
    cyl(torso, cloth, 0, -0.008, 0, 0.152, 0.232, 0.23);
    for (let i = 0; i < 4; i++)
      cyl(
        torso,
        i === 0 ? trim : armor,
        0,
        0.055 + i * 0.06,
        0,
        0.17 + i * 0.013,
        0.147 + i * 0.01,
        0.079,
      );
    ball(torso, armor, 0, 0.285, 0, 0.226, 0.15, 0.141);
    for (let j = -2; j <= 2; j++)
      box(
        torso,
        trim,
        j * 0.044,
        0.277,
        0.138,
        0.018,
        0.09 - Math.abs(j) * 0.02,
        0.022,
      ).rotation.z = j * 0.45;
    const head = group(torso, 0, 0.534, 0, "head");
    ball(head, skin, 0, 0, 0, 0.126, 0.155, 0.128);
    ball(head, armor, 0, 0.067, 0, 0.152, 0.146, 0.155);
    cyl(head, trim, 0, 0.038, 0, 0.158, 0.16, 0.028);
    ball(head, armor, 0, -0.064, 0.086, 0.112, 0.099, 0.064);
    for (let i = -3; i <= 3; i++)
      box(
        head,
        shade,
        i * 0.023,
        -0.078,
        0.151 - 0.002 * i * i,
        0.008,
        0.049,
        0.009,
      );
    box(head, shade, 0, 0.006, 0.12, 0.212, 0.048, 0.025);
    box(head, trim, 0, -0.023, 0.144, 0.025, 0.116, 0.025);
    for (let s of sides) {
      box(
        head,
        armor,
        s * 0.11,
        -0.049,
        0.074,
        0.062,
        0.149,
        0.093,
      ).rotation.z = s * 0.16;
      ball(
        head,
        w ? ivory : bronze,
        s * 0.052,
        0.006,
        0.135,
        0.022,
        0.007,
        0.009,
      );
      ball(torso, trim, s * 0.24, 0.315, 0, 0.123, 0.109, 0.152);
      ball(torso, armor, s * 0.24, 0.339, 0, 0.122, 0.093, 0.151);
      let arm = group(torso, s * 0.262, 0.304, 0, s === 1 ? "blade" : "guard");
      ball(arm, armor, 0, -0.136, 0.059, 0.077, 0.163, 0.08).rotation.x = -0.39;
      ball(arm, leather, 0, -0.244, 0.18, 0.068, 0.071, 0.148);
      ball(arm, trim, 0, -0.225, 0.298, 0.069);
      for (let i = 0; i < 3; i++)
        cyl(
          arm,
          i === 1 ? trim : armor,
          0,
          -0.243,
          0.139 + i * 0.041,
          0.076,
          0.072,
          0.043,
          12,
        ).rotation.x = pi / 2;
      if (s === 1 || p === "q") {
        const sword = group(arm, 0, -0.23, 0.31);
        sword.rotation.x = 0.46;
        cyl(sword, leather, 0, 0, 0, 0.024, 0.022, 0.28);
        box(sword, trim, 0, 0.129, 0, 0.223, 0.041, 0.049);
        cyl(
          sword,
          steel,
          0,
          0.473,
          0,
          0.017,
          p === "k" ? 0.085 : 0.059,
          0.66,
          4,
        );
        box(sword, trim, 0, 0.32, 0.044, 0.013, 0.33, 0.012);
      } else {
        ball(arm, trim, 0, -0.191, 0.342, 0.205, 0.264, 0.057);
        ball(arm, cloth, 0, -0.191, 0.365, 0.18, 0.234, 0.052);
        ball(arm, trim, 0, -0.191, 0.413, 0.072, 0.079, 0.038);
      }
    }
    if (arena === 0) cyl(head, armor, 0, 0.19, 0, 0.014, 0.131, 0.19);
    if (arena === 3 || arena === 0)
      for (let j = 0; j < 12; j++)
        ball(
          head,
          cloth,
          0,
          0.23 - (j - 3) ** 2 * 0.003,
          0.09 - j * 0.026,
          0.036,
          0.095,
          0.045,
        );
    if (arena === 2 || arena === 1)
      for (let s of sides)
        curve(
          head,
          arena === 2 ? ivory : bronze,
          [
            [s * 0.1, 0.1, 0],
            [s * 0.222, 0.146, 0],
            [s * 0.237, 0.27, -0.06],
          ],
          0.032,
        );
    if (arena === 4) cyl(head, cloth, 0, 0.144, 0, 0, 0.269, 0.227);
    if (arena === 5)
      for (let s of sides)
        for (let i = 0; i < 9; i++)
          box(
            head,
            i % 2 ? cloth : trim,
            s * (0.14 + i * 0.007),
            0.108 - i * 0.038,
            0,
            0.079,
            0.042,
            0.215,
          );
    if (arena === 6)
      for (let s of sides)
        for (let i = 0; i < 5; i++)
          ball(
            head,
            ivory,
            s * (0.13 + 0.023 * i),
            0.11 + i * 0.028,
            -i * 0.043,
            0.043,
            0.141,
            0.033,
          ).rotation.z = -s * 0.5;
    if (p === "q" || p === "k") {
      spikes(head, trim, 9, 0.143, 0.171, 0.191);
      ring(head, trim, 0.148, 0.119, 0.027);
    }
  }
  if (p === "b" || p === "n") {
    const e = p === "b",
      hide = mat(e ? 0x716c69 : w ? 0x945632 : 0x362421, 0.03, 0.65);
    hide.bumpMap = hideMap;
    hide.bumpScale = e ? 0.023 : 0.008;
    for (let s of sides) {
      ball(
        g,
        hide,
        0,
        0.754,
        s * 0.31,
        e ? 0.373 : 0.255,
        e ? 0.406 : 0.298,
        0.359,
      );
      ball(
        g,
        hide,
        s * (e ? 0.221 : 0.15),
        0.638,
        0.329,
        e ? 0.178 : 0.112,
        e ? 0.316 : 0.285,
        0.227,
      );
    }
    tapered(
      g,
      hide,
      [
        [0, 0.91, -0.51],
        [0, 0.74, -0.688],
        [0.024, 0.484, -0.677],
        [0.114, 0.299, -0.748],
      ],
      0.041,
      0.014,
    );
    ball(g, shade, 0.116, 0.279, -0.749, 0.034, 0.091, 0.04);
    ball(g, hide, 0, 0.755, 0, e ? 0.427 : 0.269, e ? 0.432 : 0.296, 0.603);
    for (let s of sides)
      for (let z of sides) {
        let leg = group(
          g,
          s * (e ? 0.253 : 0.172),
          0.692,
          z * 0.349,
          "foot" + s + "," + z,
        );
        ball(
          leg,
          hide,
          0,
          -0.165,
          0,
          e ? 0.144 : 0.09,
          0.306,
          e ? 0.15 : 0.123,
        );
        cyl(
          leg,
          hide,
          0,
          -0.479,
          0,
          e ? 0.115 : 0.058,
          e ? 0.127 : 0.046,
          0.34,
        );
        cyl(
          leg,
          trim,
          0,
          -0.55,
          0,
          e ? 0.137 : 0.066,
          e ? 0.137 : 0.066,
          0.056,
        );
        cyl(
          leg,
          shade,
          0,
          -0.65,
          0.014,
          e ? 0.128 : 0.061,
          e ? 0.145 : 0.084,
          0.095,
        );
      }
    const skull = group(g, 0, e ? 0.947 : 0.91, 0.438, "skull");
    if (e) {
      ball(skull, hide, 0, 0, 0.17, 0.331, 0.342, 0.298);
      for (let s of sides) {
        ball(skull, hide, s * 0.31, 0.008, 0.065, 0.227, 0.285, 0.091);
        ball(skull, shade, s * 0.205, 0.013, 0.38, 0.032);
        ball(skull, trim, s * 0.205, 0.02, 0.404, 0.011);
        tapered(
          skull,
          ivory,
          [
            [s * 0.146, -0.118, 0.328],
            [s * 0.183, -0.214, 0.476],
            [s * 0.239, -0.249, 0.706],
            [s * 0.282, -0.134, 0.902],
          ],
          0.073,
          0.002,
        );
        ball(skull, ivory, s * 0.211, 0.022, 0.413, 0.008);
        curve(
          skull,
          hide,
          [
            [s * 0.165, 0.026, 0.409],
            [s * 0.205, 0.052, 0.392],
            [s * 0.246, 0.041, 0.362],
          ],
          0.015,
        );
        ball(
          skull,
          trim,
          s * 0.177,
          -0.166,
          0.43,
          0.069,
          0.071,
          0.119,
        ).rotation.x = 0.39;
      }
      let trunk = group(skull, 0, -0.052, 0.407, "trunk");
      tapered(
        trunk,
        hide,
        [
          [0, 0, -0.032],
          [0, -0.11, 0.089],
          [0, -0.392, 0.16],
          [0, -0.566, 0.284],
          [0, -0.602, 0.476],
          [0, -0.519, 0.565],
        ],
        0.128,
        0.049,
        0.033,
      );
      ball(trunk, hide, 0, -0.516, 0.567, 0.049, 0.035, 0.05);
      for (const side of sides)
        ball(trunk, shade, side * 0.018, -0.488, 0.573, 0.012, 0.011, 0.016);
      ball(skull, armor, 0, 0.211, 0.23, 0.273, 0.169, 0.238);
      for (let j = 0; j < 6; j++)
        ball(
          skull,
          trim,
          0,
          0.294 - j * 0.051,
          0.434,
          0.061 - j * 0.006,
          0.056,
          0.047,
        );
      for (let i = -4; i <= 4; i++) {
        let a = i * 0.29;
        ball(
          skull,
          trim,
          0.246 * Math.sin(a),
          0.173,
          0.228 + 0.225 * Math.cos(a),
          0.024,
        );
      }
      if (arena === 3 || arena === 0)
        for (let i = 0; i < 8; i++)
          ball(
            skull,
            cloth,
            0,
            0.394 - i * i * 0.001,
            0.274 - i * 0.042,
            0.044,
            0.105,
            0.054,
          );
      else if (arena === 5)
        for (let s of sides)
          for (let j = 0; j < 6; j++)
            box(
              skull,
              j % 2 ? trim : cloth,
              s * (0.257 + 0.013 * j),
              0.275 - j * 0.049,
              0.219,
              0.083,
              0.054,
              0.19,
            );
      else cyl(skull, cloth, 0, 0.376, 0.207, 0.04, 0.16, 0.205, arena + 4);
    } else {
      skull.scale.setScalar(1.29);
      horseHead(skull, hide, shade);
      ball(skull, armor, 0, 0.446, 0.232, 0.095, 0.097, 0.099);
      for (let s of sides) {
        curve(
          skull,
          trim,
          [
            [s * 0.062, 0.539, 0.178],
            [s * 0.092, 0.438, 0.226],
            [s * 0.064, 0.28, 0.365],
          ],
          0.009,
        );
        ball(skull, trim, s * 0.064, 0.28, 0.365, 0.021);
      }
      for (let i = 0; i < 7; i++)
        ball(
          skull,
          cloth,
          0,
          0.532 - i * 0.012,
          0.072 - i * 0.023,
          0.027,
          0.091,
          0.036,
        );

      soldier(group(g, 0, 1.045, -0.073), true);
    }
    for (let s of sides) {
      box(g, cloth, s * (e ? 0.409 : 0.26), 0.849, -0.04, 0.036, 0.46, 0.598);
      for (let j = -3; j <= 3; j++)
        cyl(
          g,
          trim,
          s * (e ? 0.41 : 0.26),
          0.601,
          -0.04 + j * 0.087,
          0.024,
          0.009,
          0.11,
          arena + 3,
        );
      box(g, trim, s * (e ? 0.43 : 0.28), 0.66, -0.04, 0.017, 0.039, 0.603);
    }
    for (let s of sides) {
      const x = s * (e ? 0.434 : 0.284);
      for (let j = -2; j <= 2; j++) {
        const stud = mesh(
          g,
          new T.OctahedronGeometry(0.048),
          trim,
          x,
          0.862,
          -0.04 + j * 0.101,
        );
        stud.scale.y = j === 0 ? 2 : 1;
      }
      for (const z of [-0.316, 0.233])
        box(g, trim, x, 0.861, z, 0.015, 0.423, 0.024);
      if (e) {
        curve(
          skull,
          trim,
          [
            [s * 0.06, 0.304, 0.35],
            [s * 0.197, 0.146, 0.365],
            [s * 0.299, -0.093, 0.19],
          ],
          0.017,
        );
        curve(
          skull,
          trim,
          [
            [s * 0.267, 0.211, 0.155],
            [s * 0.435, 0.164, 0.144],
            [s * 0.459, -0.08, 0.144],
            [s * 0.316, -0.219, 0.144],
          ],
          0.012,
        );
      } else
        curve(
          skull,
          leather,
          [
            [s * 0.107, 0.351, 0.145],
            [s * 0.179, 0.244, -0.04],
            [s * 0.203, 0.129, -0.414],
          ],
          0.012,
        );
    }
    root.scale.setScalar(e ? 0.69 : 0.56);
  } else if (p === "r") {
    for (let i = 0; i < 9; i++)
      box(
        g,
        i % 3 ? leather : trim,
        0,
        0.193 + i * 0.095,
        0,
        0.716 - i * 0.018,
        0.093,
        0.65,
      );
    for (let s of sides)
      for (let z of sides)
        cyl(
          g,
          iron,
          s * 0.371,
          0.164,
          z * 0.238,
          0.161,
          0.161,
          0.106,
          16,
        ).rotation.z = pi / 2;
    for (let s of sides) {
      box(g, cloth, s * 0.211, 0.78, 0.34, 0.113, 0.469, 0.026);
      box(g, armor, s * 0.242, 1.098, 0, 0.13, 0.237, 0.69);
    }
    let gun = group(g, 0, 1.034, 0, "gun");
    cyl(gun, bronze, 0, 0, 0.29, 0.123, 0.093, 0.68).rotation.x = pi / 2;
    ball(gun, shade, 0, 0, 0.63, 0.09, 0.09, 0.01);
    spikes(g, trim, arena + 4, 0.286, 1.21, 0.166);
  } else {
    soldier(g);
    root.scale.setScalar(p === "p" ? 0.76 : 0.95);
  }
  combine(root);
  return root;
}
