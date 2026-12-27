import fs from "node:fs";
import { build } from "vite";
await build();
for (const file of fs
  .readdirSync("node_modules/stockfish/src")
  .filter((f) => f.includes("lite-single")))
  fs.copyFileSync("node_modules/stockfish/src/" + file, "dist/" + file);
for (const [pkg, file] of Object.entries({
  "chess.js": "LICENSE",
  three: "LICENSE",
  stockfish: "Copying.txt",
}))
  fs.copyFileSync("node_modules/" + pkg + "/" + file, "dist/" + pkg + ".txt");
const files = [
  "/",
  ...fs
    .readdirSync("dist", { recursive: true })
    .filter((f) => fs.statSync("dist/" + f).isFile())
    .map((f) => "/" + f),
];
fs.writeFileSync(
  "dist/sw.js",
  `const id='empires-${Date.now()}',files=${JSON.stringify(files)}
self.oninstall=e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('empires-')&&k!==id).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))}`,
);
