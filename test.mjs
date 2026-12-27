import { Chess } from "chess.js";
import assert from "node:assert/strict";
function game(s) {
  let g = new Chess();
  for (const m of s.split(" ")) g.move(m);
  return g;
}
assert.equal(new Chess().moves().length, 20);
assert.throws(() => new Chess().move("e5"));
assert(game("f3 e5 g4 Qh4#").isCheckmate());
assert(game("e4 e5 Nf3 Nc6 Bc4 Nf6 O-O").get("f1").type === "r");
assert(!game("e4 a6 e5 d5 exd6").get("d5"));
assert(game("Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8").isThreefoldRepetition());
assert(new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1").isStalemate());
assert.equal(
  new Chess("7k/1P6/8/8/8/8/8/K7 w - - 0 1").moves({ square: "b7" }).length,
  4,
);
for (const [i, from] of ["b3", "c3", "c4", "d2", "a2", "c4"].entries()) {
  const g = new Chess("7k/8/8/3p4/8/8/8/7K w - - 0 1");
  if (i === 5) g.remove("h1");
  g.put({ type: "bnprqk"[i], color: "w" }, from);
  assert.equal(g.move({ from, to: "d5" }).captured, "p");
}
console.log("14 checks passed");
import fs from "node:fs";
const puzzles = [
  ...fs
    .readFileSync("main.ts", "utf8")
    .matchAll(/["']([a-zA-Z0-9/]+ w - - 0 1)["']/g),
]
  .map((m) => m[1])
  .filter((f) => !f.includes("3p4"));
assert.equal(puzzles.length, 3);
for (const fen of puzzles)
  assert(new Chess(fen).moves().some((s) => s.endsWith("#")));
console.log("All puzzles solvable");
