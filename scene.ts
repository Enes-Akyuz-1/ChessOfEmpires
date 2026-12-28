import { hall } from "./hall";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { fighter, statue, mat, mesh, box, gold, iron, V, pi } from "./models";
import { cue } from "./audio";
const canvas = document.querySelector("canvas"),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(31, 1, 0.28, 180);
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.78;
scene.environment = new T.PMREMGenerator(renderer).fromScene(
  new RoomEnvironment(),
  0.04,
).texture;
scene.environmentIntensity = 0.52;
const sun = new T.DirectionalLight(0xffdeae, 2.7);
sun.position.set(-4, 9, 4);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -6,
  right: 6,
  bottom: -6,
  top: 6,
  near: 0.2,
  far: 22,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.018;
sun.shadow.bias = -0.00018;
scene.add(sun, new T.HemisphereLight(0xe4ecff, 0xffbd74, 0.85));
const rim = new T.DirectionalLight(0x9bceff, 2.1);
rim.position.set(3, 3, -5);
scene.add(rim);
const board = new T.Group(),
  army = new T.Group(),
  markers = new T.Group(),
  coords = new T.Group();
scene.add(board, army, markers, coords);
function marble(light) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d"),
    im = ctx.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) {
    const x = i % 512,
      y = i >> 9,
      f = Math.sin(
        (x + 0.7 * y) / 55 +
          Math.sin(y / 37 + x / 78) +
          0.24 * Math.sin(x / 15 + y / 19) +
          0.05 * Math.sin(y / 3),
      );
    const k =
      (Math.random() - 0.5) * 9 +
      (light ? -1 : 1) *
        (32 * Math.exp(-Math.abs(f) * 36) +
          11 * f +
          7 * Math.sin(y / 58 + x / 89));
    im.data.set(
      [...(light ? [171, 147, 110] : [41, 56, 68]).map((n) => n + k), 255],
      i * 4,
    );
  }
  ctx.putImageData(im, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.39,
    metalness: 0.13,
  });
}
const tiles = [marble(true), marble(false)],
  tile = new RoundedBoxGeometry(0.998, 0.13, 0.998, 2, 0.009);
const key = (x, z) => "abcdefgh"[x] + (8 - z);
export const pos = (s: string) =>
  new V(s.charCodeAt(0) - 100.5, 0, 4.5 - Number(s[1]));
for (let i = 0; i < 8; i++)
  for (let j = 0; j < 8; j++)
    mesh(board, tile, tiles[(i + j) % 2], i - 3.5, -0.065, j - 3.5).rotation.y =
      (((i * 5 + j * 3) % 4) * pi) / 2;
let room: ReturnType<typeof hall>,
  balcony = false;
export function angle(preset: number) {
  balcony = preset === 1;
  camera(0, balcony ? 0.715 : preset === 2 ? 1.568 : 1.06, 1, true);
}
for (let i = 0; i < 16; i++) {
  let c = document.createElement("canvas");
  c.width = c.height = 96;
  let ctx = c.getContext("2d");
  ctx.fillStyle = "#ffe6a9";
  ctx.font = "bold 78px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("abcdefgh87654321"[i], 48, 74);
  let o = mesh(
    coords,
    new T.PlaneGeometry(0.23, 0.23),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true }),
    i < 8 ? i - 3.5 : -4.135,
    0.009,
    i < 8 ? 4.135 : i - 11.5,
  );
  o.rotation.x = -pi / 2;
  o.castShadow = false;
}
let yaw = 0,
  pitch = 1.06,
  zoom = 1,
  menu = true,
  theme = 0,
  quality = 0;
