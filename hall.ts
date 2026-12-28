import * as T from "three";
import {
  veining,
  box,
  mesh,
  cyl,
  ring,
  mat,
  combine,
  gold,
  pi,
  V,
} from "./models";
// masonry, paving, textile inlays, accent and flame
const schemes = [
  [0x696875, 0x444451, 0x68182b, 0xe6b05e, 0xff9e43],
  [0x3d3540, 0x30232b, 0x791b11, 0xfd8139, 0xff4912],
  [0x889faf, 0x324854, 0x224766, 0xaddaff, 0x60dfff],
  [0xdebfa3, 0x815346, 0x78192c, 0xf2c87d, 0xffac47],
  [0x646f59, 0x31483c, 0x124e35, 0xd4ba67, 0x92ffa2],
  [0xc79758, 0x90623c, 0x10545d, 0xffca59, 0xffc352],
  [0xc6cde0, 0x637096, 0x433263, 0xf8ce82, 0xc2c6ff],
];
function paving(theme) {
  const [, base, ink, accent, fire] = schemes[theme],
    hex = (n) => "#" + n.toString(16).padStart(6, "0");
  let seed = 739;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext("2d");
  c.fillStyle = hex(base);
  c.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      c.fillStyle = "rgba(0,0,0," + rand() * 0.3 + ")";
      c.fillRect(i * 128, j * 128, 128, 128);
      c.strokeStyle = "#15152080";
      c.lineWidth = 2;
      c.strokeRect(i * 128, j * 128, 128, 128);
    }
  const px = c.getImageData(0, 0, 2048, 2048);
  for (let i = 0; i < px.data.length; i += 4) {
    const n = (rand() - 0.5) * 17;
    for (let j = 0; j < 3; j++) px.data[i + j] += n;
  }
  c.putImageData(px, 0, 0);
  c.translate(1024, 1024);
  for (let k = 0; k < 4; k++) {
    c.rotate(pi / 2);
    c.fillStyle = hex(ink);
    c.fillRect(-110, 626, 220, 398);
    for (let side of [-1, 1]) {
      c.fillStyle = hex(accent);
      for (const x of [85, 92, 99]) c.fillRect(x * side, 627, 2, 394);
    }
    c.strokeStyle = hex(accent);
    c.lineWidth = 2;
    for (let j = 0; j < 5; j++) {
      c.save();
      c.translate(0, 672 + j * 80);
      c.rotate(pi / 4);
      c.strokeRect(-29, -29, 58, 58);
      c.strokeRect(-21, -21, 42, 42);
      c.restore();
    }
  }
  c.fillStyle = "#161925";
  c.fillRect(-555, -555, 1110, 1110);
  for (let r of [515, 551, 561, 617, 623]) {
    c.strokeStyle = hex(accent);
    c.lineWidth = r === 561 ? 5 : 2;
    c.strokeRect(-r, -r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 4; i++) {
    c.rotate(pi / 2);
    for (let j = -11; j <= 11; j++) {
      c.save();
      c.translate(j * 50, 589);
      c.rotate(pi / 4);
      c.strokeRect(-16, -16, 32, 32);
      c.fillStyle = hex(ink);
      c.fillRect(-11, -11, 22, 22);
      c.restore();
    }
    for (let j = -1; j <= 1; j++) {
      let x = j * 416,
        y = 660;
      let glow = c.createRadialGradient(x, y, 0, x, y, 210);
      glow.addColorStop(0, hex(fire) + "cc");
      glow.addColorStop(1, hex(fire) + "00");
      c.fillStyle = glow;
      c.fillRect(x - 210, y - 210, 420, 420);
    }
  }
  let grad = c.createRadialGradient(0, 0, 590, 0, 0, 1100);
  grad.addColorStop(0, "#00000000");
  grad.addColorStop(1, "#060711cd");
  c.fillStyle = grad;
  c.fillRect(-1024, -1024, 2048, 2048);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function hall(theme, redraw) {
  const [color, base, ink, accent, fire] = schemes[theme],
    stone = mat(color, 0.11, 0.59),
    dark = mat(base, 0.24, 0.46),
    trim = mat(accent, 0.69, 0.26),
    fabric = mat(ink, 0.1, 0.66);
  const world = new T.Group(),
    wall = new T.Group(),
    rail = new T.Group();
  for (let surface of [stone, dark]) {
    surface.map = veining;
    surface.bumpMap = veining;
    surface.bumpScale = 0.013;
  }
  const tex = paving(theme),
    ground = new T.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.012,
      roughness: 0.56,
    });
  let floor = mesh(world, new T.PlaneGeometry(16, 16), ground, 0, -0.008, 0);
  floor.rotation.x = -pi / 2;
  floor.castShadow = false;
  const terrace = mesh(world, new T.PlaneGeometry(52, 52), dark, 0, -0.037, 0);
  terrace.rotation.x = -pi / 2;
  terrace.castShadow = false;
  const banner = new T.TextureLoader().load("/standards.webp", redraw);
  banner.colorSpace = T.SRGBColorSpace;
  banner.repeat.set(0.233, theme < 4 ? 0.424 : 0.5);
  banner.offset.set((theme % 4) / 4 + 0.0075, theme < 4 ? 0.558 : 0.027);
  const silk = new T.MeshStandardMaterial({
    map: banner,
    side: T.DoubleSide,
    roughness: 0.69,
  });
  const flare = new T.MeshBasicMaterial({ color: fire });
  const col = new T.Group();
  box(col, dark, 0, 0.135, 0, 1.05, 0.27, 1.05);
  for (let y of [0.31, 0.46, 3.63, 3.79, 3.98]) {
    const r = y === 0.46 || y === 3.63 ? 0.421 : 0.517;
    cyl(
      col,
      y === 0.46 || y === 3.79 ? trim : stone,
      0,
      y,
      0,
      r,
      r,
      0.15,
      theme === 5 ? 4 : 20,
    ).rotation.y = pi / 4;
  }
  const count = [8, 6, 10, 24, 12, 8, 20][theme];
  cyl(col, stone, 0, 2.05, 0, 0.315, 0.39, 3.17, count);
  for (let j = 0; j < count; j++) {
    const a = (j * pi * 2) / count;
    cyl(
      col,
      theme === 5 ? trim : stone,
      0.343 * Math.cos(a),
      2.05,
      0.343 * Math.sin(a),
      0.027,
      0.043,
      3.08,
      6,
    );
  }
  for (const y of [0.72, 3.39])
    ring(col, trim, y < 1 ? 0.387 : 0.329, y, 0.038);
  if (theme === 1 || theme === 2 || theme === 4) {
    for (let s of [-1, 1])
      cyl(
        col,
        theme === 4 ? fabric : stone,
        s * 0.24,
        3.5,
        0,
        0.05,
        0.21,
        1.7,
        6,
      ).rotation.z = -s * 0.64;
  }
  box(col, trim, 0, 3.62, 0.49, 1.08, 0.056, 0.067);
  const cloth = new T.PlaneGeometry(0.92, 2.11, 16, 12),
    p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setZ(i, 0.038 * Math.sin(p.getX(i) * 25 + p.getY(i) * 0.34));
  cloth.computeVertexNormals();
  mesh(col, cloth, silk, 0, 2.51, 0.5);
  combine(col);
  for (let i = -2; i <= 2; i++) {
    let pillar = col.clone();
    pillar.position.set(i * 3.25, 0, -6.54);
    wall.add(pillar);
    if (i === 2) continue;
    const x = i * 3.25 + 1.625;
    if (theme === 5 || theme === 2 || theme === 4) {
      box(wall, dark, x, 4.2, -6.54, 3.25, 0.48, 0.74);
      box(wall, trim, x, 4.38, -6.54, 3.25, 0.053, 0.78);
    } else {
      for (let j = 0; j < 15; j++) {
        const a = ((j + 0.5) * pi) / 15;
        box(
          wall,
          j === 7 ? trim : stone,
          x + 1.625 * Math.cos(a),
          4 + 1.625 * Math.sin(a),
          -6.54,
          0.45,
          0.34,
          0.68,
        ).rotation.z = a;
      }
      mesh(
        wall,
        new T.TorusGeometry(1.404, 0.042, 6, 32, pi),
        trim,
        x,
        4,
        -6.21,
      );
    }
  }
  // Merge only the arcade, retaining shared geometry on the pillars
  const beams = new T.Group();
  for (let child of [...wall.children])
    if ((child as T.Mesh).isMesh) beams.add(child);
  combine(beams);
  wall.add(beams);
  const bowl = new T.Group();
  cyl(bowl, dark, 0, 0.4, 0, 0.14, 0.32, 0.8, 8);
  cyl(bowl, trim, 0, 0.84, 0, 0.33, 0.125, 0.22, 12);
  ring(bowl, trim, 0.318, 0.949, 0.028);
  for (let j = -2; j <= 2; j++)
    cyl(
      bowl,
      flare,
      j * 0.081,
      1.08,
      0,
      0.004,
      0.094,
      j === 0 ? 0.55 : 0.34,
      6,
    ).rotation.z = -j * 0.18;
  combine(bowl);
  for (let i = -1; i <= 1; i++) {
    let brazier = bowl.clone();
    brazier.position.set(i * 3.25, 0, -5.46);
    wall.add(brazier);
  }
  const walls = [];
  for (let i = 0; i < 4; i++) {
    let section = wall.clone();
    section.rotation.y = (pi * i) / 2;
    walls.push(section);
    world.add(section);
  }
  box(rail, dark, 0, -0.64, 0, 12, 1.19, 0.32);
  box(rail, trim, 0, -0.09, 0.16, 12, 0.025, 0.028);
  box(rail, dark, 0, 0, 0, 12, 0.12, 0.42);
  box(rail, trim, 0, 0.065, -0.18, 12, 0.019, 0.035);
  for (let i = -12; i <= 12; i++)
    box(rail, trim, i * 0.21, -0.238, 0.165, 0.103, 0.103, 0.02).rotation.z =
      pi / 4;
  for (let s of [-1, 1]) {
    box(rail, dark, s * 1.05, 0.07, 0, 0.23, 0.42, 0.36);
    cyl(rail, trim, s * 1.05, 0.289, 0, 0.159, 0.16, 0.054);
    mesh(
      rail,
      new T.OctahedronGeometry(0.155),
      trim,
      s * 1.05,
      0.44,
      0,
    ).scale.y = 1.44;
  }
  combine(rail);
  rail.traverse((o: any) => (o.castShadow = false));
  world.add(rail);
  return {
    world,
    update(cam: T.PerspectiveCamera, balcony: boolean, combat: boolean) {
      const dir = cam.position.clone().setY(0).normalize();
      walls.forEach((wall, i) => {
        const n = new V(Math.sin((pi * i) / 2), 0, Math.cos((pi * i) / 2));
        wall.visible =
          dir.dot(n) > -0.4 || (combat && cam.position.dot(n) > -4.4);
      });
      terrace.position.copy(dir).multiplyScalar(18.08);
      terrace.position.y = -0.037;
      terrace.rotation.order = "YXZ";
      terrace.rotation.y = Math.atan2(dir.x, dir.z);
      rail.visible = balcony && !combat;
      if (rail.visible) {
        const h = Math.tan((cam.fov * pi) / 360) * 3;
        rail.position
          .set(0, -h * (cam.aspect > 1 ? 0.97 : 0.71), -3)
          .applyQuaternion(cam.quaternion)
          .add(cam.position);
        rail.rotation.y = Math.atan2(dir.x, dir.z);
        rail.scale.set(h * cam.aspect * 0.83, h * 0.44, h * 0.33);
      }
    },
    dispose() {
      const geo = new Set(),
        mats = new Set();
      world.traverse((o: any) => {
        if (o.geometry && !geo.has(o.geometry)) {
          geo.add(o.geometry);
          o.geometry.dispose();
        }
        if (o.material && !mats.has(o.material)) {
          mats.add(o.material);
          o.material.dispose();
        }
      });
      tex.dispose();
      banner.dispose();
    },
  };
}
