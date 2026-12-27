let ctx: AudioContext, fx: GainNode, wind: GainNode, music: GainNode;
const clips: Record<string, AudioBuffer> = {};
export const levels = [0.32, 0.23, 0.75];
export function volumes() {
  if (ctx) [music, wind, fx].forEach((g, i) => (g.gain.value = levels[i]));
}
function play(buf: AudioBuffer, out: GainNode, loop = false) {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.loop = loop;
  s.connect(out);
  s.start();
}
export function start() {
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  [music, wind, fx] = levels.map(() => {
    const g = ctx.createGain();
    g.connect(ctx.destination);
    return g;
  });
  volumes();
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  let prev = 0;
  const a = noise.getChannelData(0);
  for (let i = 0; i < a.length; i++)
    a[i] = prev = 0.978 * prev + 0.009 * (Math.random() - 0.5);
  clips.wind = noise;
  play(noise, wind, true);
  for (const key of ["theme", "b", "n", "field", "blade", "stone", "hoof"])
    fetch("/" + key + ".mp3")
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .then((b) => {
        clips[key] = b;
        if (key === "theme") play(b, music, true);
        if (key === "field") play(b, wind, true);
      })
      .catch(console.warn);
  document.addEventListener("visibilitychange", () =>
    document.hidden ? ctx.suspend() : ctx.resume(),
  );
}
function hit(freq: number, d = 0.3, v = 0.18, end = freq) {
  const g = ctx.createGain(),
    t = ctx.currentTime;
  g.connect(fx);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  if (!freq) {
    const s = ctx.createBufferSource();
    s.buffer = clips.wind;
    s.connect(g);
    s.start(t);
    s.stop(t + d);
    return;
  }
  const o = ctx.createOscillator();
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  o.connect(g);
  o.start();
  o.stop(t + d);
}
export function cue(p: string, event: string) {
  if (!ctx) return;
  if (event === "wake") {
    if (clips[p]) play(clips[p], fx);
    if (p === "n" && clips.hoof) play(clips.hoof, fx);
    hit(0, 0.6, 2);
    hit(400, 0.6, 0.06, 1800);
  }
  if (event === "step") {
    hit(p === "b" ? 95 : p === "n" ? 240 : 165, 0.19, 0.24, 42);
    hit(0, 0.15, 2);
  }
  if (event === "impact") {
    if (clips.stone) play(clips.stone, fx);
    hit(0, 1.3, 6);
    hit(p === "r" ? 160 : 100, 0.8, 0.6, 28);
    for (let j = 0; j < 8; j++)
      hit(900 + Math.random() * 3100, 0.16 + Math.random() * 0.63, 0.045);
  }
  if (event === "check") {
    hit(176, 0.9, 0.23, 119);
    hit(263, 1.4);
  }
  if (event === "blade") {
    if (clips.blade && "knpq".includes(p)) play(clips.blade, fx);
    hit(0, 0.6, 3);
    hit(
      { n: 1440, b: 80, r: 64, k: 475, p: 975, q: 1800 }[p] || 870,
      0.7,
      0.16,
      p === "q" ? 2900 : 150,
    );
  }
  if (event === "pick") hit(730, 0.18, 0.06, 1150);
}