export function camera(y = 0, p = 0, z = 1, reset = false) {
  dirty = true;
  if (reset) {
    yaw = 0;
    pitch = p || 1.06;
    zoom = 1;
    return;
  }
  yaw += y;
  pitch = T.MathUtils.clamp(pitch + p, 0.42, 1.57);
  zoom = T.MathUtils.clamp(zoom * z, 0.62, 1.8);
}
export function configure(t, q, labels) {
  if (!room || theme !== t) {
    if (room) {
      scene.remove(room.world);
      room.dispose();
    }
    room = hall(t, () => (dirty = true));
    scene.add(room.world);
    for (const cache of [templates, live]) {
      for (const obj of cache.values())
        obj.traverse((o) => o.geometry?.dispose());
      cache.clear();
    }
    tiles[0].color.set(
      [0xfffbf5, 0xe4ac8e, 0xe1f6ff, 0xfff1dc, 0xcdedc6, 0xffde96, 0xfffaff][t],
    );
    tiles[1].color.set(
      [0xf5f9ff, 0xff9999, 0xaadaff, 0xffbcaa, 0x95ffd2, 0x91faff, 0xc5b6ff][t],
    );
  }
  theme = t;
  quality = q;
  coords.visible = labels;
  document.body.style.setProperty("--art", "url(/" + t + ".webp)");
  rim.color.set(
    [0xa3c5ff, 0xff541a, 0x99eeff, 0xffae73, 0x7cffab, 0xffcc72, 0xf0cdff][t],
  );
  renderer.setPixelRatio(Math.min(devicePixelRatio, [1.6, 2.5, 2, 1.4, 1][q]));
  renderer.shadowMap.enabled = q !== 4;
  const res = q === 1 || q === 2 ? 2048 : q === 3 ? 512 : 1024;
  if (sun.shadow.mapSize.x !== res) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(res, res);
  }
  resize();
}
function resize() {
  dirty = true;
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
}
window.addEventListener("resize", resize);
const templates = new Map(),
  pieces = new Map(),
  live = new Map();
function model(p, w, active = false) {
  const id = p + w + (active ? "a" + theme : "s");
  let cache = active ? live : templates;
  if (!cache.has(id))
    cache.set(id, active ? fighter(p, w, theme) : statue(p, w, theme));
  return cache.get(id).clone();
}
let large = false;
export function setSize(value: boolean) {
  large = value;
  dirty = true;
}
function sizeStatue(o: T.Object3D, factor = 1) {
  const width = large ? 1.405 : 1.19;
  o.scale.set(width, large ? 1.34 : 1.19, width).multiplyScalar(factor);
}
export function layout(game, home = false) {
  menu = home;
  army.clear();
  pieces.clear();
  for (let x of game.board().flat().filter(Boolean)) {
    const o = model(x.type, x.color === "w");
    sizeStatue(o);
    o.position.copy(pos(x.square));
    o.userData.square = x.square;
    o.rotation.y = x.color === "w" ? pi : 0;
    pieces.set(x.square, o);
    army.add(o);
  }
  mark();
}
const dot = new T.CircleGeometry(0.108, 32),
  halo = new T.RingGeometry(0.399, 0.461, 48),
  largeHalo = new T.RingGeometry(0.453, 0.497, 56),
  palette = [0xf6b746, 0x6afbe0, 0xff6248].map(
    (color) =>
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.91,
        side: T.DoubleSide,
      }),
  );
export function mark(from = "", moves = [], last: any = null) {
  dirty = true;
  markers.clear();
  function add(s, k, circle = true) {
    const o = mesh(
      markers,
      circle ? (large ? largeHalo : halo) : dot,
      palette[k],
    );
    o.rotation.x = -pi / 2;
    o.userData.square = s;
    o.position.copy(pos(s));
    o.position.y = 0.016;
    o.castShadow = false;
  }
  if (last) {
    add(last.from, 0);
    add(last.to, 0);
  }
  if (from) add(from, 1);
  for (const m of moves as any[]) add(m.to, m.captured ? 2 : 1, !!m.captured);
}
export function pick(x, y) {
  let ray = new T.Raycaster(),
    v = new V();
  ray.setFromCamera(
    new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2),
    cam,
  );
  if (!ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), v)) return "";
  const square =
    Math.max(Math.abs(v.x), Math.abs(v.z)) < 4
      ? key(Math.floor(v.x + 4), Math.floor(v.z + 4))
      : "";
  // Keep occupied squares and destination markers tappable even behind tall crowns.
  if (
    pieces.has(square) ||
    markers.children.some((m) => m.userData.square === square)
  )
    return square;
  if (balcony || pitch < 0.87) {
    const hit = ray.intersectObjects(army.children, true)[0];
    if (hit) {
      let o = hit.object;
      while (o && o.parent !== army) o = o.parent;
      if (o?.userData.square) return o.userData.square;
    }
  }
  return square;
}
// Transparent ground contact and impact dust use a soft radial falloff.
const mask = document.createElement("canvas");
mask.width = mask.height = 128;
const brush = mask.getContext("2d"),
  gradient = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
gradient.addColorStop(0, "#fff");
gradient.addColorStop(0.44, "#ffffff92");
gradient.addColorStop(1, "#ffffff00");
brush.fillStyle = gradient;
brush.fillRect(0, 0, 128, 128);
const soft = new T.CanvasTexture(mask);
const dust = Array.from({ length: 15 }, () => {
  const puff = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color: 0xc9ab88,
      depthWrite: false,
      transparent: true,
    }),
  );
  puff.visible = false;
  scene.add(puff);
  return puff;
});
const contacts = Array.from({ length: 2 }, () => {
  const disk = new T.Mesh(
    new T.PlaneGeometry(1.35, 1.1),
    new T.MeshBasicMaterial({
      map: soft,
      transparent: true,
      color: 0x120c09,
      depthWrite: false,
    }),
  );
  disk.rotation.x = -pi / 2;
  scene.add(disk);
  disk.visible = false;
  return disk;
});
const shot = mesh(scene, new T.SphereGeometry(0.082, 16, 12), iron);
shot.visible = false;
const chips = new T.InstancedMesh(new T.TetrahedronGeometry(0.065), gold, 84),
  dummy = new T.Object3D(),
  flash = new T.PointLight(0xffaa4a, 0, 4);
chips.visible = false;
scene.add(chips, flash);
const sat = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
let task: any = null,
  variant = {},
  paused = false;
export function freeze(x) {
  paused = x;
}
export function skip() {
  if (task) task.elapsed = task.duration;
}
export function animate(m, mode, finish, variantOverride = -1) {
  const p = m.piece,
    w = m.color === "w",
    attack = !!m.captured,
    turn = m.isKingsideCastle() || m.isQueensideCastle();
  if (mode === 3 || (mode === 2 && !attack)) {
    cue(p, attack ? "impact" : "step");
    finish();
    return;
  }
  const a = pos(m.from),
    b = pos(m.to),
    target = m.isEnPassant() ? m.to[0] + m.from[1] : m.to,
    d = pos(target),
    dir = d.clone().sub(a).normalize();
  let actor = model(p, w, true),
    enemy = attack ? model(m.captured, !w, true) : null;
  const facing = Math.atan2(dir.x, dir.z),
    side = new V(dir.z, 0, -dir.x);
  actor.rotation.y = facing;
  const size = actor.scale.x * (attack ? 1.16 : 1.06);
  const strides = Math.max(
    2,
    Math.ceil(a.distanceTo(d) * (p === "b" ? 0.94 : 1.42)),
  );
  for (let i = 0; i < 84; i++)
    chips.setColorAt(
      i,
      new T.Color(i % 4 === 0 ? 0xffdb91 : w ? 0x425273 : 0xfff6dd),
    );
  chips.instanceColor.needsUpdate = true;
  army.add(actor);
  if (enemy) {
    army.add(enemy);
    enemy.rotation.y = actor.rotation.y + pi;
  }
  let rook, fort, ra, rb;
  if (turn) {
    const rank = m.from[1],
      short = m.to[0] === "g",
      sq = (short ? "h" : "a") + rank;
    rook = pieces.get(sq);
    ra = pos(sq);
    rb = pos((short ? "f" : "d") + rank);
    fort = model("r", w, true);
    army.add(fort);
  }
  const v =
    variantOverride >= 0
      ? variantOverride
      : variant[p] === undefined
        ? 0
        : (variant[p] + 1 + Math.floor(Math.random() * 3)) % 4;
  variant[p] = v;
  const duration =
    mode === 1
      ? attack
        ? 1.35
        : 0.53
      : attack
        ? ["q", "r"].includes(m.captured)
          ? 5.2
          : 4.1
        : 1.3;
  const original = pieces.get(m.from),
    victim = pieces.get(target),
    reaction = (v + "pnbrqk".indexOf(m.captured)) % 3;
  let beat = -1,
    hit = false,
    slash = false;
  const focus = new V(),
    point = new V();
  cue(p, "wake");
  task = {
    duration,
    cinematic: attack && mode !== 1,
    elapsed: 0,
    finish,
    run(t, eye, look) {
      // Stretch the few frames either side of contact, while preserving the total clip length.
      if (attack && mode !== 1)
        t =
          t < 0.46
            ? (t * 0.55) / 0.46
            : t < 0.73
              ? 0.55 + ((t - 0.46) * 0.115) / 0.27
              : 0.665 + ((t - 0.73) * 0.335) / 0.27;
      const wake = smooth(t / 0.16),
        fade = smooth((t - 0.83) / 0.17),
        life = wake - fade,
        progress = smooth((t - 0.12) / (attack ? 0.4 : 0.72)),
        strike = smooth((t - 0.51) / 0.1) - smooth((t - 0.63) / 0.16);
      const impact = attack ? sat((t - 0.61) / 0.22) : 0;
      const gait = Math.sin(progress * pi * strides) * Math.sin(pi * progress);
      const step = gait * life;
      const rear =
        attack && p === "b"
          ? smooth((t - 0.34) / 0.155) - smooth((t - 0.51) / 0.1)
          : 0;
      const recoil = attack ? Math.sin(sat((t - 0.61) / 0.148) * pi) : 0;
      const ready = attack
        ? smooth((t - 0.31) / 0.15) - smooth((t - 0.54) / 0.09)
        : 0;
      const dash = attack
        ? smooth((t - 0.495) / 0.12) - smooth((t - 0.657) / 0.15)
        : 0;
      function pose(o, name, axis, value) {
        const part = o.getObjectByName(name);
        if (part) part.rotation[axis] = value;
      }
      sizeStatue(original, Math.max(0.001, 1 - wake));
      original.visible = wake < 1 || fade > 0;
      actor.scale.setScalar(size * Math.max(0.001, life));
      point.copy(a).lerp(attack ? d : b, progress);
      if (attack)
        point.addScaledVector(
          dir,
          -Math.min(
            p === "r" ? 1.95 : p === "b" ? 0.99 : p === "n" ? 1.18 : 0.92,
            a.distanceTo(d) * 0.71,
          ) * progress,
        );
      point.lerp(b, smooth((t - 0.67) / 0.18));
      if (attack) {
        if (p === "n")
          point.addScaledVector(
            side,
            -0.38 * progress * (1 - smooth((t - 0.69) / 0.16)),
          );
        point.addScaledVector(
          dir,
          p === "r"
            ? -0.12 * recoil
            : (p === "b" ? 0.52 : p === "n" ? 0.64 : 0.305) * dash -
                0.064 * ready,
        );
      }
      actor.position.copy(point);
      contacts.forEach((o, i) => {
        o.visible = life > 0.04 && (!i || (attack && impact < 0.6));
        o.position.copy(i ? d : point);
        o.position.y = 0.014;
        o.material.opacity = i
          ? 0.73 * (1 - sat(impact * 2))
          : 0.78 * life * (p === "n" ? 1 - 0.73 * Math.sin(pi * progress) : 1);
      });
      if (attack && p === "b") {
        actor.position.y = 0.169 * rear;
        actor.rotation.y =
          Math.atan2(dir.x, dir.z) +
          (v === 1 ? 0.76 : v === 2 ? -0.5 : 0) * strike;
      }
      if (attack && p === "q" && v === 3)
        actor.rotation.y =
          Math.atan2(dir.x, dir.z) + 2 * pi * smooth((t - 0.35) / 0.26);
      if (m.promotion) {
        const chest = actor.getObjectByName("chest");
        chest.position.y = 0.54 - 0.26 * Math.sin(pi * sat((t - 0.62) / 0.24));
        flash.position.copy(b);
        flash.position.y = 0.5;
        flash.intensity = 6 * Math.sin(pi * sat((t - 0.64) / 0.34));
      }
      if (p === "n") {
        const arc = 4 * progress * (1 - progress);
        actor.position.y = 1.47 * arc;
        actor.rotation.y = facing - 0.24 * dash;
        const rider = actor.getObjectByName("chest");
        rider.rotation.x = 0.24 * arc + 0.39 * dash - 0.12 * ready;
        rider.position.y = -0.048 * arc + 0.055 * recoil;
      } else if (p !== "r") actor.position.y += Math.abs(step) * 0.032;
      if (p === "r") actor.getObjectByName("gun").position.z = -0.19 * recoil;
      if (fort) {
        rook.visible = life < 0.5;
        fort.visible = !rook.visible;
        fort.position.copy(ra).lerp(rb, smooth((t - 0.36) / 0.45));
        fort.position.z += 0.58 * Math.sin(pi * smooth((t - 0.36) / 0.45));
      }
      original.position.copy(t > 0.5 ? b : a);
      if (fade) sizeStatue(original, fade);
      if (enemy) {
        victim.visible = wake < 0.55;
        enemy.visible = !victim.visible && impact < 1;
        enemy.position
          .copy(d)
          .addScaledVector(
            dir,
            (p === "b" ? 0.12 : 0.67) * impact - 0.044 * ready,
          );
        enemy.position.y =
          p === "b" ? 0 : 0.18 * Math.sin(pi * sat(impact * 1.8));
        pose(enemy, "blade", "x", 0.4 * ready - 1.3 * recoil);
        pose(enemy, "chest", "y", -0.41 * ready + recoil * 0.86);
        pose(enemy, "head", "x", -0.16 * ready + 0.39 * recoil);
        pose(enemy, "leg1", "x", -0.51 * ready);
        pose(enemy, "leg-1", "x", 0.38 * ready);
        if (!enemy.userData.base) enemy.userData.base = enemy.scale.x;
        enemy.scale.setScalar(
          1.11 *
            enemy.userData.base *
            Math.max(0.001, 1 - smooth(impact * 1.54)),
        );
        pose(enemy, "guard", "x", -1.12 * progress + 1.4 * recoil);
        pose(
          enemy,
          "body",
          "x",
          (0.09 + reaction * 0.04) * progress - impact * 2.34,
        );
        pose(enemy, "body", "z", (reaction - 1) * impact);
        if (p === "r") {
          const u = sat((t - 0.46) / 0.15);
          shot.visible = u > 0 && u < 1;
          shot.position.copy(point).lerp(d, u);
          shot.position.y =
            1.03 - 0.54 * u + Math.sin(u * pi) * (0.1 + 0.23 * v);
        }
        if (t > 0.48 && !slash) {
          slash = true;
          cue(p, "blade");
        }
        if (t >= 0.61 && !hit) {
          hit = true;
          cue(p, "impact");
        }
        if (hit) {
          flash.position.copy(d);
          flash.position.y = 0.56;
          flash.intensity = 13 * (1 - sat(impact * 4));
          chips.visible = impact < 1;
          dust.forEach((puff, i) => {
            const r = (0.2 + impact) * (1 + (i % 5) * 0.25);
            puff.visible = impact < 1;
            puff.position.copy(d).addScaledVector(dir, 0.36 * impact);
            puff.position.x += Math.sin(i * 5.41) * r;
            puff.position.z += Math.cos(i * 5.41) * r;
            puff.position.y = 0.08 + impact * (i % 4) * 0.19;
            puff.scale.setScalar(0.36 + 1.27 * impact);
            puff.material.opacity = 0.55 * (1 - impact) ** 2;
          });
          for (let i = 0; i < 84; i++) {
            dummy.position.copy(d);
            dummy.position.x += Math.cos(i * 7) * impact * (1 + (i % 7) * 0.17);
            dummy.position.z += Math.sin(i * 7) * impact * (1 + (i % 7) * 0.17);
            dummy.position.y = Math.max(
              0.03,
              0.52 + (1 + (i % 11) * 0.39) * impact - 6 * impact * impact,
            );
            dummy.rotation.set(i, impact * 11, i * impact);
            dummy.scale
              .set(1, 0.34 + (i % 4) * 0.28, 1.62)
              .multiplyScalar((1 - impact) * (0.78 + (i % 3) * 0.52));
            dummy.updateMatrix();
            chips.setMatrixAt(i, dummy.matrix);
          }
          chips.instanceMatrix.needsUpdate = true;
        }
      }
      if (t > 0.15 && t < 0.55 && Math.floor(t * 10) !== beat) {
        beat = Math.floor(t * 10);
        cue(p, "step");
      }
      for (let s of [-1, 1]) {
        pose(actor, "leg" + s, "x", p === "n" ? -0.38 : s * step * 0.42);
        for (let z of [-1, 1])
          pose(
            actor,
            "foot" + s + "," + z,
            "x",
            s * z * step * 0.38 -
              (z > 0 ? 0.59 : -0.35) *
                (p === "b" ? rear : Math.sin(pi * progress)) +
              (z > 0 ? 0.04 : 0.47) * rear,
          );
      }
      const lift = attack ? Math.sin(pi * sat((t - 0.38) / 0.23)) : 0;
      pose(actor, "cape", "x", 0.27 + 0.19 * step + 0.34 * progress);
      pose(
        actor,
        "blade",
        "x",
        -ready * 1.66 +
          strike * (p === "n" ? 1.66 : 1.18 - v * 0.091) +
          0.28 * recoil,
      );
      pose(
        actor,
        "blade",
        "y",
        (v % 2 ? 0.86 : -0.86) * ready + (p === "n" ? 0.45 : -0.32) * strike,
      );
      pose(
        actor,
        "guard",
        "x",
        -0.71 * ready - 0.21 * strike + (p === "q" ? 0.94 * recoil : 0),
      );
      pose(actor, "head", "y", -0.37 * strike);
      pose(actor, "head", "x", 0.18 * ready - 0.11 * recoil);
      pose(actor, "cape", "z", -0.25 * strike + 0.12 * step);
      pose(actor, "blade", "z", (v - 1.5) * strike * 0.91);
      pose(
        actor,
        "chest",
        "y",
        (strike - 0.63 * ready) * (p === "n" ? 0.29 : v % 2 ? -0.72 : 0.58),
      );
      pose(
        actor,
        "body",
        "x",
        p === "b"
          ? -(0.49 - v * 0.035) * rear + 0.068 * recoil
          : p === "n"
            ? -0.34 * Math.sin(2 * pi * progress) + 0.11 * recoil
            : 0.22 * strike,
      );
      pose(actor, "trunk", "x", -lift * 1.48 + strike * 0.55);
      pose(actor, "trunk", "y", strike * v * 0.44);
      pose(actor, "skull", "x", step * 0.095 + strike * 0.24);
      pose(actor, "gun", "x", -0.35 * lift);
      if (attack && mode !== 1) {
        let k = smooth(t / 0.28) - smooth((t - 0.76) / 0.24);
        focus.copy(point).lerp(d, 0.44);
        focus.y = 0.57 + actor.position.y * 0.45;
        const offset = new V(
          dir.z * 2.65,
          1.02 + 0.55 * (1 - progress),
          -dir.x * 2.65,
        )
          .addScaledVector(dir, 1.21 - 1.73 * t)
          .multiplyScalar(
            (Math.max(
              1.24,
              (1.37 + (1 - progress) * a.distanceTo(d) * 0.25) / cam.aspect,
            ) *
              0.277) /
              Math.tan((cam.fov * pi) / 360),
          );
        eye.lerp(focus.clone().add(offset), k);
        look.lerp(focus, k);
        if (hit) eye.y += Math.sin(impact * 59) * 0.062 * (1 - impact);
        for (const [sq, o] of pieces)
          if (o !== original && o !== victim)
            o.visible = k < 0.63 || o.position.distanceTo(focus) > 3.75;
      }
    },
  };
}
export function finale(game, done) {
  const mat = game.isCheckmate(),
    cast = [];
  for (const piece of game.board().flat().filter(Boolean)) {
    const defeated = piece.color === game.turn();
    if (defeated && piece.type !== "k" && mat) continue;
    const f = model(piece.type, piece.color === "w", true);
    f.position.copy(pos(piece.square));
    f.rotation.y = piece.color === "w" ? pi : 0;
    const old = pieces.get(piece.square);
    army.add(f);
    cast.push({ f, old, defeated, scale: f.scale.x });
  }
  task = {
    elapsed: 0,
    duration: mat ? 8 : 3,
    finish: done,
    run(t, eye, look) {
      const k = smooth(t / 0.16) - smooth((t - 0.88) / 0.12),
        lift = smooth((t - 0.19) / 0.31);
      for (const { f, old, defeated, scale } of cast) {
        old.visible = k < 0.5;
        f.visible = !old.visible;
        f.scale.setScalar(scale * k);
        const blade = f.getObjectByName("blade"),
          chest = f.getObjectByName("chest");
        if (blade) blade.rotation.x = (!mat || defeated ? 1.43 : -1.27) * lift;
        if (chest && defeated && mat) {
          chest.position.y = 0.54 - 0.34 * lift;
          chest.rotation.x = 0.61 * lift;
        }
      }
      eye.applyAxisAngle(new V(0, 1, 0), k * 0.32);
      eye.multiplyScalar(1 + 0.12 * k);
    },
  };
}
let dirty = true,
  prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (!task && !menu && !dirty) {
    prev = now;
    return;
  }
  dirty = false;
  const dt = Math.min(0.32, (now - prev) / 1000);
  prev = now;
  let a = menu ? 0.39 + Math.sin(now * 0.0002) * 0.095 : yaw,
    h = menu ? 0.54 : pitch;
  let dist = menu
    ? Math.max(15, 11.8 / cam.aspect)
    : zoom *
      Math.max(
        innerHeight < 570 && cam.aspect > 1.45 ? 17.5 : 22,
        18.45 / cam.aspect,
      );
  const gallery = balcony && !menu;
  const fov = gallery ? (cam.aspect < 1 ? 55 : 38) : menu ? 39 : 31;
  if (cam.fov !== fov) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  const span = Math.abs(Math.cos(a)) + Math.abs(Math.sin(a));
  if (gallery)
    dist =
      zoom *
      Math.max(13.4, 4.64 / (Math.tan((fov * pi) / 360) * cam.aspect) + 3.4) *
      Math.pow(span, 0.56);
  else if (!menu) dist *= Math.pow(span, 0.73);
  if (menu) dist = Math.max(14.1, 9.7 / cam.aspect + 3.6);
  const eye = new V(
      Math.sin(a) * Math.cos(h),
      Math.sin(h),
      Math.cos(a) * Math.cos(h),
    ).multiplyScalar(dist),
    look = new V();
  if (menu) {
    look.y = cam.aspect < 1 ? 2.32 : 1.34;
    eye.y += look.y;
  }
  if (task) {
    if (!paused) task.elapsed += dt;
    task.run(sat(task.elapsed / task.duration), eye, look);
    if (task.elapsed >= task.duration) {
      let cb = task.finish;
      task = null;
      shot.visible = false;
      for (const o of [...contacts, ...dust]) o.visible = false;
      chips.visible = false;
      flash.intensity = 0;
      cb();
    }
  }
  cam.position.copy(eye);
  cam.lookAt(look);
  room.update(cam, gallery, !!task && task.cinematic);
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
